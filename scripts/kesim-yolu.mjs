// Atölye kalıplarının kesim çizgileri: yayındaki çizimin dış hattını, çocuk makasına uygun yumuşak bir çizgiye çevirir.
// Kullanım: node scripts/kesim-yolu.mjs [site adresi]. Çıktı: src/scene/kesim.ts. Kalıpta geçen bir çizim yenilenirse yeniden çalıştırılır.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
const SITE = process.argv[2] ?? "https://minikfikirler.com", DEPO = join(tmpdir(), "minik-cizim"), G = 400, PAY = 60;
mkdirSync(DEPO, { recursive: true });
/** anahtar: kenarla çizgi arasındaki pay (genişliğin binde kaçı) */
const L = Object.fromEntries("kardan-adam iglo cam-agaci kizak kutup-ayisi eldiven aslan-yuz tavsan-yuz ayi-yuz tilki-yuz kurbaga-yuz kedi-yuz goz kulak burun el agiz gunes bulut kar yaprak cicek kelebek semsiye".split(" ").map((k) => [k, 34]));
const cizim = async (k) => { const f = join(DEPO, `${k}.webp`); if (!existsSync(f)) { const r = await fetch(`${SITE}/api/oyun-varlik/cizim/${k}`); if (!r.ok || r.headers.get("x-yedek")) throw new Error(`${k}: yayında çizim yok (${r.status})`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); await new Promise((a) => setTimeout(a, 300)); } return readFileSync(f); };
const out = {};
for (const [k, pay] of Object.entries(L)) {
  const ham = sharp(await cizim(k)), m = await ham.metadata(), o = m.width / m.height, w = G, h = Math.round(G / o), r = (pay / 1000) * G;
  const W = w + 2 * PAY, H = h + 2 * PAY, a = await sharp(await ham.ensureAlpha().resize(w, h, { fit: "fill" }).extractChannel(3).png().toBuffer()).extend({ top: PAY, bottom: PAY, left: PAY, right: PAY, background: "#000" }).toColourspace("b-w").raw().toBuffer();
  const dolu = new Uint8Array(W * H);
  // Önce geniş bir pay açılır, sonra bir kısmı geri alınır: dar girintiler dolar, çizgi makasla dönülebilecek kadar yumuşar.
  const genis = (src, q) => { const d = new Uint8Array(W * H), q2 = q * q, n = Math.ceil(q), yay = Array.from({ length: 2 * n + 1 }, (_, i) => Math.floor(Math.sqrt(Math.max(0, q2 - (i - n) ** 2)))); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!src[y * W + x] || (x && y && x < W - 1 && y < H - 1 && src[y * W + x - 1] && src[y * W + x + 1] && src[(y - 1) * W + x] && src[(y + 1) * W + x])) { if (src[y * W + x]) d[y * W + x] = 1; continue; } for (let i = -n; i <= n; i++) { const Y = y + i, e = yay[i + n]; if (Y < 0 || Y >= H) continue; for (let X = Math.max(0, x - e); X <= Math.min(W - 1, x + e); X++) d[Y * W + X] = 1; } } return d; };
  for (let i = 0; i < a.length; i++) dolu[i] = a[i] > 90 ? 1 : 0;
  const buyuk = genis(dolu, r + 26), ters = buyuk.map((x) => 1 - x), daral = genis(ters, 26), son = daral.map((x) => 1 - x);
  // Dış çevre izlenir (Moore komşuluğu); yalnızca en büyük parça alınır.
  const et = new Int32Array(W * H), boy = [0]; let no = 0; for (let i = 0; i < son.length; i++) { if (!son[i] || et[i]) continue; no++; let n = 0; const s = [i]; et[i] = no; while (s.length) { const p = s.pop(); n++; for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < son.length && son[q] && !et[q]) { et[q] = no; s.push(q); } } boy[no] = n; }
  const ana = boy.indexOf(Math.max(...boy)), D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], ic = (x, y) => x >= 0 && y >= 0 && x < W && y < H && et[y * W + x] === ana, bas = et.indexOf(ana); let x = bas % W, y = Math.floor(bas / W), yon = 0; const yol = [], b0 = [x, y];
  do { yol.push([x, y]); let i = 0; for (; i < 8; i++) { const q = (yon + 6 + i) % 8, [dx, dy] = D[q]; if (ic(x + dx, y + dy)) { x += dx; y += dy; yon = q; break; } } if (i === 8) break; } while ((x !== b0[0] || y !== b0[1]) && yol.length < 9000);
  // Eşit aralıklı noktalar, ardından hafif düzleştirme
  const n = 64, uz = [0]; for (let i = 1; i <= yol.length; i++) { const p = yol[i % yol.length], q = yol[i - 1]; uz.push(uz[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); } let nok = Array.from({ length: n }, (_, i) => { const h2 = (uz.at(-1) * i) / n; let j = uz.findIndex((u) => u > h2) - 1; j = Math.max(0, j); return yol[j % yol.length]; });
  for (let t = 0; t < 2; t++) nok = nok.map((p, i) => { const q = nok[(i + n - 1) % n], s = nok[(i + 1) % n]; return [p[0] * 0.5 + (q[0] + s[0]) * 0.25, p[1] * 0.5 + (q[1] + s[1]) * 0.25]; });
  out[k] = [Math.round(o * 1000) / 1000, nok.flatMap(([px, py]) => [Math.round(((px - PAY) / G) * 1000), Math.round(((py - PAY) / G) * 1000)])]; console.log("✓", k, "oran", out[k][0], boy.length - 1 > 1 ? `(${boy.length - 1} parça, büyüğü alındı)` : "");
}
writeFileSync("src/scene/kesim.ts", `/** OTOMATİK ÜRETİLDİ: scripts/kesim-yolu.mjs. Çizim: [en/boy, dış çevre noktaları (enin binde biri)] */\nexport const KESIM: Record<string, [number, number[]]> = {\n${Object.entries(out).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(",\n")},\n};\n`);
