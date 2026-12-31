/** Masallar: sayfa sayfa metin, sahne resmi, sorular ve sözcükler. Metinler veritabanındadır (seed-masal.ts); Premium masalın metni yetkisi olmayana gönderilmez. */
export const MASAL_TURU = "masal";
/** Sahnedeki bir çizim. x: orta noktası, y: ayaklarının bastığı yer, b: boyu; sahne 160×90 birimdir. t: ters yöne bakar, d: derece olarak döner. */
export type Kisi = { a: string; x: number; y: number; b: number; t?: 1; d?: number };
export const SAHNE_EN = 160, SAHNE_BOY = 90;
export type MasalSayfa = { /** *Yıldızlar* arasındaki sözleri çocuklar birlikte söyler. */ metin: string; zemin: string; resim: Kisi[]; /** İkinci okumada bu sayfada durulup sorulur. */ soru?: string };
export const FONLAR = { orman: "Orman: kuş sesleri", gece: "Gece: cırcır böcekleri", yagmur: "Yağmur", ruzgar: "Rüzgâr", deniz: "Deniz", kutu: "Müzik kutusu" } as const;
export type Fon = keyof typeof FONLAR;
export type Sozcuk = { s: string; /** Metinde bununla başlayan sözcükler işaretlenir. */ kok: string; a: string };
export type Masal = { tur: "ozgun" | "halk"; /** Halk anlatısının adı ve geldiği yer */ kaynak?: string; sayfalar: MasalSayfa[]; sozcukler: Sozcuk[]; /** Masaldan önce: kapağa bakıp tahmin */ once: string[]; sonra: string[]; /** Alkışla hecelenecek sözcükler: "Po-fu-duk" */ hece: string[]; fon: Fon; /** Kısık arka plan sesinin üretim tarifi (İngilizce, sözsüz) */ fonTarif: string };
/** Herkese açık kapak bilgisi: contents.cover.masal */
export type MasalKapak = { z: string; k: Kisi[] };

export const TUR_ADI = { ozgun: "Özgün masal", halk: "Halk anlatısından" } as const;
export const masalKapagi = (slug: string, boy: "" | "-k" = "") => `/masal/${slug}${boy}.webp`;
/** Okunacak düz metin: birlikte söylenen yerlerin işaretleri çıkar. */
export const duzMetin = (s: string) => s.replace(/\*/g, "").replace(/\s*\n\s*/g, " ").trim();
/** Sayfayı cümlelere böler; cihaz sesi cümle cümle okur, okunan cümle ekranda belirginleşir. Birlikte söylenen söz tek parça kalır. */
export function cumleler(metin: string): { m: string; koro: boolean; satir: number }[] {
  return metin.split("\n").flatMap((sat, satir) => sat.split(/(\*[^*]+\*)/).flatMap((p): { m: string; koro: boolean; satir: number }[] => { const t = p.trim(); if (!t) return []; if (t.startsWith("*")) return [{ m: t.slice(1, -1), koro: true, satir }];
    return (t.match(/[^.!?…:]+(?:[.!?…:]+["'’”]*|$)/g) ?? [t]).map((x) => x.trim()).filter(Boolean).reduce<string[]>((l, x) => { if (l.length && (l[l.length - 1].length < 14 || !/\p{L}/u.test(x))) l[l.length - 1] += ` ${x}`; else l.push(x); return l; }, []).map((m) => ({ m, koro: false, satir })); }));
}
export const kelimeSayisi = (m: Pick<Masal, "sayfalar">) => m.sayfalar.reduce((t, s) => t + duzMetin(s.metin).split(/\s+/).length, 0);
/** Üretimde faturalanan harf sayısı */
export const harfSayisi = (m: Pick<Masal, "sayfalar">) => m.sayfalar.reduce((t, s) => t + duzMetin(s.metin).length, 0);
/** Arka plan kayıtlarının süresi ve ElevenLabs paketinden düşen yaklaşık harf: doğa sesinin saniyesi 40, müziğin dakikası 900 harf. */
export const FON_SANIYE = 15, FON_HARF = FON_SANIYE * 40, MUZIK_HARF = 900;
/** Yavaş ve duraklı okumayla yaklaşık süre, dakika */
export const okumaDakikasi = (m: Pick<Masal, "sayfalar">) => Math.max(2, Math.round(kelimeSayisi(m) / 95 + m.sayfalar.length * 0.08));
/** Aynı masal üç kez, her seferinde başka bir amaçla okunur (MEB Okul Öncesi Türkçe Alanı Öğretmen Kılavuz Kitabı, etkileşimli okuma). */
export const OKUMALAR = [
  { k: "dinle", ad: "1. Dinleyelim", not: "Masal baştan sona okunur. Çocuklar nakarata katılır, yeni sözcüklerle tanışır." },
  { k: "konus", ad: "2. Konuşalım", not: "Masal birkaç yerde durur ve bir soru çıkar. Cevabı beklerken acele etmeyin." },
  { k: "anlat", ad: "3. Siz anlatın", not: "Yazı ve ses gizlenir, yalnızca resimler kalır. Masalı bu kez çocuklar anlatır." },
] as const;
export type Okuma = (typeof OKUMALAR)[number]["k"];
