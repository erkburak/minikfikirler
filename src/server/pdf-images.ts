import "server-only";
import type { PDFImage } from "pdf-lib";
import sharp from "sharp";
import type { CizimEl, Scene } from "@/scene/types";
import { boya, cizgile, golgele } from "./oyun-cizim";
import { cizimAdi, type Pdf } from "./pdf";
import { anon, db } from "./supabase";

/** "g/" ile başlayan yollar ortak görsel kütüphanesinde, diğerleri öğretmenin özel alanındadır. Erişimi depolama kuralları (RLS) denetler. */
export const bucketOf = (path: string) => (path.startsWith("g/") ? "gorseller" : "ogretmen-dosyalari");
export async function loadImage(pdf: Pdf, path: string): Promise<PDFImage | undefined> {
  const { data, error } = await (await db()).storage.from(bucketOf(path)).download(path);
  if (error || !data) { console.error("[pdf görsel]", path, error?.message); return; }
  try { return await pdf.image(new Uint8Array(await data.arrayBuffer())); } catch (e) { console.error("[pdf görsel]", (e as Error).message); }
}
/** Hazırlanmış çizimler süreç belleğinde kısa süre tutulur; aynı çizim art arda indirilen PDF'lerde yeniden işlenmez. */
const bellek = new Map<string, { t: number; b: Buffer }>();
async function cizimBaytlari(l: CizimEl[]): Promise<Map<string, Buffer>> {
  const out = new Map<string, Buffer>(), now = Date.now(), eksik = l.filter((e) => { const m = bellek.get(cizimAdi(e)); if (m && now - m.t < 600_000) out.set(cizimAdi(e), m.b); return !out.has(cizimAdi(e)); }); if (!eksik.length) return out;
  const s = anon(), { data, error } = await s.from("game_assets").select("key,path").eq("kind", "cizim").eq("status", "yayinda").in("key", [...new Set(eksik.map((e) => e.key))]); if (error) { console.error("[pdf çizim]", error.message); return out; }
  const yol = new Map((data ?? []).map((r) => [r.key as string, r.path as string])), ham = new Map<string, Promise<Uint8Array | null>>();
  const indir = (p: string) => { if (!ham.has(p)) ham.set(p, s.storage.from("oyun-varliklari").download(p).then(async (d) => (d.data ? new Uint8Array(await d.data.arrayBuffer()) : null))); return ham.get(p)!; };
  for (let i = 0; i < eksik.length; i += 6) await Promise.all(eksik.slice(i, i + 6).map(async (e) => {
    const p = yol.get(e.key), b = p && (await indir(p)); if (!b) return;
    try { const d = e.mode === "golge" ? await golgele(b) : e.mode === "cizgi" ? await cizgile(b) : e.renk ? await boya(b, e.renk.slice(1).toLowerCase()) : b, png = await sharp(d).png({ compressionLevel: 7 }).toBuffer(); if (bellek.size > 90) bellek.clear(); bellek.set(cizimAdi(e), { t: now, b: png }); out.set(cizimAdi(e), png); } catch (x) { console.error("[pdf çizim]", e.key, (x as Error).message); }
  }));
  return out;
}
export const scenePaths = (s: Scene) => [...new Set(s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "image" ? [e.path] : []))))];
/** Sahnenin yazı tiplerini ve görsellerini belgeye hazırlar. */
export async function sceneImages(pdf: Pdf, s: Scene, allow: (p: string) => boolean = () => true): Promise<Record<string, PDFImage>> {
  const out: Record<string, PDFImage> = {}, ciz = [...new Map(s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "cizim" ? [[cizimAdi(e), e] as const] : [])))).values()];
  const [baytlar] = await Promise.all([ciz.length ? cizimBaytlari(ciz) : new Map<string, Buffer>(), pdf.fontlar(s), ...scenePaths(s).filter(allow).map(async (p) => { const i = await loadImage(pdf, p); if (i) out[p] = i; })]);
  for (const [k, b] of baytlar) out[k] = await pdf.image(new Uint8Array(b)); return out;
}
