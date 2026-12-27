import type { ArtMode } from "./art.ts";

/** Tüm ölçüler punto (1/72 inç). A4 = 595 × 842. */
type Base = { id: string; grp?: string; x: number; y: number; w: number; h: number; rot?: number };
export type TextEl = Base & { t: "text"; text: string; size: number; color?: string; bold?: boolean; align?: "left" | "center" | "right" };
export type ArtEl = Base & { t: "art"; art: string; mode?: ArtMode; tint?: string; flip?: boolean; /** Resmin yalnızca bir çeyreği (0–3), kutuyu dolduracak büyüklükte */ kes?: number };
export type ShapeKind = "dikdortgen" | "daire" | "ucgen" | "yildiz" | "kalp" | "besgen" | "altigen" | "baklava";
export type ShapeEl = Base & { t: "shape"; shape: ShapeKind; fill?: string; stroke?: string; sw?: number; dash?: number; r?: number };
/** Serbest yol: d, w×h kutusunun kendi koordinatlarındadır (vw×vh). */
export type PathEl = Base & { t: "path"; d: string; vw: number; vh: number; fill?: string; stroke?: string; sw?: number; dash?: number };
export type ImageEl = Base & { t: "image"; path: string };
export type El = TextEl | ArtEl | ShapeEl | PathEl | ImageEl;
export type Page = { bg?: string; els: El[] };
export type Scene = { w: number; h: number; pages: Page[] };

export const SIZES = { A4: [595, 842], A5: [420, 595] } as const;
export const isA4 = (s: { w: number; h: number }) => Math.min(s.w, s.h) === SIZES.A4[0] && Math.max(s.w, s.h) === SIZES.A4[1];
