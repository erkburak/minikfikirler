import { ART } from "@/scene/art";
import { fold } from "./utils";

/** Kapakların site içindeki küçültülmüş adresi: telefona 300–500 KB'lık asıl dosya yerine ekranına uyan küçük bir resim iner. */
export const KAPAK_EN = [480, 720, 1080] as const;
export const kapakSrc = (path: string, en: (typeof KAPAK_EN)[number] = 720) => `/api/kapak/${path}?g=${en}`;
export const kapakSrcSet = (path: string) => KAPAK_EN.map((e) => `${kapakSrc(path, e)} ${e}w`).join(", ");

const ALAN: Record<string, string> = { Türkçe: "kitap", Matematik: "blok", Fen: "yaprak", Sosyal: "el", "Hareket ve Sağlık": "top", Sanat: "boya", Müzik: "davul" };
const NESNE = Object.entries(ART).filter(([, a]) => !["ozel", "oyun", "duygu"].includes(a.group)).map(([k, a]) => { const ad = fold(a.name); return [k, ad.length > 3 && /[pctkg]$/.test(ad) ? ad.slice(0, -1) : ad] as const; }).sort((a, b) => b[1].length - a[1].length);
const gecen = (metin: string) => { const m = ` ${fold(metin).replace(/[^a-z0-9]+/g, " ")}`; return NESNE.filter(([, ad]) => (ad.length > 3 ? m.includes(` ${ad}`) : m.includes(` ${ad} `))).sort((a, b) => m.indexOf(` ${a[1]}`) - m.indexOf(` ${b[1]}`))[0]?.[0]; };
/** Kapağı henüz çizilmemiş ya da indirilemeyen etkinlikte gösterilecek çizim: adında, etiketlerinde ya da özetinde geçen ilk nesne, yoksa alanının simgesi. */
export const kapakCizimi = (c: { title: string; summary?: string; tags?: string[]; skill_area?: string | null; cover?: { art?: string } }) => c.cover?.art ?? gecen(c.title) ?? gecen((c.tags ?? []).join(" ")) ?? gecen(c.summary ?? "") ?? ALAN[c.skill_area ?? ""] ?? "kitap";
