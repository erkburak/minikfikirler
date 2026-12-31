// Boyama sayfası motoru: çizimleri ve vektör ögeleri tek sayfada birleştirir, çizgiyi temiz vektöre çevirir, boyanacak alanları bulur.
import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { oge, RENK, tohumlu } from "./ogeler.mjs";

export const K = 2; // punto başına piksel
export const KALIN = { "36-48": 3.4, "48-60": 2.5, "60-72": 1.9 };
const n = (v) => Math.round(v * 100) / 100;

// ───── Resimli çizimden boyama çizgisi ─────
const ham = new Map();
/** Kaynak çizim → { dolu: saydamlık, cizgi: 0–255 mürekkep }, uzun kenar 1100 px */
async function cizgiKaynak(dir, key, esik) {
  const ad = `${key}:${esik}`; if (ham.has(ad)) return ham.get(ad);
  const is = (async () => {
    const f = `${dir}/${key}.webp`; if (!existsSync(f)) throw new Error("Çizim yok: " + key); const b = readFileSync(f), m = await sharp(b).metadata(), k = 1100 / Math.max(m.width, m.height), W = Math.round(m.width * k), H = Math.round(m.height * k), P = 24;
    const B = await sharp(b).ensureAlpha().resize(W, H, { fit: "fill", kernel: "lanczos3" }).extend({ top: P, bottom: P, left: P, right: P, background: "#ffffff00" }).png().toBuffer(), W2 = W + 2 * P, H2 = H + 2 * P;
    const gri = (s) => sharp(B).flatten({ background: "#ffffff" }).greyscale().blur(s).toColourspace("b-w").raw().toBuffer(), [ince, genis, al] = await Promise.all([gri(1.8), gri(8), sharp(B).extractChannel(3).blur(3).raw().toBuffer()]);
    const o = Buffer.alloc(W2 * H2), fark = new Uint8Array(W2 * H2); for (let i = 0; i < o.length; i++) { fark[i] = Math.max(0, genis[i] - ince[i]); let v = Math.max(0, fark[i] - esik) * 17; if (al[i] > 45 && al[i] < 210) v = Math.max(v, 235); o[i] = Math.min(255, v); }
    return { W: W2, H: H2, P, murekkep: o, fark, dolu: al, renkli: B };
  })(); ham.set(ad, is); return is;
}
/** 8 komşulu parçalar: her parçanın piksel sayısı ve etiketi */
export function parcala(maske, W, H, komsu = 8) {
  const et = new Int32Array(W * H), alan = [0]; const yigin = new Int32Array(W * H); let no = 0;
  for (let i = 0; i < maske.length; i++) { if (!maske[i] || et[i]) continue; no++; let t = 0, say = 0; yigin[t++] = i; et[i] = no; while (t) { const p = yigin[--t]; say++; const x = p % W, y = (p / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (komsu === 4 && dx && dy) continue; const X = x + dx, Y = y + dy, q = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || !maske[q] || et[q]) continue; et[q] = no; yigin[t++] = q; } } alan.push(say); }
  return { et, alan };
}
/** Mürekkebi her yöne r piksel genişletir (uzaklık dönüşümüyle; köşeler yuvarlak kalır). */
export function sisir(a, W, H, r) {
  const d = new Float32Array(W * H), S = Math.SQRT2; for (let i = 0; i < d.length; i++) d[i] = a[i] > 95 ? 0 : 1e4;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + S, d[i - W + 1] + S); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + S, d[i + W - 1] + S); }
  const o = Buffer.alloc(W * H); for (let i = 0; i < o.length; i++) o[i] = d[i] <= r ? 255 : d[i] >= r + 1 ? a[i] : Math.max(a[i], Math.round(255 * (r + 1 - d[i]))); return o;
}
/** Her pikselin dolu piksellere uzaklığı (resim kenarı sınır sayılmaz) */
function yakinlik(a, W, H) {
  const d = new Float32Array(W * H), S = Math.SQRT2; for (let i = 0; i < d.length; i++) d[i] = a[i] ? 0 : 1e4;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + S, d[i - W + 1] + S); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + S, d[i + W - 1] + S); } return d;
}
/** Aralarında soluk iz bulunan kopuk çizgi uçları: r piksellik kapamanın doldurduğu yerler */
function bosluk(m, iz, W, H, r) {
  const dolu = new Uint8Array(W * H), d = yakinlik(m, W, H); for (let i = 0; i < m.length; i++) dolu[i] = m[i] || d[i] <= r ? 1 : 0;
  const e = uzaklik(dolu, W, H), l = []; for (let i = 0; i < m.length; i++) if (!m[i] && e[i] > r && iz[i] > 22) l.push(i); return l;
}
/** Kısa, ince ve açık uçlu çizgileri siler; göz gibi dolgun lekelere, içi boş halkalara ve çok koyu çizgilere (gülen göz, ağız) dokunmaz. */
function kilSil(m, W, H, sinir, fark) {
  const { et, alan } = parcala(m, W, H), k = alan.map(() => [1e9, 1e9, -1, -1, 0, 0]), d = uzaklik(m, W, H); for (let i = 0; i < m.length; i++) if (et[i]) { const q = k[et[i]], x = i % W, y = (i / W) | 0; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y; if (d[i] > q[4]) q[4] = d[i]; q[5] += fark[i]; }
  const halka = (no, [x0, y0, x1, y1]) => { const w = x1 - x0 + 3, h = y1 - y0 + 3, g = new Uint8Array(w * h), y = [0]; g[0] = 1; let n0 = 1, dolu = 0; const ic = (a, b) => a > 0 && b > 0 && a < w - 1 && b < h - 1 && et[(b + y0 - 1) * W + a + x0 - 1] === no; while (y.length) { const p = y.pop(), a = p % w, b = (p / w) | 0; for (const [A, B] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) if (A >= 0 && B >= 0 && A < w && B < h && !g[B * w + A] && !ic(A, B)) { g[B * w + A] = 1; n0++; y.push(B * w + A); } } for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (ic(a, b)) dolu++; return w * h - n0 - dolu > 12; };
  const sil = k.map((q, i) => { if (!i) return false; const L = Math.hypot(q[2] - q[0], q[3] - q[1]); return L < sinir && L > q[4] * 4 && q[5] / alan[i] < 30 && !halka(i, q); }); for (let i = 0; i < m.length; i++) if (sil[et[i]]) m[i] = 0;
}
/** İnce kalan yerleri en az 2r kalınlığa getirir; kalın yerlere dokunmaz. */
function kalinlastir(m, W, H, r) {
  const d = uzaklik(m, W, H), oz = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) oz[i] = d[i] >= r * 0.8 ? 1 : 0;
  const u = yakinlik(oz, W, H), ince = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) ince[i] = m[i] && u[i] > r * 0.8 + 2.5 ? 1 : 0; const y = yakinlik(ince, W, H), pay = Math.max(0, r - 1.5); for (let i = 0; i < m.length; i++) if (y[i] <= pay) m[i] = 1;
}
const gri = (buf, W, H) => sharp(buf, { raw: { width: W, height: H, channels: 1 } });
/** Çizimi istenen boyda, istenen çizgi kalınlığında katmana çevirir. */
async function cizimKatmani(dir, s, T0) {
  const T = T0 * Math.min(1, Math.max(0.6, s.h / 200)); // küçük çizimde aynı kalınlık ayrıntıyı kapatır
  const c = await cizgiKaynak(dir, s.key, s.esik ?? 5), hedefH = Math.round(s.h * K), oran = hedefH / (c.H - 2 * c.P), W = Math.round(c.W * oran), H = Math.round(c.H * oran);
  // Kopuk çizgi birleştirilir, kısa kıl çizgileri ve benekler silinir, ince kalan çizgi yaşın kalınlığına yaklaştırılır.
  const mur = Buffer.from(c.murekkep), m = new Uint8Array(mur.length), en = (T * K) / oran, sinir = (Math.min(T * 9, s.h * 0.085) * K) / oran; for (let i = 0; i < m.length; i++) m[i] = mur[i] > 95 ? 1 : 0;
  for (const i of bosluk(m, c.murekkep, c.W, c.H, Math.min(24, en * 1.3))) m[i] = 1; kilSil(m, c.W, c.H, sinir, c.fark);
  const { et, alan } = parcala(m, c.W, c.H), enAz = Math.max(150, ((s.leke ?? 2.2) * K / oran) ** 2 * 1.6); for (let i = 0; i < m.length; i++) if (m[i] && alan[et[i]] < enAz) m[i] = 0;
  kalinlastir(m, c.W, c.H, Math.max(2.2, en * 0.4)); for (let i = 0; i < mur.length; i++) mur[i] = m[i] ? 255 : 0;
  if (s.sil) for (const [cx, cy, rx, ry] of s.sil) for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) { const u = (x - c.P) / (c.W - 2 * c.P), v = (y - c.P) / (c.H - 2 * c.P); if (((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 < 1) mur[y * c.W + x] = 0; }
  const ek = Math.max(0, en - 8) / 2; let r = gri(mur, c.W, c.H); if (ek > 0.4) r = gri(sisir(mur, c.W, c.H, ek), c.W, c.H);
  const A = Buffer.alloc(c.W * c.H * 4); { const q = await r.blur(Math.max(1.4, Math.min(4, en * 0.22))).toColourspace("b-w").raw().toBuffer(); for (let i = 0; i < q.length; i++) { const v = Math.max(0, Math.min(255, (q[i] - 90) * 3)); A[i * 4] = A[i * 4 + 1] = A[i * 4 + 2] = 255 - v; A[i * 4 + 3] = c.dolu[i] > 45 ? 255 : v; } }
  const don = async (g, bos) => { if (s.ayna) g = g.flop(); let b = await g.png().toBuffer(); if (s.don) b = await sharp(b).rotate(s.don, { background: bos }).png().toBuffer(); const q = await sharp(b).metadata(); return { b, w: q.width, h: q.height }; };
  const l = await don(sharp(A, { raw: { width: c.W, height: c.H, channels: 4 } }).resize(W, H, { kernel: "lanczos3" }), "#ffffff00"), k = await don(sharp(c.renkli).resize(W, H, { kernel: "lanczos3" }), "#ffffff00");
  return { cizgi: l.b, renkli: k.b, left: Math.round(s.x * K - l.w / 2), top: Math.round(s.y * K - l.h / 2), w: l.w, h: l.h };
}
/** Sayfadan taşan katmanı kırpar. */
async function kirp(b, left, top, w, h, W, H) { const x = Math.max(0, -left), y = Math.max(0, -top), ww = Math.min(w - x, W - Math.max(0, left)), hh = Math.min(h - y, H - Math.max(0, top)); if (ww < 1 || hh < 1) return null; return { input: x || y || ww < w || hh < h ? await sharp(b).extract({ left: x, top: y, width: ww, height: hh }).png().toBuffer() : b, left: Math.max(0, left), top: Math.max(0, top) }; }

/** "balik 200 300 140 f r-12" → çizim; "~bulut 120 90 60 mavi" → vektör öge; "=<svg>" → ham svg işlevi */
export function coz(satir) {
  if (typeof satir === "function") return { svg: satir }; const p = satir.trim().split(/\s+/); if (p[0].startsWith("~")) return { oge: p[0].slice(1), a: p.slice(1) };
  const [key, x, y, h, ...ek] = p, o = { key, x: +x, y: +y, h: +h }; if (![o.x, o.y, o.h].every(Number.isFinite)) throw new Error("Eksik ölçü: " + satir);
  for (const e of ek) { if (e === "f") o.ayna = true; else if (e[0] === "r") o.don = +e.slice(1); else if (e[0] === "l") o.leke = +e.slice(1); else if (e[0] === "e") o.esik = +e.slice(1); else if (e.startsWith("s:")) (o.sil ??= []).push(e.slice(2).split(",").map(Number)); else throw new Error("Bilinmeyen ek: " + e); } return o;
}
/** Katmanları birleştirir. Dönen iki resim aynı ölçüdedir: gri çizgi (0 siyah) ve renkli hâl (RGB). */
export async function birlestir(dir, katman, { w, h, T, cerceve }) {
  const W = w * K, H = h * K, svg = (ic) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${ic}</svg>`), liste = katman.map(coz), l = [], r = [];
  let bek = null; const bosalt = () => { if (bek) { l.push({ input: svg(bek[0]), left: 0, top: 0 }); r.push({ input: svg(bek[1]), left: 0, top: 0 }); bek = null; } };
  for (const s of liste) {
    if (s.oge || s.svg) { bek ??= ["", ""]; const f = (renkli) => (s.svg ? s.svg({ renkli, T, W: w, H: h }) : oge(s.oge, s.a, { renkli, T, W: w, H: h })); bek[0] += f(false); bek[1] += f(true); continue; }
    bosalt(); const c = await cizimKatmani(dir, s, T); for (const [hedef, b] of [[l, c.cizgi], [r, c.renkli]]) { const k = await kirp(b, c.left, c.top, c.w, c.h, W, H); if (k) hedef.push(k); }
  } bosalt();
  const kap = cerceve ? (() => { const [x, y, cw, ch, rr] = cerceve; return svg(`<path fill-rule="evenodd" fill="#fff" d="M-5 -5H${w + 5}V${h + 5}H-5Z M${x + rr} ${y}H${x + cw - rr}A${rr} ${rr} 0 0 1 ${x + cw} ${y + rr}V${y + ch - rr}A${rr} ${rr} 0 0 1 ${x + cw - rr} ${y + ch}H${x + rr}A${rr} ${rr} 0 0 1 ${x} ${y + ch - rr}V${y + rr}A${rr} ${rr} 0 0 1 ${x + rr} ${y}Z"/><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="${rr}" fill="none" stroke="#000" stroke-width="${T}"/>`); })() : null;
  const son = async (k) => { const b = sharp({ create: { width: W, height: H, channels: 3, background: "#ffffff" } }).composite([...k, ...(kap ? [{ input: kap, left: 0, top: 0 }] : [])]); return b.png().toBuffer(); };
  const [a, b] = await Promise.all([son(l), son(r)]); return { W, H, cizgi: await sharp(a).greyscale().toColourspace("b-w").raw().toBuffer(), renkli: await sharp(b).removeAlpha().raw().toBuffer() };
}
export async function svgCizgi(ic, w, h) { return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * K}" height="${h * K}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#fff"/>${ic}</svg>`)).greyscale().toColourspace("b-w").raw().toBuffer(); }

// ───── Çizgiyi vektöre çevirme ─────
/** Gri resmin 128 düzeyindeki kapalı eğrileri. Mürekkep hep solda kalır: dış hat bir yöne, beyaz alanlar ters yöne döner. */
export async function izle(g, W, H, eps = 0.45) {
  const y0 = await gri(g, W, H).blur(0.7).toColourspace("b-w").raw().toBuffer(); for (let x = 0; x < W; x++) y0[x] = y0[(H - 1) * W + x] = 255; for (let y = 0; y < H; y++) y0[y * W] = y0[y * W + W - 1] = 255;
  const yol = new Map(), ekle = (a, b) => yol.set(a, b), KX = (x, y) => (y * W + x) * 2, KY = (x, y) => (y * W + x) * 2 + 1; // kenar kimliği: yatay kenar (x,y)-(x+1,y), dikey kenar (x,y)-(x,y+1)
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, a = y0[i] < 128, b = y0[i + 1] < 128, c = y0[i + W + 1] < 128, d = y0[i + W] < 128, k = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0); if (k === 0 || k === 15) continue;
    const u = KX(x, y), s = KY(x + 1, y), l = KX(x, y + 1), o = KY(x, y);
    switch (k) { case 1: ekle(u, o); break; case 2: ekle(s, u); break; case 3: ekle(s, o); break; case 4: ekle(l, s); break; case 5: ekle(u, o); ekle(l, s); break; case 6: ekle(l, u); break; case 7: ekle(l, o); break; case 8: ekle(o, l); break; case 9: ekle(u, l); break; case 10: ekle(s, u); ekle(o, l); break; case 11: ekle(s, l); break; case 12: ekle(o, s); break; case 13: ekle(u, s); break; case 14: ekle(o, u); break; }
  }
  const nokta = (e) => { const p = e >> 1, x = p % W, y = (p / W) | 0, v = y0[p], v2 = e & 1 ? y0[p + W] : y0[p + 1], t = (128 - v) / (v2 - v || 1); return e & 1 ? [x + 0.5, y + t + 0.5] : [x + t + 0.5, y + 0.5]; };
  const out = []; for (const bas of [...yol.keys()]) { if (!yol.has(bas)) continue; const p = []; let e = bas; while (yol.has(e)) { const s = yol.get(e); yol.delete(e); p.push(nokta(e)); e = s; } if (p.length < 6) continue; const q = sadelestir(p, eps); if (q.length > 2) out.push(q); }
  return out;
}
/** Kapalı eğride Douglas–Peucker */
function sadelestir(p, eps) {
  let u = 0, m = 0; for (let i = 1; i < p.length; i++) { const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (d > m) { m = d; u = i; } } const tut = new Uint8Array(p.length); tut[0] = tut[u] = 1; const yigin = [[0, u], [u, p.length]];
  while (yigin.length) { const [a, b] = yigin.pop(), A = p[a], B = p[b % p.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; let en = 0, y = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs((p[i][0] - A[0]) * dy - (p[i][1] - A[1]) * dx) / L; if (d > en) { en = d; y = i; } } if (en > eps) { tut[y] = 1; yigin.push([a, y], [y, b]); } }
  return p.filter((_, i) => tut[i]);
}
const alanHesap = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x, y] = p[i], [X, Y] = p[(i + 1) % p.length]; a += x * Y - X * y; } return a / 2; };
/** Eğriler → [x0, y0, dx, dy, …] tam sayıları (0,1 punto). Çok küçük lekeler atılır. */
export function paketle(egri, enAz = 1.2) { return egri.filter((p) => Math.abs(alanHesap(p)) / (K * K) > enAz).map((p) => { const o = []; let X = 0, Y = 0; for (const [x, y] of p) { const a = Math.round((x / K) * 10), b = Math.round((y / K) * 10); if (o.length && a === X && b === Y) continue; o.push(a - X, b - Y); X = a; Y = b; } return o; }).filter((o) => o.length > 5); }

// ───── Boyanacak alanlar ─────
/** İki geçişli uzaklık dönüşümü: maskedeki her pikselin en yakın sınıra uzaklığı */
export function uzaklik(m, W, H) {
  const d = new Float32Array(W * H), S = Math.SQRT2; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (m[i]) d[i] = Math.min(d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + S, d[i - W + 1] + S); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (m[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + S, d[i + W - 1] + S); } return d;
}
/** Resmin yalnız dış hattını bırakır, içini eş dairelerle doldurur (ponpon, çıkartma, parmak baskısı). r: punto */
export async function daireDoldur(k, r, T) {
  const { W, H } = k, bos = new Uint8Array(W * H); for (let i = 0; i < bos.length; i++) bos[i] = k.cizgi[i] > 140 ? 1 : 0; const { et } = parcala(bos, W, H, 4), dis = et[0], ic = new Uint8Array(W * H); for (let i = 0; i < ic.length; i++) ic[i] = et[i] === dis ? 0 : 1;
  const d = uzaklik(ic, W, H), R = r * K, pay = R + (T + 3.5) * K, ad = 2 * R + 5 * K, sat = ad * 0.8660254; let en = [];
  for (let oy = 0; oy < 6; oy++) for (let ox = 0; ox < 6; ox++) { const l = []; let s = 0; for (let y = (oy * sat) / 6; y < H; y += sat, s++) for (let x = (ox * ad) / 6 + (s % 2 ? ad / 2 : 0); x < W; x += ad) if (d[Math.round(y) * W + Math.round(x)] >= pay) l.push([x / K, y / K]); if (l.length > en.length) en = l; }
  const o = Buffer.alloc(W * H, 255); for (let i = 0; i < o.length; i++) if (ic[i] && d[i] <= T * K) o[i] = 0;
  const w = W / K, h = H / K, ekle = (renk) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${w} ${h}">${en.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${renk ? renk[(i * 7 + (i >> 2)) % renk.length] : "none"}" stroke="#000" stroke-width="${T * 0.7}"/>`).join("")}</svg>`);
  const taban = await sharp(o, { raw: { width: W, height: H, channels: 1 } }).toColourspace("srgb").png().toBuffer(), yap = async (renk) => sharp(taban).composite([{ input: ekle(renk), left: 0, top: 0 }]).png().toBuffer();
  const [a, b] = await Promise.all([yap(null), yap([RENK.kirmizi, RENK.sari, RENK.mavi, RENK.yesil, RENK.mor, RENK.turuncu])]); return { W, H, adet: en.length, cizgi: await sharp(a).greyscale().toColourspace("b-w").raw().toBuffer(), renkli: await sharp(b).removeAlpha().raw().toBuffer() };
}
/** Beyaz alanlar: büyüklük, en geniş yer (etiket noktası) ve kapaktaki ortalama renk. Sayfanın dışına açılan alan atlanır. */
export function alanlar(r, enAz = 120) {
  const { W, H, cizgi, renkli } = r, m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = cizgi[i] > 140 ? 1 : 0; const { et, alan } = parcala(m, W, H, 4);
  const d = uzaklik(m, W, H);
  const dis = new Set(); for (let x = 0; x < W; x++) dis.add(et[x]).add(et[(H - 1) * W + x]); for (let y = 0; y < H; y++) dis.add(et[y * W]).add(et[y * W + W - 1]);
  const l = new Map(); for (let i = 0; i < et.length; i++) { const e = et[i]; if (!e || dis.has(e) || alan[e] < enAz * K * K) continue; let o = l.get(e); if (!o) l.set(e, (o = { e, alan: alan[e] / (K * K), r: 0, x: 0, y: 0, R: 0, G: 0, B: 0, k: 0 })); if (d[i] > o.r + 0.01) { o.r = d[i]; o.x = i % W; o.y = (i / W) | 0; } if (d[i] > 3) { o.R += renkli[i * 3]; o.G += renkli[i * 3 + 1]; o.B += renkli[i * 3 + 2]; o.k++; } }
  return { et, liste: [...l.values()].map((o) => ({ e: o.e, alan: o.alan, r: o.r / K, x: o.x / K, y: o.y / K, renk: o.k ? [o.R / o.k, o.G / o.k, o.B / o.k] : [255, 255, 255] })).sort((a, b) => a.y - b.y || a.x - b.x) };
}
export { n, RENK, tohumlu };
