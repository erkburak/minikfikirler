import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { fold, type Result } from "@/lib/utils";
import { parseJson, runAi, runImage, veri } from "./ai/run";
import { actError } from "./studio";
import { db, service } from "./supabase";

export type Visual = { path: string; title: string; status: string; style: string };
export type Style = "cizgi" | "renkli";
const LINE = "3-6 yaş için boyama kitabı tarzında siyah-beyaz çizgi çizim. Sevimli, sade, yuvarlak hatlı ve az ayrıntılı. İnsan varsa küçük çocuk olsun: büyük yuvarlak baş, sade gözler; yetişkin yüzü ya da gerçekçi portre olmasın. Kalın, eşit kalınlıkta siyah kontur, bembeyaz zemin, geniş boyanabilir alanlar. Gölge, tarama, gri ton, yazı, rakam, logo ve çerçeve yok. Anatomi doğru: kol, bacak, parmak ve göz sayısı gerçekçi. Tek konu, bütünü görünür.";
const COLOR = "Okul öncesi öğretmenlerine yönelik bir etkinliğin kapak çizimi. Yumuşak pastel renkler, sade arka plan, sıcak bir çocuk kitabı illüstrasyonu. Yazı, logo ve belirli bir kişiye benzeyen yüz yok. Anatomi doğru, sahne güvenli.";
const CELLS = ["Sol üst", "Sağ üst", "Sol alt", "Sağ alt"];
export const gridPrompt = (s: string[]) => `Tek bir kare görselde, 2 satır ve 2 sütun düzeninde birbirinden AYRI çizimler hazırla. Hepsi aynı üslupta olsun. Görselin tam ortasından geçen yatay ve dikey geniş şeritler bomboş beyaz kalsın; bölme çizgisi, çerçeve, numara ve yazı olmasın. Her çizim kendi çeyreğinin ortasında dursun, çeyreğin yaklaşık dörtte üçünü kaplasın, kenarlara ve komşusuna değmesin.\n${LINE}\n${CELLS.map((c, i) => `${c}: ${s[i] ?? "boş bırak"}`).join("\n")}`;

/** Dörtlü görseli parçalara ayırır. Çizim komşusuna taşmış, kenarda kesilmiş veya boşsa o parça için null döner; tahminle kesilmez. */
export async function splitGrid(bytes: Uint8Array, n: number): Promise<(Buffer | null)[]> {
  const base = await sharp(bytes, { limitInputPixels: 40_000_000 }).flatten({ background: "#ffffff" }).greyscale().toColourspace("b-w").png().toBuffer(), { data, info } = await sharp(base).raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, ch = info.channels, none = Array.from({ length: n }, () => null);
  const ink = (x: number, y: number) => data[(y * W + x) * ch] < 160, row = (y: number, a: number, b: number) => { let c = 0; for (let x = a; x < b; x++) if (ink(x, y)) c++; return c; }, col = (x: number, a: number, b: number) => { let c = 0; for (let y = a; y < b; y++) if (ink(x, y)) c++; return c; };
  // Model yine de bölme çizgisi çizdiyse ortadaki boydan boya çizgiler silinir.
  const wide = (s: number) => Array.from({ length: Math.round(s * 0.2) }, (_, i) => Math.round(s * 0.4) + i), xs = wide(W).filter((x) => col(x, 0, H) > H * 0.8), ys = wide(H).filter((y) => row(y, 0, W) > W * 0.8), wipe = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < W && y < H) data.fill(255, (y * W + x) * ch, (y * W + x + 1) * ch); };
  for (const x of xs) for (let k = -2; k <= 2; k++) for (let y = 0; y < H; y++) wipe(x + k, y); for (const y of ys) for (let k = -2; k <= 2; k++) for (let x = 0; x < W; x++) wipe(x, y + k);
  const src = await sharp(data, { raw: { width: W, height: H, channels: ch } }).png().toBuffer();
  // Ortaya en yakın, mürekkepsiz şerit
  const gutter = (count: (p: number) => number, size: number) => { const mid = size >> 1, span = Math.round(size * 0.12), w = Math.max(3, Math.round(size * 0.008)); for (let d = 0; d <= span; d++) for (const p of d ? [mid - d, mid + d] : [mid]) { let ok = true; for (let i = -w; i <= w && ok; i++) if (count(p + i) > 0) ok = false; if (ok) return p; } return null; };
  const y = gutter((p) => row(p, 0, W), H); if (y === null) return none; const out: (Buffer | null)[] = [];
  for (let i = 0; i < n; i++) {
    const [y0, y1] = i < 2 ? [0, y] : [y, H], x = gutter((p) => col(p, y0, y1), W); if (x === null) { out.push(null); continue; } let [a, b, t, e] = [i % 2 ? x : 0, i % 2 ? W : x, y0, y1];
    // Model yine de bölme çizgisi veya çerçeve çizdiyse kenardaki uzun düz çizgiler atılır.
    const lim = (s: number) => Math.round(s * 0.06), long = (c: number, s: number) => c > s * 0.6;
    for (let k = lim(e - t); k >= 0; k--) if (long(row(t + k, a, b), b - a)) { t += k + 2; break; } for (let k = lim(e - t); k >= 0; k--) if (long(row(e - 1 - k, a, b), b - a)) { e -= k + 3; break; }
    for (let k = lim(b - a); k >= 0; k--) if (long(col(a + k, t, e), e - t)) { a += k + 2; break; } for (let k = lim(b - a); k >= 0; k--) if (long(col(b - 1 - k, t, e), e - t)) { b -= k + 3; break; }
    let l = b, r = a, u = e, d = t, sum = 0; for (let yy = t; yy < e; yy++) for (let xx = a; xx < b; xx++) if (ink(xx, yy)) { sum++; if (xx < l) l = xx; if (xx > r) r = xx; if (yy < u) u = yy; if (yy > d) d = yy; }
    if (sum < (b - a) * (e - t) * 0.004 || r - l < W * 0.08 || d - u < H * 0.08 || l <= 1 || u <= 1 || r >= W - 2 || d >= H - 2) { out.push(null); continue; }
    const w = r - l + 1, h = d - u + 1, s = Math.round(Math.max(w, h) * 1.12), px = Math.round((s - w) / 2), py = Math.round((s - h) / 2);
    const cut = await sharp(src).extract({ left: l, top: u, width: w, height: h }).extend({ left: px, right: s - w - px, top: py, bottom: s - h - py, background: "#ffffff" }).png().toBuffer();
    out.push(await sharp(cut).resize(1000, 1000, { kernel: "lanczos3" }).linear(1.7, -80).png().toBuffer());
  }
  return out;
}
export async function storeVisual(uid: string, bytes: Uint8Array, x: { title: string; source: string; sourceId?: string; style: Style; model?: string; attribution?: string; tags?: string[]; approve?: boolean; check?: object }): Promise<Result<Visual>> {
  let png: Buffer; try { const i = sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }); png = await (x.style === "cizgi" ? i.greyscale().linear(1.25, -10) : i).png({ palette: true, colours: x.style === "cizgi" ? 32 : 200 }).toBuffer(); } catch { return { ok: false, error: "Dosya bir görsel olarak açılamadı." }; }
  const s = await db(), path = `g/${uid}/${crypto.randomUUID()}.png`; let src = x.sourceId; if (!src) { const { data } = await s.from("content_sources").select("id").eq("name", x.source).maybeSingle(); src = data?.id; } if (!src) return { ok: false, error: "Görsel kaynağı tanımlı değil." };
  const u = await s.storage.from("gorseller").upload(path, png, { contentType: "image/png" }); if (u.error) return { ok: false, error: actError(u.error) };
  const row = { path, title: x.title.slice(0, 200), tags: x.tags ?? [], style: x.style, source_id: src, model: x.model ?? "", attribution: x.attribution ?? "", status: x.approve ? "onaylandi" : "bekliyor" }, { error } = await s.from("visual_assets").insert(row); if (error) { await s.storage.from("gorseller").remove([path]); return { ok: false, error: actError(error) }; }
  if (x.check) await service()?.from("visual_assets").update({ ai_check: x.check }).eq("path", path);
  return { ok: true, data: row };
}

const checkSchema = z.object({ sonuclar: z.array(z.object({ no: z.number(), uygun: z.boolean(), sorun: z.string() })) }), CHECK_JSON = Object.fromEntries(Object.entries(z.toJSONSchema(checkSchema)).filter(([k]) => k !== "$schema"));
/** Çizimi üretenden ayrı bir çağrı, çizimin istenen konuyu gösterip göstermediğine bakar. Kontrol yapılamazsa null döner ve öyle kaydedilir. */
async function checkDrawings(imgs: Uint8Array[], subjects: string[], o: { activity: string | null; batch?: string }): Promise<{ uygun: boolean; sorun: string }[] | null> {
  const small = await Promise.all(imgs.map((b) => sharp(b).resize(384, 384, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).png().toBuffer()));
  const r = await runAi("gorsel-kontrol", `Sana sırasıyla ${imgs.length} çizim verildi. Okul öncesi çalışma sayfasında kullanılacaklar. Beklenen konular:\n${veri(subjects.map((s, i) => `${i + 1}) ${s}`).join("\n"))}\nHer çizim için uygun olup olmadığını yaz. Uygun değildir: konuyu göstermiyorsa, eksik veya fazla uzuv ya da parmak varsa, yazı veya anlamsız harf varsa, yarım kesilmişse, korkutucuysa ya da küçük çocuğa uygun değilse. Üslup tercihlerini sorun sayma. sorun alanına en çok 15 sözcük yaz; uygunsa boş bırak.`, (t) => { const p = checkSchema.parse(parseJson(t)).sonuclar; if (p.length < imgs.length) throw new Error("Eksik sonuç"); return imgs.map((_, i) => p.find((x) => Math.round(x.no) === i + 1) ?? p[i]).map((x) => ({ uygun: x.uygun, sorun: x.sorun.slice(0, 200) })); }, 3000, undefined, { schema: CHECK_JSON, system: "Çocuk materyallerini denetleyen titiz bir editörsün. Yalnızca gördüğünü değerlendir.", raw: true, aux: true, images: small, batch: o.batch, activity: o.activity ?? undefined, timeout: 60_000, promptVersion: "cizim-kontrol-1" });
  return r.ok ? r.data : null;
}
export type Drawn = { drawn: { subject: string; path: string }[]; failed: { subject: string; why: string }[] };
/** En çok dört konu. Önce kütüphane aranır; kalanlar tek görselde üretilip kesilir. Kontrolden geçmeyen çizim kaydedilmez. */
export async function drawSubjects(uid: string, subjects: string[], o: { activity: string | null; batch?: string; style?: Style; tags?: string[]; force?: boolean; library?: boolean }): Promise<Result<Drawn>> {
  const style = o.style ?? "cizgi", drawn: Drawn["drawn"] = [], failed: Drawn["failed"] = [], left: string[] = [], s = await db();
  for (const subject of [...new Set(subjects.map((x) => x.trim()).filter(Boolean))].slice(0, 4)) { const { data } = o.force ? { data: null } : await s.from("visual_assets").select("path").eq("search_text", fold(subject)).eq("style", style).neq("status", "reddedildi").limit(1); if (data?.[0]) drawn.push({ subject, path: data[0].path }); else left.push(subject); }
  if (!left.length) return { ok: true, data: { drawn, failed } }; const grid = left.length > 1 && style === "cizgi", todo = grid ? left : left.slice(0, 1);
  const r = await runImage(grid ? gridPrompt(todo) : `${style === "cizgi" ? LINE : COLOR}\nKonu: ${todo[0]}`, o.activity, o.batch, o.library); if (!r.ok) return drawn.length ? { ok: true, data: { drawn, failed: left.map((subject) => ({ subject, why: r.error })) } } : r;
  let parts: (Uint8Array | null)[]; try { parts = grid ? await splitGrid(r.data.bytes, todo.length) : [r.data.bytes]; } catch { return { ok: false, error: "Çizim bir görsel olarak açılamadı." }; }
  const have = todo.flatMap((subject, i) => { if (!parts[i]) failed.push({ subject, why: "Çizim diğerlerinden temiz ayrılamadı" }); return parts[i] ? [{ subject, bytes: parts[i]! }] : []; }), checks = have.length ? await checkDrawings(have.map((h) => h.bytes), have.map((h) => h.subject), o) : null;
  for (const [i, h] of have.entries()) {
    if (checks && !checks[i].uygun) { failed.push({ subject: h.subject, why: checks[i].sorun || "Kontrolden geçmedi" }); continue; }
    const x = await storeVisual(uid, h.bytes, { title: h.subject, source: "Yapay zekâ ile üretilen görseller", style, model: r.data.model, tags: o.tags, check: checks ? { uygun: true, at: new Date().toISOString() } : undefined }); if (x.ok) drawn.push({ subject: h.subject, path: x.data.path }); else failed.push({ subject: h.subject, why: x.error });
  }
  for (const subject of left.slice(todo.length)) failed.push({ subject, why: "Sırası gelmedi" }); return { ok: true, data: { drawn, failed } };
}
