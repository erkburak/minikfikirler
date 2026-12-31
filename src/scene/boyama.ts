import type { El, PathEl, Scene, ShapeEl, TextEl } from "./types.ts";

/** Boyama sayfasının hazır çizgisi (scripts/boyama/uret.mjs üretir). Sayılar 0,1 punto; her eğri [x0, y0, dx, dy, …] sırasındadır. */
export type BoyamaCizim = {
  w: number; h: number; c: number[][];
  /** Kodlu sayfa: tür, [işaret, renk adı, renk] listesi ve [x, y, yarıçap, sıra] etiketleri */
  kod?: { t: "sekil" | "sayi" | "zar"; r: [string, string, string][]; e: [number, number, number, number][] };
  /** Kareli sayfa: satırlar; "." boş, "x" siyah, rakam renk sırası. model: rakam yerine küçük örneğe bakılır. */
  kare?: { s: string[]; r: [string, string, string][]; model?: boolean };
};
export const BOYAMA_SECENEK = ["tek", "iki", "dev"] as const;
export type BoyamaSecenek = (typeof BOYAMA_SECENEK)[number];
const INK = "#2F2E41", GRI = "#7A7788", yuv = (v: number) => Math.round(v * 100) / 100;

/** Köşeleri yumuşatılmış kapalı yollar. Delikler ters yönde döndüğü için iki doldurma kuralında da doğru görünür. */
export function cizgiYolu(c: number[][], yum = 2.5): string {
  return c.map((q) => {
    const p: [number, number][] = []; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) p.push([(x += q[i]) / 10, (y += q[i + 1]) / 10]);
    return p.map((b, i) => { const uc = (z: [number, number]) => { const u = Math.min(0.5, yum / (Math.hypot(z[0] - b[0], z[1] - b[1]) || 1)); return `${yuv(b[0] + (z[0] - b[0]) * u)} ${yuv(b[1] + (z[1] - b[1]) * u)}`; }; return `${i ? "L" : "M"}${uc(p[(i + p.length - 1) % p.length])}Q${yuv(b[0])} ${yuv(b[1])} ${uc(p[(i + 1) % p.length])}`; }).join("") + "Z";
  }).join("");
}
const ZAR: Record<number, [number, number][]> = { 1: [[0, 0]], 2: [[-1, 0], [1, 0]], 3: [[-1, 0.8], [1, 0.8], [0, -0.9]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]] };
const SEKIL: Record<string, ShapeEl["shape"]> = { ucgen: "ucgen", daire: "daire", kare: "dikdortgen", yildiz: "yildiz" };

/** Tek sayfanın öğeleri: çizim, etiketler, renk anahtarı ve ad satırı */
function ogeler(c: BoyamaCizim, sb: boolean): { w: number; h: number; els: El[] } {
  const yatay = c.w > c.h, W = yatay ? 842 : 595, H = yatay ? 595 : 842; let no = 0; const id = () => `b${++no}`, els: El[] = [], anahtar = c.kod?.r ?? (c.kare?.model ? undefined : c.kare?.r);
  const yazi = (x: number, y: number, w: number, text: string, size: number, o: Partial<TextEl> = {}): TextEl => ({ id: id(), t: "text", x, y, w, h: size * 1.4, text, size, color: INK, align: "center", ...o });
  const sekil = (shape: ShapeEl["shape"], x: number, y: number, w: number, h: number, o: Partial<ShapeEl>): ShapeEl => ({ id: id(), t: "shape", shape, x, y, w, h, ...o });
  const isaret = (t: string, tur: string, x: number, y: number, s: number, renk: string): El[] => {
    if (tur === "sekil") return [sekil(SEKIL[t] ?? "daire", x - s * 0.5, y - s * 0.5, s, s, { fill: renk })];
    if (tur === "zar") return (ZAR[+t] ?? []).map(([a, b]) => sekil("daire", x + a * s * 0.33 - s * 0.14, y + b * s * 0.33 - s * 0.14, s * 0.28, s * 0.28, { fill: renk }));
    return [yazi(x - s, y - s * 0.68, s * 2, t, s, { color: renk, bold: true })];
  };
  const altlik = anahtar ? 96 : 58, k = Math.min(1, (H - altlik - 6) / c.h, W / c.w), dx = (W - c.w * k) / 2, tur = c.kod?.t ?? "sayi";
  if (c.c.length) els.push({ id: id(), t: "path", x: dx, y: 0, w: c.w * k, h: c.h * k, d: cizgiYolu(c.c), vw: c.w, vh: c.h, fill: "#000000" } satisfies PathEl);
  for (const [x, y, r, i] of c.kod?.e ?? []) els.push(...isaret(c.kod!.r[i][0], tur, dx + x * k, y * k, Math.min(tur === "sayi" ? 19 : 26, Math.max(7, r * k * (tur === "sayi" ? 1.25 : 1.1))), GRI));
  if (c.kare) {
    const { s, r, model } = c.kare, en = s[0].length, ust = model ? 250 : 40, a = Math.min((W - 90) / en, (H - ust - altlik - 14) / s.length), x0 = (W - en * a) / 2, y0 = ust + (H - ust - altlik - 14 - s.length * a) / 2;
    const izgara = (X: number, Y: number, b: number, sw: number): PathEl => ({ id: id(), t: "path", x: X, y: Y, w: en * b, h: s.length * b, vw: en * b, vh: s.length * b, d: Array.from({ length: s.length + 1 }, (_, i) => `M0 ${yuv(i * b)}H${yuv(en * b)}`).join("") + Array.from({ length: en + 1 }, (_, i) => `M${yuv(i * b)} 0V${yuv(s.length * b)}`).join(""), stroke: "#55536A", sw });
    if (model) { const b = 190 / s.length, X = (W - en * b) / 2; s.forEach((q, i) => [...q].forEach((t, j) => { if (t === ".") return; els.push(sekil("dikdortgen", X + j * b, 40 + i * b, b, b, { fill: sb ? "#ffffff" : r[+t - 1][2] })); if (sb) els.push(yazi(X + j * b, 40 + i * b + b * 0.16, b, r[+t - 1][1].charAt(0).toLocaleUpperCase("tr"), b * 0.5, { bold: true })); })); els.push(izgara(X, 40, b, 0.9)); }
    s.forEach((q, i) => [...q].forEach((t, j) => { if (t === "x") els.push(sekil("dikdortgen", x0 + j * a, y0 + i * a, a, a, { fill: INK })); else if (t !== "." && !model) els.push(yazi(x0 + j * a, y0 + i * a + a * 0.24, a, t, a * 0.38, { color: GRI, bold: true })); })); els.push(izgara(x0, y0, a, 1.3));
  }
  if (anahtar) { // Renk anahtarı: kalem resmi, işareti ve rengin adı
    const g = Math.min(130, (W - 30) / anahtar.length), x0 = (W - g * anahtar.length) / 2, y = H - 86;
    anahtar.forEach(([t, ad, hex], i) => { const x = x0 + i * g + g / 2; els.push({ id: id(), t: "path", x: x - 40, y: y - 4, w: 80, h: 26, vw: 80, vh: 26, d: "M5 1H57L78 13L57 25H5Q1 25 1 21V5Q1 1 5 1ZM57 1V25M12 1V25", fill: sb ? "#ffffff" : hex, stroke: INK, sw: 1.1 }); els.push(sekil("daire", x - 17, y - 2, 22, 22, { fill: "#ffffff" }), ...isaret(t, tur, x - 6, y + 9, 14, INK), yazi(x - g / 2, y + 23, g, ad, 12, { color: INK })); });
  }
  els.push(yazi(40, H - 36, 40, "Adım:", 12, { align: "left" }), { id: id(), t: "path", x: 80, y: H - 21, w: 220, h: 1, vw: 220, vh: 1, d: "M0 0H220", stroke: GRI, sw: 0.8 }, yazi(W - 200, H - 34, 160, "minikfikirler.com", 9, { align: "right", color: GRI }));
  return { w: W, h: H, els };
}
const kucult = (e: El, k: number, dx: number, dy: number, ek: string): El => ({ ...e, id: ek + e.id, x: e.x * k + dx, y: e.y * k + dy, w: e.w * k, h: e.h * k, ...("size" in e ? { size: e.size * k } : {}), ...("sw" in e && e.sw ? { sw: e.sw * k } : {}) });
/** sb: renk anahtarı da renksiz basılır. iki: bir kâğıda iki sayfa (kâğıt tasarrufu). */
export function boyamaSahnesi(c: BoyamaCizim, o: { sb?: boolean; iki?: boolean } = {}): Scene {
  const s = ogeler(c, !!o.sb); if (!o.iki) return { w: s.w, h: s.h, pages: [{ els: s.els }] };
  // İki yatay sayfa dik kâğıda alt alta, iki dik sayfa yatay kâğıda yan yana sığar.
  const yatay = s.w > s.h, W = s.h, H = s.w, k = yatay ? W / s.w : H / s.h, [ax, ay] = yatay ? [0, (H / 2 - s.h * k) / 2] : [(W / 2 - s.w * k) / 2, 0];
  const kes: PathEl = yatay ? { id: "kes", t: "path", x: 0, y: H / 2, w: W, h: 1, vw: W, vh: 1, d: `M0 0H${W}`, stroke: "#A8A5B5", sw: 0.8, dash: 5 } : { id: "kes", t: "path", x: W / 2, y: 0, w: 1, h: H, vw: 1, vh: H, d: `M0 0V${H}`, stroke: "#A8A5B5", sw: 0.8, dash: 5 };
  return { w: W, h: H, pages: [{ els: [...s.els.map((e) => kucult(e, k, ax, ay, "s")), ...s.els.map((e) => kucult(e, k, ax + (yatay ? 0 : W / 2), ay + (yatay ? H / 2 : 0), "t")), kes] }] };
}
