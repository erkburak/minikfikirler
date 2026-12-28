import { ART } from "./art.ts";
import { PALETLER, SEKILLI, TEMALAR, zeminResmi, type Palet, type Tema } from "./cizimler.ts";
import { enBuyuk, satirAraligi, sigdir, textWidth } from "./draw.ts";
import { CANLI } from "./sekiller.ts";
import { mazePath, rng, shuffle } from "./sheets.ts";
import type { CizimEl, El, Page, Scene, ShapeEl, TextEl } from "./types.ts";
import type { YaziTipi } from "./yazilar.ts";

/** Hızlı tasarım: biçim, tema ve yazıdan düzenlenebilir sayfalar kurar. Yapay zekâ kullanmaz, ücreti yoktur; her öğe sonradan tek tek değiştirilebilir. */
export type Istek = { bicim: string; tema: string; baslik: string; alt: string; liste: string[]; /** Kaçıncı öneri */ no: number; tohum: number; acik?: (key: string) => boolean; ad?: (key: string) => string };
export type Bicim = { k: string; ad: string; ne: string; w: number; h: number; tema: string; baslik: string; alt?: string; altAd?: string; liste?: string[]; listeAd?: string; duzen: ((k: K) => Page[])[] };

/** Bir tasarımın kurulduğu bağlam: ölçü, renk, yazı tipi ve sırayla verilen çizimler */
export class K {
  private i = 0; private c = 0; readonly p: Palet; readonly t: Tema; readonly r: () => number; /** Şekil ve renkler resim dosyası değildir, herkese açıktır. */ readonly ok: (k: string) => boolean; readonly f: YaziTipi; readonly f2: YaziTipi | undefined; private l: string[]; readonly w: number; readonly h: number; readonly q: Istek;
  constructor(w: number, h: number, q: Istek, L: number, o: { palet?: number; font?: [YaziTipi, YaziTipi | undefined]; /** Yalnızca temanın kendi çizimleri */ dar?: boolean } = {}) {
    this.w = w; this.h = h; this.q = q;
    this.ok = (k) => k in SEKILLI || !q.acik || q.acik(k);
    this.t = TEMALAR.find((x) => x.k === q.tema) ?? TEMALAR[0]; this.p = PALETLER[o.palet ?? (this.t.palet + Math.floor(q.no / L) * 3) % PALETLER.length]; this.r = rng(q.tohum * 131 + q.no * 17 + 5);
    const F: [YaziTipi, YaziTipi | undefined][] = [["tombul", undefined], ["neseli", "okul"], ["afis", undefined], ["firca", "elyazisi"], ["suslu", undefined]]; [this.f, this.f2] = o.font ?? F[(q.no + q.tohum) % F.length];
    const ok = this.ok; this.l = shuffle([...new Set(this.t.cizim)].filter(ok), this.r); const g = this.l.filter((x) => x !== this.t.kahraman); if (g.length > 3) this.l = g; for (const x of ["yildiz", "kelebek", "cicek", "gunes", "kedi", "balon", "elma"]) if (this.l.length < (o.dar ? 3 : 6) && !this.l.includes(x)) this.l.push(x);
  }
  ad = (k: string) => SEKILLI[k]?.ad ?? (this.q.ad?.(k) || ART[k]?.name) ?? k;
  id = () => `d${++this.i}`;
  /** Temanın sıradaki çizimi; bitince başa döner. */
  sira = () => this.l[this.c++ % this.l.length];
  hepsi = (n: number) => Array.from({ length: n }, (_, i) => this.l[i % this.l.length]);
  /** Kavram kartına uygun çizimler: duygularda yalnızca duygu yüzleri, öbür temalarda karakter dışındaki her şey */
  get kartlar() { const s = this.t.cizim.some((x) => x in SEKILLI), l = [...new Set([...(s || this.t.kartsiz ? [] : [this.t.kahraman]), ...this.t.cizim])].filter((x) => this.ok(x) && !x.startsWith("minik") && !(this.t.k === "duygu" && (x === "gunes" || x === "bulut"))).slice(0, 8); return l.length > 3 ? l : [...new Set(this.hepsi(8))]; }
  get kahraman() { return this.ok(this.t.kahraman) ? this.t.kahraman : this.l[this.l.length - 1]; }
  /** Arka plan resmi; ücretsiz üyede açık olan bir zemin kullanılır. */
  get zemin() { return this.ok(this.t.zemin) ? this.t.zemin : "zemin-gokyuzu"; }
  C = (key: string, x: number, y: number, w: number, h = w, o: Partial<CizimEl> = {}): El => {
    const s = SEKILLI[key]; if (!s) return { id: this.id(), t: "cizim", key, x, y, w, h, ...o };
    const a = Math.min(w, h) * 0.88, b = s.yassi ? a * 0.6 : a, renk = o.mode === "golge" ? "#5B5768" : o.mode === "cizgi" ? "#FFFFFF" : s.renk; return this.S(s.sekil, x + (w - a) / 2, y + (h - b) / 2, a, b, renk, { stroke: o.mode === "golge" ? "#5B5768" : "#3B3A4A", sw: o.mode === "cizgi" ? 3 : 2, r: 8, rot: o.rot });
  };
  S = (shape: ShapeEl["shape"], x: number, y: number, w: number, h: number, fill?: string, o: Partial<ShapeEl> = {}): El => ({ id: this.id(), t: "shape", shape, x, y, w, h, fill, ...o });
  Y = (text: string, x: number, y: number, w: number, size: number, o: Partial<TextEl> = {}): TextEl => sigdir({ id: this.id(), t: "text", text, x, y, w, h: size, size, color: this.p.koyu, align: "center", ...o });
  /** Kutuya sığan en büyük başlık: gerekirse iki ya da üç satıra böler, kutuda dikey ortalar. */
  B = (text: string, x: number, y: number, w: number, h: number, max: number, o: Partial<TextEl> = {}): TextEl => {
    const font = "font" in o ? o.font : this.f, s = text.trim().split(/\s+/), sat = satirAraligi(font); let en = { size: 0, t: text };
    for (let n = 1; n <= Math.min(4, s.length); n++) { const l = bol(s, n, font), size = Math.min(max, h / (n * sat), ...l.map((q) => enBuyuk(q, w, max, font))); if (size > en.size * 1.02) en = { size, t: l.join("\n") }; }
    const e = this.Y(en.t, x, y, w, Math.max(9, en.size), { font, bold: true, ...o }); return { ...e, y: y + Math.max(0, (h - e.h) / 2) };
  };
  /** Renkli zeminli metin kutusu */
  Kutu = (text: string, x: number, y: number, w: number, h: number, max: number, dolgu: string, o: Partial<TextEl> = {}, s: Partial<ShapeEl> = {}): El[] => [this.S("dikdortgen", x, y, w, h, dolgu, { r: Math.min(h / 2, 26), ...s }), this.B(text, x + 18, y + 8, w - 36, h - 16, max, { font: this.f2, ...o })];
}
/** Sözcükleri n satıra, en uzun satır en kısa olacak biçimde böler */
function bol(s: string[], n: number, font?: YaziTipi): string[] {
  if (n === 1) return [s.join(" ")]; let en: string[] = [], best = Infinity;
  for (let i = 1; i <= s.length - n + 1; i++) { const l = [s.slice(0, i).join(" "), ...bol(s.slice(i), n - 1, font)], m = Math.max(...l.map((x) => textWidth(x, 1, true, font))); if (m < best) { best = m; en = l; } } return en;
}
const S1 = (bg: string, els: El[], o: Partial<Page> = {}): Page[] => [{ bg, els, ...o }];
const imza = (k: K, x: number, y: number, w: number, a: string): El[] => [k.S("cizgi", x, y, w, 2, undefined, { stroke: k.p.koyu, sw: 1.2, dash: 3 }), k.Y(a, x, y + 6, w, 14, { font: k.f2 })];
const dagit = <T,>(l: T[], n: number): T[][] => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

// ───── Afiş ─────
const afis: Bicim["duzen"] = [
  (k) => { const g = k.kahraman; return S1(k.p.zemin, [k.C(k.zemin, 0, 0, 595, 560, { maske: "dalga", doldur: true, odak: "alt" }), k.C(k.sira(), 24, 392, 120, 120), k.C(k.sira(), 452, 396, 118, 118), k.C(g, 158, 268, 280, 300), k.B(k.q.baslik, 34, 38, 527, 190, 92, { color: k.p.vurgu, kontur: "#FFFFFF" }), ...k.Kutu(k.q.alt || " ", 62, 606, 471, 104, 30, k.p.acik), ...[0, 1, 2, 3].map((i) => k.C(k.sira(), 92 + i * 110, 736, 76, 76))]); },
  (k) => S1(k.p.zemin, [k.S("rozet", 92, 250, 411, 411, k.p.acik), k.C(k.kahraman, 152, 300, 291, 310), k.B(k.q.baslik, 40, 54, 515, 176, 88, { color: k.p.vurgu, kontur: k.p.acik }), k.C(k.sira(), 30, 236, 104), k.C(k.sira(), 462, 232, 104), k.C(k.sira(), 24, 590, 112), k.C(k.sira(), 460, 588, 112), ...k.Kutu(k.q.alt || " ", 74, 706, 447, 90, 28, k.p.vurgu, { color: "#FFFFFF" })], { desen: { k: "isin", c: k.p.orta } }),
  (k) => S1(k.p.acik, [k.B(k.q.baslik, 70, 92, 455, 150, 78, { color: k.p.vurgu }), ...[0, 1, 2, 3].flatMap((i) => { const x = 78 + (i % 2) * 228, y = 262 + Math.floor(i / 2) * 218; return [k.S("daire", x, y, 210, 204, [k.p.zemin, k.p.orta, k.p.orta, k.p.zemin][i]), k.C(k.sira(), x + 32, y + 26, 146, 152)]; }), k.B(k.q.alt || " ", 88, 708, 419, 70, 27, { font: k.f2 })], { cerceve: { k: "renkli", c: k.p.vurgu } }),
  (k) => { const R = 236, cx = 297.5, cy = 421; return S1(k.p.zemin, [...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * Math.PI - Math.PI / 2, s = 116; return k.C(k.sira(), cx + Math.cos(a) * R * 0.94 - s / 2, cy + Math.sin(a) * R * 1.42 - s / 2, s, s, { rot: Math.round(Math.cos(a) * 8) }); }), k.S("bulut", 92, 262, 411, 318, k.p.acik), k.B(k.q.baslik, 146, 338, 303, 130, 60, { color: k.p.vurgu }), k.B(k.q.alt || " ", 160, 472, 275, 62, 21, { font: k.f2 })], { desen: { k: "puan", c: k.p.orta } }); },
  (k) => S1(k.p.acik, [zeminResmi(k.zemin, 595, 842), k.S("dikdortgen", 48, 48, 499, 250, k.p.acik, { r: 34, op: 0.88 }), k.B(k.q.baslik, 74, 64, 447, 146, 76, { color: k.p.vurgu }), k.B(k.q.alt || " ", 84, 214, 427, 66, 25, { font: k.f2 }), k.C(k.kahraman, 132, 392, 331, 360), k.C(k.sira(), 26, 560, 140), k.C(k.sira(), 430, 566, 140), k.C(k.sira(), 60, 330, 84), k.C(k.sira(), 452, 336, 84)]),
];
// ───── Pano başlığı ─────
const panoBasligi: Bicim["duzen"] = [
  (k) => S1(k.p.acik, [zeminResmi(k.zemin, 842, 595), k.B(k.q.baslik, 60, 90, 722, 290, 150, { color: k.p.vurgu, kontur: "#FFFFFF" }), ...[0, 1, 2, 3].map((i) => k.C(k.sira(), 80 + i * 184, 418, 130, 140)), ...(k.q.alt ? [k.B(k.q.alt, 120, 36, 602, 48, 30, { font: k.f2 })] : [])]),
  (k) => S1(k.p.orta, [k.S("bulut", 76, 40, 690, 470, k.p.acik), k.B(k.q.baslik, 156, 226, 530, 176, 112, { color: k.p.vurgu }), k.C(k.kahraman, 22, 372, 190, 200), k.C(k.sira(), 634, 384, 184, 190), k.C(k.sira(), 34, 34, 118), k.C(k.sira(), 692, 28, 118), ...(k.q.alt ? [k.B(k.q.alt, 230, 408, 382, 44, 24, { font: k.f2 })] : [])], { desen: { k: "puan", c: k.p.zemin } }),
  (k) => S1(k.p.zemin, [k.B(k.q.baslik, 84, 96, 674, 230, 128, { color: k.p.koyu, golge: k.p.orta }), ...(k.q.alt ? [k.B(k.q.alt, 150, 326, 542, 50, 28, { font: k.f2 })] : []), k.S("dikdortgen", 74, 392, 694, 146, k.p.acik, { r: 30 }), ...[0, 1, 2, 3, 4].map((i) => k.C(k.sira(), 100 + i * 132, 406, 114, 118))], { cerceve: { k: "flama", c: k.p.koyu } }),
  (k) => S1(k.p.vurgu, [k.S("dikdortgen", 40, 40, 762, 515, k.p.zemin, { r: 44 }), k.C(k.kahraman, 62, 146, 290, 330), k.B(k.q.baslik, 370, 100, 400, 280, 112, { color: k.p.vurgu }), k.B(k.q.alt || " ", 380, 396, 380, 90, 28, { font: k.f2 }), k.C(k.sira(), 676, 440, 96)], { desen: { k: "capraz", c: k.p.orta } }),
];
// ───── Davetiye ─────
const davetiye: Bicim["duzen"] = [
  (k) => S1(k.p.acik, [zeminResmi(k.zemin, 595, 420), k.S("dikdortgen", 92, 42, 411, 336, k.p.acik, { r: 28, op: 0.92 }), k.B(k.q.baslik, 120, 58, 355, 100, 58, { color: k.p.vurgu }), k.B(k.q.alt || " ", 126, 164, 343, 60, 19, { font: k.f2 }), ...["Tarih", "Saat", "Yer"].flatMap((a, i) => [k.Y(a, 136, 240 + i * 40, 62, 17, { align: "left", font: k.f2, bold: true, color: k.p.vurgu }), k.S("cizgi", 204, 261 + i * 40, 246, 2, undefined, { stroke: k.p.koyu, sw: 1.2, dash: 3 })]), k.C(k.kahraman, 2, 264, 112, 146), k.C(k.sira(), 482, 276, 108, 130)]),
  (k) => S1(k.p.zemin, [k.S("rozet", -40, 60, 300, 300, k.p.acik), k.C(k.kahraman, 14, 112, 196, 200), k.B(k.q.baslik, 270, 46, 288, 112, 54, { color: k.p.vurgu }), k.B(k.q.alt || " ", 276, 164, 276, 66, 18, { font: k.f2 }), ...["Tarih", "Saat", "Yer"].flatMap((a, i) => [k.Y(a, 280, 244 + i * 38, 62, 16, { align: "left", font: k.f2, bold: true }), k.S("cizgi", 338, 264 + i * 38, 212, 2, undefined, { stroke: k.p.koyu, sw: 1.2, dash: 3 })])], { cerceve: { k: "duz", c: k.p.vurgu }, desen: { k: "konfeti", c: k.p.orta, b: 1.6 } }),
  (k) => S1(k.p.acik, [k.B(k.q.baslik, 60, 74, 475, 92, 60, { color: k.p.vurgu }), k.B(k.q.alt || " ", 80, 168, 435, 50, 19, { font: k.f2 }), ...["Tarih", "Saat", "Yer"].flatMap((a, i) => { const x = 58 + i * 164; return [k.S("dikdortgen", x, 232, 150, 66, k.p.zemin, { r: 16 }), k.Y(a, x, 236, 150, 14, { font: k.f2, bold: true, color: k.p.vurgu }), k.S("cizgi", x + 16, 284, 118, 2, undefined, { stroke: k.p.koyu, sw: 1.1, dash: 3 })]; }), ...[0, 1, 2, 3, 4].map((i) => k.C(k.sira(), 66 + i * 97, 316, 74, 78))], { cerceve: { k: "flama", c: k.p.koyu } }),
];
// ───── Başarı belgesi ─────
const belgeYazi = (k: K, x: number, y: number, w: number): El[] => [k.B(k.q.baslik, x, y, w, 96, 66, { color: k.p.vurgu }), k.Y("Sevgili", x, y + 100, w, 22, { font: k.f2 }), k.S("cizgi", x + w * 0.16, y + 172, w * 0.68, 2, undefined, { stroke: k.p.koyu, sw: 1.6 }), k.B(k.q.alt || " ", x + 10, y + 184, w - 20, 88, 25, { font: k.f2 })];
const belge: Bicim["duzen"] = [
  (k) => S1(k.p.acik, [...belgeYazi(k, 200, 74, 442), k.C(k.ok("madalya") ? "madalya" : "yildiz", 361, 392, 120, 140), ...imza(k, 116, 500, 180, "Tarih"), ...imza(k, 546, 500, 180, "Öğretmen"), k.C(k.kahraman, 52, 176, 150, 190), k.C(k.sira(), 644, 184, 144, 170)], { cerceve: { k: "kose", c: k.p.vurgu } }),
  (k) => S1(k.p.zemin, [k.S("dikdortgen", 58, 58, 726, 479, k.p.acik, { r: 30 }), k.C(k.kahraman, 84, 136, 224, 280), ...belgeYazi(k, 322, 92, 420), ...imza(k, 334, 470, 170, "Tarih"), ...imza(k, 560, 470, 170, "Öğretmen"), k.C(k.ok("madalya") ? "madalya" : "yildiz", 118, 424, 86, 100), k.C(k.sira(), 212, 430, 84, 88)], { cerceve: { k: "renkli", c: k.p.vurgu } }),
  (k) => S1(k.p.acik, [zeminResmi(k.zemin, 842, 595), k.S("dikdortgen", 126, 44, 590, 500, k.p.acik, { r: 34, op: 0.93 }), ...belgeYazi(k, 176, 70, 490), ...imza(k, 180, 468, 170, "Tarih"), ...imza(k, 492, 468, 170, "Öğretmen"), k.C(k.ok("madalya") ? "madalya" : "yildiz", 372, 372, 98, 116), k.C(k.kahraman, 20, 336, 150, 210), k.C(k.sira(), 684, 356, 136, 180)]),
];
// ───── Veli duyurusu ─────
const satirlar = (k: K, x: number, y: number, w: number, n: number, a = 38): El[] => { if (!k.q.liste.length) return cizgiler(k, x, y, w, n, a); let e: TextEl; for (let s = 23; ; s -= 0.5) { e = k.Y(k.q.liste.join("\n\n"), x, y - 26, w, s, { font: k.f2, align: "left" }); if (e.h <= n * a || s <= 12) return [e]; } };
const cizgiler = (k: K, x: number, y: number, w: number, n: number, a: number): El[] => Array.from({ length: n }, (_, i) => k.S("cizgi", x, y + i * a, w, 2, undefined, { stroke: k.p.orta, sw: 1.4 }));
const duyuru: Bicim["duzen"] = [
  (k) => S1(k.p.acik, [k.C(k.zemin, 0, 0, 595, 250, { maske: "dalga", doldur: true }), k.B(k.q.baslik, 50, 40, 495, 130, 70, { color: k.p.vurgu, kontur: "#FFFFFF" }), k.C(k.kahraman, 424, 150, 130, 150), k.B(k.q.alt || " ", 56, 268, 356, 58, 24, { font: k.f2, align: "left" }), ...satirlar(k, 56, 372, 483, 8), ...imza(k, 56, 738, 190, "Tarih"), ...imza(k, 349, 738, 190, "Öğretmen")]),
  (k) => S1(k.p.zemin, [k.S("dikdortgen", 40, 190, 515, 612, k.p.acik, { r: 30 }), k.S("serit", 50, 52, 495, 124, k.p.vurgu), k.B(k.q.baslik, 146, 62, 303, 80, 46, { color: "#FFFFFF" }), k.B(k.q.alt || " ", 70, 208, 455, 64, 25, { font: k.f2 }), ...satirlar(k, 74, 320, 447, 8), k.C(k.kahraman, 66, 634, 150, 154), k.C(k.sira(), 226, 690, 86), ...imza(k, 336, 742, 180, "Öğretmen")], { desen: { k: "puan", c: k.p.orta } }),
  (k) => S1(k.p.acik, [k.B(k.q.baslik, 66, 100, 463, 100, 58, { color: k.p.vurgu }), k.B(k.q.alt || " ", 80, 204, 435, 54, 23, { font: k.f2 }), ...satirlar(k, 72, 306, 451, 9), ...[0, 1, 2, 3].map((i) => k.C(k.sira(), 80 + i * 116, 682, 88, 94))], { cerceve: { k: "flama", c: k.p.koyu } }),
];
// ───── Harfli flama ─────
const flama: Bicim["duzen"] = [0, 1, 2].map((v) => (k: K) => dagit([...k.q.baslik.toLocaleUpperCase("tr").replace(/[^\p{L}\d ]/gu, "").replace(/\s+/g, " ").trim()].slice(0, 40), 2).map((h, s): Page => ({ els: h.flatMap((c, i): El[] => {
  const x = 26 + i * 404, renk = CANLI[(s * 2 + i) % CANLI.length], sekil = (["flama", "dikdortgen", "kemer"] as const)[v];
  const govde = [k.S(sekil, x, 26, 386, 543, v === 1 ? k.p.acik : renk, { stroke: "#B9B4C2", sw: 1, dash: 5, r: 0 }), ...(v === 1 ? [k.S("rozet", x + 22, 70, 342, 342, renk)] : [k.S(sekil, x + 20, 52, 346, v ? 497 : 476, undefined, { stroke: "#FFFFFF", sw: 4, dash: 10, r: 0 })]), ...(v === 2 ? [140, 233] : [26, 347]).map((d) => k.S("daire", x + d, v === 2 ? 64 : 38, 13, 13, "#FFFFFF", { stroke: "#B9B4C2", sw: 1 }))];
  return c === " " ? [...govde, k.C(k.kahraman, x + 73, v === 1 ? 121 : 130, 240, 250)] : [...govde, k.B(c, x + 40, v === 1 ? 80 : 70, 306, 340, 290, { color: "#FFFFFF", ...(v === 1 ? {} : { golge: k.p.koyu }) }), k.C(k.sira(), x + (v === 1 ? 143 : 153), v === 1 ? 430 : 412, v === 1 ? 100 : 80, v === 1 ? 110 : 86)];
}) })));
// ───── İsimlikler ve etiketler ─────
const isimlik: Bicim["duzen"] = [0, 1, 2, 3].map((v) => (k: K) => dagit(k.q.liste.length ? k.q.liste : [""], 8).map((l, s): Page => ({ els: l.flatMap((ad, i): El[] => {
  const x = 28 + (i % 2) * 274, y = 30 + Math.floor(i / 2) * 198, w = 265, h = 186, g = `g${s}-${i}`, renk = CANLI[(s * 8 + i) % CANLI.length], c = k.sira(), bos = !ad.trim(), yaz = (X: number, Y: number, W: number, H: number, m: number, o: Partial<TextEl> = {}): El => (bos ? k.S("cizgi", X + 6, Y + H * 0.7, W - 12, 2, undefined, { stroke: k.p.koyu, sw: 1.4, dash: 4 }) : k.B(ad, X, Y, W, H, m, o));
  const e = v === 0 ? [k.S("dikdortgen", x, y, w, h, k.p.zemin, { r: 24, stroke: k.p.vurgu, sw: 3 }), k.S("daire", x + 14, y + 36, 114, 114, k.p.acik), k.C(c, x + 26, y + 46, 90, 94), yaz(x + 134, y + 26, 124, 134, 58, { color: k.p.vurgu })]
    : v === 1 ? [k.S("dikdortgen", x, y, w, h, renk, { r: 22 }), k.S("dikdortgen", x + 12, y + 12, w - 24, h - 24, "#FFFFFF", { r: 14 }), k.C(c, x + 82, y + 18, 100, 84), k.S("dikdortgen", x + 24, y + 112, w - 48, 54, k.p.zemin, { r: 27 }), yaz(x + 32, y + 110, w - 64, 58, 44, { color: k.p.koyu })]
      : v === 2 ? [k.S("bulut", x, y, w, h, k.p.zemin, { stroke: k.p.orta, sw: 3 }), k.C(c, x + 90, y + 20, 86, 74), yaz(x + 26, y + 92, w - 52, 80, 54, { color: k.p.vurgu })]
        : [k.S("dikdortgen", x, y, w, h, "#FFFFFF", { r: 20, stroke: renk, sw: 6 }), k.C(c, x + 16, y + 14, 84, 84), k.C(k.sira(), x + w - 72, y + 14, 54, 58), yaz(x + 18, y + 100, w - 36, 74, 56, { color: k.p.koyu })];
  return e.map((q) => ({ ...q, grp: g }));
}) })));
// ───── Kavram kartları ─────
const kart: Bicim["duzen"] = [0, 1, 2].map((v) => (k: K) => dagit(k.q.liste.length ? k.q.liste : k.kartlar, 4).map((l, s): Page => ({ els: l.flatMap((key, i): El[] => {
  const x = 28 + (i % 2) * 274, y = 28 + Math.floor(i / 2) * 397, w = 265, h = 388, renk = CANLI[(s * 4 + i) % CANLI.length], ad = k.ad(key), g = `g${s}-${i}`;
  const e = v === 0 ? [k.S("dikdortgen", x, y, w, h, "#FFFFFF", { r: 24, stroke: renk, sw: 7 }), k.C(key, x + 26, y + 30, w - 52, 250), k.S("dikdortgen", x + 22, y + 304, w - 44, 62, renk, { r: 31 }), k.B(ad, x + 34, y + 308, w - 68, 54, 36, { color: k.p.koyu })]
    : v === 1 ? [k.S("dikdortgen", x, y, w, h, renk, { r: 26 }), k.S("daire", x + 20, y + 28, w - 40, 225, "#FFFFFF"), k.C(key, x + 48, y + 54, w - 96, 172), k.B(ad, x + 18, y + 270, w - 36, 92, 50, { color: "#FFFFFF", golge: k.p.koyu })]
      : [k.S("dikdortgen", x, y, w, h, k.p.zemin, { r: 0, stroke: "#8A8796", sw: 1.2, dash: 6 }), k.C(key, x + 26, y + 60, w - 52, 230), k.B(ad, x + 18, y + 306, w - 36, 66, 42, { color: k.p.vurgu })];
  return e.map((q) => ({ ...q, grp: g }));
}) })));
// ───── Kitap ayracı ─────
const ayrac: Bicim["duzen"] = [0, 1, 2].map((v) => (k: K) => S1("#FFFFFF", [0, 1, 2, 3].flatMap((i): El[] => { const x = 27 + i * 137, renk = CANLI[(i + k.q.no) % CANLI.length], g = `a${i}`, w = 130, l = [0, 1, 2].map(() => k.sira());
  const e = v === 0 ? [k.S("dikdortgen", x, 40, w, 762, renk, { r: 20 }), k.S("dikdortgen", x + 9, 49, w - 18, 744, "#FFFFFF", { r: 14 }), ...l.map((c, j) => k.C(c, x + 20, 104 + j * 128, 90, 104)), k.B(k.q.baslik, x + 14, 520, w - 28, 236, 34, { color: k.p.vurgu })]
    : v === 1 ? [k.C(k.zemin, x, 40, w, 762, { maske: "yuvarlak", doldur: true, odak: (["sol", "sag", undefined, "sol"] as const)[i], flip: i === 3 }), k.S("dikdortgen", x + 10, 92, w - 20, 210, "#FFFFFF", { r: 18, op: 0.9 }), k.B(k.q.baslik, x + 16, 100, w - 32, 194, 32, { color: k.p.vurgu }), k.C(l[0], x + 14, 420, 102, 120), k.C(l[1], x + 14, 640, 102, 120)]
      : [k.S("dikdortgen", x, 40, w, 762, k.p.zemin, { r: 20, stroke: renk, sw: 4 }), k.S("rozet", x + 9, 470, 112, 112, "#FFFFFF"), k.B(k.q.baslik, x + 14, 116, w - 28, 330, 40, { color: k.p.vurgu }), k.C(l[0], x + 26, 486, 78, 80), k.C(l[1], x + 20, 630, 90, 110)];
  return [...e, k.S("daire", x + w / 2 - 8, 58, 16, 16, "#FFFFFF", { stroke: "#8A8796", sw: 1 })].map((q) => ({ ...q, grp: g })); })));
// ───── Günlük akış ve sorumluluk çizelgesi ─────
const AKIS = ["zil", "blok", "elma", "boya", "top", "kitap", "davul", "ay", "sabun", "otobus"];
const akis: Bicim["duzen"] = [0, 1, 2].map((v) => (k: K) => dagit(k.q.liste.length ? k.q.liste : [""], v === 1 ? 6 : 7).map((l, s): Page => {
  const n = l.length, H = Math.min(108, 610 / n), c = (i: number) => { const a = AKIS[(s * 7 + i) % AKIS.length]; return k.ok(a) ? a : k.sira(); };
  if (v === 1) return { bg: k.p.zemin, desen: { k: "puan", c: k.p.orta }, els: [k.S("dikdortgen", 48, 44, 499, 110, k.p.vurgu, { r: 34 }), k.B(k.q.baslik, 74, 52, 447, 94, 54, { color: "#FFFFFF" }), ...l.flatMap((ad, i) => { const x = 48 + (i % 2) * 256, y = 176 + Math.floor(i / 2) * 212, g = `s${i}`; return [k.S("dikdortgen", x, y, 243, 200, k.p.acik, { r: 26 }), k.C(c(i), x + 66, y + 14, 110, 116), k.B(ad, x + 14, y + 136, 215, 54, 24, { font: k.f2 })].map((q) => ({ ...q, grp: g })); })] };
  return { bg: k.p.acik, cerceve: { k: v ? "flama" : "duz", c: k.p.vurgu }, els: [k.B(k.q.baslik, 60, v ? 84 : 44, 475, 92, 56, { color: k.p.vurgu }), ...l.flatMap((ad, i) => { const y = (v ? 186 : 150) + i * H * (v ? 0.97 : 1.02), g = `s${i}`; return [k.S("dikdortgen", 52, y, 491, H - 10, v ? k.p.zemin : CANLI[i % CANLI.length], { r: (H - 10) / 2 }), k.S("daire", 60, y + 5, H - 20, H - 20, "#FFFFFF"), k.C(c(i), 68, y + 13, H - 36, H - 36), k.B(ad, 76 + H, y + 4, 440 - H, H - 18, 32, { font: k.f2, align: "left" })].map((q) => ({ ...q, grp: g })); })] };
}));
// ───── Çalışma kâğıdı ─────
const ustluk = (k: K, yon: string): El[] => [k.S("dikdortgen", 36, 30, 523, 96, k.p.zemin, { r: 24 }), k.C(k.kahraman, 46, 34, 84, 88), k.B(k.q.baslik, 140, 36, 400, 50, 34, { color: k.p.vurgu, align: "left" }), k.B(yon, 142, 86, 396, 30, 17, { font: k.f2, align: "left" }), k.Y("Adım:", 40, 140, 60, 15, { align: "left", bold: true, font: k.f2 }), k.S("cizgi", 92, 158, 250, 2, undefined, { stroke: k.p.koyu, sw: 1.1, dash: 3 })];
const calisma: Bicim["duzen"] = [
  (k) => { const ayni = k.t.golgesiz, l = k.hepsi(8).filter((x, i, a) => a.indexOf(x) === i).slice(0, 4), g = shuffle(l, k.r); if (g.every((x, i) => x === l[i])) g.push(g.shift()!); return S1("#FFFFFF", [...ustluk(k, ayni ? "Aynı olanları çizgiyle birleştirelim." : "Her resmi gölgesiyle eşleştirelim."), ...l.flatMap((c, i) => { const y = 190 + i * 154; return [k.S("dikdortgen", 52, y, 150, 138, k.p.zemin, { r: 22 }), k.C(c, 70, y + 12, 114, 114), k.S("daire", 222, y + 62, 13, 13, k.p.vurgu), k.S("daire", 360, y + 62, 13, 13, k.p.vurgu), k.S("dikdortgen", 393, y, 150, 138, "#F3F1F6", { r: 22 }), k.C(g[i], 411, y + 12, 114, 114, ayni ? {} : { mode: "golge" })]; })]); },
  (k) => { const say = shuffle([1, 2, 3, 4, 5], k.r).slice(0, 4), l = k.hepsi(4); return S1("#FFFFFF", [...ustluk(k, "Sayalım, doğru sayıyı daire içine alalım."), ...say.flatMap((n, i) => { const y = 186 + i * 156, o = shuffle([n, n > 1 ? n - 1 : n + 2, n + 1], k.r); return [k.S("dikdortgen", 44, y, 507, 144, undefined, { r: 24, stroke: k.p.orta, sw: 2.5 }), ...Array.from({ length: n }, (_, j) => k.C(l[i], 58 + (n < 4 ? j * 98 : (j % (n === 4 ? 2 : 3)) * 96), y + (n < 4 ? 26 : 8 + Math.floor(j / (n === 4 ? 2 : 3)) * 66), n < 4 ? 90 : 62, n < 4 ? 92 : 62)), ...o.map((q, j) => k.B(String(q), 362 + j * 60, y + 36, 56, 72, 50, { color: k.p.koyu }))]; })]); },
  (k) => S1("#FFFFFF", [...ustluk(k, "Sırada ne var? Boş kutuya çizelim."), ...[[0, 1, 0, 1], [0, 0, 1, 0, 0], [0, 1, 1, 0, 1], [0, 1, 2, 0, 1]].flatMap((s, i) => { const l = [k.sira(), k.sira(), k.sira()], y = 190 + i * 154, n = s.length + 1, a = 507 / n; return [k.S("dikdortgen", 44, y, 507, 136, i % 2 ? k.p.acik : k.p.zemin, { r: 24, stroke: k.p.orta, sw: 2 }), ...s.map((c, j) => k.C(l[c], 44 + j * a + 8, y + 24, a - 16, 88)), k.S("dikdortgen", 44 + s.length * a + 4, y + 26, a - 16, 84, "#FFFFFF", { r: 14, stroke: k.p.vurgu, sw: 2.6, dash: 7 })]; })]),
  (k) => S1("#FFFFFF", [...ustluk(k, "Noktalı çizgilerin üzerinden gidelim."), ...["M0 40L300 40", "M0 40C40 -20 60 -20 75 40C90 100 110 100 150 40C190 -20 210 -20 225 40C240 100 260 100 300 40", "M0 70L50 10L100 70L150 10L200 70L250 10L300 70", "M0 70C0 0 75 0 75 70C75 0 150 0 150 70C150 0 225 0 225 70C225 0 300 0 300 70"].flatMap((d, i) => { const y = 190 + i * 154; return [k.C(k.sira(), 44, y + 14, 104, 108), k.C(k.sira(), 449, y + 14, 104, 108), { id: k.id(), t: "path", d, x: 158, y: y + 26, w: 282, h: 80, vw: 300, vh: 80, stroke: k.p.vurgu, sw: 4, dash: 9 } as El]; })]),
  (k) => S1("#FFFFFF", [...ustluk(k, "Farklı olanı bulalım, daire içine alalım."), ...[0, 1, 2, 3].flatMap((i) => { const t = k.hepsi(8), m = new Set(t).size, a = t[i % m], b = t[(i + (i < m / 2 ? Math.ceil(m / 2) : 1)) % m], y = 190 + i * 154, f = Math.floor(k.r() * 4); return [k.S("dikdortgen", 44, y, 507, 138, [k.p.zemin, "#FFFFFF"][i % 2], { r: 24, stroke: k.p.orta, sw: 2 }), ...[0, 1, 2, 3].map((j) => k.C(j === f ? b : a, 60 + j * 122, y + 16, 104, 106))]; })]),
  (k) => { const l = k.hepsi(3); return S1("#FFFFFF", [...ustluk(k, "Büyük olanı işaretleyelim, küçük olanı boyayalım."), ...l.flatMap((c, i) => { const y = 188 + i * 208, ters = i % 2; return [k.S("dikdortgen", 44, y, 507, 194, undefined, { r: 26, stroke: k.p.orta, sw: 2.5 }), k.C(c, ters ? 330 : 80, y + 12, 170, 170), k.C(c, ters ? 122 : 372, y + 80, 86, 96, { mode: "cizgi" }), k.S("daire", ters ? 505 : 56, y + 14, 30, 30, "#FFFFFF", { stroke: k.p.vurgu, sw: 2.4 })]; })]); },
  (k) => { // Bul ve say: dört çizim kalabalığın içinde dağınık durur, altına kaç tane oldukları yazılır.
    const m = [...new Set(k.hepsi(8))], l = m.slice(0, 4), say = shuffle([2, 3, 4, 5], k.r), hepsi = shuffle([...l.flatMap((c, i) => Array.from({ length: say[i] }, () => c)), ...(m.length > 5 ? [m[4], m[5]] : [])], k.r), yer = shuffle(Array.from({ length: 20 }, (_, i) => i), k.r).slice(0, hepsi.length);
    return S1("#FFFFFF", [...ustluk(k, "Resimde bulalım, sayalım, kutuya yazalım."), k.S("dikdortgen", 40, 176, 515, 452, k.p.zemin, { r: 28, stroke: k.p.orta, sw: 2.5 }), ...hepsi.map((c, i) => { const n = yer[i], a = 78 + k.r() * 14; return k.C(c, 48 + (n % 5) * 100 + k.r() * (98 - a), 184 + Math.floor(n / 5) * 109 + k.r() * (107 - a), a, a, { rot: Math.round((k.r() - 0.5) * 24) }); }),
      ...l.flatMap((c, i) => { const x = 40 + i * 131; return [k.S("dikdortgen", x, 648, 122, 160, "#FFFFFF", { r: 20, stroke: k.p.orta, sw: 2.5 }), k.C(c, x + 25, 656, 72, 72), k.S("dikdortgen", x + 33, 738, 56, 58, "#FFFFFF", { r: 10, stroke: k.p.vurgu, sw: 2.4, dash: 6 })]; })]); },
  (k) => { const n = 7, S = 440, hedef = k.sira(); return S1("#FFFFFF", [...ustluk(k, "Yolu bulalım, arkadaşına ulaştıralım."), k.C(k.kahraman, 32, 170, 96, 96), k.C(hedef, 467, 716, 100, 100), k.S("dikdortgen", 78, 270, S, S, k.p.zemin, { r: 10 }), { id: k.id(), t: "path", d: mazePath(n, k.q.tohum * 7 + k.q.no + k.t.k.length).d, vw: n, vh: n, x: 78, y: 270, w: S, h: S, stroke: k.p.koyu, sw: 0.075 } as El]); },
];
// ───── Hafıza kartları ─────
const hafiza: Bicim["duzen"] = [0, 1].map((v) => (k: K) => { const l = (k.q.liste.length ? k.q.liste : k.kartlar.slice(0, 6)).slice(0, 12), yer = (i: number): [number, number] => [32 + (i % 3) * 180, 26 + Math.floor(i / 3) * 199];
  const on = dagit(l.flatMap((c) => [c, c]), 12).map((s, p): Page => ({ els: s.flatMap((c, i): El[] => { const [x, y] = yer(i), renk = CANLI[(p * 6 + Math.floor(i / 2)) % CANLI.length], g = `h${p}-${i}`; return [k.S("dikdortgen", x, y, 171, 190, v ? renk : "#FFFFFF", { r: 18, stroke: v ? "#8A8796" : renk, sw: v ? 1 : 6, dash: v ? 6 : undefined }), ...(v ? [k.S("daire", x + 13, y + 22, 145, 145, "#FFFFFF")] : []), k.C(c, x + (v ? 33 : 20), y + (v ? 42 : 28), v ? 105 : 131, v ? 105 : 134)].map((q) => ({ ...q, grp: g })); }) }));
  return [...on, { els: Array.from({ length: 12 }, (_, i): El[] => { const [x, y] = yer(i), g = `arka${i}`; return [k.S("dikdortgen", x, y, 171, 190, k.p.vurgu, { r: 18 }), k.S("dikdortgen", x + 10, y + 10, 151, 170, undefined, { r: 12, stroke: k.p.zemin, sw: 3, dash: 7 }), k.S("yildiz", x + 45, y + 54, 82, 80, k.p.orta)].map((q) => ({ ...q, grp: g })); }).flat() }]; });
// ───── Tombala ─────
const tombala: Bicim["duzen"] = [0, 1].map((v) => (k: K) => {
  const l = k.kartlar, hucre = l.length > 6 ? 6 : 4, sut = hucre / 2, sec = new Set<string>(); // Her kartta farklı çizimler bulunur; böylece herkes aynı anda bitirmez.
  for (let i = 0; i < 400 && sec.size < 6; i++) sec.add(shuffle(l.map((_, j) => j), k.r).slice(0, hucre).sort((a, b) => a - b).join());
  const kartlar = [...sec].map((s) => shuffle(s.split(",").map((j) => l[+j]), k.r)), G = 384, W = 340 / sut;
  return [...dagit(kartlar, 2).map((iki, p): Page => ({ els: iki.flatMap((c, i): El[] => { const x = 25 + i * 408, renk = v ? k.p.vurgu : CANLI[(p * 2 + i) % CANLI.length], g = `t${p}-${i}`; return [k.S("dikdortgen", x, 24, G, 547, renk, { r: 26 }), k.B(k.q.baslik, x + 24, 34, G - 48, 70, 46, { color: v || renk !== "#F9CF6A" ? "#FFFFFF" : k.p.koyu, golge: v ? undefined : k.p.koyu }), ...c.flatMap((key, j) => { const X = x + 16 + (j % sut) * ((G - 32) / sut), Y = 114 + Math.floor(j / sut) * 222; return [k.S("dikdortgen", X + 4, Y, (G - 32) / sut - 8, 212, "#FFFFFF", { r: 18 }), k.C(key, X + 10, Y + 40, W - 14, 132)]; })].map((q) => ({ ...q, grp: g })); }) })),
    { els: l.slice(0, 8).flatMap((key, i): El[] => { const x = 25 + (i % 4) * 200, y = 24 + Math.floor(i / 4) * 278, g = `c${i}`; return [k.S("dikdortgen", x, y, 192, 269, k.p.zemin, { r: 18, stroke: "#8A8796", sw: 1.2, dash: 6 }), k.C(key, x + 26, y + 28, 140, 150), k.B(k.ad(key), x + 12, y + 194, 168, 56, 34, { color: k.p.vurgu })].map((q) => ({ ...q, grp: g })); }) }];
});
// ───── Boyama ─────
const boyama: Bicim["duzen"] = [
  (k) => S1("#FFFFFF", [k.B(k.q.baslik, 60, 46, 475, 96, 74, { nokta: true, color: "#3B3A4A" }), k.C(k.kahraman, 62, 166, 471, 560, { mode: "cizgi" }), k.Y("Adım:", 62, 762, 70, 18, { align: "left", font: k.f2, bold: true }), k.S("cizgi", 124, 786, 280, 2, undefined, { stroke: "#3B3A4A", sw: 1.2, dash: 3 })], { cerceve: { k: "duz", c: "#3B3A4A" } }),
  (k) => S1("#FFFFFF", [k.B(k.q.baslik, 60, 52, 475, 76, 54, { color: "#3B3A4A" }), ...k.hepsi(4).flatMap((c, i) => { const x = 46 + (i % 2) * 258, y = 146 + Math.floor(i / 2) * 326; return [k.S("dikdortgen", x, y, 245, 312, undefined, { r: 22, stroke: "#3B3A4A", sw: 2 }), k.C(c, x + 24, y + 18, 197, 218, { mode: "cizgi" }), k.B(k.ad(c), x + 16, y + 244, 213, 58, 40, { nokta: true, color: "#3B3A4A", font: "tombul" })]; })]),
  (k) => S1("#FFFFFF", [...k.hepsi(4).map((c, i) => k.C(c, i % 2 ? 372 : 48, i < 2 ? 146 : 600, 175, 180, { mode: "cizgi" })), k.C(k.kahraman, 138, 334, 319, 262, { mode: "cizgi" }), k.B(k.q.baslik, 70, 48, 455, 84, 62, { nokta: true, color: "#3B3A4A" })], { cerceve: { k: "dalgali", c: "#3B3A4A" } }),
];

export const BICIMLER: Bicim[] = [
  { k: "afis", ad: "Afiş", ne: "Kapı, duvar ve kutlama", w: 595, h: 842, tema: "ilkbahar", baslik: "Sınıfımıza hoş geldiniz", alt: "Birlikte oynuyor, birlikte öğreniyoruz", altAd: "Alt yazı", duzen: afis },
  { k: "calisma", ad: "Çalışma kâğıdı", ne: "Eşleştirme, sayma, örüntü", w: 595, h: 842, tema: "hayvan", baslik: "Hayvan dostlarımız", duzen: calisma },
  { k: "kart", ad: "Kavram kartları", ne: "Kes, eşleştir, asın", w: 595, h: 842, tema: "meyve", baslik: "Kavram kartları", liste: [], listeAd: "cizim", duzen: kart },
  { k: "isimlik", ad: "İsimlik ve etiket", ne: "Dolap, masa, kutu", w: 595, h: 842, tema: "orman", baslik: "İsimlikler", liste: ["Ada", "Ali", "Defne", "Deniz", "Elif", "Kerem", "Mert", "Zeynep"], listeAd: "Adlar (her satıra bir tane)", duzen: isimlik },
  { k: "pano", ad: "Pano başlığı", ne: "Sınıf panosu için büyük yazı", w: 842, h: 595, tema: "sonbahar", baslik: "Sonbahar geldi", alt: "", altAd: "Alt yazı (isteğe bağlı)", duzen: panoBasligi },
  { k: "flama", ad: "Harfli flama", ne: "Her harfe bir bayrak", w: 842, h: 595, tema: "kutlama", baslik: "İyi ki doğdun", duzen: flama },
  { k: "davetiye", ad: "Davetiye", ne: "Gösteri, kutlama, toplantı", w: 595, h: 420, tema: "kutlama", baslik: "Davetlisiniz", alt: "Bu özel günümüzde sizi de aramızda görmek isteriz.", altAd: "Davet metni", duzen: davetiye },
  { k: "belge", ad: "Başarı belgesi", ne: "Teşekkür ve kutlama", w: 842, h: 595, tema: "okul", baslik: "Başarı Belgesi", alt: "Bu yılki çabası, merakı ve arkadaşlığı için teşekkür ederiz.", altAd: "Belge metni", duzen: belge },
  { k: "duyuru", ad: "Veli duyurusu", ne: "Bilgi ve hatırlatma", w: 595, h: 842, tema: "kitap", baslik: "Sevgili Veliler", alt: "Bu hafta sınıfımızda neler yapıyoruz?", altAd: "Alt başlık", duzen: duyuru },
  { k: "akis", ad: "Akış ve görev çizelgesi", ne: "Günlük akış, sorumluluklar", w: 595, h: 842, tema: "okul", baslik: "Günlük akışımız", liste: ["Karşılama", "Oyun zamanı", "Kahvaltı", "Etkinlik zamanı", "Bahçe oyunları", "Kitap saati"], listeAd: "Bölümler (her satıra bir tane)", duzen: akis },
  { k: "boyama", ad: "Boyama sayfası", ne: "Çizgi çizimler ve noktalı yazı", w: 595, h: 842, tema: "ciftlik", baslik: "Çiftlik", duzen: boyama },
  { k: "ayrac", ad: "Kitap ayracı", ne: "Bir sayfada dört ayraç", w: 595, h: 842, tema: "kitap", baslik: "Okumayı seviyorum", duzen: ayrac },
  { k: "hafiza", ad: "Hafıza kartları", ne: "Eşini bul, arkası desenli", w: 595, h: 842, tema: "hayvan", baslik: "Hafıza kartları", liste: [], listeAd: "cizim", duzen: hafiza },
  { k: "tombala", ad: "Tombala", ne: "Altı oyuncu kartı, çağrı kartları", w: 842, h: 595, tema: "ciftlik", baslik: "Tombala", duzen: tombala },
];
export const oneriSayisi = (b: Bicim) => Math.max(8, b.duzen.length * 2);
export function kur(q: Istek): Scene { const b = BICIMLER.find((x) => x.k === q.bicim) ?? BICIMLER[0], L = b.duzen.length, k = new K(b.w, b.h, q, L), pages = b.duzen[q.no % L](k).slice(0, 20); return { w: b.w, h: b.h, bicim: b.ad, pages: pages.length ? pages : [{ els: [] }] }; }
