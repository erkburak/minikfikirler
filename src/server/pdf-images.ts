import "server-only";
import type { PDFImage } from "pdf-lib";
import sharp from "sharp";
import type { CizimEl, Scene } from "@/scene/types";
import { boya, cizgile, golgele } from "./oyun-cizim";
import { cizimAdi, type Pdf } from "./pdf";
import { anon, db } from "./supabase";

/** "g/" ile başlayan yollar ortak görsel kütüphanesinde, diğerleri öğretmenin özel alanındadır. Erişimi depolama kuralları (RLS) denetler. */
export const bucketOf = (path: string) => (path.startsWith("g/") ? "gorseller" : "ogretmen-dosyalari");
/** Basılacağı boya göre küçültüp belgeye koyar; fotoğraflı on üç sayfalık bir takvim de makul boyda kalır. px: resmin uzun kenarı */
async function gom(pdf: Pdf, b: Uint8Array, px: number): Promise<PDFImage> {
  const { data: d, info } = await sharp(b).rotate().resize({ width: px, height: px, fit: "inside", withoutEnlargement: true }).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, n = w * h, rgb = Buffer.alloc(n * 3), alfa = new Uint8Array(n); let saydam = false;
  const kay = new Int32Array(w);
  for (let y = 0; y < h; y++) {
    // Saydam yerler aynı satırdaki en yakın renkle dolar; yoksa JPEG kenarda koyu bir iz bırakır.
    let son = -1; for (let x = 0; x < w; x++) { const i = y * w + x, a = (alfa[i] = d[i * 4 + 3]); if (a < 250) saydam = true; if (a > 40) son = i; kay[x] = son; }
    son = -1; for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (alfa[i] > 40) son = i; const k = kay[x] < 0 || (son >= 0 && son - i < i - kay[x]) ? son : kay[x]; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = k < 0 ? 255 : d[k * 4 + c]; }
  }
  const jpg = new Uint8Array(await sharp(rgb, { raw: { width: w, height: h, channels: 3 } }).jpeg({ quality: 84, chromaSubsampling: saydam ? "4:4:4" : "4:2:0" }).toBuffer()); return saydam ? pdf.saydamImage(jpg, alfa) : pdf.image(jpg);
}
export async function loadImage(pdf: Pdf, path: string, px = 2000): Promise<PDFImage | undefined> {
  const { data, error } = await (await db()).storage.from(bucketOf(path)).download(path);
  if (error || !data) { console.error("[pdf görsel]", path, error?.message); return; }
  try { return await gom(pdf, new Uint8Array(await data.arrayBuffer()), px); } catch (e) { console.error("[pdf görsel]", (e as Error).message); }
}
/** Aynı anda en çok n iş yürütür; onlarca fotoğraf belleği doldurmaz. */
async function sirayla<T>(l: T[], n: number, f: (x: T) => Promise<void>) { const s = [...l]; await Promise.all(Array.from({ length: n }, async () => { for (let x = s.shift(); x !== undefined; x = s.shift()) await f(x); })); }
/** Hazırlanmış çizimler süreç belleğinde kısa süre tutulur; aynı çizim art arda indirilen PDF'lerde yeniden işlenmez. */
const bellek = new Map<string, { t: number; b: Buffer }>();
async function cizimBaytlari(l: CizimEl[]): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>(), now = Date.now(), eksik = l.filter((e) => { const m = bellek.get(cizimAdi(e)); if (m && now - m.t < 600_000) out.set(cizimAdi(e), m.b); return !out.has(cizimAdi(e)); }); if (!eksik.length) return out;
  const s = anon(), { data, error } = await s.from("game_assets").select("key,path").eq("kind", "cizim").eq("status", "yayinda").in("key", [...new Set(eksik.map((e) => e.key))]); if (error) { console.error("[pdf çizim]", error.message); return out; }
  const yol = new Map((data ?? []).map((r) => [r.key as string, r.path as string])), ham = new Map<string, Promise<Uint8Array | null>>();
  const indir = (p: string) => { if (!ham.has(p)) ham.set(p, s.storage.from("oyun-varliklari").download(p).then(async (d) => (d.data ? new Uint8Array(await d.data.arrayBuffer()) : null))); return ham.get(p)!; };
  for (let i = 0; i < eksik.length; i += 6) await Promise.all(eksik.slice(i, i + 6).map(async (e) => {
    const p = yol.get(e.key), b = p && (await indir(p)); if (!b) return;
    try { const d = e.mode === "golge" ? await golgele(b) : e.mode === "cizgi" ? await cizgile(b) : e.renk ? await boya(b, e.renk.slice(1).toLowerCase()) : b, h = Buffer.from(d); if (bellek.size > 90) bellek.clear(); bellek.set(cizimAdi(e), { t: now, b: h }); out.set(cizimAdi(e), h); } catch (x) { console.error("[pdf çizim]", e.key, (x as Error).message); }
  }));
  return out;
}
export const scenePaths = (s: Scene) => [...new Set(s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "image" ? [e.path] : []))))];
/** Sahnenin yazı tiplerini ve görsellerini belgeye hazırlar. kat: baskıda büyütme (dört kâğıtlık pano için 2) */
export async function sceneImages(pdf: Pdf, s: Scene, allow: (p: string) => boolean = () => true, kat = 1): Promise<Record<string, PDFImage>> {
  const out: Record<string, PDFImage> = {}, tum = s.pages.flatMap((p) => p.els), ciz = [...new Map(tum.flatMap((e) => (e.t === "cizim" ? [[cizimAdi(e), e] as const] : []))).values()], boy = new Map<string, number>();
  // Her resim, en büyük kullanıldığı yerde inç başına 230 noktaya yetecek kadar yer tutar.
  for (const e of tum) if (e.t === "cizim" || e.t === "image") { const k = e.t === "image" ? e.path : cizimAdi(e); boy.set(k, Math.max(boy.get(k) ?? 0, Math.max(e.w, e.h) * (e.doldur || e.maske ? 1.5 : 1))); }
  const px = (k: string) => Math.min(2400, Math.max(160, Math.round((boy.get(k)! / 72) * 230 * kat)));
  const [baytlar] = await Promise.all([ciz.length ? cizimBaytlari(ciz) : new Map<string, Buffer>(), pdf.fontlar(s), sirayla(scenePaths(s).filter(allow), 4, async (p) => { const i = await loadImage(pdf, p, px(p)); if (i) out[p] = i; })]);
  await sirayla(ciz, 4, async (e) => { const k = cizimAdi(e), b = baytlar.get(k); if (!b) return; try { out[k] = e.mode ? await pdf.image(new Uint8Array(await sharp(b).resize({ width: Math.round(px(k) * 1.3), height: Math.round(px(k) * 1.3), fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 6 }).toBuffer())) : await gom(pdf, b, px(k)); } catch (x) { console.error("[pdf çizim]", k, (x as Error).message); } }); return out;
}
