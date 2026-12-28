import type { Evrak } from "@/content/evrak/tipler";
import { seoBaslik, tamamla } from "./seo";
const KUCUK = new Set(["ve", "ile", "hafta)"]);
/** "2. dönem zümre toplantı tutanağı" → "2. Dönem Zümre Toplantı Tutanağı" */
export const buyukBas = (s: string) => s.split(" ").map((w) => (KUCUK.has(w) ? w : w[0].toLocaleUpperCase("tr") + w.slice(1))).join(" ");
export const evrakBasligi = (e: Evrak) => { const ad = buyukBas(e.ad.replace(/ \(36 hafta\)$/, "")); return /^Okul Öncesi/i.test(ad) ? ad : `Okul Öncesi ${ad}`; };
export function evrakMetni(e: Evrak, yil: string) {
  const h1 = evrakBasligi(e), kisa = h1.replace(/^Okul Öncesi /, "");
  return { h1, baslik: seoBaslik(`${h1} ${yil}`, h1, `${kisa} ${yil}`, kisa), aciklama: tamamla(e.ozet, "Ekranda doldurun, imzaya hazır PDF indirin.", `Ne zaman: ${e.zaman}.`, "Okul öncesi öğretmenleri için.") };
}
