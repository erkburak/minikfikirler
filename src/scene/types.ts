import type { ArtMode } from "./art.ts";
import type { YaziTipi } from "./yazilar.ts";

/** Tüm ölçüler punto (1/72 inç). A4 = 595 × 842. */
type Base = { id: string; grp?: string; x: number; y: number; w: number; h: number; rot?: number; /** Saydamlık: 1 tam görünür */ op?: number; /** Yanlışlıkla taşınmasın diye kilitlenmiş öğe */ kilit?: boolean };
export type TextEl = Base & { t: "text"; text: string; size: number; color?: string; bold?: boolean; align?: "left" | "center" | "right"; font?: YaziTipi; /** Harflerin çevresindeki renk */ kontur?: string; /** Harflerin arkasındaki kaydırılmış renk */ golge?: string; /** Üzerinden geçilecek noktalı harf */ nokta?: boolean; /** Yay: -100 (çukur) … 100 (kemer) */ kavis?: number; /** Harf aralığı, punto yüzdesi */ ara?: number };
export type ArtEl = Base & { t: "art"; art: string; mode?: ArtMode; tint?: string; flip?: boolean; /** Resmin yalnızca bir çeyreği (0–3), kutuyu dolduracak büyüklükte */ kes?: number };
export type ShapeKind = "dikdortgen" | "daire" | "ucgen" | "yildiz" | "kalp" | "besgen" | "altigen" | "baklava" | "sekizgen" | "yildiz4" | "yildiz6" | "cicek" | "bulut" | "balon" | "dusunce" | "serit" | "rozet" | "patlama" | "ok" | "ciftok" | "arti" | "yarimdaire" | "ceyrek" | "damla" | "hilal" | "yamuk" | "paralel" | "etiket" | "flama" | "kemer" | "dalga" | "cizgi";
export type ShapeEl = Base & { t: "shape"; shape: ShapeKind; fill?: string; stroke?: string; sw?: number; dash?: number; r?: number };
/** Serbest yol: d, w×h kutusunun kendi koordinatlarındadır (vw×vh). */
export type PathEl = Base & { t: "path"; d: string; vw: number; vh: number; fill?: string; stroke?: string; sw?: number; dash?: number };
export const MASKELER = ["yuvarlak", "daire", "kalp", "yildiz", "bulut", "cicek", "altigen", "kemer", "dalga", "rozet"] as const;
/** doldur: kutuyu boşluksuz kaplar, taşan kısım kırpılır; odak: kırparken korunacak yan. */
type Cerceveli = { maske?: (typeof MASKELER)[number]; doldur?: boolean; /** Maskenin içinde kırpılmadan, tamamı görünerek durur (arka planı silinmiş fotoğraf). */ sigsin?: boolean; odak?: "sol" | "sag" | "ust" | "alt"; flip?: boolean };
export type ImageEl = Base & Cerceveli & { t: "image"; path: string };
/** Sitenin resimli çizimi. Yayında çizim yoksa elle çizilmiş vektör hâli basılır. */
export type CizimEl = Base & Cerceveli & { t: "cizim"; key: string; mode?: "cizgi" | "golge"; renk?: string };
export const TAKVIM_STILLERI = ["sade", "kutu", "yuvarlak", "renkli", "cizgili", "mini"] as const;
/** Bir ayın takvimi. Tek parça durur; günler ve işaretler ölçüsüne göre her seferinde yeniden dizilir. */
export type TakvimEl = Base & { t: "takvim"; yil: number; ay: number; stil: (typeof TAKVIM_STILLERI)[number]; vurgu: string; koyu: string; dolgu: string; /** Arkasındaki yuvarlak köşeli zemin */ panel?: string; /** Ay adı üstte yazsın */ ad?: boolean; font?: YaziTipi; tatil?: boolean; ozel?: boolean; /** Öğretmenin eklediği günler (doğum günü gibi) */ notlar?: { g: number; ad: string }[] };
export type El = TextEl | ArtEl | ShapeEl | PathEl | ImageEl | CizimEl | TakvimEl;
export type Desen = "puan" | "iripuan" | "cizgili" | "capraz" | "kareli" | "yildiz" | "kalp" | "cicek" | "konfeti" | "dalga" | "zikzak" | "bulut" | "tepe" | "isin" | "defter" | "kareli-defter";
export type Cerceve = "duz" | "cift" | "kesik" | "kalin" | "dalgali" | "fisto" | "boncuk" | "renkli" | "flama" | "kose" | "yildiz";
export type Page = { bg?: string; desen?: { k: Desen; c: string; b?: number }; cerceve?: { k: Cerceve; c: string }; els: El[] };
/** Takvim tasarımının kurulduğu bilgiler; şablon sonradan aynı fotoğraflarla değiştirilebilsin diye saklanır. */
export type TakvimFoto = { p: string; w: number; h: number; /** Arka planı silinmiş hâli */ k?: string; kw?: number; kh?: number; ad?: string };
export type TakvimIstek = { sablon: string; yil: number; baslik: string; alt: string; fotolar: TakvimFoto[]; dogum: { ad: string; g: number; ay: number }[]; tatil: boolean; ozel: boolean };
/** Çikolatanın ölçüsü, milimetre */
export type Olcu = { en: number; boy: number; kal: number };
/** Çikolata kılıfının kurulduğu bilgiler; şablon ve ölçü sonradan aynı yazılarla değiştirilebilsin diye saklanır. */
export type KilifIstek = { sablon: string; on: string; arka: string; imza: string; adlar: string[]; olcu: Olcu };
export type Scene = { w: number; h: number; /** Tasarımın biçim adı: Davetiye, Afiş... */ bicim?: string; takvim?: TakvimIstek; kilif?: KilifIstek; pages: Page[] };
/** Sayfayı kaplayan arka plan resmi bu kimlikle, her zaman ilk sırada durur. */
export const ZEMIN = "zemin";

export const SIZES = { A4: [595, 842], A5: [420, 595], A3: [842, 1191] } as const;
export const isA4 = (s: { w: number; h: number }) => Math.min(s.w, s.h) === SIZES.A4[0] && Math.max(s.w, s.h) === SIZES.A4[1];
