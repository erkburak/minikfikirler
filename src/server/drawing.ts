import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { fold, type Result } from "@/lib/utils";
import { parseJson, runAi, runImage, veri } from "./ai/run";
import { actError } from "./studio";
import { db, service } from "./supabase";

export type Visual = { path: string; title: string; status: string; style: string };
export type Style = "cizgi" | "renkli";
const BLANK = "Görselde hiçbir yazı, harf, rakam, etiket veya logo olmasın; konu adını da yazma. Kart, kitap, tabela, kutu, sepet gibi nesnelerin yüzeyi boş kalsın.";
const LINE = `3-6 yaş için boyama kitabı tarzında çizgi çizim. YALNIZCA siyah kontur çizgisi ve beyaz kullan: konuda renk geçse bile hiçbir alanı boyama, gri ton ve gölge ekleme. Sevimli, sade, yuvarlak hatlı ve az ayrıntılı; kalın ve eşit kontur, bembeyaz zemin, geniş boyanabilir alanlar. İnsan varsa küçük çocuk olsun: büyük yuvarlak baş, sade gözler, basit eller. Konu ilk bakışta tanınsın ve bütünü görünsün. ${BLANK}`;
const COLOR = `Çocuk kitabı tarzında sevimli, sade bir renkli çizim. Yumuşak pastel renkler, temiz koyu kontur, bembeyaz zemin. İnsan varsa küçük, belirli bir kişiye benzemeyen çocuklar olsun. Sahne güvenli ve sıcak. ${BLANK}`;
const CELLS = ["Sol üst", "Sağ üst", "Sol alt", "Sağ alt"];
export const gridPrompt = (s: string[], style: Style = "cizgi") => `Tek bir kare görselde, 2 satır ve 2 sütun düzeninde birbirinden AYRI çizimler hazırla. Hepsi aynı üslupta olsun. Görselin tam ortasından geçen yatay ve dikey geniş şeritler bomboş beyaz kalsın; bölme çizgisi ve çerçeve olmasın. Her çizim kendi çeyreğinin ortasında dursun, çeyreğin yaklaşık dörtte üçünü kaplasın, kenarlara ve komşusuna değmesin.\n${style === "cizgi" ? LINE : COLOR}\n${CELLS.map((c, i) => `${c}: ${s[i] ?? "boş bırak"}`).join("\n")}`;
/** Çizim modelini boyamaya veya yazı yazmaya iten sözcükler konudan ayıklanır; kayıttaki ad değişmez. */
export const drawName = (t: string) => { const x = t.replace(/(^|\s)(rengârenk|rengarenk|renkli|çizimi|resmi|görseli|kartı)(?=\s|$)/giu, " ").replace(/\s+/g, " ").trim(); return x.length > 2 ? x : t; };

/** Boyanmış veya gölgeli gelse de siyah kontura indirger: açık ve canlı renkler beyazlar, koyu çizgi kalır. */
export async function toLine(bytes: Uint8Array): Promise<Buffer> {
  const { data, info } = await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: "#ffffff" }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true }), n = info.width * info.height, out = Buffer.alloc(n), ch = info.channels; let ink = 0;
  for (let i = 0; i < n; i++) { const v = ch > 2 ? Math.max(data[i * ch], data[i * ch + 1], data[i * ch + 2]) : data[i * ch], k = Math.min(255, Math.max(0, Math.round(((v - 95) / 80) * 255))); out[i] = k; if (k < 128) ink++; }
  // Çizgiler çok açık renkse eşik onları da siler; o zaman yalnızca griye çevrilir.
  return ink < n * 0.003 ? sharp(bytes).flatten({ background: "#ffffff" }).greyscale().linear(1.3, -40).toColourspace("b-w").png().toBuffer() : sharp(out, { raw: { width: info.width, height: info.height, channels: 1 } }).toColourspace("b-w").png().toBuffer();
}
/** Dörtlü görseli parçalara ayırır. Çizim komşusuna taşmış, kenarda kesilmiş veya boşsa o parça için null döner; tahminle kesilmez. */
export async function splitGrid(bytes: Uint8Array, n: number, style: Style = "cizgi"): Promise<(Buffer | null)[]> {
  const line = style === "cizgi", full = line ? null : await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().flatten({ background: "#ffffff" }).png().toBuffer(), base = full ? await sharp(full).greyscale().toColourspace("b-w").png().toBuffer() : await toLine(bytes), { data, info } = await sharp(base).raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, ch = info.channels, none = Array.from({ length: n }, () => null);
  const ink = (x: number, y: number) => data[(y * W + x) * ch] < (line ? 160 : 236), row = (y: number, a: number, b: number) => { let c = 0; for (let x = a; x < b; x++) if (ink(x, y)) c++; return c; }, col = (x: number, a: number, b: number) => { let c = 0; for (let y = a; y < b; y++) if (ink(x, y)) c++; return c; };
  // Model yine de bölme çizgisi çizdiyse ortadaki boydan boya çizgiler silinir.
  const wide = (s: number) => Array.from({ length: Math.round(s * 0.2) }, (_, i) => Math.round(s * 0.4) + i), xs = wide(W).filter((x) => col(x, 0, H) > H * 0.8), ys = wide(H).filter((y) => row(y, 0, W) > W * 0.8), wipe = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < W && y < H) data.fill(255, (y * W + x) * ch, (y * W + x + 1) * ch); };
  for (const x of xs) for (let k = -2; k <= 2; k++) for (let y = 0; y < H; y++) wipe(x + k, y); for (const y of ys) for (let k = -2; k <= 2; k++) for (let x = 0; x < W; x++) wipe(x, y + k);
  const src = await sharp(data, { raw: { width: W, height: H, channels: ch } }).png().toBuffer();
  // Ortaya en yakın, mürekkepsiz şerit
  const gutter = (count: (p: number) => number, size: number) => { const mid = size >> 1, span = Math.round(size * 0.12), w = Math.max(3, Math.round(size * 0.008)); for (let d = 0; d <= span; d++) for (const p of d ? [mid - d, mid + d] : [mid]) { let ok = true; for (let i = -w; i <= w && ok; i++) if (count(p + i) > 0) ok = false; if (ok) return p; } /* Renkli kapak kareyi doldurur, arada boşluk kalmayabilir: ortadan bölünür, uygunluğuna çizim kontrolü bakar. */ return line ? null : mid; };
  const y = gutter((p) => row(p, 0, W), H); if (y === null) return none; const out: (Buffer | null)[] = [];
  for (let i = 0; i < n; i++) {
    const [y0, y1] = i < 2 ? [0, y] : [y, H], x = gutter((p) => col(p, y0, y1), W); if (x === null) { out.push(null); continue; } let [a, b, t, e] = [i % 2 ? x : 0, i % 2 ? W : x, y0, y1];
    // Model yine de bölme çizgisi veya çerçeve çizdiyse kenardaki uzun düz çizgiler atılır.
    const lim = (s: number) => Math.round(s * 0.06), long = (c: number, s: number) => c > s * 0.6;
    for (let k = lim(e - t); k >= 0; k--) if (long(row(t + k, a, b), b - a)) { t += k + 2; break; } for (let k = lim(e - t); k >= 0; k--) if (long(row(e - 1 - k, a, b), b - a)) { e -= k + 3; break; }
    for (let k = lim(b - a); k >= 0; k--) if (long(col(a + k, t, e), e - t)) { a += k + 2; break; } for (let k = lim(b - a); k >= 0; k--) if (long(col(b - 1 - k, t, e), e - t)) { b -= k + 3; break; }
    let l = b, r = a, u = e, d = t, sum = 0; for (let yy = t; yy < e; yy++) for (let xx = a; xx < b; xx++) if (ink(xx, yy)) { sum++; if (xx < l) l = xx; if (xx > r) r = xx; if (yy < u) u = yy; if (yy > d) d = yy; }
    if (sum < (b - a) * (e - t) * 0.004 || r - l < W * 0.08 || d - u < H * 0.08) { out.push(null); continue; }
    if (full && (l <= a + 1 || u <= t + 1 || r >= b - 2 || d >= e - 2)) { out.push(await sharp(await sharp(full).extract({ left: a, top: t, width: b - a, height: e - t }).png().toBuffer()).resize(1200, 900, { fit: "cover", kernel: "lanczos3" }).png().toBuffer()); continue; }
    if (l <= 1 || u <= 1 || r >= W - 2 || d >= H - 2) { out.push(null); continue; }
    if (full) { const w = r - l + 1, h = d - u + 1, H2 = Math.round(Math.max(h * 1.12, w * 0.84)), W2 = Math.round((H2 * 4) / 3), px = Math.floor((W2 - w) / 2), py = Math.floor((H2 - h) / 2), cut = await sharp(full).extract({ left: l, top: u, width: w, height: h }).extend({ left: px, right: W2 - w - px, top: py, bottom: H2 - h - py, background: "#ffffff" }).png().toBuffer(); out.push(await sharp(cut).resize(1200, 900, { kernel: "lanczos3" }).png().toBuffer()); continue; }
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

type Verdict = { karar: "iyi" | "kusurlu" | "kullanilamaz"; sorun: string };
const checkSchema = z.object({ sonuclar: z.array(z.object({ no: z.number(), karar: z.enum(["iyi", "kusurlu", "kullanilamaz"]), sorun: z.string() })) }), CHECK_JSON = Object.fromEntries(Object.entries(z.toJSONSchema(checkSchema)).filter(([k]) => k !== "$schema"));
/** Çizimi üretenden ayrı bir çağrı. Küçük kusur çizimi elemez, yalnızca not düşer. Kontrol yapılamazsa null döner ve öyle kaydedilir. */
async function checkDrawings(imgs: Uint8Array[], subjects: string[], style: Style, o: { activity: string | null; batch?: string }): Promise<Verdict[] | null> {
  const small = await Promise.all(imgs.map((b) => sharp(b).resize(384, 384, { fit: "contain", background: "#ffffff" }).flatten({ background: "#ffffff" }).png().toBuffer()));
  const r = await runAi("gorsel-kontrol", `Sana sırasıyla ${imgs.length} çizim verildi. Beklenen konular:\n${veri(subjects.map((s, i) => `${i + 1}) ${s}`).join("\n"))}\n${style === "cizgi" ? "Çizimler boyama sayfası içindir ve bilerek siyah-beyazdır. Konuda renk geçse bile renksiz olması kusur değildir.\n" : ""}Her çizim için karar ver:
kullanilamaz: yalnızca konu hiç tanınmıyorsa, bambaşka bir şey çizilmişse, büyük bölümü eksikse ya da küçük çocuk için korkutucu veya uygunsuzsa.
kusurlu: konu anlaşılıyor ama dikkat çeken bir hata var (üzerinde yazı, fazla parmak, küçük eksik).
iyi: diğer her durum. Sadelik, üslup, ayrıntı azlığı ve konunun bir ayrıntısının görünmemesi kusur değildir. Kararsız kalırsan daha hafif olanı seç.
sorun alanına en çok 12 sözcük yaz; iyi ise boş bırak.`, (t) => { const p = checkSchema.parse(parseJson(t)).sonuclar; if (p.length < imgs.length) throw new Error("Eksik sonuç"); return imgs.map((_, i) => p.find((x) => Math.round(x.no) === i + 1) ?? p[i]).map((x) => ({ karar: x.karar, sorun: x.karar === "iyi" ? "" : x.sorun.slice(0, 200) })); }, 3000, undefined, { schema: CHECK_JSON, system: "Çocuk materyallerini inceleyen, gerçekçi bir editörsün. Yalnızca gördüğünü değerlendir.", raw: true, aux: true, images: small, batch: o.batch, activity: o.activity ?? undefined, timeout: 60_000, promptVersion: "cizim-kontrol-2" });
  return r.ok ? r.data : null;
}
/** `path` taşıyan başarısız çizim kaydedilmiştir; ücreti ödendiği için atılmaz, kullanma kararı insana kalır. */
export type Drawn = { drawn: { subject: string; path: string; uyari?: string }[]; failed: { subject: string; why: string; path?: string }[] };
/** En çok dört konu. Önce kütüphane aranır; kalanlar tek görselde üretilip kesilir. `keep`: zayıf bulunan çizim de uyarısıyla yerleştirilir. */
export async function drawSubjects(uid: string, subjects: string[], o: { activity: string | null; batch?: string; style?: Style; tags?: string[]; force?: boolean; keep?: boolean }): Promise<Result<Drawn>> {
  const style = o.style ?? "cizgi", drawn: Drawn["drawn"] = [], failed: Drawn["failed"] = [], left: string[] = [], s = await db();
  for (const subject of [...new Set(subjects.map((x) => x.trim()).filter(Boolean))].slice(0, 4)) {
    // search_text etiketleri de içerir; bu yüzden ad ayrıca birebir karşılaştırılır.
    const k = fold(subject), { data } = o.force ? { data: null } : await s.from("visual_assets").select("path,title,ai_check").ilike("search_text", `${k.replace(/[%_\\]/g, "")}%`).eq("style", style).neq("status", "reddedildi").limit(50), hit = (data as { path: string; title: string; ai_check: { uygun?: boolean } | null }[] | null)?.find((x) => fold(x.title) === k && x.ai_check?.uygun !== false);
    if (hit) drawn.push({ subject, path: hit.path }); else left.push(subject);
  }
  if (!left.length) return { ok: true, data: { drawn, failed } }; const grid = left.length > 1, names = left.map(drawName);
  const r = await runImage(grid ? gridPrompt(names, style) : `${style === "cizgi" ? LINE : COLOR}\nKonu: ${names[0]}`, o.activity, o.batch); if (!r.ok) return drawn.length ? { ok: true, data: { drawn, failed: left.map((subject) => ({ subject, why: r.error })) } } : r;
  let parts: (Uint8Array | null)[]; try { parts = grid ? await splitGrid(r.data.bytes, left.length, style) : [style === "cizgi" ? await toLine(r.data.bytes) : r.data.bytes]; } catch { return { ok: false, error: "Çizim bir görsel olarak açılamadı." }; }
  const have = left.flatMap((subject, i) => { if (!parts[i]) failed.push({ subject, why: "Çizim diğerlerinden temiz ayrılamadı" }); return parts[i] ? [{ subject, bytes: parts[i]! }] : []; }), checks = have.length ? await checkDrawings(have.map((h) => h.bytes), have.map((h) => drawName(h.subject)), style, o) : null;
  for (const [i, h] of have.entries()) {
    const c = checks?.[i], ok = c?.karar !== "kullanilamaz", x = await storeVisual(uid, h.bytes, { title: h.subject, source: "Yapay zekâ ile üretilen görseller", style, model: r.data.model, tags: o.tags, check: c ? { uygun: ok, sorun: c.sorun, at: new Date().toISOString() } : undefined });
    if (!x.ok) failed.push({ subject: h.subject, why: x.error }); else if (ok || o.keep) drawn.push({ subject: h.subject, path: x.data.path, ...(c?.sorun ? { uyari: c.sorun } : {}) }); else failed.push({ subject: h.subject, why: c?.sorun || "Konuya uymuyor", path: x.data.path });
  }
  return { ok: true, data: { drawn, failed } };
}
