// Evrak kartlarındaki ve tanıtım sayfalarındaki küçük görselleri (public/evrak/*.webp) üretir.
// 1) EVRAK_CIKTI=<klasör> npx vitest run tests/evrak-pdf.test.ts   2) node scripts/evrak-kapak.mjs <klasör> <mupdf.js yolu>
// mupdf projeye bağımlılık olarak eklenmez; başka bir klasöre kurulup yolu verilir.
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
const [, , klasor, yol] = process.argv, mu = await import(pathToFileURL(yol)), cikis = "public/evrak"; mkdirSync(cikis, { recursive: true }); let toplam = 0;
for (const f of readdirSync(klasor).filter((x) => x.endsWith("-dolu.pdf"))) {
  const p = mu.Document.openDocument(readFileSync(join(klasor, f)), "application/pdf").loadPage(0), [x0, , x1] = p.getBounds(), z = 1240 / (x1 - x0), png = Buffer.from(p.toPixmap([z, 0, 0, z, 0, 0], mu.ColorSpace.DeviceRGB, false).asPNG());
  toplam += (await sharp(png).resize({ width: 620 }).webp({ quality: 74 }).toFile(join(cikis, f.replace("-dolu.pdf", ".webp")))).size;
}
console.log(`${Math.round(toplam / 1024)} KB`);
