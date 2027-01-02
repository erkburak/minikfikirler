// Tanıtım sayfalarındaki örnek tasarımları public/tasarim klasörüne resim olarak yazar (ana sayfa, Tasarla, hediye kutusu).
// Çalıştırma: node --experimental-transform-types scripts/tasarim-onizleme.mjs [site adresi]
// Çizimler yayındaki siteden alınır; yapay zekâ kullanılmaz, ücret oluşmaz. Kutu şablonu, biçim ya da çalışma kâğıdı düzeni değişince yeniden çalıştırılır.
import { mkdirSync, writeFileSync } from "node:fs";
import { UCRETSIZ_CIZIM } from "../src/scene/cizimler.ts";
import { BICIMLER, kur } from "../src/scene/duzen.ts";
import { arkaYazi, KILIF_SABLON, kilifYuzleri, kurKilif, OLCULER } from "../src/scene/kilif.ts";
import { buildSheet } from "../src/scene/sheets.ts";
import { ayar, sayfaPng } from "./sahne-resmi.mjs";

if (process.argv[2]) ayar.adres = process.argv[2]; const D = "public/tasarim"; mkdirSync(D, { recursive: true });
const yuzler = ["mutlu", "uzgun", "kizgin", "sakin"], ana = {
  "ana-golge": buildSheet({ g: "golge", arts: ["inek", "koyun", "tavuk", "kopek"] }, "Çiftlik Gölgeleri", "Hayvanları gölgeleriyle eşleştirelim."),
  "ana-oruntu": buildSheet({ g: "oruntu", rows: [["elma", "muz"], ["cilek", "armut"], ["uzum", "uzum", "portakal"], ["elma", "cilek", "muz"]] }, "Meyve Örüntüleri", "Sıradaki iki meyveyi çizelim."),
  "ana-kart": buildSheet({ g: "kart", per: 4, cards: [{ art: "mutlu", ad: "Mutlu" }, { art: "uzgun", ad: "Üzgün" }, { art: "saskin", ad: "Şaşkın" }, { art: "sakin", ad: "Sakin" }] }, "Kart"),
  "ana-kesyapistir": buildSheet({ g: "kesyapistir", bins: [{ ad: "Meyveler", arts: ["elma", "muz", "cilek"] }, { ad: "Sebzeler", arts: ["havuc", "patlican", "misir"] }] }, "Meyve mi, Sebze mi?"),
  "ana-pano": buildSheet({ g: "pano", color: "#FCE9A9", items: yuzler.map((a, i) => ({ art: a, ad: ["Mutluyum", "Üzgünüm", "Kızgınım", "Sakinim"][i] })) }, "Bugün Nasılım?"),
};
// Ücretsiz kutular, ücretsiz üyenin göreceği çizimlerle gösterilir.
const kilif = (t, adlar = []) => [{ sablon: t.k, on: t.on, arka: arkaYazi(t), imza: "Ayşe Öğretmenin", adlar, olcu: OLCULER[0][1] }, { acik: t.premium ? undefined : (c) => UCRETSIZ_CIZIM.has(c) }];
const isler = [
  ...Object.entries(ana).map(([ad, s]) => [ad, s, 500]),
  ...BICIMLER.slice(0, 8).map((b) => [`bicim-${b.k}`, kur({ bicim: b.k, tema: b.tema, baslik: b.baslik, alt: b.alt ?? "", liste: b.liste ?? [], no: 0, tohum: 2 }), 400]),
  ...KILIF_SABLON.map((t) => [`kilif-${t.k}`, kilifYuzleri(...kilif(t))[0], 246]),
  ["kilif-arka", kilifYuzleri(...kilif(KILIF_SABLON[0], ["Ada"]))[1], 246], ["kilif-sayfa", kurKilif(...kilif(KILIF_SABLON[0], ["Ada", "Zeynep Nur"])), 900],
];
let bayt = 0; for (const [ad, s, w] of isler) { const b = await sayfaPng(s, w, 0, 78); bayt += b.length; writeFileSync(`${D}/${ad}.webp`, b); }
console.log(`${isler.length} önizleme, ${Math.round(bayt / 1024)} KB`);
