import { PALETLER, type Palet } from "@/scene/cizimler";
import { sigdir } from "@/scene/draw";
import { SIZES, ZEMIN, type El, type Page, type Scene } from "@/scene/types";

/** Tasarım stüdyosunun ekrandan bağımsız işlemleri: ölçme, boyutlandırma, hizalama, yapışma, renk değişimi. */
export type Kutu = { x: number; y: number; w: number; h: number };
export type Tutamac = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
export const uid = () => crypto.randomUUID().slice(0, 12);
const rad = (d = 0) => (d * Math.PI) / 180;

/** Dönmüş öğeler dâhil dış kutu */
export function kutu(l: El[]): Kutu {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const e of l) { const a = rad(e.rot), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = e.w * c + e.h * s, h = e.w * s + e.h * c, cx = e.x + e.w / 2, cy = e.y + e.h / 2; x0 = Math.min(x0, cx - w / 2); y0 = Math.min(y0, cy - h / 2); x1 = Math.max(x1, cx + w / 2); y1 = Math.max(y1, cy + h / 2); }
  return l.length ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 0, h: 0 };
}
/** Oranı korunan öğeler: çizim ve fotoğraf kutuyu dolduruyorsa serbest, değilse orantılı büyür. */
export const oranli = (e: El) => e.t === "text" || e.t === "art" || ((e.t === "cizim" || e.t === "image") && !e.doldur && !e.maske);
export const tutamaclar = (e: El): Tutamac[] => e.t === "text" ? (e.kavis ? ["nw", "ne", "se", "sw"] : ["nw", "ne", "e", "se", "sw", "w"]) : e.t === "shape" && e.shape === "cizgi" ? ["w", "e"] : oranli(e) ? ["nw", "ne", "se", "sw"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
/** Tek öğeyi tutamaktan çeker; karşı köşe yerinde kalır, dönmüş öğede de doğru çalışır. */
export function boyutla(e: El, t: Tutamac, dx: number, dy: number, sabitOran = false): El {
  const a = rad(e.rot), lx = dx * Math.cos(a) + dy * Math.sin(a), ly = -dx * Math.sin(a) + dy * Math.cos(a), sx = t.includes("e") ? 1 : t.includes("w") ? -1 : 0, sy = t.includes("s") ? 1 : t.includes("n") ? -1 : 0;
  let w = Math.max(8, e.w + sx * lx), h = Math.max(e.t === "shape" && e.shape === "cizgi" ? 2 : 8, e.h + sy * ly), n: El = e;
  if (sx && sy && (sabitOran || oranli(e))) { const k = Math.max(0.05, 8 / Math.min(e.w, e.h), 1 + (sx * lx * e.w + sy * ly * e.h) / (e.w * e.w + e.h * e.h)); w = e.w * k; h = e.h * k; if (e.t === "text") { const size = Math.min(300, Math.max(4, e.size * k)); n = { ...e, size }; w = e.w * (size / e.size); } }
  n = e.t === "text" ? sigdir({ ...n, w: Math.max(e.t === "text" ? e.size * 0.7 : 8, w) } as El) : { ...n, w, h };
  const P = (x: number, y: number) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], o = P((-sx * e.w) / 2, (-sy * e.h) / 2), y = P((-sx * n.w) / 2, (-sy * n.h) / 2), cx = e.x + e.w / 2 + o[0] - y[0], cy = e.y + e.h / 2 + o[1] - y[1];
  return { ...n, x: cx - n.w / 2, y: cy - n.h / 2 };
}
/** Birden çok öğeyi (ax, ay) noktasına göre k katına getirir. */
export const olcekle = (l: El[], k: number, ax: number, ay: number): El[] => l.map((e) => { const o = { ...e, x: ax + (e.x - ax) * k, y: ay + (e.y - ay) * k, w: e.w * k, h: e.h * k } as El; if (o.t === "text") { o.size = Math.min(300, Math.max(4, o.size * k)); return { ...sigdir(o), x: o.x, y: o.y } as El; } if (o.t === "shape") { if (o.r) o.r *= k; if (o.sw) o.sw = Math.max(0.5, o.sw * k); } return o; });
/** Seçimi verilen merkez çevresinde döndürür. */
export const dondur = (l: El[], der: number, cx: number, cy: number): El[] => l.map((e) => { const a = rad(der), x = e.x + e.w / 2 - cx, y = e.y + e.h / 2 - cy; return { ...e, x: cx + x * Math.cos(a) - y * Math.sin(a) - e.w / 2, y: cy + x * Math.sin(a) + y * Math.cos(a) - e.h / 2, rot: aci((e.rot ?? 0) + der) }; });
export const aci = (d: number) => { const q = ((d % 360) + 540) % 360 - 180; return Math.abs(q) < 0.05 ? 0 : Math.round(q * 10) / 10; };

/** Taşırken sayfa ortasına, kenarlarına ve öbür öğelere yapışma. Kayma ile çizilecek kılavuzları döndürür. */
export function yapis(b: Kutu, w: number, h: number, diger: Kutu[], tol: number): { dx: number; dy: number; kx?: number; ky?: number } {
  const bul = (benim: number[], hedef: number[]) => { let d = 0, k: number | undefined, en = tol; for (const q of hedef) for (const m of benim) if (Math.abs(q - m) < en) { en = Math.abs(q - m); d = q - m; k = q; } return { d, k }; };
  const X = bul([b.x, b.x + b.w / 2, b.x + b.w], [w / 2, 0, w, 28, w - 28, ...diger.flatMap((q) => [q.x, q.x + q.w / 2, q.x + q.w])]), Y = bul([b.y, b.y + b.h / 2, b.y + b.h], [h / 2, 0, h, 28, h - 28, ...diger.flatMap((q) => [q.y, q.y + q.h / 2, q.y + q.h])]);
  return { dx: X.d, dy: Y.d, kx: X.k, ky: Y.k };
}
export type Hiza = "sol" | "orta" | "sag" | "ust" | "dikey" | "alt";
/** Grupları tek parça sayar. */
const parcalar = (l: El[]) => { const m = new Map<string, El[]>(); for (const e of l) { const k = e.grp ?? e.id, v = m.get(k); if (v) v.push(e); else m.set(k, [e]); } return [...m.values()]; };
/** Tek parça sayfaya, birden çok parça birbirine hizalanır. */
export function hizala(l: El[], k: Hiza, w: number, h: number): El[] {
  const p = parcalar(l), b = p.length > 1 ? kutu(l) : { x: 0, y: 0, w, h };
  return p.flatMap((g) => { const q = kutu(g), dx = k === "sol" ? b.x - q.x : k === "orta" ? b.x + b.w / 2 - q.x - q.w / 2 : k === "sag" ? b.x + b.w - q.x - q.w : 0, dy = k === "ust" ? b.y - q.y : k === "dikey" ? b.y + b.h / 2 - q.y - q.h / 2 : k === "alt" ? b.y + b.h - q.y - q.h : 0; return g.map((e) => ({ ...e, x: e.x + dx, y: e.y + dy })); });
}
/** En az üç parçanın arasını eşitler. */
export function dagit(l: El[], yatay: boolean): El[] {
  const p = parcalar(l).map((g) => ({ g, b: kutu(g) })).sort((a, b) => (yatay ? a.b.x - b.b.x : a.b.y - b.b.y)); if (p.length < 3) return l;
  const t = kutu(l), bos = ((yatay ? t.w : t.h) - p.reduce((s, q) => s + (yatay ? q.b.w : q.b.h), 0)) / (p.length - 1); let c = yatay ? t.x : t.y;
  return p.flatMap(({ g, b }) => { const d = c - (yatay ? b.x : b.y); c += (yatay ? b.w : b.h) + bos; return g.map((e) => (yatay ? { ...e, x: e.x + d } : { ...e, y: e.y + d })); });
}
/** Seçimi yığında bir basamak ya da en öne/arkaya alır; arka plan resmi hep en altta kalır. */
export function sirala(els: El[], ids: Set<string>, nereye: "on" | "arka" | "ileri" | "geri"): El[] {
  const z = els.filter((e) => e.id === ZEMIN), l = els.filter((e) => e.id !== ZEMIN), s = l.filter((e) => ids.has(e.id)), r = l.filter((e) => !ids.has(e.id));
  if (nereye === "on") return [...z, ...r, ...s]; if (nereye === "arka") return [...z, ...s, ...r];
  const d = nereye === "ileri" ? 1 : -1, idx = l.flatMap((e, i) => (ids.has(e.id) ? [i] : [])); for (const i of d > 0 ? idx.reverse() : idx) { const j = i + d; if (j < 0 || j >= l.length || ids.has(l[j].id)) continue; [l[i], l[j]] = [l[j], l[i]]; } return [...z, ...l];
}
/** Kopyalar: yeni kimlikler, gruplar kendi içinde korunur. */
export function kopyala(l: El[], d = 14): El[] { const g = new Map<string, string>(); return l.filter((e) => e.id !== ZEMIN).map((e) => { if (e.grp && !g.has(e.grp)) g.set(e.grp, uid()); return { ...e, id: uid(), grp: e.grp && g.get(e.grp), kilit: undefined, x: e.x + d, y: e.y + d }; }); }

/** Bir sayfayı başka boydaki tasarıma orantılı yerleştirir. */
export function sayfaSigdir(p: Page, w0: number, h0: number, w: number, h: number): Page {
  if (Math.abs(w0 - w) < 1 && Math.abs(h0 - h) < 1) return p; const k = Math.min(w / w0, h / h0), dx = (w - w0 * k) / 2, dy = (h - h0 * k) / 2;
  return { ...p, els: p.els.map((e) => (e.id === ZEMIN ? { ...e, x: 0, y: 0, w, h } : { ...olcekle([e], k, 0, 0)[0] })).map((e) => (e.id === ZEMIN ? e : { ...e, x: e.x + dx, y: e.y + dy })) };
}
export const boyDegistir = (s: Scene, w: number, h: number): Scene => ({ ...s, w, h, pages: s.pages.map((p) => sayfaSigdir(p, s.w, s.h, w, h)) });
export const BOYLAR: [string, number, number][] = [["A4 dikey", ...SIZES.A4], ["A4 yatay", SIZES.A4[1], SIZES.A4[0]], ["A5 dikey", ...SIZES.A5], ["A5 yatay", SIZES.A5[1], SIZES.A5[0]], ["A3 dikey", ...SIZES.A3], ["A3 yatay", SIZES.A3[1], SIZES.A3[0]], ["Kare", 595, 595]];

const ROL = ["zemin", "orta", "vurgu", "koyu"] as const;
const ESLE = new Map(PALETLER.flatMap((p) => ROL.map((r) => [p[r].toUpperCase(), r] as const)));
/** Hazır düzenlerden gelen palet renklerini başka palete çevirir; elle seçilen öbür renkler aynı kalır. */
export function paletDegistir(s: Scene, p: Palet): Scene {
  const c = <T extends string | undefined>(v: T): T => { const r = v && ESLE.get(v.toUpperCase()); return (r ? p[r] : v) as T; };
  return { ...s, pages: s.pages.map((g) => ({ ...g, bg: c(g.bg), ...(g.desen ? { desen: { ...g.desen, c: c(g.desen.c) } } : {}), ...(g.cerceve ? { cerceve: { ...g.cerceve, c: c(g.cerceve.c) } } : {}), els: g.els.map((e): El => e.t === "text" ? { ...e, color: c(e.color), kontur: c(e.kontur), golge: c(e.golge) } : e.t === "shape" || e.t === "path" ? { ...e, fill: c(e.fill), stroke: c(e.stroke) } : e.t === "takvim" ? { ...e, vurgu: c(e.vurgu), koyu: c(e.koyu), dolgu: c(e.dolgu), panel: c(e.panel) } : e) })) };
}
/** Tasarımda kullanılan renkler, çoktan aza */
export function kullanilan(s: Scene): string[] { const n = new Map<string, number>(), a = (c?: string) => c && n.set(c.toUpperCase(), (n.get(c.toUpperCase()) ?? 0) + 1); for (const p of s.pages) { a(p.bg); a(p.desen?.c); a(p.cerceve?.c); for (const e of p.els) { if (e.t === "text") { a(e.color); a(e.kontur); a(e.golge); } if (e.t === "shape" || e.t === "path") { a(e.fill); a(e.stroke); } if (e.t === "takvim") { a(e.vurgu); a(e.koyu); a(e.dolgu); a(e.panel); } } } return [...n].sort((x, y) => y[1] - x[1]).map((x) => x[0]).slice(0, 12); }
