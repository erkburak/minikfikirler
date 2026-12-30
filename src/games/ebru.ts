/** Ebru teknesi: suya damlayan boyanın yayılması ve çubuğun (ya da tarağın) boyayı sürüklemesi. Alan 160×90 birimdir; her damla bir çokgendir.
 *  Yeni damla ötekileri alanlarını koruyarak iter, bu yüzden boyalar karışmaz; gerçek ebruda da böyledir (Jaffer, "Mathematical Marbling"). */
export type Damla = { renk: string; n: number[] };
export const EN = 160, BOY = 90, TEKNE_SU = "#F1E6CF";
/** Çokgenlerdeki toplam nokta sınırı: eski tahtalarda da akıcı kalır. */
const SINIR = 26_000, KENAR = 1.5, PAY = 24;
/** Geleneksel ebru boyalarının tonları */
export const EBRU_RENK: [string, string][] = [["Kırmızı", "#B8352B"], ["Sarı", "#E9B02E"], ["Lacivert", "#27407F"], ["Turkuaz", "#2C9AA3"], ["Yeşil", "#4E8B4F"], ["Pembe", "#E58AA0"], ["Beyaz", "#FFFDF6"]];
/** Çiçeğin altına serpilen açık tonlar */
export const ACIK = ["#DCC79C", "#E8D5B0", "#C9D8CF", "#E3CFC4"];

export const noktaSayisi = (l: Damla[]) => l.reduce((t, d) => t + d.n.length / 2, 0);
/** Çokgenin alanı; sınamalar alanın korunduğuna bununla bakar. */
export const alan = (n: number[]) => { let t = 0; for (let i = 0; i < n.length; i += 2) { const j = (i + 2) % n.length; t += n[i] * n[j + 1] - n[j] * n[i + 1]; } return Math.abs(t) / 2; };
export const kopya = (l: Damla[]): Damla[] => l.map((d) => ({ renk: d.renk, n: d.n.slice() }));
/** Uzayan kenarlara ara nokta koyar; kıvrımlar kırık görünmez. */
function sikla(l: Damla[]) {
  let top = noktaSayisi(l); if (top > SINIR) return;
  for (const d of l) {
    const n = d.n; let uzun = false; for (let i = 0; i < n.length && !uzun; i += 2) { const j = (i + 2) % n.length; uzun = Math.abs(n[i] - n[j]) + Math.abs(n[i + 1] - n[j + 1]) > KENAR * 1.4; } if (!uzun) continue;
    const y: number[] = []; for (let i = 0; i < n.length; i += 2) { const j = (i + 2) % n.length, u = Math.hypot(n[i] - n[j], n[i + 1] - n[j + 1]), k = u > KENAR ? Math.min(8, Math.ceil(u / KENAR)) : 1; for (let q = 0; q < k; q++) y.push(n[i] + ((n[j] - n[i]) * q) / k, n[i + 1] + ((n[j + 1] - n[i + 1]) * q) / k); }
    top += (y.length - n.length) / 2; d.n = y; if (top > SINIR) return;
  }
}
/** Bütünüyle teknenin dışına itilen damla bir daha görünmez; hesaptan çıkarılır. */
const disarida = (n: number[]) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < n.length; i += 2) { a = Math.min(a, n[i]); b = Math.max(b, n[i]); c = Math.min(c, n[i + 1]); d = Math.max(d, n[i + 1]); } return b < -PAY || a > EN + PAY || d < -PAY || c > BOY + PAY; };
/** (x, y) çevresindeki her şeyi, alanı k·π kadar büyüyen bir damla iter. */
function it(l: Damla[], x: number, y: number, k: number) { for (const { n } of l) for (let i = 0; i < n.length; i += 2) { const dx = n[i] - x, dy = n[i + 1] - y, u = dx * dx + dy * dy, s = Math.sqrt(1 + k / Math.max(u, 1e-4)); n[i] = x + dx * s; n[i + 1] = y + dy * s; } }
export function damlat(l: Damla[], x: number, y: number, r: number, renk: string) {
  it(l, x, y, r * r); for (let i = l.length - 1; i >= 0; i--) if (disarida(l[i].n)) l.splice(i, 1);
  const k = 40, n: number[] = []; for (let i = 0; i < k; i++) n.push(x + r * Math.cos((i * 2 * Math.PI) / k), y + r * Math.sin((i * 2 * Math.PI) / k)); l.push({ renk, n }); sikla(l);
}
/** Parmak basılı kaldıkça son damla büyür. */
export function buyut(l: Damla[], x: number, y: number, r0: number, r1: number) { it(l, x, y, r1 * r1 - r0 * r0); sikla(l); }
/** dikey: dişler yan yana, tarak yukarı aşağı çekilir; değilse dişler alt alta. ara: iki diş arası */
export type Tarak = { ara: number; dikey: boolean };
/** Ucun (x, y) noktasından (dx, dy) kadar çekilmesi. Uca yakın boya onunla gider, uzaktaki yerinde kalır; `kuvvet` etkinin yarıya indiği uzaklıktır. */
export function cek(l: Damla[], x: number, y: number, dx: number, dy: number, tarak?: Tarak, kuvvet = 2.4) {
  const adim = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (kuvvet * 0.45))), ax = dx / adim, ay = dy / adim, c = -Math.LN2 / kuvvet, uzak = kuvvet * 8, uzak2 = uzak * uzak;
  for (let a = 0; a < adim; a++) {
    const ux = x + ax * a, uy = y + ay * a;
    for (const { n } of l) for (let i = 0; i < n.length; i += 2) {
      let p = n[i] - ux, q = n[i + 1] - uy; if (tarak) { if (tarak.dikey) p -= Math.round(p / tarak.ara) * tarak.ara; else q -= Math.round(q / tarak.ara) * tarak.ara; }
      const u = p * p + q * q; if (u >= uzak2) continue; const f = Math.exp(c * Math.sqrt(u)); n[i] += ax * f; n[i + 1] += ay * f;
    }
    if (a % 3 === 2 || a === adim - 1) sikla(l);
  }
}
/** Serpme: fırçadan suya dağılan irili ufaklı damlalar */
export const serpme = (kac: number, renkler: string[], r = Math.random): { x: number; y: number; r: number; renk: string }[] => Array.from({ length: kac }, (_, i) => ({ x: 8 + r() * (EN - 16), y: 6 + r() * (BOY - 12), r: 4.5 + r() * 7, renk: renkler[(i + Math.floor(r() * 2)) % renkler.length] }));
export function ciz(g: CanvasRenderingContext2D, l: Damla[], w: number, h: number) {
  const k = w / EN, q = h / BOY; g.fillStyle = TEKNE_SU; g.fillRect(0, 0, w, h);
  for (const { renk, n } of l) { const u = n.length; if (u < 6) continue; g.beginPath(); g.moveTo(((n[u - 2] + n[0]) / 2) * k, ((n[u - 1] + n[1]) / 2) * q); for (let i = 0; i < u; i += 2) { const j = (i + 2) % u; g.quadraticCurveTo(n[i] * k, n[i + 1] * q, ((n[i] + n[j]) / 2) * k, ((n[i + 1] + n[j + 1]) / 2) * q); } g.closePath(); g.fillStyle = renk; g.fill(); }
}
