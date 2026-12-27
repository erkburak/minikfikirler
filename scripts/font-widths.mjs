// Nunito harf genişliklerini üretir: tarayıcı ön izlemesi ile PDF aynı satır kırılımını kullansın diye.
import fontkit from "@pdf-lib/fontkit";
import { readFileSync, writeFileSync } from "node:fs";
const chars = [...new Set(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "çÇğĞıİöÖşŞüÜâÂîÎûÛ’‘“”…–—•×÷°½")];
const out = {};
for (const [k, f] of [["n", "Regular"], ["b", "ExtraBold"]]) {
  const font = fontkit.create(readFileSync(`src/assets/fonts/Nunito-${f}.ttf`));
  out[k] = Object.fromEntries(chars.filter((c) => font.hasGlyphForCodePoint(c.codePointAt(0))).map((c) => [c, Math.round((font.glyphForCodePoint(c.codePointAt(0)).advanceWidth / font.unitsPerEm) * 1000)]));
}
writeFileSync("src/scene/widths.json", JSON.stringify(out));
console.log(chars.filter((c) => !out.n[c]).join("") || "tüm karakterler var");
