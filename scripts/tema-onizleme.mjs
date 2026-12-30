// Temaların hazır sayfalarının ekran önizlemelerini public/temalar/sayfalar klasörüne yazar.
// Çalıştırma: node --experimental-strip-types scripts/tema-onizleme.mjs https://minikfikirler.vercel.app [yalnızca şu temalar...]
// Çizimler yayındaki siteden alınır; yapay zekâ kullanılmaz, ücret oluşmaz. Hazır sayfa düzenleri değişince yeniden çalıştırılır.
import { mkdirSync, writeFileSync } from "node:fs";
import { THEMES } from "../src/content/seed-themes.ts";
import { TEMA_SAYFALARI, temaSahnesi } from "../src/scene/tema-seti.ts";
import { ayar, sayfaPng } from "./sahne-resmi.mjs";

const [adres, ...yalniz] = process.argv.slice(2); if (!adres) { console.error("Site adresi gerekli."); process.exit(1); }
ayar.adres = adres; const D = "public/temalar/sayfalar", W = 360; mkdirSync(D, { recursive: true });
const isler = THEMES.filter((t) => !yalniz.length || yalniz.includes(t.slug)).flatMap((t) => TEMA_SAYFALARI.map((p) => [t, p])); let bayt = 0, i = 0;
await Promise.all([0, 1, 2].map(async () => { for (;;) { const is = isler[i++]; if (!is) return; const [t, p] = is, s = temaSahnesi(t, p, (k) => (k === "balonlar" ? "Balonlar" : "")), b = await sayfaPng(s, s.w > s.h ? 460 : W); bayt += b.length; writeFileSync(`${D}/${t.slug}-${p.k}.webp`, b); } }));
console.log(`${isler.length} önizleme, ${Math.round(bayt / 1024)} KB`);
