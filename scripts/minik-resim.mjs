// Minik'in hâllerini sitede kullanılacak boyda public/minik klasörüne yazar: node --experimental-strip-types scripts/minik-resim.mjs [site adresi]
// Çizimler yayındaki siteden alınır; yapay zekâ kullanılmaz. Bir hâl yeniden çizilirse yeniden çalıştırılır.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { ayar, hamCizim } from "./sahne-resmi.mjs";
if (process.argv[2]) ayar.adres = process.argv[2]; mkdirSync("public/minik", { recursive: true }); let top = 0;
const olcu = {};
/** Zemini silinmiş çizimin tırtıklı kenarını yumuşatır: saydamlık bulanıklaştırılıp hafifçe içeri çekilir. */
const yumusat = async (b) => { const { width: w, height: h } = await sharp(b).metadata(), t = Math.max(1, w / 420), a = await sharp(b).ensureAlpha().extractChannel(3).blur(1.1 * t).linear(2.2, -170).toColourspace("b-w").raw().toBuffer(); return sharp(await sharp(b).removeAlpha().raw().toBuffer(), { raw: { width: w, height: h, channels: 3 } }).joinChannel(a, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer(); };
for (const d of "selam anlat sevin dusun kitap boya makas buyutec goster alkis kis uyku evrak plan kutla uzgun".split(" ")) {
  const { data, info } = await sharp(await yumusat(await hamCizim(`minik-${d}`))).trim({ threshold: 8 }).resize({ height: 420, width: 420, fit: "inside" }).webp({ quality: 84, effort: 6 }).toBuffer({ resolveWithObject: true });
  writeFileSync(`public/minik/${d}.webp`, data); top += data.length; olcu[d] = [info.width, info.height];
}
console.log(JSON.stringify(olcu), Math.round(top / 1024), "KB");
