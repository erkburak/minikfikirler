import "server-only";
import type { PDFImage } from "pdf-lib";
import type { Scene } from "@/scene/types";
import type { Pdf } from "./pdf";
import { db } from "./supabase";

/** "g/" ile başlayan yollar ortak görsel kütüphanesinde, diğerleri öğretmenin özel alanındadır. Erişimi depolama kuralları (RLS) denetler. */
export const bucketOf = (path: string) => (path.startsWith("g/") ? "gorseller" : "ogretmen-dosyalari");
export async function loadImage(pdf: Pdf, path: string): Promise<PDFImage | undefined> {
  const { data, error } = await (await db()).storage.from(bucketOf(path)).download(path);
  if (error || !data) { console.error("[pdf görsel]", path, error?.message); return; }
  try { return await pdf.image(new Uint8Array(await data.arrayBuffer())); } catch (e) { console.error("[pdf görsel]", (e as Error).message); }
}
export const scenePaths = (s: Scene) => [...new Set(s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "image" ? [e.path] : []))))];
export async function sceneImages(pdf: Pdf, s: Scene, allow: (p: string) => boolean = () => true): Promise<Record<string, PDFImage>> {
  const out: Record<string, PDFImage> = {}; await Promise.all(scenePaths(s).filter(allow).map(async (p) => { const i = await loadImage(pdf, p); if (i) out[p] = i; })); return out;
}
