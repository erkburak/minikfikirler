/** Masal kapakları: sahne tanımından (seed-masal.ts) üç boy resim üretir: public/masal/<slug>.webp, -k.webp, .jpg (paylaşım).
 *  Kullanım: node --experimental-strip-types scripts/masal-kapak.mjs <çizim klasörü> [sayfa çıktı klasörü]
 *  Klasörde yayındaki çizimler <anahtar>.webp adıyla durur (oyun-varliklari/cizim). İkinci klasör verilirse bütün sayfalar da incelenmek üzere çizilir. */
import { existsSync, mkdirSync } from "node:fs"; import sharp from "sharp"; import { MASALLAR } from "../src/content/seed-masal.ts";
const [, , dir, sayfaDir] = process.argv; if (!dir || !existsSync(dir)) { console.error("Çizim klasörünü verin."); process.exit(1); }
export async function sahne(z, kisiler, W) {
  const H = Math.round((W * 9) / 16), u = W / 160, ust = await Promise.all(kisiler.map(async (k) => {
    let i = sharp(`${dir}/${k.a}.webp`).resize({ height: Math.round(k.b * u) }); if (k.t) i = i.flop(); let b = await i.png().toBuffer(); if (k.d) b = await sharp(b).rotate(k.d, { background: "#0000" }).png().toBuffer(); let m = await sharp(b).metadata();
    let left = Math.round(k.x * u - m.width / 2), top = Math.round((k.y - k.b / 2) * u - m.height / 2); const sol = Math.max(0, -left), us = Math.max(0, -top), w = Math.min(m.width - sol, W - Math.max(0, left)), h = Math.min(m.height - us, H - Math.max(0, top)); if (w < 1 || h < 1) return null;
    if (sol || us || w < m.width || h < m.height) b = await sharp(b).extract({ left: sol, top: us, width: w, height: h }).png().toBuffer(); return { input: b, left: Math.max(0, left), top: Math.max(0, top) }; }));
  return sharp(await sharp(`${dir}/${z}.webp`).resize(W, H, { fit: "cover" }).composite(ust.filter(Boolean)).png().toBuffer());
}
mkdirSync("public/masal", { recursive: true }); if (sayfaDir) mkdirSync(sayfaDir, { recursive: true });
for (const m of MASALLAR) {
  const b = await (await sahne(m.kapak.z, m.kapak.k, 1200)).toBuffer(); await sharp(b).webp({ quality: 82 }).toFile(`public/masal/${m.slug}.webp`); await sharp(b).resize(640).webp({ quality: 80 }).toFile(`public/masal/${m.slug}-k.webp`); await sharp(b).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 82 }).toFile(`public/masal/${m.slug}.jpg`);
  if (sayfaDir) for (const [i, s] of m.masal.sayfalar.entries()) await (await sahne(s.zemin, s.resim, 480)).jpeg({ quality: 80 }).toFile(`${sayfaDir}/${m.slug}-${String(i + 1).padStart(2, "0")}.jpg`);
}
console.log(`${MASALLAR.length} masal kapağı`);
