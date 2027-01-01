/** Öğretmenin ve yönetimin hazırladığı oyunların denetimi. Zod yalnızca burada yüklenir; oynatan ekranlar custom.ts ile yetinir. */
import { z } from "zod";
import { ART } from "@/scene/art";
import { CUSTOM_KINDS, type CustomKind } from "./custom";

const U = "[0-9a-f-]{36}", path = (ext: string) => z.string().max(140).regex(new RegExp(`^(yayin/)?${U}/${U}\\.(${ext})$`));
const picShape = { art: z.string().refine((a) => a in ART).optional(), tint: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), shape: z.enum(["dikdortgen", "daire", "ucgen", "yildiz", "kalp", "besgen", "altigen", "baklava"]).optional(), fill: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), img: path("png|jpg").optional(), text: z.string().max(12).optional(), label: z.string().max(60).default("") };
const pic = z.object(picShape), item = z.object({ ...picShape, id: z.string().max(40), ok: z.boolean().optional(), bin: z.number().int().min(0).max(2).optional(), es: pic.optional() });
const tur = z.object({ id: z.string().max(40), ask: z.string().max(160).default(""), snd: path("mp3|wav|ogg|m4a").optional(), show: pic.optional(), items: z.array(item).max(12).default([]), bins: z.array(z.object({ ad: z.string().max(30) })).max(3).default([]), sor: z.array(z.string().max(200)).max(4).default([]) });
export const customSchema = z.object({ aciklama: z.string().max(600).default(""), sorular: z.array(z.string().max(200)).max(6).default([]), maarif: z.object({ surum: z.union([z.uuid(), z.literal("")]), ciktilar: z.array(z.uuid()).max(30), bilesenler: z.array(z.uuid()).max(300) }).default({ surum: "", ciktilar: [], bilesenler: [] }), turlar: z.array(tur).min(1).max(12) });
/** Kataloğa eklenen oyunda tür de verinin içinde durur. */
export const catalogSchema = customSchema.extend({ tur: z.enum(Object.keys(CUSTOM_KINDS) as [CustomKind]) });
export type CustomData = z.infer<typeof customSchema>;
export type CustomTur = CustomData["turlar"][number];
export type CustomPic = z.infer<typeof pic>;
export type CustomItem = CustomTur["items"][number];
