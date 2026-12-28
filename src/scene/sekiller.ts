import { poly, rr } from "./art.ts";
import type { Cerceve, Desen, Page, ShapeKind } from "./types.ts";
import { ZEMIN } from "./types.ts";

export type Draw = { d: string; fill?: string; stroke?: string; sw?: number; dash?: number; sx: number; sy: number; dx?: number; dy?: number; op?: number };
const n = (v: number) => Math.round(v * 100) / 100;
/** Yalnızca C/Q/L komutlarıyla çizilen elips; kırpma yolu olarak da kullanılır. */
export const oval = (x: number, y: number, w: number, h: number) => { const a = w / 2, b = h / 2, k = 0.5523, cx = x + a, cy = y + b; return `M${n(x)} ${n(cy)}C${n(x)} ${n(cy - b * k)} ${n(cx - a * k)} ${n(y)} ${n(cx)} ${n(y)}C${n(cx + a * k)} ${n(y)} ${n(x + w)} ${n(cy - b * k)} ${n(x + w)} ${n(cy)}C${n(x + w)} ${n(cy + b * k)} ${n(cx + a * k)} ${n(y + h)} ${n(cx)} ${n(y + h)}C${n(cx - a * k)} ${n(y + h)} ${n(x)} ${n(cy + b * k)} ${n(x)} ${n(cy)}Z`; };
/** Kenarı kutunun içinde kalan, köşe sayısı k olan yıldız ya da çokgen; en ve boy ayrı ayrı esner. */
const cokgen = (w: number, h: number, k: number, ic = 1, rot = -90) => Array.from({ length: ic < 1 ? k * 2 : k }, (_, i) => { const a = ((rot + (360 / (ic < 1 ? k * 2 : k)) * i) * Math.PI) / 180, q = ic < 1 && i % 2 ? ic : 1; return `${i ? "L" : "M"}${n(w / 2 + (w / 2) * q * Math.cos(a))} ${n(h / 2 + (h / 2) * q * Math.sin(a))}`; }).join("") + "Z";
/** Çevresi tomurcuklu daire: rozet ve çiçek */
const tomurcuk = (w: number, h: number, k: number, ic: number, dis: number) => { const p = (a: number, q: number) => `${n(w / 2 + (w / 2) * q * Math.cos(a))} ${n(h / 2 + (h / 2) * q * Math.sin(a))}`, s = (2 * Math.PI) / k; let d = `M${p(-Math.PI / 2 - s / 2, ic)}`; for (let i = 0; i < k; i++) { const a = -Math.PI / 2 + i * s; d += `C${p(a - s * 0.42, dis)} ${p(a + s * 0.42, dis)} ${p(a + s / 2, ic)}`; } return d + "Z"; };
/** Şeklin yolu: w×h kutusunu doldurur. */
export function sekilYolu(k: ShapeKind | "yuvarlak", w: number, h: number, r = 0): string {
  const x = (q: number) => n(q * w), y = (q: number) => n(q * h), m = Math.min(w, h);
  switch (k) {
    case "dikdortgen": return rr(0, 0, w, h, r);
    case "yuvarlak": { const q = n(m * 0.12); return `M${q} 0L${n(w - q)} 0Q${n(w)} 0 ${n(w)} ${q}L${n(w)} ${n(h - q)}Q${n(w)} ${n(h)} ${n(w - q)} ${n(h)}L${q} ${n(h)}Q0 ${n(h)} 0 ${n(h - q)}L0 ${q}Q0 0 ${q} 0Z`; }
    case "daire": return oval(0, 0, w, h);
    case "ucgen": return `M${w / 2} 0L${w} ${h}L0 ${h}Z`;
    case "baklava": return `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`;
    case "yildiz": return poly(w / 2, h / 2, m / 2, 5, -90, m / 4.6);
    case "besgen": return poly(w / 2, h / 2, m / 2, 5);
    case "altigen": return poly(w / 2, h / 2, m / 2, 6);
    case "kalp": return `M${w / 2} ${h}C${-w * 0.3} ${h * 0.5} ${w * 0.1} ${-h * 0.25} ${w / 2} ${h * 0.22}C${w * 0.9} ${-h * 0.25} ${w * 1.3} ${h * 0.5} ${w / 2} ${h}Z`;
    case "sekizgen": return cokgen(w, h, 8, 1, -67.5);
    case "yildiz4": { const c = `${x(0.5)} ${y(0.5)}`; return `M${x(0.5)} 0Q${c} ${w} ${y(0.5)}Q${c} ${x(0.5)} ${h}Q${c} 0 ${y(0.5)}Q${c} ${x(0.5)} 0Z`; }
    case "yildiz6": return cokgen(w, h, 6, 0.58);
    case "patlama": return cokgen(w, h, 14, 0.76);
    case "rozet": return tomurcuk(w, h, 14, 0.9, 1.06);
    case "cicek": return tomurcuk(w, h, 6, 0.52, 1.24);
    case "bulut": return `M${x(0.2)} ${y(0.95)}C${x(-0.05)} ${y(0.97)} ${x(-0.05)} ${y(0.5)} ${x(0.16)} ${y(0.5)}C${x(0.1)} ${y(0.12)} ${x(0.42)} ${y(0.02)} ${x(0.5)} ${y(0.24)}C${x(0.62)} ${y(-0.02)} ${x(0.92)} ${y(0.1)} ${x(0.84)} ${y(0.44)}C${x(1.06)} ${y(0.46)} ${x(1.05)} ${y(0.97)} ${x(0.8)} ${y(0.95)}Z`;
    case "balon": return `M${x(0.12)} 0L${x(0.88)} 0Q${w} 0 ${w} ${y(0.16)}L${w} ${y(0.62)}Q${w} ${y(0.78)} ${x(0.88)} ${y(0.78)}L${x(0.42)} ${y(0.78)}L${x(0.2)} ${h}L${x(0.24)} ${y(0.78)}L${x(0.12)} ${y(0.78)}Q0 ${y(0.78)} 0 ${y(0.62)}L0 ${y(0.16)}Q0 0 ${x(0.12)} 0Z`;
    case "dusunce": return `M${x(0.22)} ${y(0.72)}C${x(0)} ${y(0.74)} ${x(-0.04)} ${y(0.36)} ${x(0.16)} ${y(0.36)}C${x(0.12)} ${y(0.06)} ${x(0.42)} ${y(-0.02)} ${x(0.5)} ${y(0.16)}C${x(0.62)} ${y(-0.04)} ${x(0.92)} ${y(0.06)} ${x(0.84)} ${y(0.34)}C${x(1.06)} ${y(0.36)} ${x(1.02)} ${y(0.74)} ${x(0.78)} ${y(0.72)}Z` + oval(w * 0.2, h * 0.78, w * 0.13, h * 0.12) + oval(w * 0.09, h * 0.91, w * 0.08, h * 0.08);
    case "serit": return `M${x(0.1)} 0L${x(0.9)} 0L${x(0.9)} ${y(0.2)}L${w} ${y(0.2)}L${x(0.94)} ${y(0.6)}L${w} ${h}L${x(0.82)} ${h}L${x(0.82)} ${y(0.8)}L${x(0.18)} ${y(0.8)}L${x(0.18)} ${h}L0 ${h}L${x(0.06)} ${y(0.6)}L0 ${y(0.2)}L${x(0.1)} ${y(0.2)}Z`;
    case "ok": return `M0 ${y(0.3)}L${x(0.6)} ${y(0.3)}L${x(0.6)} 0L${w} ${y(0.5)}L${x(0.6)} ${h}L${x(0.6)} ${y(0.7)}L0 ${y(0.7)}Z`;
    case "ciftok": return `M0 ${y(0.5)}L${x(0.28)} 0L${x(0.28)} ${y(0.3)}L${x(0.72)} ${y(0.3)}L${x(0.72)} 0L${w} ${y(0.5)}L${x(0.72)} ${h}L${x(0.72)} ${y(0.7)}L${x(0.28)} ${y(0.7)}L${x(0.28)} ${h}Z`;
    case "arti": return `M${x(0.33)} 0L${x(0.67)} 0L${x(0.67)} ${y(0.33)}L${w} ${y(0.33)}L${w} ${y(0.67)}L${x(0.67)} ${y(0.67)}L${x(0.67)} ${h}L${x(0.33)} ${h}L${x(0.33)} ${y(0.67)}L0 ${y(0.67)}L0 ${y(0.33)}L${x(0.33)} ${y(0.33)}Z`;
    case "yarimdaire": return `M0 ${h}C0 ${y(-0.33)} ${w} ${y(-0.33)} ${w} ${h}Z`;
    case "ceyrek": return `M0 ${h}L0 0C${x(0.55)} 0 ${w} ${y(0.45)} ${w} ${h}Z`;
    case "damla": return `M${x(0.5)} 0C${x(0.62)} ${y(0.26)} ${w} ${y(0.44)} ${w} ${y(0.67)}C${w} ${y(0.87)} ${x(0.78)} ${h} ${x(0.5)} ${h}C${x(0.22)} ${h} 0 ${y(0.87)} 0 ${y(0.67)}C0 ${y(0.44)} ${x(0.38)} ${y(0.26)} ${x(0.5)} 0Z`;
    case "hilal": return `M${x(0.72)} ${y(0.02)}C${x(0.2)} ${y(-0.06)} 0 ${y(0.26)} 0 ${y(0.5)}C0 ${y(0.74)} ${x(0.2)} ${y(1.06)} ${x(0.72)} ${y(0.98)}C${x(0.26)} ${y(0.82)} ${x(0.26)} ${y(0.18)} ${x(0.72)} ${y(0.02)}Z`;
    case "yamuk": return `M${x(0.2)} 0L${x(0.8)} 0L${w} ${h}L0 ${h}Z`;
    case "paralel": return `M${x(0.24)} 0L${w} 0L${x(0.76)} ${h}L0 ${h}Z`;
    case "etiket": return `M${x(0.18)} 0L${x(0.94)} 0Q${w} 0 ${w} ${y(0.1)}L${w} ${y(0.9)}Q${w} ${h} ${x(0.94)} ${h}L${x(0.18)} ${h}L0 ${y(0.5)}Z`;
    case "flama": return `M0 0L${w} 0L${w} ${y(0.72)}L${x(0.5)} ${h}L0 ${y(0.72)}Z`;
    case "kemer": return `M0 ${h}L0 ${y(0.42)}C0 ${y(-0.14)} ${w} ${y(-0.14)} ${w} ${y(0.42)}L${w} ${h}Z`;
    case "dalga": return `M0 0L${w} 0L${w} ${y(0.88)}C${x(0.84)} ${y(1.02)} ${x(0.68)} ${y(1.02)} ${x(0.5)} ${y(0.9)}C${x(0.34)} ${y(0.8)} ${x(0.16)} ${y(0.8)} 0 ${y(0.92)}Z`;
    case "cizgi": return `M0 ${h / 2}L${w} ${h / 2}`;
  }
}

/** Aynı sayfa her çizimde aynı görünsün diye sabit tohumlu rastgelelik */
const rast = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const CANLI = ["#F2836B", "#F9CF6A", "#7FC8A9", "#7CB8E4", "#B79CE0"];
const yer = (w: number, h: number, a: number, f: (x: number, y: number, i: number) => string) => { let d = "", i = 0; for (let r = 0, y = a / 2; y < h + a / 2; y += a, r++) for (let x = r % 2 ? a : a / 2; x < w + a / 2; x += a) d += f(x, y, i++); return d; };
const kay = (d: string, dx: number, dy: number) => { let i = 0; return d.replace(/-?\d+(\.\d+)?/g, (q) => String(n(+q + (i++ % 2 ? dy : dx)))); };
export const DESENLER: [Desen, string][] = [["puan", "Puantiye"], ["iripuan", "İri puan"], ["cizgili", "Çizgili"], ["capraz", "Çapraz"], ["kareli", "Pötikare"], ["yildiz", "Yıldızlı"], ["kalp", "Kalpli"], ["cicek", "Çiçekli"], ["konfeti", "Konfeti"], ["dalga", "Dalgalı"], ["zikzak", "Zikzak"], ["bulut", "Bulutlu"], ["tepe", "Tepeler"], ["isin", "Güneş ışını"], ["defter", "Defter çizgisi"], ["kareli-defter", "Kareli defter"]];
function desen(p: NonNullable<Page["desen"]>, w: number, h: number): Draw[] {
  const c = p.c, b = p.b ?? 1, D = (d: string, o: Partial<Draw> = {}): Draw => ({ d, fill: c, sx: 1, sy: 1, ...o }), L = (d: string, sw: number, o: Partial<Draw> = {}): Draw => ({ d, stroke: c, sw, sx: 1, sy: 1, ...o });
  switch (p.k) {
    case "puan": return [D(yer(w, h, 26 * b, (x, y) => oval(x - 3 * b, y - 3 * b, 6 * b, 6 * b)))];
    case "iripuan": return [D(yer(w, h, 74 * b, (x, y) => oval(x - 17 * b, y - 17 * b, 34 * b, 34 * b)))];
    case "cizgili": { const a = 34 * b; let d = ""; for (let x = 0; x < w; x += a * 2) d += `M${n(x)} 0L${n(Math.min(w, x + a))} 0L${n(Math.min(w, x + a))} ${h}L${n(x)} ${h}Z`; return [D(d)]; }
    case "capraz": { let d = ""; for (let x = -h; x < w; x += 30 * b) { const a = Math.max(0, -x), z = Math.min(h, w - x); if (z > a) d += `M${n(x + a)} ${n(a)}L${n(x + z)} ${n(z)}`; } return [L(d, 5 * b)]; }
    case "kareli": { const a = 26 * b; let d = "", e = ""; for (let x = 0; x < w; x += a * 2) d += `M${n(x)} 0L${n(Math.min(w, x + a))} 0L${n(Math.min(w, x + a))} ${h}L${n(x)} ${h}Z`; for (let y = 0; y < h; y += a * 2) e += `M0 ${n(y)}L${w} ${n(y)}L${w} ${n(Math.min(h, y + a))}L0 ${n(Math.min(h, y + a))}Z`; return [D(d, { op: 0.5 }), D(e, { op: 0.5 })]; }
    case "yildiz": return [D(yer(w, h, 58 * b, (x, y, i) => poly(x, y, (i % 3 ? 6 : 10) * b, 5, -90 + (i % 5) * 12, (i % 3 ? 2.8 : 4.6) * b)))];
    case "kalp": return [D(yer(w, h, 54 * b, (x, y) => kay(sekilYolu("kalp", 16 * b, 15 * b), x - 8 * b, y - 8 * b)))];
    case "cicek": return [D(yer(w, h, 66 * b, (x, y) => kay(sekilYolu("cicek", 22 * b, 22 * b), x - 11 * b, y - 11 * b))), D(yer(w, h, 66 * b, (x, y) => oval(x - 3.4 * b, y - 3.4 * b, 6.8 * b, 6.8 * b)), { fill: "#FFFFFF" })];
    case "konfeti": { const r = rast(97), l = CANLI.map(() => ""); const say = Math.round((w * h) / (3600 * b * b)); for (let i = 0; i < say; i++) { const x = r() * w, y = r() * h, a = r() * 3.14, q = (3 + r() * 3) * b, dx = Math.cos(a) * q, dy = Math.sin(a) * q; l[i % l.length] += i % 3 ? `M${n(x - dx - dy / 2)} ${n(y - dy + dx / 2)}L${n(x + dx - dy / 2)} ${n(y + dy + dx / 2)}L${n(x + dx + dy / 2)} ${n(y + dy - dx / 2)}L${n(x - dx + dy / 2)} ${n(y - dy - dx / 2)}Z` : oval(x - q / 1.6, y - q / 1.6, q * 1.25, q * 1.25); } return l.map((d, i) => D(d, { fill: CANLI[i], op: 0.75 })); }
    case "dalga": case "zikzak": { let d = ""; const a = 24 * b; for (let y = a; y < h + a; y += a * 1.5) { const k = Math.ceil(w / a); d += `M0 ${n(y)}`; for (let i = 0; i < k; i++) { const x1 = Math.min(w, (i + 1) * a), xm = Math.min(w, (i + 0.5) * a); d += p.k === "dalga" ? `Q${n(xm)} ${n(y + (i % 2 ? 9 : -9) * b)} ${n(x1)} ${n(y)}` : `L${n(xm)} ${n(y - 9 * b)}L${n(x1)} ${n(y)}`; } } return [L(d, 3.4 * b)]; }
    case "bulut": return [D(yer(w, h * 0.96, 150 * b, (x, y, i) => { const s = (i % 2 ? 74 : 104) * b; return kay(sekilYolu("bulut", s, s * 0.56), Math.max(6, Math.min(w - s - 6, x - s / 2)), Math.max(6, y - s * 0.28)); }))];
    case "tepe": return [D(`M0 ${n(h * 0.8)}C${n(w * 0.22)} ${n(h * 0.68)} ${n(w * 0.42)} ${n(h * 0.72)} ${n(w * 0.62)} ${n(h * 0.82)}C${n(w * 0.76)} ${n(h * 0.88)} ${n(w * 0.9)} ${n(h * 0.8)} ${w} ${n(h * 0.77)}L${w} ${h}L0 ${h}Z`, { op: 0.55 }), D(`M0 ${n(h * 0.9)}C${n(w * 0.2)} ${n(h * 0.94)} ${n(w * 0.4)} ${n(h * 0.93)} ${n(w * 0.56)} ${n(h * 0.87)}C${n(w * 0.72)} ${n(h * 0.81)} ${n(w * 0.88)} ${n(h * 0.86)} ${w} ${n(h * 0.92)}L${w} ${h}L0 ${h}Z`)];
    case "isin": { let d = ""; const cx = w / 2, cy = h * 0.46, R = Math.hypot(w, h), k = 14; for (let i = 0; i < k; i++) { const a = (i * 2 * Math.PI) / k, z = a + Math.PI / k, P = (q: number) => { let t = R; const co = Math.cos(q), si = Math.sin(q); if (co > 1e-9) t = Math.min(t, (w - cx) / co); if (co < -1e-9) t = Math.min(t, -cx / co); if (si > 1e-9) t = Math.min(t, (h - cy) / si); if (si < -1e-9) t = Math.min(t, -cy / si); return [cx + co * t, cy + si * t]; }, A = P(a), Z = P(z), kose = [[0, 0], [w, 0], [w, h], [0, h]].filter(([x, y]) => { const q = (Math.atan2(y - cy, x - cx) + 2 * Math.PI) % (2 * Math.PI); return q > a && q < z; }); d += `M${n(cx)} ${n(cy)}L${n(A[0])} ${n(A[1])}${kose.map(([x, y]) => `L${x} ${y}`).join("")}L${n(Z[0])} ${n(Z[1])}Z`; } return [D(d)]; }
    case "defter": { let d = ""; for (let y = 90; y < h - 30; y += 30 * b) d += `M36 ${n(y)}L${n(w - 36)} ${n(y)}`; return [L(d, 1.1)]; }
    case "kareli-defter": { let d = ""; const a = 24 * b; for (let x = a; x < w; x += a) d += `M${n(x)} 0L${n(x)} ${h}`; for (let y = a; y < h; y += a) d += `M0 ${n(y)}L${w} ${n(y)}`; return [L(d, 0.9)]; }
  }
}
export const CERCEVELER: [Cerceve, string][] = [["duz", "Düz"], ["cift", "Çift çizgi"], ["kesik", "Kesik"], ["kalin", "Kalın"], ["dalgali", "Dalgalı"], ["fisto", "Fisto"], ["boncuk", "Boncuk"], ["renkli", "Renkli kalem"], ["flama", "Flama"], ["kose", "Köşe süsü"], ["yildiz", "Yıldızlı"]];
function cerceve(p: NonNullable<Page["cerceve"]>, w: number, h: number): Draw[] {
  const c = p.c, L = (d: string, sw: number, o: Partial<Draw> = {}): Draw => ({ d, stroke: c, sw, sx: 1, sy: 1, ...o }), D = (d: string, fill = c): Draw => ({ d, fill, sx: 1, sy: 1 });
  /** Kenar boyunca eşit aralıklı noktalar; köşeler ortak */
  const cevre = (m: number, a: number) => { const X = w - 2 * m, Y = h - 2 * m, kx = Math.round(X / a), ky = Math.round(Y / a), l: [number, number][] = []; for (let i = 0; i < kx; i++) l.push([m + (i * X) / kx, m]); for (let i = 0; i < ky; i++) l.push([w - m, m + (i * Y) / ky]); for (let i = 0; i < kx; i++) l.push([w - m - (i * X) / kx, h - m]); for (let i = 0; i < ky; i++) l.push([m, h - m - (i * Y) / ky]); return l; };
  switch (p.k) {
    case "duz": return [L(rr(18, 18, w - 36, h - 36, 14), 3)];
    case "cift": return [L(rr(16, 16, w - 32, h - 32, 16), 4), L(rr(24, 24, w - 48, h - 48, 11), 1.4)];
    case "kesik": return [L(rr(18, 18, w - 36, h - 36, 18), 3.4, { dash: 10 })];
    case "kalin": return [{ d: `M0 0L${w} 0L${w} ${h}L0 ${h}Z${ters(16, 16, w - 32, h - 32, 20)}`, fill: c, sx: 1, sy: 1 }];
    case "dalgali": { const l = cevre(20, 22); return [L(`M${n(l[0][0])} ${n(l[0][1])}` + l.map((q, i) => { const z = l[(i + 1) % l.length], mx = (q[0] + z[0]) / 2, my = (q[1] + z[1]) / 2, yatay = Math.abs(q[1] - z[1]) < 0.1, s = i % 2 ? 7 : -7; return `Q${n(mx + (yatay ? 0 : s))} ${n(my + (yatay ? s : 0))} ${n(z[0])} ${n(z[1])}`; }).join("") + "Z", 3.6)]; }
    case "fisto": return [D(cevre(6, 26).map(([x, y]) => oval(x - 15, y - 15, 30, 30)).join(""))];
    case "boncuk": return [D(cevre(18, 15).map(([x, y], i) => (i % 4 ? oval(x - 2.6, y - 2.6, 5.2, 5.2) : oval(x - 5, y - 5, 10, 10))).join(""))];
    case "renkli": { const l = cevre(17, 46); return CANLI.map((f, k) => L(l.map((q, i) => { if (i % CANLI.length !== k) return ""; const z = l[(i + 1) % l.length], ax = q[0] + (z[0] - q[0]) * 0.13, ay = q[1] + (z[1] - q[1]) * 0.13, bx = q[0] + (z[0] - q[0]) * 0.87, by = q[1] + (z[1] - q[1]) * 0.87; return `M${n(ax)} ${n(ay)}L${n(bx)} ${n(by)}`; }).join(""), 9, { stroke: f })); }
    case "flama": { const k = Math.round(w / 52), a = w / k, y = (x: number) => 14 + 22 * Math.sin((Math.PI * x) / w); return [...CANLI.map((f, j) => D(Array.from({ length: k }, (_, i) => { if (i % CANLI.length !== j) return ""; const x0 = i * a + 4, x1 = (i + 1) * a - 4; return `M${n(x0)} ${n(y(x0))}L${n(x1)} ${n(y(x1))}L${n((x0 + x1) / 2)} ${n((y(x0) + y(x1)) / 2 + 40)}Z`; }).join(""), f)), L(`M0 14Q${n(w / 2)} 58 ${w} 14`, 2.4)]; }
    case "kose": { const s = Math.min(w, h) * 0.2, q = (x: number, y: number, dx: number, dy: number) => `M${n(x)} ${n(y + dy * s)}C${n(x)} ${n(y + dy * s * 0.4)} ${n(x + dx * s * 0.4)} ${n(y)} ${n(x + dx * s)} ${n(y)}M${n(x + dx * 10)} ${n(y + dy * s * 0.72)}C${n(x + dx * 10)} ${n(y + dy * s * 0.36)} ${n(x + dx * s * 0.36)} ${n(y + dy * 10)} ${n(x + dx * s * 0.72)} ${n(y + dy * 10)}`, t = (x: number, y: number) => oval(x - 5, y - 5, 10, 10), m = 20; return [L(q(m, m, 1, 1) + q(w - m, m, -1, 1) + q(m, h - m, 1, -1) + q(w - m, h - m, -1, -1), 3), D(t(m + 26, m + 26) + t(w - m - 26, m + 26) + t(m + 26, h - m - 26) + t(w - m - 26, h - m - 26))]; }
    case "yildiz": return [D(cevre(20, 34).map(([x, y], i) => poly(x, y, i % 2 ? 5 : 9, 5, -90, i % 2 ? 2.3 : 4)).join(""))];
  }
}
/** Ters yönde dönen yuvarlak köşeli dikdörtgen: dıştakiyle birlikte çizilince ortası boş kalır. */
const ters = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}Q${x} ${y} ${x} ${y + r}L${x} ${y + h - r}Q${x} ${y + h} ${x + r} ${y + h}L${x + w - r} ${y + h}Q${x + w} ${y + h} ${x + w} ${y + h - r}L${x + w} ${y + r}Q${x + w} ${y} ${x + w - r} ${y}Z`;
export const desenYollari = (p: Page, w: number, h: number) => (p.desen ? desen(p.desen, w, h) : []), cerceveYollari = (p: Page, w: number, h: number) => (p.cerceve ? cerceve(p.cerceve, w, h) : []);
/** Arka plan resmi çerçevenin altında, diğer öğeler üstünde çizilir. */
export const katmanlar = (p: Page) => (p.els[0]?.id === ZEMIN ? [p.els.slice(0, 1), p.els.slice(1)] : [[], p.els]);

