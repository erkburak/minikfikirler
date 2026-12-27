import { artPaths, ell, poly, rr } from "./art.ts";
import type { El, TextEl } from "./types.ts";
import widths from "./widths.json" with { type: "json" };

const table = widths as unknown as { n: Record<string, number>; b: Record<string, number> };
export const textWidth = (s: string, size: number, bold?: boolean) => {
  const m = bold ? table.b : table.n;
  let w = 0;
  for (const ch of s) w += m[ch] ?? 600;
  return (w * size) / 1000;
};
/** Fontta bulunmayan karakterler (emoji vb.) PDF'i bozmasın diye ayıklanır. */
export const cleanText = (s: string) => [...s.replace(/\t/g, "  ").replace(/\r/g, "")].filter((c) => c === "\n" || table.n[c] !== undefined).join("");

export function wrap(text: string, size: number, maxW: number, bold?: boolean): string[] {
  const out: string[] = [];
  for (const para of cleanText(text).split("\n")) {
    let line = "";
    for (let word of para.split(" ")) {
      const next = line ? line + " " + word : word;
      if (textWidth(next, size, bold) <= maxW) { line = next; continue; }
      if (line) out.push(line);
      while (word.length > 1 && textWidth(word, size, bold) > maxW) { // sığmayan uzun kelimeyi böl
        let i = word.length - 1;
        while (i > 1 && textWidth(word.slice(0, i), size, bold) > maxW) i--;
        out.push(word.slice(0, i)); word = word.slice(i);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}
export const LINE = 1.28;
export function textLines(e: TextEl) {
  return wrap(e.text, e.size, e.w, e.bold).map((s, i) => {
    const w = textWidth(s, e.size, e.bold);
    return { s, x: e.align === "center" ? (e.w - w) / 2 : e.align === "right" ? e.w - w : 0, y: e.size * (0.98 + i * LINE) };
  });
}

export type Draw = { d: string; fill?: string; stroke?: string; sw?: number; dash?: number; sx: number; sy: number; dx?: number; dy?: number };
/** Metin ve fotoğraf dışındaki her öğeyi yol listesine indirger; ekran ve PDF aynı listeyi çizer. */
export function elementPaths(e: El): Draw[] {
  if (e.t === "art") {
    const c = e.kes, s = (Math.min(e.w, e.h) / 100) * (c === undefined ? 1 : 2), dx = c === undefined ? (e.w - 100 * s) / 2 : -(c % 2) * e.w, dy = c === undefined ? (e.h - 100 * s) / 2 : -Math.floor(c / 2) * e.h;
    return artPaths(e.art, e.mode, e.tint).map((q) => ({ d: q.d, fill: q.f, stroke: q.s, sw: q.w, sx: e.flip ? -s : s, sy: s, dx: e.flip ? dx + 100 * s : dx, dy }));
  }
  if (e.t === "path") return [{ d: e.d, fill: e.fill, stroke: e.stroke, sw: e.sw, dash: e.dash, sx: e.w / e.vw, sy: e.h / e.vh }];
  if (e.t !== "shape") return [];
  const { w, h } = e, u = { fill: e.fill, stroke: e.stroke, sw: e.sw ?? 1.5, dash: e.dash, sx: 1, sy: 1 };
  const fit = (sides: number, inner?: number) => [{ ...u, d: poly(w / 2, h / 2, Math.min(w, h) / 2, sides, -90, inner) }];
  switch (e.shape) {
    case "dikdortgen": return [{ ...u, d: rr(0, 0, w, h, e.r ?? 0) }];
    case "daire": return [{ ...u, d: ell(w / 2, h / 2, w / 2, h / 2) }];
    case "ucgen": return [{ ...u, d: `M${w / 2} 0L${w} ${h}H0Z` }];
    case "baklava": return [{ ...u, d: `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z` }];
    case "yildiz": return fit(5, Math.min(w, h) / 4.6);
    case "besgen": return fit(5);
    case "altigen": return fit(6);
    case "kalp": return [{ ...u, d: `M${w / 2} ${h}C${-w * 0.3} ${h * 0.5} ${w * 0.1} ${-h * 0.25} ${w / 2} ${h * 0.22}C${w * 0.9} ${-h * 0.25} ${w * 1.3} ${h * 0.5} ${w / 2} ${h}Z` }];
  }
}
