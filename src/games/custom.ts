/** Öğretmenin (ve yönetimin) hazırladığı oyunların veri biçimi, denetimi ve oyun turlarına çevrilmesi. */
import { z } from "zod";
import { ART } from "@/scene/art";
import { derange, shuffle } from "@/scene/sheets";
import type { ShapeKind } from "@/scene/types";
import type { Pic, Round } from "./engine";

export const CUSTOM_KINDS = {
  hafiza: { ad: "Hafıza kartları", art: "kedi", tek: "Kart", min: 2, max: 8, ask: "Aynı iki resmi bulalım", aciklama: "Kartları seçin; oyun her birinden iki tane dağıtır." },
  secme: { ad: "Doğruyu bul", art: "elma", tek: "Seçenek", min: 2, max: 6, ask: "Hangisi?", aciklama: "Soru sorun, seçenekleri ekleyin, doğru olanları işaretleyin." },
  esleme: { ad: "Eşleştirme", art: "balik", tek: "Çift", min: 2, max: 5, ask: "Birbirine ait olanları eşleştirelim", aciklama: "Birbirine ait çiftleri hazırlayın: anne ve yavrusu, meslek ve aracı." },
  gruplama: { ad: "Gruplama", art: "araba", tek: "Nesne", min: 2, max: 12, ask: "Doğru gruba koyalım", aciklama: "İki ya da üç grup kurun, nesneleri gruplarına bağlayın." },
  siralama: { ad: "Hikâye sıralama", art: "kitap", tek: "Sahne", min: 3, max: 6, ask: "Önce ne oldu? Sırayla dokunalım", aciklama: "Sahneleri doğru sırayla ekleyin; oyun karıştırarak gösterir." },
  oruntu: { ad: "Örüntü", art: "yildiz", tek: "Tekrar eden parça", min: 2, max: 4, ask: "Sırada hangisi var?", aciklama: "Yalnızca tekrar eden bölümü kurun; oyun diziyi uzatır ve sonunu sorar." },
  sohbet: { ad: "Birlikte düşünelim", art: "mutlu", tek: "Seçenek", min: 0, max: 6, ask: "Sence ne oluyor?", aciklama: "Doğru cevabı olmayan sorular: bir resim gösterin, birlikte konuşun." },
} as const;
export type CustomKind = keyof typeof CUSTOM_KINDS;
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
const uid = () => crypto.randomUUID();
export const emptyTur = (k: CustomKind): CustomTur => ({ id: uid(), ask: CUSTOM_KINDS[k].ask, items: [], bins: k === "gruplama" ? [{ ad: "Birinci grup" }, { ad: "İkinci grup" }] : [], sor: k === "sohbet" ? ["Neden böyle düşündün?"] : [] });
export const emptyCustom = (k: CustomKind): CustomData => ({ aciklama: "", sorular: [], maarif: { surum: "", ciktilar: [], bilesenler: [] }, turlar: [emptyTur(k)] });
export const hasPic = (p?: CustomPic) => !!p && !!(p.art || p.shape || p.img || p.text?.trim());
export const picKey = (p: CustomPic) => [p.art, p.tint, p.shape, p.fill, p.img, p.text?.trim()].join("|");
export const picName = (p: CustomPic) => p.label.trim() || p.text?.trim() || (p.art ? ART[p.art].name : "Görsel");

/** Oynatılmadan önce giderilmesi gereken eksikler, öğretmenin anlayacağı dilde. */
export function problems(kind: CustomKind, d: CustomData): string[] {
  const out: string[] = [], K = CUSTOM_KINDS[kind], many = d.turlar.length > 1;
  d.turlar.forEach((t, i) => {
    const add = (m: string) => out.push(many ? `${i + 1}. tur: ${m}` : m), it = t.items, keys = it.map(picKey);
    if (!t.ask.trim()) add("Yönergeyi yazın.");
    if (it.length < K.min) add(`En az ${K.min} ${K.tek.toLocaleLowerCase("tr")} ekleyin.`);
    if (it.some((x) => !hasPic(x)) || (t.show && !hasPic(t.show))) add("Görseli seçilmemiş alan var.");
    if (["hafiza", "secme", "esleme"].includes(kind) && new Set(keys).size < keys.length) add("Aynı görsel iki kez eklenmiş.");
    if (kind === "secme" && it.length && !it.some((x) => x.ok)) add("Doğru seçeneği işaretleyin.");
    if (kind === "secme" && it.length > 1 && it.every((x) => x.ok)) add("En az bir seçenek yanlış olmalı.");
    if (kind === "esleme") { if (it.some((x) => !hasPic(x.es))) add("Her çiftin eşini seçin."); else if (new Set(it.map((x) => picKey(x.es!))).size < it.length) add("İki çiftin eşi aynı olamaz."); }
    if (kind === "gruplama") { if (t.bins.length < 2 || t.bins.some((b) => !b.ad.trim())) add("Grupların adını yazın."); t.bins.forEach((b, j) => { if (it.length && !it.some((x) => (x.bin ?? 0) === j)) add(`“${b.ad || `${j + 1}. grup`}” boş kalmış.`); }); if (it.some((x) => (x.bin ?? 0) >= t.bins.length)) add("Grubu silinmiş nesne var."); }
    if (kind === "oruntu" && it.length > 1 && new Set(keys).size < 2) add("Örüntüde en az iki farklı görsel olmalı.");
    if (kind === "sohbet" && !t.sor.some((x) => x.trim())) add("En az bir sohbet sorusu yazın.");
  });
  return out;
}
const toPic = (p: CustomPic): Pic => ({ label: picName(p), art: p.art, tint: p.tint, shape: p.shape as ShapeKind | undefined, fill: p.fill, img: p.img, text: p.text?.trim() || undefined });
export function customRounds(kind: CustomKind, d: CustomData, R: () => number = Math.random): Round[] {
  return d.turlar.map((t): Round => {
    const ask = t.ask.trim(), snd = t.snd, p = t.items.map(toPic), show = t.show ? [toPic(t.show)] : undefined;
    switch (kind) {
      case "hafiza": return { t: "hafiza", ask, snd, cards: shuffle([...t.items, ...t.items], R).map((x) => ({ p: toPic(x), k: picKey(x) })) };
      case "secme": { const o = shuffle(t.items, R); return { t: "sec", ask, say: ask, snd, show, opts: o.map(toPic), ok: o.flatMap((x, i) => (x.ok ? [i] : [])) }; }
      case "esleme": { const key = derange(p.map((_, i) => i), R); return { t: "esle", ask, snd, left: p, right: key.map((i) => toPic(t.items[i].es!)), key }; }
      case "gruplama": return { t: "grupla", ask, snd, bins: t.bins.map((b) => ({ name: b.ad })), items: shuffle(t.items, R).map((x) => ({ pic: toPic(x), bin: x.bin ?? 0 })) };
      case "siralama": return { t: "sirala", ask, snd, steps: p, order: derange(p.map((_, i) => i), R), tell: true };
      case "sohbet": return { t: "sohbet", ask, snd, show: show?.[0], opts: p, sor: t.sor.map((x) => x.trim()).filter(Boolean) };
      case "oruntu": {
        const n = p.length, len = n === 2 ? 5 : n * 2 + (n === 3 ? 1 : 0), ok = t.items[len % n], uniq = [...new Map(t.items.map((x) => [picKey(x), x])).values()], o = shuffle(uniq, R);
        return { t: "sec", ask, say: ask, snd, show: Array.from({ length: len }, (_, i) => p[i % n]), gap: len, opts: o.map(toPic), ok: [o.findIndex((x) => picKey(x) === picKey(ok))] };
      }
    }
  });
}
