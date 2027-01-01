import { kurTakvim } from "../scene/takvim-sablon.ts";

/** Tanıtım sayfalarındaki örnek tasarımlar: public/tasarim (scripts/tasarim-onizleme.mjs yazar). Satır içi çizim sayfayı çok büyüttüğü için resimdirler. */
export const tasarimOrnegi = (ad: string) => `/tasarim/${ad}.webp`;
/** [şablon, örnekte görünen ay]: dik, yatay ve tek sayfalık takvimler */
export const TAKVIM_DIK: [string, number][] = [["mevsim", 4], ["kahraman", 5], ["uzay", 1], ["deniz", 7], ["ani", 10], ["gokkusagi", 6], ["orman", 11], ["boyama", 9]];
export const TAKVIM_YATAY: [string, number][] = [["masal", 3], ["album", 6], ["plan", 9]], TAKVIM_TEK: [string, number][] = [["poster", 0], ["oniki", 0], ["cizimli", 0]];
export const TAKVIM_ORNEK = [...TAKVIM_DIK, ...TAKVIM_YATAY, ...TAKVIM_TEK];
export const TAKVIM_TANITIM: [string, number][] = [["mevsim", 4], ["kahraman", 5], ["ani", 10], ["deniz", 7]];
/** Fotoğraf yokken yerini çizimler tutar. */
export const takvimOrnegi = (sablon: string, sayfa: number, acik?: (k: string) => boolean) => kurTakvim({ sablon, yil: 2027, baslik: "Sınıfımız", alt: "", fotolar: [], dogum: [], tatil: true, ozel: false }, { acik }, sayfa);
