import { artPaths } from "./art.ts";
import { sekilYolu, type Draw } from "./sekiller.ts";
import type { El, TextEl } from "./types.ts";
import { gorunen, YAZILAR, type YaziTipi } from "./yazilar.ts";
import widths from "./widths.json" with { type: "json" };

const table = widths as unknown as Record<"n" | "b" | YaziTipi, Record<string, number>>;
export const textWidth = (s: string, size: number, bold?: boolean, font?: YaziTipi, ara = 0) => {
  const m = table[font ?? (bold ? "b" : "n")];
  let w = 0;
  for (const ch of gorunen(s, font)) w += (m[ch] ?? 600) + ara * 10;
  return (w * size) / 1000;
};
/** Fontta bulunmayan karakterler (emoji vb.) PDF'i bozmasın diye ayıklanır. */
export const cleanText = (s: string) => [...s.replace(/\t/g, "  ").replace(/\r/g, "")].filter((c) => c === "\n" || table.n[c] !== undefined).join("");

export function wrap(text: string, size: number, maxW: number, bold?: boolean, font?: YaziTipi, ara = 0): string[] {
  const out: string[] = [], tw = (s: string) => textWidth(s, size, bold, font, ara);
  for (const para of cleanText(gorunen(text, font)).split("\n")) {
    let line = "";
    for (let word of para.split(" ")) {
      const next = line ? line + " " + word : word;
      if (tw(next) <= maxW) { line = next; continue; }
      if (line) out.push(line);
      while (word.length > 1 && tw(word) > maxW) { // sığmayan uzun kelimeyi böl
        let i = word.length - 1;
        while (i > 1 && tw(word.slice(0, i)) > maxW) i--;
        out.push(word.slice(0, i)); word = word.slice(i);
      }
      line = word;
    }
    out.push(line);
  }
  return out;
}
export const LINE = 1.28;
export const satirAraligi = (f?: YaziTipi) => (f ? YAZILAR[f].sat : LINE), taban = (f?: YaziTipi) => (f ? YAZILAR[f].ust : 0.98);
export function textLines(e: TextEl) {
  return wrap(e.text, e.size, e.w, e.bold, e.font, e.ara).map((s, i) => {
    const w = textWidth(s, e.size, e.bold, e.font, e.ara);
    return { s, x: e.align === "center" ? (e.w - w) / 2 : e.align === "right" ? e.w - w : 0, y: e.size * (taban(e.font) + i * satirAraligi(e.font)) };
  });
}
/** Yaya dizilen yazının ölçüsü: tek satır, açı ve yarıçap */
function yay(e: TextEl) { const s = cleanText(gorunen(e.text, e.font)).replace(/\s+/g, " ").trim() || " ", W = textWidth(s, e.size, e.bold, e.font, e.ara), aci = Math.max(0.05, (Math.min(100, Math.abs(e.kavis ?? 0)) / 100) * 3.6), R = W / aci, yari = aci / 2; return { s, W, R, derin: R * (1 - Math.cos(Math.min(yari, Math.PI))), en: yari < Math.PI / 2 ? 2 * R * Math.sin(yari) : 2 * R }; }
/** Yazının basılacak parçaları. Düz yazıda satırlar, yay ve harf aralığında tek tek harfler: (x, y) taban çizgisi, r derece, dx dönmeden sonraki kayma. */
export type Parca = { s: string; x: number; y: number; r: number; dx: number };
export function yaziParcalari(e: TextEl): Parca[] {
  const font = e.font, harf = (c: string) => textWidth(c, e.size, e.bold, font, e.ara);
  if (e.kavis) {
    const { s, W, R, derin } = yay(e), ust = e.kavis > 0, y0 = e.size * taban(font) + (ust ? 0 : derin); let p = 0;
    return [...s].map((c) => { const w = harf(c), a = (p + w / 2 - W / 2) / R; p += w; const d = R * (1 - Math.cos(a)); return { s: c, x: e.w / 2 + R * Math.sin(a), y: ust ? y0 + d : y0 - d, r: ((ust ? a : -a) * 180) / Math.PI, dx: -w / 2 }; }).filter((q) => q.s !== " ");
  }
  if (!e.ara) return textLines(e).filter((l) => l.s).map((l) => ({ s: l.s, x: l.x, y: l.y, r: 0, dx: 0 }));
  return textLines(e).flatMap((l) => { let x = l.x; return [...l.s].map((c) => { const q = { s: c, x, y: l.y, r: 0, dx: 0 }; x += harf(c); return q; }).filter((q) => q.s !== " "); });
}
/** Yazı kutusunun boyunu içeriğe uydurur; yay biçiminde eni de belirler, ortası yerinde kalır. */
export function sigdir<T extends El>(e: T): T {
  if (e.t !== "text") return e;
  if (e.kavis) { const q = yay(e), w = Math.max(e.size, q.en + e.size * 0.6); return { ...e, x: e.x + (e.w - w) / 2, w, h: q.derin + e.size * satirAraligi(e.font) }; }
  return { ...e, h: Math.max(1, textLines(e).length) * e.size * satirAraligi(e.font) };
}
/** Verilen ene tek satırda sığan en büyük punto */
export const enBuyuk = (s: string, w: number, max: number, font?: YaziTipi, bold = true) => Math.max(8, Math.min(max, (w * 0.97) / Math.max(0.01, textWidth(cleanText(s), 1, bold, font))));

export type { Draw };
/** Metin, fotoğraf ve resimli çizim dışındaki her öğeyi yol listesine indirger; ekran ve PDF aynı listeyi çizer. */
export function elementPaths(e: El): Draw[] {
  if (e.t === "art") {
    const c = e.kes, s = (Math.min(e.w, e.h) / 100) * (c === undefined ? 1 : 2), dx = c === undefined ? (e.w - 100 * s) / 2 : -(c % 2) * e.w, dy = c === undefined ? (e.h - 100 * s) / 2 : -Math.floor(c / 2) * e.h;
    return artPaths(e.art, e.mode, e.tint).map((q) => ({ d: q.d, fill: q.f, stroke: q.s, sw: q.w, sx: e.flip ? -s : s, sy: s, dx: e.flip ? dx + 100 * s : dx, dy }));
  }
  if (e.t === "path") return [{ d: e.d, fill: e.fill, stroke: e.stroke, sw: e.sw, dash: e.dash, sx: e.w / e.vw, sy: e.h / e.vh }];
  return e.t === "shape" ? [{ d: sekilYolu(e.shape, e.w, e.h, e.r), fill: e.shape === "cizgi" ? undefined : e.fill, stroke: e.stroke, sw: e.sw ?? 1.5, dash: e.dash, sx: 1, sy: 1 }] : [];
}
