import { atolyeSahnesi, atolyeVar, surumOku, type Surum } from "./atolye.ts";
import { ART, SAYFA_DISI, artsIn, type ArtMode } from "./art.ts";
import { ZEMIN, type El, type Page, type Scene, type ShapeKind } from "./types.ts";
import { textWidth, wrap } from "./draw.ts";
import type { Pic, Round } from "../games/engine.ts";

export type SheetSpec = { title?: string; note?: string; seed?: number } & (
  | { g: "boyama"; arts: string[] }
  | { g: "golge" | "eslestirme"; arts: string[] }
  | { g: "sayma"; arts: string[]; max?: number }
  | { g: "labirent"; size?: number; from: string; to: string }
  | { g: "oruntu"; rows: string[][] }
  | { g: "cizgi"; arts: string[]; lines?: ("duz" | "dalga" | "zikzak" | "kemer")[] }
  | { g: "sayi"; nums: number[]; art: string }
  | { g: "sekil"; shapes: ShapeKind[] }
  | { g: "kesyapistir"; bins: { ad: string; arts: string[] }[] }
  | { g: "siralama"; art: string; adet?: number }
  | { g: "siniflandir"; hedef: string; dogru: string[]; diger: string[] }
  | { g: "farkli"; rows: [string, string][] }
  | { g: "ayni"; arts: string[] }
  | { g: "kart"; cards: CardItem[]; per?: 2 | 4 | 6 | 9; mode?: ArtMode }
  | { g: "pano"; items: { art?: string; ad: string; tint?: string; cizgi?: number }[]; color?: string; cols?: number; yatay?: boolean; parca?: { art?: string; ad: string; tint?: string }[] }
  | { g: "form"; kutu: string; satirlar: { art: string; ad: string }[]; color?: string }
  | { g: "etiket"; boy: LabelSize; items: LabelItem[]; cizgi?: string }
  | { g: "parca"; art: string; n?: 2 | 4 | 6 | 9 }
  | { g: "yarim"; arts: string[] }
  | { g: "kesme"; arts: string[]; lines?: ("duz" | "zikzak" | "dalga" | "basamak")[] }
  | { g: "turlar"; turlar: Round[] }
  | { g: "gozlem"; bakalim: string[] }
  | { g: "atolye"; set: string; surum?: Surum }
  | { g: "sahne"; scene: Scene }
);
export const PLACES = { icinde: "İçinde", disinda: "Dışında", ustunde: "Üstünde", altinda: "Altında", yaninda: "Yanında", onunde: "Önünde", arkasinda: "Arkasında", arasinda: "Arasında" } as const;
/** sekil: geometrik şekil, yer: kutu-top konumu, olcek: çizimin boyu, adet: aynı çizimden kaç tane. */
export type CardItem = { art?: string; ad: string; alt?: string; tint?: string; sayi?: number; sekil?: ShapeKind; yer?: keyof typeof PLACES; olcek?: number; adet?: number };
export type LabelItem = { ad: string; alt?: string; art?: string; tint?: string };
/** Etiket boyları: sayfadaki sütun ve satır sayısı, en büyük yazı boyu. */
export const LABELS = {
  dolap: { ad: "Dolap isimliği", c: 2, r: 5, fs: 26 }, masa: { ad: "Masa isimliği (katlanır)", c: 1, r: 3, fs: 44 }, kitaplik: { ad: "Kitaplık etiketi", c: 2, r: 8, fs: 20 },
  merkez: { ad: "Öğrenme merkezi tabelası", c: 1, r: 2, fs: 46 }, kutu: { ad: "Oyuncak kutusu etiketi", c: 2, r: 3, fs: 26 }, gorev: { ad: "Görev kartı", c: 2, r: 3, fs: 24 },
} as const;
export type LabelSize = keyof typeof LABELS;

export function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle<T>(a: readonly T[], r: () => number): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
/** Sırayı mutlaka değiştirir; eşleştirme satırları karşı karşıya düşmesin. */
export function derange<T>(a: T[], r: () => number): T[] {
  for (let i = 0; i < 40; i++) { const s = shuffle(a, r); if (s.every((v, k) => v !== a[k])) return s; }
  return [...a.slice(1), a[0]];
}

const INK = "#2F2E41", SOFT = "#B9B4C2";
// Rakam yazma yolları, 100×140 kutuda tek çizgi.
export const DIGITS: Record<number, string> = {
  0: "M50 8C10 8 10 132 50 132C90 132 90 8 50 8Z", 1: "M28 36L56 8V132", 2: "M16 38C18 -2 84 -2 82 40C80 72 30 100 14 132H88",
  3: "M18 24C32 0 80 4 78 38C76 62 54 66 40 66C60 66 86 74 84 100C80 138 28 140 14 112", 4: "M62 8L12 92H90M66 60V132", 5: "M80 8H28L22 62C44 48 86 56 84 94C82 136 30 142 14 114",
  6: "M72 10C38 26 14 62 16 98C20 142 82 142 84 98C84 58 30 54 17 88", 7: "M14 8H86L38 132", 8: "M50 66C14 58 16 8 50 8C84 8 86 58 50 66C8 76 10 132 50 132C90 132 92 76 50 66Z", 9: "M83 48C76 86 16 80 16 42C18 -2 82 -4 84 42C86 82 72 114 44 132",
};
const FIT = { A: 40, W: 515 };

export function mazePath(n: number, seed: number) {
  const r = rng(seed), seen = new Set(["0,0"]), open = new Set<string>(), stack: [number, number][] = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(`${a},${b}`));
    if (!nb.length) { stack.pop(); continue; }
    const [a, b] = nb[Math.floor(r() * nb.length)];
    open.add(`${Math.min(x, a)},${Math.min(y, b)},${a !== x ? "h" : "v"}`); seen.add(`${a},${b}`); stack.push([a, b]);
  }
  let d = `M1 0H${n}V${n - 1}M${n - 1} ${n}H0V1`; // giriş sol üst, çıkış sağ alt
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (x < n - 1 && !open.has(`${x},${y},h`)) d += `M${x + 1} ${y}V${y + 1}`;
    if (y < n - 1 && !open.has(`${x},${y},v`)) d += `M${x} ${y + 1}H${x + 1}`;
  }
  return { d, open };
}

export function buildSheet(spec: SheetSpec, title: string, note = ""): Scene {
  if (spec.g === "sahne") return spec.scene;
  if (spec.g === "atolye") { if (!atolyeVar(spec.set)) throw new Error("Atölye seti bulunamadı."); return atolyeSahnesi(spec.set, surumOku(spec.surum)); }
  title = spec.title ?? title; note = spec.note ?? note;
  const r = rng(spec.seed ?? 7);
  let k = 0;
  const id = () => `e${++k}`;
  const text = (x: number, y: number, w: number, t: string, size = 14, o: Partial<Extract<El, { t: "text" }>> = {}): El => ({ id: id(), t: "text", x, y, w, h: size * 1.3, text: t, size, ...o });
  const art = (a: string, x: number, y: number, s: number, mode: ArtMode = "renkli", tint?: string): El => ({ id: id(), t: "art", art: a, x, y, w: s, h: s, mode, tint });
  const box = (x: number, y: number, w: number, h: number, o: Partial<Extract<El, { t: "shape" }>> = {}): El => ({ id: id(), t: "shape", shape: "dikdortgen", x, y, w, h, stroke: SOFT, sw: 1.2, r: 12, ...o });
  const path = (d: string, x: number, y: number, w: number, h: number, o: Partial<Extract<El, { t: "path" }>> = {}): El => ({ id: id(), t: "path", d, vw: w, vh: h, x, y, w, h, stroke: INK, sw: 1.5, ...o });
  /** Tek satıra sığan en büyük yazı boyu */
  /** Uzun adı küçültmek yerine iki satıra böler: [metin, punto, satır sayısı] */
  const fitName = (t: string, max: number, w: number): [string, number, number] => { const one = fit(t, max, w), q = t.trim().split(/\s+/); if (one > max * 0.75 || q.length < 2) return [t, one, 1]; const best = q.slice(1).map((_, i) => { const l = [q.slice(0, i + 1).join(" "), q.slice(i + 1).join(" ")]; return [l.join("\n"), Math.min(fit(l[0], max, w), fit(l[1], max, w))] as const; }).sort((a, b) => b[1] - a[1])[0]; return best[1] > one ? [best[0], best[1], 2] : [t, one, 1]; };
  const fit = (t: string, max: number, w: number) => Math.max(9, Math.min(max, (w * 0.98) / Math.max(0.01, textWidth(t, 1, true))));
  const foot = (w = 595, h = 842): El => text(40, h - 30, w - 80, "minikfikirler.com  •  Sınıf içi kullanım içindir", 8, { align: "center", color: "#8A8796" });
  const page = (els: El[], bare = false): Page => ({
    els: bare ? [...els, foot()] : [
      text(40, 30, 300, "Adım: ........................................................", 11, { color: "#6F6C7D" }),
      text(355, 30, 200, "Tarih: ...... / ...... / ..........", 11, { color: "#6F6C7D", align: "right" }),
      text(40, 56, 515, title, 21, { bold: true, align: "center" }),
      ...(note ? [text(60, 88, 475, note, 12.5, { align: "center", color: "#55526A" })] : []),
      ...els, foot()],
  });
  /** Mekânsal kavram çizimi: kutu veya masa ile topun konumu */
  const place = (yer: keyof typeof PLACES, x: number, y: number, s: number, mode: ArtMode = "renkli"): El[] => {
    const f = (c: string) => (mode === "boyama" ? "#FFFFFF" : mode === "golge" ? "#4A4858" : c), b = (dx: number, dy: number, w: number, h: number, c = "#CFA06F") => box(x + dx * s, y + dy * s, w * s, h * s, { r: 4, fill: f(c), stroke: INK, sw: 2 }), ball = (dx: number, dy: number, w = 0.34) => art("top", x + dx * s, y + dy * s, w * s, mode), masa = () => art("masa", x + 0.08 * s, y + 0.26 * s, 0.84 * s, mode);
    switch (yer) {
      case "icinde": return [b(0.16, 0.36, 0.68, 0.52, "#B98755"), ball(0.31, 0.2, 0.38), b(0.16, 0.5, 0.68, 0.4)];
      case "disinda": return [b(0.04, 0.36, 0.5, 0.52, "#B98755"), b(0.04, 0.5, 0.5, 0.4), ball(0.63, 0.56)];
      case "ustunde": return [masa(), ball(0.33, 0.22)];
      case "altinda": return [masa(), ball(0.33, 0.67, 0.32)];
      case "yaninda": return [b(0.06, 0.42, 0.46, 0.46), ball(0.56, 0.54)];
      case "onunde": return [b(0.2, 0.22, 0.6, 0.56), ball(0.3, 0.5, 0.42)];
      case "arkasinda": return [ball(0.3, 0.06, 0.42), b(0.2, 0.32, 0.6, 0.56)];
      case "arasinda": return [b(0, 0.42, 0.3, 0.46), ball(0.34, 0.55, 0.32), b(0.7, 0.42, 0.3, 0.46)];
    }
  };
  /** Oyun görselini w×h kutuya çizer; ekrandaki PicView ile aynı görselleri destekler. Kutunun zemini beyaz olmalıdır. */
  const pic = (p: Pic, x: number, y: number, w: number, h: number): El[] => {
    const s = Math.min(w, h), cx = x + (w - s) / 2, cy = y + (h - s) / 2, ort = (qx: number, qy: number, qw: number, qh: number): El => box(qx, qy, qw, qh, { r: 0, fill: "#FFFFFF", stroke: undefined });
    if (p.sahne) { const q = p.sahne, k = Math.min(w / q.w, h / q.h), ox = x + (w - q.w * k) / 2, oy = y + (h - q.h * k) / 2;
      return [...(q.cizgi ?? []).map((c) => path(c.d, ox, oy, q.w, q.h, { w: q.w * k, h: q.h * k, fill: c.fill, stroke: c.stroke, sw: c.sw, dash: c.dash })), ...q.items.flatMap((i) => pic({ label: "", art: i.art, shape: i.shape, fill: i.fill, tint: i.tint, text: i.text, flip: i.flip }, ox + i.x * k, oy + i.y * k, i.s * k, i.s * k))]; }
    if (p.yer) { const k = Math.min(w / 102, h / 92), ox = x + (w - 102 * k) / 2, oy = y + (h - 92 * k) / 2, b = (a: number, c: number, d: number, e: number, fill: string) => box(ox + a * k, oy + c * k, d * k, e * k, { r: 2, fill, stroke: INK, sw: 1.2 }), at = p.yer.at, masa = p.yer.base === "masa", P = masa ? { ustunde: [20, 15], altinda: [20, 57], yaninda: [69, 59], icinde: [0, 0] } : { icinde: [20, 28], ustunde: [20, 15], yaninda: [67, 59], altinda: [0, 0] }, put = (n: keyof typeof P) => (at[n] ? [art(at[n]!, ox + P[n][0] * k, oy + P[n][1] * k, 30 * k)] : []);
      return [...put("icinde"), ...(masa ? [b(4, 46, 62, 7, "#C98F5A"), b(9, 53, 5, 35, "#C98F5A"), b(56, 53, 5, 35, "#C98F5A")] : [b(8, 48, 54, 40, "#D9A566"), ...(at.icinde ? [path("M8 48L2 58M62 48L68 58", ox, oy, 102, 92, { w: 102 * k, h: 92 * k, sw: 3 })] : [b(5, 45, 60, 8, "#D9A566")])]), ...put("ustunde"), ...put("altinda"), ...put("yaninda")]; }
    if (p.yol) { const { n, start, steps, cells } = p.yol, g = Math.min(h, w * 0.6), c = g / n, D = { yukari: "M12 21V4M5 11L12 4L19 11", asagi: "M12 3V20M5 13L12 20L19 13", sag: "M3 12H20M13 5L20 12L13 19", sol: "M21 12H4M11 5L4 12L11 19" }, a = Math.min(34, (w - g - 14) / steps.length);
      return [...Array.from({ length: n * n }, (_, i) => box(x + (i % n) * c, y + Math.floor(i / n) * c, c, c, { r: 3, fill: "#FFFFFF" })), art("tavsan", x + start[0] * c + c * 0.14, y + start[1] * c + c * 0.14, c * 0.72), ...cells.map((q) => art(q.art, x + q.x * c + c * 0.16, y + q.y * c + c * 0.16, c * 0.68)), ...steps.map((d, i) => path(D[d], x + g + 14 + i * a, y + g / 2 - a / 2, 24, 24, { w: a * 0.86, h: a * 0.86, sw: 3, stroke: "#6D5BA6" }))]; }
    if (p.many) { const { art: a, n } = p.many, c = n > 4 ? Math.ceil(n / 2) : Math.min(n, 2), rw = Math.ceil(n / c), d = Math.min(w / Math.max(c, 2), h / Math.max(rw, 2)); return Array.from({ length: n }, (_, i) => art(a, x + (w - c * d) / 2 + (i % c) * d + d * 0.06, y + (h - rw * d) / 2 + Math.floor(i / c) * d + d * 0.06, d * 0.88)); }
    if (p.bar) { const e = w * p.bar, q = Math.min(h, 20), yy = y + (h - q) / 2; return [box(x, yy, e - 16, q, { r: 0, fill: p.tint, stroke: INK, sw: 1 }), path("M0 0L16 10L0 20Z", x + e - 16, yy, 16, 20, { h: q, fill: "#F6D9AE", sw: 1 })]; }
    if (p.shape) return [{ id: id(), t: "shape", shape: p.shape, x: cx + s * 0.06, y: cy + s * 0.06, w: s * 0.88, h: s * 0.88, r: 3, fill: p.fill, stroke: INK, sw: 1.6, dash: p.fill ? undefined : 5 }];
    if (p.art) { const z = s * (p.scale ?? 1), e: El[] = [{ ...(art(p.art, x + (w - z) / 2, y + (h - z) / 2, z, p.mode, p.tint) as Extract<El, { t: "art" }>), flip: p.flip || undefined, rot: p.rot }], m = s / 2;
      // Parça kutunun ortasına gelir; resimdeki yeri belli olmaz.
      if (p.crop !== undefined) { const h = s * 0.8, ax = cx + (s - h) / 2, ay = cy + (s - h) / 2; return [{ ...(art(p.art, ax, ay, h, p.mode, p.tint) as Extract<El, { t: "art" }>), kes: p.crop }, box(ax, ay, h, h, { r: 0, stroke: "#C9B2E6", sw: 1 })]; } if (p.yari !== undefined) return [...e, ort(cx + (p.yari ? 0 : m) - 1, cy - 1, m + 1, s + 2)]; if (p.hole !== undefined) return [...e, box(cx + (p.hole % 2) * m, cy + Math.floor(p.hole / 2) * m, m, m, { r: 3, fill: "#FFFFFF", stroke: "#6D5BA6", dash: 4 })]; return e; }
    const t = p.text ?? p.label, z = Math.min(s * 0.56, (w * 1.5) / Math.max(t.length, 1)); return [text(x, y + (h - z * 1.28) / 2, w, t, z, { bold: true, align: "center" })];
  };
  const top = 130, H = 660;
  const out = (pages: Page[]): Scene => ({ w: 595, h: 842, pages });

  switch (spec.g) {
    case "boyama": {
      if (spec.arts.length === 1) return out([page([art(spec.arts[0], 65, 200, 465, "boyama")])]);
      const cols = spec.arts.length > 4 ? 2 : spec.arts.length === 2 ? 1 : 2, rows = Math.ceil(spec.arts.length / cols), s = Math.min(FIT.W / cols, H / rows) - 24;
      return out([page(spec.arts.map((a, i) => art(a, 40 + (i % cols) * (FIT.W / cols) + (FIT.W / cols - s) / 2, top + Math.floor(i / cols) * (H / rows) + 12, s, "boyama")))]);
    }
    case "golge": case "eslestirme": {
      const right = derange(spec.arts, r), step = H / spec.arts.length, s = Math.min(step - 26, 120);
      return out([page(spec.arts.flatMap((a, i) => {
        const y = top + i * step + (step - s) / 2, m = y + s / 2 - 4;
        return [art(a, 60, y, s), box(72 + s, m, 8, 8, { shape: "daire", fill: INK, stroke: undefined }),
          art(right[i], 535 - s, y, s, spec.g === "golge" ? "golge" : "boyama"), box(515 - s, m, 8, 8, { shape: "daire", fill: INK, stroke: undefined })];
      }))]);
    }
    case "sayma": {
      const step = H / spec.arts.length, max = spec.max ?? 5, counts = shuffle(Array.from({ length: max }, (_, i) => i + 1), r);
      return out([page(spec.arts.flatMap((a, i) => {
        const n = counts[i % max], y = top + i * step, s = Math.min(58, (step - 24) / Math.ceil(n / 5));
        const opts = shuffle([n, n === 1 ? 3 : n - 1, n + 1], r);
        return [box(40, y + 4, FIT.W, step - 12), ...Array.from({ length: n }, (_, j) => art(a, 54 + (j % 5) * (s + 4), y + (step - Math.ceil(n / 5) * s) / 2 - 2 + Math.floor(j / 5) * s, s - 4)),
          ...opts.flatMap((o, j) => [box(385 + j * 54, y + step / 2 - 24, 44, 44, { shape: "daire", stroke: INK }), text(385 + j * 54, y + step / 2 - 19, 44, String(o), 25, { bold: true, align: "center" })])];
      }))]);
    }
    case "labirent": {
      const n = spec.size ?? 8, S = 420;
      return out([page([art(spec.from, 34, 132, 74), art(spec.to, 487, 700, 74), { id: id(), t: "path", d: mazePath(n, spec.seed ?? 7).d, vw: n, vh: n, x: 88, y: 225, w: S, h: S, stroke: INK, sw: 0.09 }])]);
    }
    case "oruntu": {
      const step = H / spec.rows.length, s = Math.min(68, step - 34);
      return out([page(spec.rows.flatMap((row, i) => {
        const y = top + i * step + (step - s) / 2, cell = FIT.W / 7;
        return [box(40, y - 12, FIT.W, s + 24), ...Array.from({ length: 7 }, (_, j) => j < 5 ? art(row[j % row.length], 40 + j * cell + (cell - s) / 2, y, s) : box(40 + j * cell + (cell - s) / 2, y, s, s, { dash: 5, stroke: INK }))];
      }))]);
    }
    case "cizgi": {
      const kinds = spec.lines ?? ["duz", "dalga", "zikzak", "kemer"], step = H / kinds.length;
      const D = { duz: "M0 40H330", dalga: "M0 40Q27 -10 55 40Q82 90 110 40Q137 -10 165 40Q192 90 220 40Q247 -10 275 40Q302 90 330 40", zikzak: "M0 70L33 10L66 70L99 10L132 70L165 10L198 70L231 10L264 70L297 10L330 70", kemer: "M0 72Q41 -50 82 72Q123 -50 165 72Q206 -50 247 72Q288 -50 330 72" };
      return out([page(kinds.flatMap((q, i) => {
        const y = top + i * step + step / 2;
        return [art(spec.arts[(i * 2) % spec.arts.length], 40, y - 38, 76), path(D[q], 132, y - 40, 330, 80, { dash: 7, sw: 3, stroke: "#6F6C7D" }), art(spec.arts[(i * 2 + 1) % spec.arts.length], 478, y - 38, 76)];
      }))]);
    }
    case "kesme": {
      const kinds = spec.lines ?? ["duz", "zikzak", "dalga", "basamak"], w = FIT.W / kinds.length;
      const D = { duz: "M50 0V400", zikzak: "M50 0L85 50L15 100L85 150L15 200L85 250L15 300L85 350L50 400", dalga: "M50 0Q110 50 50 100Q-10 150 50 200Q110 250 50 300Q-10 350 50 400", basamak: "M25 0V80H75V160H25V240H75V320H25V400" };
      return out([page(kinds.flatMap((q, i) => { const x = 40 + i * w, c = x + w / 2; return [box(x, top, w, H, { r: 0, stroke: SOFT }), art(spec.arts[i % spec.arts.length], c - 42, top + 14, 84), path(D[q], c - 45, top + 112, 90, 450, { vw: 100, vh: 400, sw: 2.6, dash: 7, stroke: "#55526A" }), art("makas", c - 26, top + 582, 52)]; }))]);
    }
    case "parca": {
      const n = spec.n ?? 4, [cols, rows] = n === 2 ? [2, 1] : n === 4 ? [2, 2] : n === 6 ? [3, 2] : [3, 3], s = 296, x = (595 - s) / 2, a = 128, b = 486;
      const grid = (y: number, stroke: string, dash?: number) => [...Array.from({ length: cols - 1 }, (_, i) => path(`M0 0V${s}`, x + ((i + 1) * s) / cols, y, 1, s, { sw: 1.4, stroke, dash })), ...Array.from({ length: rows - 1 }, (_, i) => path(`M0 0H${s}`, x, y + ((i + 1) * s) / rows, s, 1, { sw: 1.4, stroke, dash }))];
      return out([page([box(x, a, s, s, { r: 0, stroke: INK, sw: 1.6 }), art(spec.art, x + 14, a + 14, s - 28, "golge", "#E6E3EB"), ...grid(a, SOFT),
        text(40, 446, FIT.W, "Kesik çizgilerden keselim, parçaları yukarıdaki çerçevede birleştirelim.", 11, { align: "center", color: "#6F6C7D" }),
        box(x, b, s, s, { r: 0, dash: 5, stroke: INK }), art(spec.art, x + 14, b + 14, s - 28), ...grid(b, INK, 5)])]);
    }
    case "yarim": {
      const step = H / spec.arts.length, s = Math.min(step - 24, 400);
      return out([page(spec.arts.flatMap((a, i) => { const x = (595 - s) / 2, y = top + i * step + (step - s) / 2; return [art(a, x, y, s, "boyama"), box(595 / 2, y - 6, s / 2 + 8, s + 12, { r: 0, fill: "#FFFFFF", stroke: undefined }), path(`M1 0V${s}`, 595 / 2 - 1, y, 2, s, { dash: 6, stroke: "#8A8796" })]; }))]);
    }
    case "sayi": return out(spec.nums.map((n) => page([
      box(40, top, FIT.W, 230),
      { id: id(), t: "path", d: DIGITS[n], vw: 100, vh: 140, x: 70, y: top + 22, w: 133, h: 186, stroke: "#F0A35E", sw: 9 },
      ...Array.from({ length: n }, (_, j) => art(spec.art, 245 + (j % 5) * 60, top + 50 + Math.floor(j / 5) * 70, 56)),
      ...Array.from({ length: 12 }, (_, j): El => ({ id: id(), t: "path", d: DIGITS[n], vw: 100, vh: 140, x: 52 + (j % 4) * 130, y: top + 262 + Math.floor(j / 4) * 134, w: 78, h: 109, stroke: j === 0 ? INK : "#9A96A8", sw: 3, dash: j === 0 ? undefined : 6 })),
    ])));
    case "sekil": {
      const step = H / spec.shapes.length, s = Math.min(130, step - 26);
      return out([page(spec.shapes.flatMap((sh, i) => {
        const y = top + i * step + (step - s) / 2;
        return [0, 1, 2].map((j): El => ({ id: id(), t: "shape", shape: sh, x: 62 + j * 172, y, w: s, h: s, fill: j === 0 ? ["#F9C35C", "#8CCBE8", "#F2A0B5", "#9BD0A0", "#C9B2E6"][i % 5] : undefined, stroke: j === 0 ? INK : "#77748A", sw: j === 0 ? 1.5 : 2.4, dash: j === 0 ? undefined : 7 }));
      }))]);
    }
    case "kesyapistir": {
      const w = FIT.W / spec.bins.length, all = shuffle(spec.bins.flatMap((b) => b.arts), r), cols = Math.min(6, Math.max(3, Math.ceil(all.length / 2))), s = Math.min(FIT.W / cols, 105), cx = 40 + (FIT.W - cols * s) / 2;
      return out([page([
        ...spec.bins.flatMap((b, i) => [box(40 + i * w + 5, top, w - 10, 380), box(40 + i * w + 5, top, w - 10, 40, { fill: ["#FDE9C9", "#D8EEF7", "#DDF0DC"][i % 3] }), text(40 + i * w + 5, top + 9, w - 10, b.ad, 16, { bold: true, align: "center" })]),
        text(40, 528, FIT.W, "Kesik çizgilerden keselim, doğru bölüme yapıştıralım.", 11, { align: "center", color: "#6F6C7D" }),
        ...all.flatMap((a, i) => { const x = cx + (i % cols) * s, y = 555 + Math.floor(i / cols) * s; return [box(x, y, s, s, { r: 0, dash: 5, stroke: INK }), art(a, x + 11, y + 11, s - 22)]; }),
      ])]);
    }
    case "siralama": {
      const n = spec.adet ?? 4, w = FIT.W / n, sizes = Array.from({ length: n }, (_, i) => 0.34 + (0.62 * i) / (n - 1));
      return out([page([
        ...sizes.flatMap((_, i) => [box(40 + i * w + 5, top + 30, w - 10, w - 10, { stroke: INK }), text(40 + i * w, top + w + 34, w, String(i + 1), 22, { bold: true, align: "center" })]),
        text(40, 480, FIT.W, "Kesik çizgilerden keselim, küçükten büyüğe sıralayalım.", 11, { align: "center", color: "#6F6C7D" }),
        ...derange(sizes, r).flatMap((z, i) => { const c = w - 6, x = 40 + i * w + 3, a = c * z; return [box(x, 510, c, c, { r: 0, dash: 5, stroke: INK }), art(spec.art, x + (c - a) / 2, 510 + (c - a) / 2, a)]; }),
      ])]);
    }
    case "siniflandir": {
      const all = shuffle([...spec.dogru, ...spec.diger], r), cols = 3, s = Math.min(FIT.W / cols, H / Math.ceil(all.length / cols)) - 34;
      return out([page(all.map((a, i) => art(a, 40 + (i % cols) * (FIT.W / cols) + (FIT.W / cols - s) / 2, top + 10 + Math.floor(i / cols) * (s + 34), s)))]);
    }
    case "farkli": {
      const step = H / spec.rows.length, s = Math.min(82, step - 32);
      return out([page(spec.rows.flatMap(([a, o], i) => { const y = top + i * step + (step - s) / 2, at = Math.floor(r() * 5), c = FIT.W / 5; return [box(40, y - 12, FIT.W, s + 24), ...Array.from({ length: 5 }, (_, j) => art(j === at ? o : a, 40 + j * c + (c - s) / 2, y, s))]; }))]);
    }
    case "ayni": {
      const step = H / spec.arts.length, s = Math.min(82, step - 32);
      return out([page(spec.arts.flatMap((a, i) => {
        const y = top + i * step + (step - s) / 2, g = ART[a]?.group, pool = shuffle(artsIn(g).filter((x) => x !== a && !SAYFA_DISI.has(x)), r).slice(0, 3), opt = shuffle([a, ...pool], r);
        return [box(40, y - 12, 112, s + 24, { fill: "#FDF3DF", stroke: "#E9C58B" }), art(a, 40 + (112 - s) / 2, y, s), ...opt.map((o, j) => art(o, 172 + j * 98, y, s))];
      }))]);
    }
    case "kart": {
      const per = spec.per ?? 4, [cols, rows] = per === 2 ? [1, 2] : per === 4 ? [2, 2] : per === 6 ? [2, 3] : [3, 3], w = 525 / cols, h = 760 / rows, pages: Page[] = [];
      for (let i = 0; i < spec.cards.length; i += per) pages.push(page(spec.cards.slice(i, i + per).flatMap((c, j) => {
        const x = 35 + (j % cols) * w, y = 35 + Math.floor(j / cols) * h, ts = per === 9 ? 15 : per === 2 ? 34 : 24, s = Math.min(w, h - ts * 2.4 - (c.alt ? 20 : 0)) - 40;
        const cx = x + (w - s) / 2, cy = y + 12 + Math.max(4, (h - ts * 1.9 - (c.alt ? 20 : 0) - 12 - s) / 2);
        const vis: El[] = c.sayi !== undefined
          ? (() => { const n = c.sayi, dw = s * (n > 9 ? 0.4 : 0.42), dh = dw * 1.4, ds = String(n).split("").map(Number), col = Math.min(n, 5), a = Math.min((w - 40) / 5, s * 0.22);
            return [...ds.map((dg, q): El => ({ id: id(), t: "path", d: DIGITS[dg], vw: 100, vh: 140, x: x + (w - dw * ds.length) / 2 + q * dw + dw * 0.1, y: cy, w: dw * 0.8, h: dh * 0.8, stroke: c.tint ?? "#4F86B5", sw: 13 })),
              ...Array.from({ length: n }, (_, q) => art(c.art ?? "elma", x + (w - (n > 5 && q >= 5 ? n - 5 : col) * a) / 2 + (q % 5) * a, cy + dh * 0.8 + 14 + Math.floor(q / 5) * a, a - 3))]; })()
          : c.yer ? place(c.yer, cx, cy, s, spec.mode)
          : c.sekil ? [{ id: id(), t: "shape", shape: c.sekil, x: cx + s * 0.08, y: cy + s * (c.sekil === "dikdortgen" ? 0.22 : 0.08), w: s * 0.84, h: s * (c.sekil === "dikdortgen" ? 0.56 : 0.84), r: 0, fill: spec.mode === "boyama" ? "#FFFFFF" : spec.mode === "golge" ? "#4A4858" : c.tint ?? "#F9C35C", stroke: INK, sw: 2.5 } as El]
          : c.art && c.adet ? (() => { const q = Math.ceil(Math.sqrt(c.adet)), a = Math.min(s / q, s * 0.5), nr = Math.ceil(c.adet / q); return Array.from({ length: c.adet }, (_, j) => art(c.art!, cx + (s - Math.min(q, c.adet! - Math.floor(j / q) * q) * a) / 2 + (j % q) * a, cy + (s - nr * a) / 2 + Math.floor(j / q) * a, a * 0.9, spec.mode)); })()
          : c.art ? [art(c.art, cx + (s * (1 - (c.olcek ?? 1))) / 2, cy + (s * (1 - (c.olcek ?? 1))) / 2, s * (c.olcek ?? 1), spec.mode)] : [box(cx, cy + s * 0.1, s, s * 0.8, { fill: c.tint ?? "#EEE", stroke: undefined, r: 20 })];
        return [box(x, y, w, h, { r: 0, dash: 5, stroke: "#8A8796" }), box(x + 8, y + 8, w - 16, h - 16, { stroke: c.tint ?? "#F2C98F", sw: 2.5, r: 14 }), ...vis,
          text(x + 14, y + h - ts * 1.9 - (c.alt ? 20 : 0), w - 28, c.ad, ts, { bold: true, align: "center" }), ...(c.alt ? [text(x + 18, y + h - 34, w - 36, c.alt, 11.5, { align: "center", color: "#55526A" })] : [])];
      }), true));
      return out(pages);
    }
    case "pano": {
      const W = spec.yatay ? 842 : 595, PH = spec.yatay ? 595 : 842, area = PH - 202, iw = W - 80;
      const cols = spec.cols ?? (spec.items.length > 8 ? 3 : 2), rows = Math.ceil(spec.items.length / cols), w = iw / cols, h = Math.min(area / rows, spec.items.some((x) => x.art || x.tint || x.cizgi) ? 210 : 300), col = spec.color ?? "#FDE9C9";
      const y0 = 130 + (area - rows * h) / 2, pages: Page[] = [];
      pages.push({ bg: "#FFFDF8", els: [box(24, 24, W - 48, PH - 62, { stroke: col, sw: 8, r: 26 }), box(60, 44, W - 120, 58, { fill: col, stroke: undefined, r: 20 }), text(70, 56, W - 140, title, fit(title, 25, W - 140), { bold: true, align: "center" }),
        ...spec.items.flatMap((it, i) => {
          const x = 40 + (i % cols) * w, y = y0 + Math.floor(i / cols) * h, card = box(x + 8, y + (h < 110 ? 4 : 7), w - 16, h - (h < 110 ? 8 : 14), { fill: "#fff", stroke: "#E6DFD3" });
          if (it.cizgi) { const gap = (h - 58) / it.cizgi, a = it.art ? 26 : 0; return [card, ...(it.art ? [art(it.art, x + 18, y + 14, a)] : []), text(x + 18 + a, y + 16, w - 36 - a * 2, it.ad, 15, { bold: true, align: "center" }), ...Array.from({ length: it.cizgi }, (_, j) => path(`M0 1H${w - 48}`, x + 24, y + 44 + gap * (j + 0.7), w - 48, 2, { dash: 3, sw: 1.2, stroke: "#8A8796" }))]; }
          if (h < 110) { const s = h - 26, fs = fit(it.ad, 24, w - s - 70); return [card, it.art ? art(it.art, x + 24, y + 13, s) : box(x + 24, y + 13, s, s, { fill: it.tint, stroke: it.tint ? undefined : SOFT }), text(x + s + 40, y + (h - fs * 1.28) / 2, w - s - 64, it.ad, fs, { bold: true })]; }
          const fs = cols === 3 ? 13 : 15, lines = wrap(it.ad, fs, w - 40, true).length, s = Math.min(w - 40, h - 34 - lines * fs * 1.3);
          return [card, it.art ? art(it.art, x + (w - s) / 2, y + 14, s) : box(x + 26, y + 18, w - 52, s - 4, { fill: it.tint, stroke: it.tint ? undefined : SOFT, dash: it.tint ? undefined : 5 }), text(x + 20, y + h - 14 - lines * fs * 1.3, w - 40, it.ad, fs, { bold: true, align: "center" })];
        }), foot(W, PH)] });
      // Panoya takılıp değiştirilen parçalar: kesim çizgili ayrı sayfa
      const pc = spec.yatay ? 4 : 3, pr = spec.yatay ? 3 : 4, pw = (W - 70) / pc, ph = (PH - 114) / pr, all = spec.parca ?? [];
      for (let i = 0; i < all.length; i += pc * pr) pages.push({ els: [text(40, 28, W - 80, "Pano parçaları: kesip her gün değiştirerek kullanın", 12, { align: "center", color: "#6F6C7D" }), ...all.slice(i, i + pc * pr).flatMap((it, j) => {
        const x = 35 + (j % pc) * pw, y = 56 + Math.floor(j / pc) * ph, s = Math.min(pw, ph - 34) - 26, fs = fit(it.ad, it.art ? 17 : 27, pw - 28);
        return [box(x, y, pw, ph, { r: 0, dash: 5, stroke: "#8A8796" }), box(x + 7, y + 7, pw - 14, ph - 14, { fill: "#FFFFFF", stroke: it.tint ?? col, sw: 3 }), ...(it.art ? [art(it.art, x + (pw - s) / 2, y + 16, s), text(x + 14, y + ph - 18 - fs * 1.2, pw - 28, it.ad, fs, { bold: true, align: "center" })] : [text(x + 14, y + (ph - fs * 1.28) / 2, pw - 28, it.ad, fs, { bold: true, align: "center" })])];
      }), foot(W, PH)] });
      return { w: W, h: PH, pages };
    }
    case "turlar": {
      const TILE = { stroke: "#E0D9CD", fill: "#FFFFFF", r: 10 }, blocks: { h: number; solo?: boolean; els: (y: number) => El[] }[] = [];
      const cut = (l: Pic[], y: number, c = l.length > 5 ? Math.ceil(l.length / 2) : 5) => { const n = Math.min(c, l.length), s = Math.min(515 / n, 98), x0 = 40 + (515 - n * s) / 2; return l.flatMap((p, i) => { const x = x0 + (i % n) * s, yy = y + Math.floor(i / n) * s; return [box(x, yy, s, s, { r: 0, dash: 5, stroke: INK }), ...pic(p, x + 9, yy + 9, s - 18, s - 18)]; }); }, not = (t: string, y: number) => text(40, y, 515, t, 11, { align: "center", color: "#6F6C7D" });
      spec.turlar.forEach((q, qi) => {
        const lines = wrap(`${qi + 1}. ${q.ask}`, 13.5, 495, true).length, hh = lines * 17.5 + 8, ask = (y: number) => text(40, y, 515, `${qi + 1}. ${q.ask}`, 13.5, { bold: true });
        if (q.t === "sec") {
          const show = q.show ?? [], seq = q.gap !== undefined, genis = (p: Pic) => !!p.sahne && p.sahne.w > p.sahne.h * 1.8, satir = !!q.opts[0].bar || genis(q.opts[0]), sw = !show.length || seq ? 0 : show[0].bar ? 420 : show[0].yol ? 235 : genis(show[0]) ? 250 : 122, sh = !sw ? 0 : show[0].bar ? 34 : 122, k = q.opts.length;
          const cols = satir ? 1 : q.cols && q.cols > 1 ? q.cols : k, yan = sw > 0 && sw < 260 && !(satir && sw > 130), alan = yan ? 515 - sw - 16 : 515, cell = satir ? 0 : Math.min(q.cols && q.cols > 1 ? 78 : seq ? 94 : 104, alan / cols - 8), rows = Math.ceil(k / cols), sr = satir && genis(q.opts[0]) ? 48 : 36, oh = satir ? k * sr : rows * (cell + 8), sq = seq ? Math.min(58, 500 / (show.length + 1)) : 0;
          blocks.push({ h: hh + (seq ? sq + 14 : 0) + (yan ? Math.max(sh, oh) : sh + (sh ? 10 : 0) + oh) + 18, els: (y) => {
            const y1 = y + hh, ox = yan ? 40 + sw + 16 : 40, oy = seq ? y1 + sq + 14 : yan ? y1 + Math.max(0, (sh - oh) / 2) : y1 + sh + (sh ? 10 : 0), x0 = ox + (alan - (satir ? alan : cols * (cell + 8))) / 2, n = show.length + 1;
            return [ask(y), ...(seq ? Array.from({ length: n }, (_, i) => { const x = 40 + (515 - n * sq) / 2 + i * sq; return i === q.gap ? [box(x + 3, y1 + 3, sq - 6, sq - 6, { dash: 5, stroke: "#6D5BA6", fill: "#FFFFFF" })] : pic(show[i > q.gap! ? i - 1 : i], x + 4, y1 + 4, sq - 8, sq - 8); }).flat() : sw ? [...(show[0].bar || show[0].yol ? [] : [box(40, y1, sw, sh, { fill: "#FFFFFF", stroke: "#C9B2E6", sw: 2 })]), ...pic(show[0], 48, y1 + 6, sw - 16, sh - 12)] : []),
              ...q.opts.flatMap((o, i) => { const x = satir ? x0 : x0 + (i % cols) * (cell + 8) + 4, yy = satir ? oy + i * sr : oy + Math.floor(i / cols) * (cell + 8), w = satir ? alan : cell, h2 = satir ? sr - 6 : cell; return [box(x, yy, w, h2, TILE), ...pic(o, x + 7, yy + (satir ? 3 : 7), w - 14 - (satir ? 0 : 0), h2 - (satir ? 6 : 14))]; })];
          } });
        } else if (q.t === "esle") {
          const n = q.left.length, st = n <= 3 ? 98 : Math.min(130, 590 / n), s = st - 16; blocks.push({ h: hh + n * st + 12, els: (y) => [ask(y), ...q.left.flatMap((p, i) => { const yy = y + hh + i * st, m = yy + s / 2 - 4; return [box(70, yy, s, s, TILE), ...pic(p, 77, yy + 7, s - 14, s - 14), box(82 + s, m, 8, 8, { shape: "daire", fill: INK, stroke: undefined }), box(525 - s, yy, s, s, TILE), ...pic(q.right[i], 532 - s, yy + 7, s - 14, s - 14), box(505 - s, m, 8, 8, { shape: "daire", fill: INK, stroke: undefined })]; })] });
        } else if (q.t === "grupla") {
          const w = 515 / q.bins.length, all = q.items.map((x) => x.pic); blocks.push({ solo: true, h: 640, els: (y) => [ask(y), ...q.bins.flatMap((b, i) => { const x = 40 + i * w + 5, ph = b.pic ? 34 : 0; return [box(x, y + hh, w - 10, 330), box(x, y + hh, w - 10, 44, { fill: ["#FDE9C9", "#D8EEF7", "#DDF0DC"][i % 3] }), ...(b.pic ? pic(b.pic, x + 8, y + hh + 6, 32, 32) : []), text(x + ph + 4, y + hh + 11, w - 18 - ph * 1.3, b.name, fit(b.name, 16, w - 18 - ph * 1.3), { bold: true, align: "center" })]; }), not("Kesik çizgilerden keselim, uygun bölüme yapıştıralım.", y + hh + 346), ...cut(all, y + hh + 368)] });
        } else if (q.t === "sirala") {
          const n = q.steps.length, bar = !!q.steps[0].bar, all = [...q.steps, ...(q.ek ?? [])], mixd = q.order.map((i) => all[i]);
          if (bar) blocks.push({ h: hh + n * 34 + 12, els: (y) => [ask(y), ...mixd.flatMap((p, i) => [...pic(p, 40, y + hh + i * 34, 430, 26), box(500, y + hh + i * 34, 28, 28, { shape: "daire", stroke: INK })])] });
          else { const w = Math.min(515 / n, 118), x0 = 40 + (515 - n * w) / 2, cap = q.tell ? 22 : 0, c = Math.min(515 / all.length, 112), cx0 = 40 + (515 - all.length * c) / 2; blocks.push({ h: hh + w + 34 + c + cap + 18, els: (y) => [ask(y), ...q.steps.flatMap((_, i) => [box(x0 + i * w + 4, y + hh, w - 8, w - 8, { stroke: INK, fill: "#FFFFFF" }), text(x0 + i * w + 10, y + hh + 5, 20, String(i + 1), 14, { bold: true, color: "#8A8796" })]), not("Kesip sırasıyla kutulara yapıştıralım.", y + hh + w), ...mixd.flatMap((p, i) => { const x = cx0 + i * c, yy = y + hh + w + 22, fs = Math.min(10, fit(p.label, 10, c - 6)); return [box(x, yy, c, c + cap, { r: 0, dash: 5, stroke: INK }), ...pic(p, x + 9, yy + 7, c - 18, c - 18), ...(cap ? [text(x + 3, yy + c - 9, c - 6, p.label, Math.max(8, fs), { align: "center", bold: true })] : [])]; })] }); }
        } else if (q.t === "topla") { const l = q.items.map((x) => x.pic), rows = Math.ceil(l.length / 6); blocks.push({ h: hh + rows * 84 + 12, els: (y) => [ask(y), ...l.flatMap((p, i) => pic(p, 46 + (i % 6) * 86, y + hh + Math.floor(i / 6) * 84, 74, 74))] }); }
        else if (q.t === "hafiza") blocks.push({ solo: true, h: 640, els: (y) => [ask(y), ...cut(q.cards.map((c) => c.p), y + hh, 4)] });
        else if (q.t === "sohbet") { const sorH = q.sor.length * 40; blocks.push({ h: hh + 150 + sorH, els: (y) => [ask(y), ...(q.show ? pic(q.show, 40, y + hh, 130, 130) : []), ...q.opts.slice(0, 6).flatMap((o, i) => [box(186 + i * 62, y + hh + 36, 56, 56, TILE), ...pic(o, 192 + i * 62, y + hh + 42, 44, 44)]), ...q.sor.flatMap((t, i) => [text(40, y + hh + 142 + i * 40, 515, t, 12)])] }); }
      });
      // En fazla iki sayfa; bölünmeyen bloklar sayfalara sığdıkça yerleşir, boş kalan yer aralara dağılır.
      const pages: typeof blocks[] = [[]]; let left = 672; for (const b of blocks) { if (pages.at(-1)!.length && (b.solo || b.h > left)) { if (pages.length === 2) break; pages.push([]); left = 672; } pages.at(-1)!.push(b); left -= b.h; }
      // Son sayfada tek başına kalan küçük soru basılmaz.
      if (pages.length === 2 && pages[0].length > 2 && !pages[1][0].solo && pages[1].length === 1) pages.pop();
      return out(pages.map((l) => { const used = l.reduce((a, b) => a + b.h, 0), gap = l[0]?.solo ? 0 : Math.min(26, (672 - used) / Math.max(1, l.length)); let y = 122; return page(l.flatMap((b) => { const e = b.els(y); y += b.h + gap; return e; })); }));
    }
    case "gozlem": {
      const n = 8, y0 = 176 + spec.bakalim.length * 34, h = Math.min(66, (770 - y0 - 26) / n);
      return out([{ els: [text(40, 40, 515, "Gözlem notları", 21, { bold: true, align: "center" }), text(40, 72, 515, title, fit(title, 13, 515), { align: "center", color: "#55526A" }), text(40, 100, 515, "Tarih: ...... / ...... / ..........", 11, { color: "#6F6C7D" }),
        text(40, 126, 515, "Bakabilecekleriniz", 13, { bold: true }), ...spec.bakalim.map((t, i) => text(52, 148 + i * 34, 500, `•  ${t}`, 11)),
        box(40, y0, 515, 26 + n * h, { r: 0, stroke: INK }), box(40, y0, 515, 26, { r: 0, stroke: INK, fill: "#FDE9C9" }), text(48, y0 + 6, 140, "Çocuğun adı", 11, { bold: true }), text(200, y0 + 6, 340, "Ne yaptı, ne söyledi?", 11, { bold: true }), path(`M1 0V${26 + n * h}`, 190, y0, 2, 26 + n * h, { sw: 1, stroke: INK }), ...Array.from({ length: n - 1 }, (_, i) => path("M0 1H515", 40, y0 + 26 + (i + 1) * h, 515, 2, { sw: 0.8, stroke: SOFT })),
        text(40, 786, 515, "Gördüğünüzü ve duyduğunuzu yazın. Bu sayfa bir değerlendirme ya da tanı aracı değildir.", 9.5, { align: "center", color: "#6F6C7D" }), foot()] }]);
    }
    case "form": {
      const col = spec.color ?? "#FDE9C9", n = spec.satirlar.length, y0 = 440, step = Math.min(72, 340 / n);
      return out([{ bg: "#FFFDF8", els: [box(24, 24, 547, 780, { stroke: col, sw: 8, r: 26 }), box(60, 44, 475, 58, { fill: col, stroke: undefined, r: 20 }), text(70, 56, 455, title, fit(title, 25, 455), { bold: true, align: "center" }),
        box(162, 122, 271, 300, { fill: "#FFFFFF", dash: 6, stroke: "#8A8796", r: 16 }), text(182, 396, 231, spec.kutu, 11, { align: "center", color: "#6F6C7D" }),
        ...spec.satirlar.flatMap((q, i) => { const y = y0 + i * step, s = step - 14, tw = textWidth(q.ad, 16, true) + 12; return [art(q.art, 60, y, s), text(72 + s, y + s / 2 - 10, tw, q.ad, 16, { bold: true }), path(`M0 1H${450 - s - tw}`, 76 + s + tw, y + s / 2 + 9, 450 - s - tw, 2, { dash: 3, sw: 1.3, stroke: "#8A8796" })]; }), foot()] }]);
    }
    case "etiket": {
      const L = LABELS[spec.boy], per = L.c * L.r, w = 525 / L.c, h = 760 / L.r, pages: Page[] = [], TINT = ["#F4A261", "#6EB5E0", "#8FCB8F", "#F2A0B5", "#C9B2E6", "#F2C84B"];
      const face = (it: LabelItem, x: number, y: number, fw: number, fh: number, up: boolean): El[] => { // up: çizim üstte, değilse solda
        const line = spec.cizgi ? 30 : 0, alt = it.alt ? 20 : 0, name = it.ad.trim() || " ";
        if (up) { const fs = fit(name, L.fs, fw - 40), s = it.art ? Math.min(fw - 60, fh - fs * 1.3 - alt - line - 42) : 0, th = fs * 1.28 + alt + line, y0 = y + (fh - s - th - (s ? 8 : 0)) / 2; return [...(it.art ? [art(it.art, x + (fw - s) / 2, y0, s)] : []), text(x + 20, y0 + s + (s ? 8 : 0), fw - 40, name, fs, { bold: true, align: "center" }), ...(it.alt ? [text(x + 20, y0 + s + 10 + fs * 1.28, fw - 40, it.alt, fit(it.alt, 13, fw - 40), { align: "center", color: "#55526A" })] : []),
          ...(spec.cizgi ? (() => { const q = textWidth(spec.cizgi, 12, true) + 6, yy = y0 + s + 14 + fs * 1.28 + alt; return [text(x + 26, yy, q, spec.cizgi, 12, { bold: true }), path(`M0 1H${fw - 52 - q}`, x + 26 + q, yy + 13, fw - 52 - q, 2, { dash: 3, sw: 1.2, stroke: "#8A8796" })]; })() : [])]; }
        const s = it.art ? Math.min(fh - 34, fw * 0.32) : 0, tx = x + 20 + (s ? s + 10 : 0), tw = fw - 40 - (s ? s + 10 : 0), blank = !it.ad.trim(), [nm, fs, ln] = fitName(name, Math.min(L.fs, (fh - alt - 20) / 2.56), tw), [n1, f1] = ln === 1 ? [name, fit(name, L.fs, tw)] : [nm, fs], th = f1 * 1.28 * ln, ty = y + (fh - th - alt) / 2;
        return [...(it.art ? [art(it.art, x + 18, y + (fh - s) / 2, s)] : []), blank ? path(`M0 1H${tw}`, tx, y + fh / 2 + 10, tw, 2, { dash: 3, sw: 1.4, stroke: "#8A8796" }) : text(tx, ty, tw, n1, f1, { bold: true, align: it.art ? "left" : "center" }), ...(it.alt ? [text(tx, ty + th + f1 * 0.02, tw, it.alt, fit(it.alt, 12, tw), { align: it.art ? "left" : "center", color: "#55526A" })] : [])];
      };
      for (let i = 0; i < spec.items.length; i += per) pages.push({ els: [...spec.items.slice(i, i + per).flatMap((it, j) => {
        const x = 35 + (j % L.c) * w, y = 35 + Math.floor(j / L.c) * h, col = it.tint ?? TINT[(i + j) % TINT.length], cut = box(x, y, w, h, { r: 0, dash: 5, stroke: "#8A8796" });
        if (spec.boy === "masa") { // ortadan katlanır; üst yüz ters basılır ki iki taraftan da okunsun
          const hh = h / 2, front = face(it, x + 6, y + hh, w - 12, hh - 6, false), cx = x + w / 2, cy = y + hh;
          return [cut, box(x + 9, y + hh + 6, w - 18, hh - 15, { stroke: col, sw: 4 }), box(x + 9, y + 9, w - 18, hh - 15, { stroke: col, sw: 4 }), ...front, ...front.map((e): El => ({ ...e, id: id(), x: 2 * cx - e.x - e.w, y: 2 * cy - e.y - (e.t === "text" ? e.size * 1.3 : e.h), h: e.t === "text" ? e.size * 1.3 : e.h, rot: 180 })), path(`M0 1H${w}`, x, cy - 1, w, 2, { dash: 2, sw: 1, stroke: "#B9B4C2" })];
        }
        return [cut, box(x + 8, y + 8, w - 16, h - 16, { stroke: col, sw: spec.boy === "kitaplik" ? 2.5 : 4, r: 14 }), ...face(it, x + 4, y, w - 8, h, L.c === 1 || L.r === 3)];
      }), foot()] });
      return out(pages);
    }
  }
}

/** Mürekkep dostu siyah-beyaz sürüm. */
/** Renk olmadan yapılamayan sayfa: yönerge renge dayanır ya da resimler yalnızca renkle ayrılır. */
export function renkGerek(spec: SheetSpec): boolean {
  if (spec.g !== "turlar") return false;
  return spec.turlar.some((r) => {
    if (/(^|[^a-zçğıöşü])(renk|kırmızı|mavi|sarı|yeşil|turuncu|mor|pembe)/.test(r.ask.toLocaleLowerCase("tr"))) return true;
    const by = new Map<string, Set<string>>(); JSON.stringify(r, (_, v) => { if (v && typeof v === "object" && !Array.isArray(v) && (v.art || v.shape) && (v.tint || v.fill)) { const k = [v.art, v.shape, v.bar, v.scale, v.s].join(); by.set(k, (by.get(k) ?? new Set()).add(v.tint ?? v.fill)); } return v; });
    return [...by.values()].some((x) => x.size > 1);
  });
}
export function toBlackWhite(s: Scene): Scene {
  // Çikolata kılıfında dolu şekiller beyaz kalır: ad levhasının altındaki çizgiler adın üstünden geçmez.
  return { ...s, pages: s.pages.map((p) => ({ ...(p.cerceve ? { cerceve: { ...p.cerceve, c: "#444444" } } : {}), ...(p.desen && /defter/.test(p.desen.k) ? { desen: { ...p.desen, c: "#BBBBBB" } } : {}), els: p.els.filter((e) => e.id !== ZEMIN && !(e.t === "cizim" && e.key.startsWith("zemin-"))).map((e): El => {
    if (e.t === "cizim") return e.mode === "golge" ? e : { ...e, mode: "cizgi", renk: undefined };
    if (e.t === "art") return e.mode === "golge" ? { ...e, tint: "#9A9A9A" } : { ...e, mode: "boyama", tint: undefined };
    if (e.t === "text") return { ...e, color: "#222222", ...(e.kontur ? { kontur: "#FFFFFF" } : {}), golge: undefined };
    if (e.t === "shape") return { ...e, fill: e.fill === INK ? INK : /^#fff(fff)?$/i.test(e.fill ?? "") || (s.kilif && e.fill) ? "#FFFFFF" : undefined, stroke: e.stroke ? (e.stroke === INK ? INK : "#777777") : e.fill === INK || /^#fff(fff)?$/i.test(e.fill ?? "") ? undefined : "#444444", sw: Math.min(e.sw ?? 1.2, 2) };
    if (e.t === "path") return { ...e, stroke: "#333333", fill: undefined };
    if (e.t === "takvim") return { ...e, vurgu: "#444444", koyu: "#222222", dolgu: "#FFFFFF", panel: e.panel && "#FFFFFF" };
    return e;
  }) })) };
}
