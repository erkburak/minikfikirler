// Resmî PDF'i uygulamadaki okuyucuyla okur ve depodaki doğrulanmış aktarım dosyasıyla karşılaştırır: npm run mufredat:denetle -- dosya.pdf
import { readFileSync } from "node:fs";
import { parseCurriculumPdf } from "../src/server/curriculum-pdf.ts";
import { rowKey, type Row } from "../src/lib/maarif.ts";
const file = process.argv[2]; if (!file) { console.error("Kullanım: npm run mufredat:denetle -- <program.pdf>"); process.exit(2); }
const t = Date.now(), r = await parseCurriculumPdf(new Uint8Array(readFileSync(file)));
const ref = (JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")).satirlar as Partial<Row>[]).map((x) => ({ kod: "", ad: "", ust: "", yas: "", alan: "", kategori: "", aciklama: "", sayfa: null, aciklama_sayfasi: null, ...x }) as Row);
const a = new Map(ref.map((x) => [rowKey(x), x])), b = new Map(r.satirlar.map((x) => [rowKey(x), x])); let bad = 0; const say = (...m: unknown[]) => { if (bad++ < 40) console.log(...m); };
for (const [k, x] of a) if (!b.has(k)) say("eksik", k, x.ad.slice(0, 60)); for (const [k, x] of b) if (!a.has(k)) say("fazla", k, x.ad.slice(0, 60));
for (const [k, x] of a) { const y = b.get(k); if (y) for (const c of ["ad", "ust", "alan", "kategori", "aciklama", "sayfa", "aciklama_sayfasi"] as const) if ((x[c] ?? "") !== (y[c] ?? "")) say("fark", k, c, JSON.stringify(x[c]), "→", JSON.stringify(y[c])); }
console.log(`${r.satirlar.length} satır okundu, başvuru ${ref.length}, fark ${bad}, ${r.uyarilar.length} uyarı, ${Date.now() - t} ms`); console.log(r.uyarilar.slice(0, 20).join("\n")); process.exit(bad ? 1 : 0);
