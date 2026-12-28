import { DOCUMENTS } from "../documents.ts";
import type { Alan, DosyaKodu, Evrak, EvrakVeri } from "./tipler.ts";
import { DOSYALAR } from "./tipler.ts";
import { CUMLELER, ORNEKLER } from "./cumleler.ts";
import { OGRETMEN } from "./ogretmen.ts";
import { COCUKLAR } from "./cocuk.ts";
import { ETKINLIK, PLAN, REHBER } from "./diger.ts";

/** Sitede sunulan bütün evraklar */
export const EVRAKLAR: Evrak[] = [...OGRETMEN, ...COCUKLAR, ...PLAN, ...ETKINLIK, ...REHBER].map((e) => ({ ...e, ornekler: ORNEKLER[e.slug], alanlar: e.alanlar.map((a) => (a.tip === "uzun" && !a.oneri && CUMLELER[`${e.slug}.${a.k}`] ? { ...a, oneri: CUMLELER[`${e.slug}.${a.k}`] } : a)) }));
const ISARET = /^(Henüz|Gelişiyor|Görülüyor|Evet|Kısmen|Hayır|Uygun|Pzt|Sal|Çar|Per|Cum|Temin edildi)$/;
/** Daha önce kaydedilmiş evraklar açılmaya ve basılmaya devam etsin diye eski şablonlar da aynı yapıya çevrilir. */
const ESKI: Evrak[] = DOCUMENTS.filter((d) => !EVRAKLAR.some((e) => e.slug === d.slug)).map((d) => ({ slug: d.slug, ad: d.ad, ozet: d.ozet, dosya: "ogretmen", aylar: [], zaman: "", kim: "", eski: true, alanlar: d.alanlar.map((a): Alan => (a.tip === "tablo" ? { tip: "tablo", k: a.k, ad: a.ad, sutun: a.sutun!.map((s, i) => ({ ad: s, en: i === 0 ? 2 : ISARET.test(s) ? 0.8 : 1, ...(ISARET.test(s) ? { tip: "isaret" as const } : {}) })), satir: 0 } : { tip: a.tip, k: a.k, ad: a.ad, ipucu: a.ipucu })) }));
const HEPSI = new Map([...ESKI, ...EVRAKLAR].map((e) => [e.slug, e]));
export const evrakBul = (slug: string | undefined): Evrak | undefined => HEPSI.get(slug ?? "");
/** Listede tek kart: aynı takımdaki dönemler birlikte */
export type Kart = { ad: string; evraklar: Evrak[] };
export function kartlar(l: Evrak[]): Kart[] { const m = new Map<string, Kart>(); for (const e of l) { const k = e.takim ?? e.slug, v = m.get(k); if (v) v.evraklar.push(e); else m.set(k, { ad: e.takim ?? e.ad, evraklar: [e] }); } return [...m.values()]; }
export const dosyaKartlari = (d: DosyaKodu) => kartlar(EVRAKLAR.filter((e) => e.dosya === d));
/** İçinde bulunulan ayda gereken evraklar; ayın son on gününde gelecek ay da görünür. Yılın on ayında da süren çizelgeler sona kalır. */
export function siradakiler(bugun: string): { ay: number; evraklar: Evrak[] } {
  const a = Number(bugun.slice(5, 7)), g = Number(bugun.slice(8)), ay = g > 20 ? (a % 12) + 1 : a, l = EVRAKLAR.filter((e) => e.aylar.includes(ay));
  return { ay, evraklar: l.sort((x, y) => x.aylar.length - y.aylar.length) };
}
/** Önceki sürümde ayrı tutulan alanları yenisine taşır; hiçbir metin silinmez. */
export function yukselt(e: Evrak, v: EvrakVeri): EvrakVeri { return v._okul === undefined && !e.eski && typeof v.sinif === "string" && !v._sinif ? { ...v, _sinif: v.sinif } : v; }
/** Aile kâğıtta doldurur; öğretmenin yazacağı metin yoktur, kaydetmeden yazdırılabilir. */
export const elleDolan = (e: Evrak) => !!e.aile && !e.alanlar.some((a) => a.tip === "uzun");
export const DOSYA_KODLARI = Object.keys(DOSYALAR) as DosyaKodu[];
export * from "./tipler.ts";
