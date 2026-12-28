import type { Alan, Sutun } from "./tipler.ts";
/** Şablonları kısa yazmak için kurucular */
export const m = (k: string, ad: string, ipucu?: string, tam?: boolean): Alan => ({ tip: "metin", k, ad, ipucu, tam });
export const t = (k = "tarih", ad = "Tarih"): Alan => ({ tip: "tarih", k, ad });
export const sa = (k: string, ad: string): Alan => ({ tip: "saat", k, ad });
export const sec = (k: string, ad: string, ...secenek: string[]): Alan => ({ tip: "secim", k, ad, secenek });
export const u = (k: string, ad: string, o: Omit<Extract<Alan, { tip: "uzun" }>, "tip" | "k" | "ad"> = {}): Alan => ({ tip: "uzun", k, ad, ...o });
export const tb = (k: string, ad: string, sutun: (string | Sutun)[], satir: number | string[][], o: Partial<Extract<Alan, { tip: "tablo" }>> = {}): Alan => ({ tip: "tablo", k, ad, sutun: sutun.map((x) => (typeof x === "string" ? { ad: x } : x)), satir, ...o });
export const li = (k: string, ad: string, satir: string[], o: { ipucu?: string; isaretli?: boolean } = {}): Alan => ({ tip: "liste", k, ad, satir, ...o });
export const h = (ad: string): Alan => ({ tip: "baslik", ad });
export const y = (metin: string, ortala?: boolean): Alan => ({ tip: "yazi", metin, ortala });
export const bol = (ad: string): Alan => ({ tip: "bolum", ad });
export const imza = (...kisi: Extract<Alan, { tip: "imza" }>["kisi"]): Alan => ({ tip: "imza", kisi });
export const COCUK: Alan = { tip: "metin", k: "cocuk", ad: "Çocuğun adı", ipucu: "Boş bırakırsanız kâğıtta elle yazarsınız. Rumuz ya da yalnızca ad da yeterlidir." };
/** İşaret sütunu */
export const x = (ad: string, en = 0.6): Sutun => ({ ad, en, tip: "isaret" });
/** Yalnızca kâğıtta doldurulan sütun: telefon, ölçüm, imza gibi bilgiler sisteme yazılmaz */
export const e = (ad: string, en = 1): Sutun => ({ ad, en, tip: "elle" });
export const c = (ad: string, en = 1): Sutun => ({ ad, en });
export const bos = (satirlar: string[], ek: number): string[][] => satirlar.map((s) => [s, ...Array<string>(ek).fill("")]);
