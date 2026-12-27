import { z } from "zod";
import { ART } from "./art.ts";
import type { Scene } from "./types.ts";
import { buildSheet, LABELS, PLACES, type LabelSize } from "./sheets.ts";
const n = z.number().finite().min(-3000).max(3000), size = z.number().finite().min(0).max(3000), col = z.string().regex(/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/), sw = z.number().min(0).max(40).optional(), dash = z.number().min(0).max(60).optional();
const base = { id: z.string().min(1).max(40), grp: z.string().max(40).optional(), x: n, y: n, w: size, h: size, rot: z.number().min(-360).max(360).optional() };
const shapeKind = z.enum(["dikdortgen", "daire", "ucgen", "yildiz", "kalp", "besgen", "altigen", "baklava"]), artKey = z.string().refine((a) => a in ART);
const el = z.discriminatedUnion("t", [
  z.object({ ...base, t: z.literal("text"), text: z.string().max(3000), size: z.number().min(4).max(300), color: col.optional(), bold: z.boolean().optional(), align: z.enum(["left", "center", "right"]).optional() }),
  z.object({ ...base, t: z.literal("art"), art: z.string().refine((a) => a in ART), mode: z.enum(["renkli", "boyama", "golge"]).optional(), tint: col.optional(), flip: z.boolean().optional(), kes: z.number().int().min(0).max(3).optional() }),
  z.object({ ...base, t: z.literal("shape"), shape: shapeKind, fill: col.optional(), stroke: col.optional(), sw, dash, r: z.number().min(0).max(300).optional() }),
  z.object({ ...base, t: z.literal("path"), d: z.string().max(12000).regex(/^[MLHVCQAZ0-9., -]+$/), vw: z.number().positive().max(3000), vh: z.number().positive().max(3000), fill: col.optional(), stroke: col.optional(), sw, dash }),
  z.object({ ...base, t: z.literal("image"), path: z.string().max(200).regex(/^(g\/)?[0-9a-f-]{36}\/[0-9a-z-]+\.(png|jpg)$/) }),
]);
export const sceneSchema: z.ZodType<Scene> = z.object({ w: z.number().min(200).max(900), h: z.number().min(200).max(900), pages: z.array(z.object({ bg: col.optional(), els: z.array(el).max(400) })).min(1).max(20) });
export const cardsSchema = z.object({ per: z.union([z.literal(2), z.literal(4), z.literal(6), z.literal(9)]), mode: z.enum(["renkli", "boyama", "golge"]), cards: z.array(z.object({ art: z.string().refine((a) => a in ART).optional(), ad: z.string().max(60), alt: z.string().max(100).optional(), tint: col.optional(), sayi: z.number().int().min(0).max(20).optional(), sekil: shapeKind.optional(), yer: z.enum(Object.keys(PLACES) as [keyof typeof PLACES]).optional(), olcek: z.number().min(0.2).max(1).optional(), adet: z.number().int().min(1).max(16).optional() })).min(1).max(40) });
export type CardsData = z.infer<typeof cardsSchema>;
export const labelsSchema = z.object({ boy: z.enum(Object.keys(LABELS) as [LabelSize]), cizgi: z.string().max(30).optional(), items: z.array(z.object({ ad: z.string().max(60), alt: z.string().max(80).optional(), art: artKey.optional(), tint: col.optional() })).min(1).max(60) });
export type LabelsData = z.infer<typeof labelsSchema>;
export const designSchemas = { etiket: labelsSchema, "calisma-kagidi": z.object({ scene: sceneSchema }), pano: z.object({ scene: sceneSchema }), kart: cardsSchema };
export type DesignKind = keyof typeof designSchemas;
export const DESIGN_NAMES: Record<DesignKind, string> = { "calisma-kagidi": "Çalışma kâğıdı", kart: "Kart seti", pano: "Sınıf panosu", etiket: "Sınıf etiketi" };
/** Kayıtlı bir tasarımın sayfaları; ekran, küçük görsel ve PDF aynı yolu kullanır. */
export const designScene = (kind: DesignKind, data: unknown, title: string): Scene => kind === "kart" ? buildSheet({ g: "kart", ...(data as CardsData) }, title) : kind === "etiket" ? buildSheet({ g: "etiket", ...(data as LabelsData) }, title) : (data as { scene: Scene }).scene;
