import type { ActData, Printable } from "../lib/activity-sema.ts";
import { imageKey } from "../lib/activity.ts";
import { LINE, textWidth, wrap } from "./draw.ts";
import { rng, shuffle } from "./sheets.ts";
import type { El, Page, Scene } from "./types.ts";

/** Etkinlik materyallerinin A4 sayfaları. Süs çizimi kullanılmaz; görseller yalnızca görsel kütüphanesinden gelir. */
const INK = "#2F2E41", SOFT = "#8A8796", LINE_C = "#C9C4D0", TONE = "#C4502B", W = 595, H = 842, M = 40, CW = W - M * 2;
type Img = (subject: string) => string | undefined;
export function activityScene(d: Pick<ActData, "printable_materials" | "images">): Scene | null {
  const img: Img = (t) => d.images[imageKey(t)], pages = d.printable_materials.flatMap((p, i) => sheetPages(p, img, i));
  return pages.length ? { w: W, h: H, pages } : null;
}
export function sheetPages(p: Printable, img: Img, seed = 0): Page[] {
  let k = 0; const r = rng(seed * 31 + 7), id = () => `m${seed}-${++k}`;
  /** Kutunun içine sığana kadar küçülen, ortalanmış metin. Taşmaz; en küçük puntoda da sığmazsa sondan kısaltılır. */
  const text = (x: number, y: number, w: number, h: number, t: string, max: number, o: { bold?: boolean; align?: "left" | "center" | "right"; color?: string; top?: boolean; min?: number } = {}): El => {
    let size = max, l = wrap(t, size, w, o.bold); const min = o.min ?? 9, bad = () => l.length * size * LINE > h || l.some((q) => textWidth(q, size, o.bold) > w + 0.5);
    while (size > min && bad()) { size = Math.max(min, size - 0.5); l = wrap(t, size, w, o.bold); }
    const cap = Math.max(1, Math.floor(h / (size * LINE))); if (l.length > cap) { l = l.slice(0, cap); l[cap - 1] = l[cap - 1].replace(/.{0,2}$/, "…"); }
    const th = l.length * size * LINE; return { id: id(), t: "text", x, y: o.top ? y : y + (h - th) / 2, w, h: th, text: l.join("\n"), size, bold: o.bold, align: o.align ?? "center", color: o.color ?? INK };
  };
  const box = (x: number, y: number, w: number, h: number, o: { dash?: number; r?: number; stroke?: string; sw?: number; fill?: string } = {}): El => ({ id: id(), t: "shape", shape: "dikdortgen", x, y, w, h, stroke: o.stroke ?? LINE_C, sw: o.sw ?? 1.4, r: o.r ?? 12, dash: o.dash, fill: o.fill });
  const dot = (x: number, y: number, s = 12): El => ({ id: id(), t: "shape", shape: "daire", x: x - s / 2, y: y - s / 2, w: s, h: s, fill: INK });
  const ring = (x: number, y: number, s: number): El => ({ id: id(), t: "shape", shape: "daire", x, y, w: s, h: s, stroke: INK, sw: 1.6 });
  const rule = (x: number, y: number, w: number): El => ({ id: id(), t: "path", d: `M0 0L${w} 0`, vw: w, vh: 1, x, y, w, h: 1, stroke: LINE_C, sw: 1.2 });
  /** Çizim yoksa boş çerçeve değil, ne beklendiği yazılır; böyle bir sayfa zaten yayına ve incelemeye gidemez. */
  const pic = (t: string, x: number, y: number, w: number, h: number): El[] => { if (!t.trim()) return []; const path = img(t); return path ? [{ id: id(), t: "image", path, x, y, w, h }] : [box(x, y, w, h, { dash: 5, r: 8 }), text(x + 6, y + 6, w - 12, h - 12, `Çizim bekleniyor: ${t}`, 11, { color: SOFT, min: 7 })]; };
  const page = (els: El[]): Page => ({ els: [
    text(M, 26, 300, 16, "Adım: ........................................................", 11, { align: "left", color: "#6F6C7D" }), text(W - M - 200, 26, 200, 16, "Tarih: ...... / ...... / ..........", 11, { align: "right", color: "#6F6C7D" }),
    text(M, 50, CW, 32, p.title || "Çalışma sayfası", 23, { bold: true }), text(M + 20, 84, CW - 40, 34, p.instruction, 14, { color: "#55526A" }), { id: id(), t: "shape", shape: "dikdortgen", x: M, y: 122, w: CW, h: 2, fill: TONE },
    ...els, text(M, H - 32, CW, 12, "minikfikirler.com  •  Sınıf içi kullanım içindir", 8, { color: SOFT })] });
  const T = 138, B = H - 44, AH = B - T, items = p.items;
  switch (p.type) {
    case "boyama": return [page(pic(p.image, M, T, CW, AH))];
    case "ciz": return [page([box(M, T, CW, p.image ? AH : AH - 70, { sw: 2 }), ...(p.image ? [] : [text(M, B - 62, 120, 20, "Çizimimi anlatıyorum:", 11, { align: "left", color: SOFT }), rule(M, B - 20, CW)])])];
    case "deney": {
      const h = (AH - 24) / 2, w = (CW - 16) / 2; return [page([["1", "Tahminim", "Ne olacağını düşünüyorsun? Çiz."], ["2", "Deniyorum", "Neler kullandın? Çiz."], ["3", "Gözlemim", "Ne gördün? Çiz."], ["4", "Sonuç", "Neden böyle oldu? Anlat, öğretmenin yazsın."]].flatMap(([n, a, b], i) => { const x = M + (i % 2) * (w + 16), y = T + Math.floor(i / 2) * (h + 16); return [box(x, y, w, h, { sw: 2 }), ring(x + 10, y + 10, 26), text(x + 10, y + 10, 26, 26, n, 15, { bold: true }), text(x + 44, y + 8, w - 54, 20, a, 15, { bold: true, align: "left" }), text(x + 44, y + 27, w - 54, 26, b, 10, { align: "left", top: true, color: "#55526A" }), ...(i === 3 ? [0, 1, 2].map((j) => rule(x + 16, y + h - 24 - j * 28, w - 32)) : [])]; }))];
    }
    case "gozlem": {
      const n = Math.max(1, items.length), h = Math.min(190, (AH - 26) / n), a = 170, w = (CW - a) / 2, els: El[] = [text(M + a, T, w, 22, "Çizdim", 13, { bold: true }), text(M + a + w, T, w, 22, "Fark ettim", 13, { bold: true })];
      items.forEach((it, i) => { const y = T + 26 + i * h; els.push(box(M, y, CW, h - 8, { sw: 1.6 }), { ...rule(M + a, y, 1), d: `M0 0L0 ${h - 8}`, vw: 1, vh: h - 8, w: 1, h: h - 8 } as El, { ...rule(M + a + w, y, 1), d: `M0 0L0 ${h - 8}`, vw: 1, vh: h - 8, w: 1, h: h - 8 } as El); const has = it.image && img(it.image); if (has) els.push(...pic(it.image, M + 10, y + 8, a - 20, h - 48)); els.push(text(M + 8, has ? y + h - 38 : y + 8, a - 16, has ? 26 : h - 24, it.label || it.text, has ? 13 : 16, { bold: true })); });
      return [page(els)];
    }
    case "eslestirme": {
      const n = items.length, h = Math.min(150, AH / Math.max(1, n)), s = Math.min(h - 14, 150), right = shuffleNot(items, r), els: El[] = [];
      const cell = (x: number, y: number, t: string, l: string) => [box(x, y, s + 20, h - 10), ...pic(t, x + 10, y + 6, s, h - 10 - (l ? 30 : 12)), ...(l ? [text(x + 6, y + h - 32, s + 8, 18, l, 12, { bold: true })] : [])];
      items.forEach((it, i) => { const y = T + i * h, q = right[i], x2 = W - M - s - 20; els.push(...cell(M, y, it.image, it.label), dot(M + s + 36, y + (h - 10) / 2), dot(x2 - 16, y + (h - 10) / 2), ...cell(x2, y, q.pair_image, q.pair_label)); }); return [page(els)];
    }
    case "sayi": {
      const n = items.length, h = Math.min(130, AH / Math.max(1, n)), els: El[] = [];
      items.forEach((it, i) => { const y = T + i * h, c = Math.max(1, Math.min(10, it.count)), w = CW - 110, cols = c > 5 ? Math.ceil(c / 2) : c, rows = c > 5 ? 2 : 1, s = Math.min((w - 16) / cols, (h - 22) / rows, 96); els.push(box(M, y, w, h - 10)); for (let j = 0; j < c; j++) els.push(...pic(it.image, M + 8 + (j % cols) * s, y + (h - 10 - rows * s) / 2 + Math.floor(j / cols) * s, s - 6, s - 6)); els.push(box(W - M - 90, y, 90, h - 10, { sw: 2 })); }); return [page(els)];
    }
    case "kes-yapistir": {
      const g = p.groups.slice(0, 3), gh = 290, gw = (CW - (g.length - 1) * 12) / Math.max(1, g.length), els: El[] = g.flatMap((n, i) => [box(M + i * (gw + 12), T, gw, gh, { sw: 2 }), text(M + i * (gw + 12) + 8, T + 8, gw - 16, 26, n, 16, { bold: true })]), cols = items.length > 6 ? 4 : 3, rows = Math.ceil(items.length / cols), cw = CW / cols, top = T + gh + 34, ch = Math.min(150, (B - top) / Math.max(1, rows));
      els.push(text(M, T + gh + 8, CW, 18, "Kesik çizgilerden kesin.", 11, { align: "left", color: SOFT })); shuffle(items, r).forEach((it, i) => { const x = M + (i % cols) * cw, y = top + Math.floor(i / cols) * ch; els.push(box(x, y, cw, ch, { dash: 6, r: 0, stroke: "#6F6C7D" }), ...pic(it.image, x + 10, y + 8, cw - 20, ch - (it.label ? 34 : 16)), ...(it.label ? [text(x + 6, y + ch - 25, cw - 12, 18, it.label, 12, { bold: true })] : [])); }); return [page(els)];
    }
    case "sirala": {
      const cols = items.length > 4 ? 3 : 2, rows = Math.ceil(items.length / cols), cw = CW / cols, ch = Math.min(cols === 3 ? 250 : 310, AH / rows), els: El[] = [];
      shuffleNot(items, r).forEach((it, i) => { const x = M + (i % cols) * cw, y = T + Math.floor(i / cols) * ch; els.push(box(x + 4, y + 4, cw - 8, ch - 8, { dash: 6, r: 6, stroke: "#6F6C7D" }), ...pic(it.image, x + 14, y + 14, cw - 28, ch - 74), ring(x + cw / 2 - 20, y + ch - 54, 40)); }); return [page(els)];
    }
    case "kart": {
      const out: Page[] = [], cw = CW / 2, ch = AH / 2; for (let q = 0; q < items.length; q += 4) out.push(page(items.slice(q, q + 4).flatMap((it, i) => { const x = M + (i % 2) * cw, y = T + Math.floor(i / 2) * ch, tx = it.text ? 46 : 0; return [box(x, y, cw, ch, { dash: 6, r: 0, stroke: "#6F6C7D" }), ...pic(it.image, x + 16, y + 14, cw - 32, ch - 58 - tx), text(x + 12, y + ch - 42 - tx, cw - 24, 28, it.label, 20, { bold: true }), ...(tx ? [text(x + 14, y + ch - 56, cw - 28, 44, it.text, 11.5, { color: "#55526A" })] : [])]; }))); return out;
    }
  }
}
/** Sırası değişmemiş dizi, eşleştirme ve sıralamayı anlamsızlaştırır. */
function shuffleNot<T>(a: readonly T[], r: () => number): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * i); [b[i], b[j]] = [b[j], b[i]]; } return b; } // Sattolo: hiçbir öğe kendi yerinde kalmaz, eşler karşı karşıya gelmez
/** PDF'ten önce: her öğe sayfanın içinde mi, metin kutusuna sığıyor mu, çizimler tamam mı? */
export function sheetProblems(s: Scene, has: (path: string) => boolean = () => true): string[] {
  const out: string[] = []; s.pages.forEach((p, i) => p.els.forEach((e) => { if (e.x < -1 || e.y < -1 || e.x + e.w > s.w + 1 || e.y + e.h > s.h + 1) out.push(`${i + 1}. sayfada taşan öğe var`); if (e.t === "text" && !e.kavis && e.text.split("\n").some((l) => textWidth(l, e.size, e.bold, e.font, e.ara) > e.w + 1)) out.push(`${i + 1}. sayfada satırına sığmayan metin var`); if (e.t === "image" && !has(e.path)) out.push(`${i + 1}. sayfadaki çizim açılamadı`); })); return [...new Set(out)];
}
