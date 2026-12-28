import { z } from "zod";
import { ART } from "./art.ts";
import { CERCEVELER, DESENLER } from "./sekiller.ts";
import { MASKELER, TAKVIM_STILLERI, type Cerceve, type Desen, type Scene, type TakvimIstek } from "./types.ts";
import { YAZI_ANAHTAR, type YaziTipi } from "./yazilar.ts";
import { buildSheet, LABELS, PLACES, type LabelSize } from "./sheets.ts";
const n = z.number().finite().min(-3000).max(3000), size = z.number().finite().min(0).max(3000), col = z.string().regex(/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/), sw = z.number().min(0).max(40).optional(), dash = z.number().min(0).max(60).optional();
const base = { id: z.string().min(1).max(40), grp: z.string().max(40).optional(), x: n, y: n, w: size, h: size, rot: z.number().min(-360).max(360).optional(), op: z.number().min(0.05).max(1).optional(), kilit: z.boolean().optional() };
const cerceveli = { maske: z.enum(MASKELER).optional(), doldur: z.boolean().optional(), sigsin: z.boolean().optional(), odak: z.enum(["sol", "sag", "ust", "alt"]).optional(), flip: z.boolean().optional() };
const foto = z.string().max(200).regex(/^(g\/)?[0-9a-f-]{36}\/[0-9a-z-]+\.(png|jpg)$/), olcu = z.number().int().min(1).max(10000);
export const takvimIstekSema: z.ZodType<TakvimIstek> = z.object({ sablon: z.string().max(40), yil: z.number().int().min(2020).max(2100), baslik: z.string().trim().max(80), alt: z.string().trim().max(120), fotolar: z.array(z.object({ p: foto, w: olcu, h: olcu, k: foto.optional(), kw: olcu.optional(), kh: olcu.optional(), ad: z.string().trim().max(40).optional() })).max(80), dogum: z.array(z.object({ ad: z.string().trim().min(1).max(40), g: z.number().int().min(1).max(31), ay: z.number().int().min(1).max(12) })).max(80), tatil: z.boolean(), ozel: z.boolean() });
export const CIZIM_ANAHTAR = /^[a-z0-9_-]{1,60}$/;
const shapeKind = z.enum(["dikdortgen", "daire", "ucgen", "yildiz", "kalp", "besgen", "altigen", "baklava", "sekizgen", "yildiz4", "yildiz6", "cicek", "bulut", "balon", "dusunce", "serit", "rozet", "patlama", "ok", "ciftok", "arti", "yarimdaire", "ceyrek", "damla", "hilal", "yamuk", "paralel", "etiket", "flama", "kemer", "dalga", "cizgi"]), artKey = z.string().refine((a) => a in ART);
const el = z.discriminatedUnion("t", [
  z.object({ ...base, t: z.literal("text"), text: z.string().max(3000), size: z.number().min(4).max(300), color: col.optional(), bold: z.boolean().optional(), align: z.enum(["left", "center", "right"]).optional(), font: z.enum(YAZI_ANAHTAR as [YaziTipi]).optional(), kontur: col.optional(), golge: col.optional(), nokta: z.boolean().optional(), kavis: z.number().min(-100).max(100).optional(), ara: z.number().min(-10).max(60).optional() }),
  z.object({ ...base, t: z.literal("art"), art: z.string().refine((a) => a in ART), mode: z.enum(["renkli", "boyama", "golge"]).optional(), tint: col.optional(), flip: z.boolean().optional(), kes: z.number().int().min(0).max(3).optional() }),
  z.object({ ...base, t: z.literal("shape"), shape: shapeKind, fill: col.optional(), stroke: col.optional(), sw, dash, r: z.number().min(0).max(300).optional() }),
  z.object({ ...base, t: z.literal("path"), d: z.string().max(12000).regex(/^[MLHVCQAZ0-9., -]+$/), vw: z.number().positive().max(3000), vh: z.number().positive().max(3000), fill: col.optional(), stroke: col.optional(), sw, dash }),
  z.object({ ...base, ...cerceveli, t: z.literal("cizim"), key: z.string().regex(CIZIM_ANAHTAR), mode: z.enum(["cizgi", "golge"]).optional(), renk: col.optional() }),
  z.object({ ...base, ...cerceveli, t: z.literal("image"), path: foto }),
  z.object({ ...base, t: z.literal("takvim"), yil: z.number().int().min(2020).max(2100), ay: z.number().int().min(1).max(12), stil: z.enum(TAKVIM_STILLERI), vurgu: col, koyu: col, dolgu: col, panel: col.optional(), ad: z.boolean().optional(), font: z.enum(YAZI_ANAHTAR as [YaziTipi]).optional(), tatil: z.boolean().optional(), ozel: z.boolean().optional(), notlar: z.array(z.object({ g: z.number().int().min(1).max(31), ad: z.string().max(60) })).max(80).optional() }),
]);
export const sceneSchema: z.ZodType<Scene> = z.object({ w: z.number().min(200).max(1200), h: z.number().min(200).max(1200), bicim: z.string().max(40).optional(), takvim: takvimIstekSema.optional(), pages: z.array(z.object({ bg: col.optional(), desen: z.object({ k: z.enum(DESENLER.map((x) => x[0]) as [Desen]), c: col, b: z.number().min(0.4).max(2.5).optional() }).optional(), cerceve: z.object({ k: z.enum(CERCEVELER.map((x) => x[0]) as [Cerceve]), c: col }).optional(), els: z.array(el).max(400) })).min(1).max(20) });
export const cardsSchema = z.object({ per: z.union([z.literal(2), z.literal(4), z.literal(6), z.literal(9)]), mode: z.enum(["renkli", "boyama", "golge"]), cards: z.array(z.object({ art: z.string().refine((a) => a in ART).optional(), ad: z.string().max(60), alt: z.string().max(100).optional(), tint: col.optional(), sayi: z.number().int().min(0).max(20).optional(), sekil: shapeKind.optional(), yer: z.enum(Object.keys(PLACES) as [keyof typeof PLACES]).optional(), olcek: z.number().min(0.2).max(1).optional(), adet: z.number().int().min(1).max(16).optional() })).min(1).max(40) });
export type CardsData = z.infer<typeof cardsSchema>;
export const labelsSchema = z.object({ boy: z.enum(Object.keys(LABELS) as [LabelSize]), cizgi: z.string().max(30).optional(), items: z.array(z.object({ ad: z.string().max(60), alt: z.string().max(80).optional(), art: artKey.optional(), tint: col.optional() })).min(1).max(60) });
export type LabelsData = z.infer<typeof labelsSchema>;
export const designSchemas = { etiket: labelsSchema, "calisma-kagidi": z.object({ scene: sceneSchema }), pano: z.object({ scene: sceneSchema }), serbest: z.object({ scene: sceneSchema }), kart: cardsSchema };
export type DesignKind = keyof typeof designSchemas;
export const DESIGN_NAMES: Record<DesignKind, string> = { "calisma-kagidi": "Çalışma kâğıdı", kart: "Kart seti", pano: "Sınıf panosu", etiket: "Sınıf etiketi", serbest: "Serbest tasarım" };
/** Kayıtlı bir tasarımın sayfaları; ekran, küçük görsel ve PDF aynı yolu kullanır. */
export const designScene = (kind: DesignKind, data: unknown, title: string): Scene => kind === "kart" ? buildSheet({ g: "kart", ...(data as CardsData) }, title) : kind === "etiket" ? buildSheet({ g: "etiket", ...(data as LabelsData) }, title) : (data as { scene: Scene }).scene;
