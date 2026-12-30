import { ART } from "@/scene/art";
import { fold } from "./utils";

/** Kapakların site içindeki küçültülmüş adresi: telefona 300–500 KB'lık asıl dosya yerine ekranına uyan küçük bir resim iner. */
export const KAPAK_EN = [480, 720, 1080] as const;
export const kapakSrc = (path: string, en: (typeof KAPAK_EN)[number] = 720) => `/api/kapak/${path}?g=${en}`;
export const kapakSrcSet = (path: string) => KAPAK_EN.map((e) => `${kapakSrc(path, e)} ${e}w`).join(", ");

const ALAN: Record<string, string> = { Türkçe: "kitap", Matematik: "blok", Fen: "yaprak", Sosyal: "el", "Hareket ve Sağlık": "top", Sanat: "boya", Müzik: "davul" };
const NESNE = Object.entries(ART).filter(([, a]) => !["ozel", "oyun", "duygu"].includes(a.group)).map(([k, a]) => {
  // Kısa adlar yalnız başına, uzunlar ekleriyle aranır (kitap → kitabım, çiçek → çiçeğin). "Masal" masa, "bulur" bulut sayılmaz.
  const ad = fold(a.name), son = ({ p: "[pb]", t: "[td]", k: "[kg]" } as Record<string, string>)[ad.at(-1)!]; return [k, new RegExp(` ${ad.length <= 3 ? `${ad} ` : ad === "masa" ? "masa(?!l(?!ar))" : son ? ad.slice(0, -1) + son : ad}`)] as const;
});
const gecen = (metin: string) => { const m = ` ${fold(metin).replace(/[^a-z0-9]+/g, " ")} `; return NESNE.map(([k, re]) => [k, m.search(re)] as const).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1])[0]?.[0]; };
/** Kapağı henüz çizilmemiş ya da indirilemeyen etkinlikte gösterilecek çizim: adında, etiketlerinde ya da özetinde geçen ilk nesne, yoksa alanının simgesi. */
export const kapakCizimi = (c: { title: string; summary?: string; tags?: string[]; skill_area?: string | null; cover?: { art?: string } }) => c.cover?.art ?? gecen(c.title) ?? gecen((c.tags ?? []).join(" ")) ?? gecen(c.summary ?? "") ?? ALAN[c.skill_area ?? ""] ?? "kitap";
