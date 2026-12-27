import { z } from "zod";
import { ART } from "@/scene/art";
const s = (n: number) => z.string().max(n).default("");
export const storySchema = z.object({ konu: s(200), yas: s(10), karakterler: s(300), uzunluk: z.enum(["kisa", "orta", "uzun"]).default("orta"), deger: s(100), son: z.enum(["mutlu", "ogretici", "acik", "komik"]).default("mutlu"), sayfalar: z.array(z.object({ metin: z.string().max(2500), art: z.string().refine((a) => a in ART).default("kitap") })).min(1).max(20).default([{ metin: "", art: "kitap" }]) });
export type StoryData = z.infer<typeof storySchema>;
export const LENGTHS = { kisa: "Kısa (4 sayfa)", orta: "Orta (6 sayfa)", uzun: "Uzun (8 sayfa)" }, ENDINGS = { mutlu: "Mutlu son", ogretici: "Düşündüren son", acik: "Açık uçlu son", komik: "Eğlenceli son" };
export const PAGES = { kisa: 4, orta: 6, uzun: 8 };
