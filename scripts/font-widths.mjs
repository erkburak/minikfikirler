// Nunito ve Tasarla yazı tiplerinin harf genişliklerini üretir: tarayıcı ön izlemesi ile PDF aynı satır kırılımını kullansın diye.
import fontkit from "@pdf-lib/fontkit";
import { readFileSync, writeFileSync } from "node:fs";
const chars = [...new Set(Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("") + "çÇğĞıİöÖşŞüÜâÂîÎûÛ’‘“”…–—•×÷°½")];
const out = {};
const ek = [...readFileSync("src/scene/yazilar.ts", "utf8").matchAll(/^\s+(\w+): \{ ad: "[^"]+", dosya: "([^"]+)"/gm)].map(([, k, d]) => [k, d]);
for (const [k, f] of [["n", "Nunito-Regular"], ["b", "Nunito-ExtraBold"], ...ek]) {
  const font = fontkit.create(readFileSync(`src/assets/fonts/${f}.ttf`));
  out[k] = Object.fromEntries(chars.filter((c) => font.hasGlyphForCodePoint(c.codePointAt(0))).map((c) => [c, Math.round((font.glyphForCodePoint(c.codePointAt(0)).advanceWidth / font.unitsPerEm) * 1000)]));
}
writeFileSync("src/scene/widths.json", JSON.stringify(out));
console.log(chars.filter((c) => !out.n[c]).join("") || "tüm karakterler var");
