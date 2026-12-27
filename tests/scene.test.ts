import { mkdirSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { ART } from "@/scene/art";
import { buildSheet, mazePath, toBlackWhite, type SheetSpec } from "@/scene/sheets";
import { textLines, textWidth } from "@/scene/draw";
import { Flow, Pdf } from "@/server/pdf";

const S: SheetSpec[] = [
  { g: "boyama", arts: ["aslan"] }, { g: "boyama", arts: ["kedi", "kopek", "ayi", "fil"] }, { g: "golge", arts: ["kedi", "araba", "elma", "balik", "roket"] },
  { g: "sayma", arts: ["cilek", "ari", "top", "yildiz", "gemi"], max: 9 }, { g: "labirent", from: "tavsan", to: "havuc", size: 9 }, { g: "oruntu", rows: [["elma", "muz"], ["ay", "yildiz", "gunes"], ["kedi", "kedi", "kopek"], ["top", "balon"]] },
  { g: "cizgi", arts: ["ari", "cicek", "gemi", "balina", "kus", "agac", "ucak", "bulut"] }, { g: "sayi", nums: [5, 8], art: "balon" }, { g: "sekil", shapes: ["daire", "ucgen", "dikdortgen", "yildiz", "kalp"] },
  { g: "kesyapistir", bins: [{ ad: "Meyve", arts: ["elma", "muz", "cilek", "uzum"] }, { ad: "Sebze", arts: ["havuc", "domates", "patlican", "misir"] }] },
  { g: "siralama", art: "balik" }, { g: "siniflandir", hedef: "x", dogru: ["araba", "ucak", "gemi", "tren"], diger: ["elma", "kedi", "ev", "top", "ay"] }, { g: "farkli", rows: [["kedi", "kopek"], ["elma", "portakal"], ["araba", "otobus"], ["ay", "gunes"]] }, { g: "ayni", arts: ["kedi", "elma", "mutlu", "araba"] },
  { g: "kart", cards: Object.entries(ART).map(([art, a]) => ({ art, ad: a.name })), per: 9 }, { g: "kart", cards: [3, 7, 10].map((n) => ({ sayi: n, ad: "Sayı " + n, art: "elma" })), per: 4 },
  { g: "pano", items: ["mutlu", "uzgun", "kizgin", "saskin", "sakin", "korkmus"].map((a) => ({ art: a, ad: ART[a].name })) },
];
describe("sahne", () => {
  it("her üretici sayfa sınırları içinde kalır", () => {
    for (const s of S) { const sc = buildSheet(s, "Başlık Şğüıİ", "Yönerge"); for (const p of sc.pages) for (const e of p.els) {
      expect(e.x, `${s.g} ${e.t}`).toBeGreaterThanOrEqual(14); expect(e.x + e.w, `${s.g} ${e.t}`).toBeLessThanOrEqual(581); expect(e.y + e.h, `${s.g} ${e.t}`).toBeLessThanOrEqual(832); } }
  });
  it("labirent çözülebilir ve tüm hücreler bağlıdır", () => {
    for (let seed = 1; seed < 20; seed++) { const n = 8, { open } = mazePath(n, seed), q = ["0,0"], seen = new Set(q);
      while (q.length) { const [x, y] = q.pop()!.split(",").map(Number); for (const [a, b, k] of [[x + 1, y, `${x},${y},h`], [x - 1, y, `${x - 1},${y},h`], [x, y + 1, `${x},${y},v`], [x, y - 1, `${x},${y - 1},v`]] as [number, number, string][]) if (open.has(k) && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); q.push(`${a},${b}`); } }
      expect(seen.size).toBe(n * n); }
  });
  it("satırlar kutu genişliğini aşmaz", () => {
    for (const l of textLines({ id: "a", t: "text", x: 0, y: 0, w: 90, h: 10, size: 14, text: "Çocukların gelişimselözelliklerinegöre uzun cümle" })) expect(textWidth(l.s, 14)).toBeLessThanOrEqual(90);
  });
  it("PDF üretir", async () => {
    const pdf = await Pdf.create("Deneme"); for (const s of S) pdf.scene(buildSheet(s, "Örnek Başlık: Işık, Şeker, Ğ", "Yönerge metni burada yer alır."));
    pdf.scene(toBlackWhite(buildSheet(S[2], "Siyah beyaz")));
    const f = new Flow(pdf); f.title("Günlük Eğitim Planı", "Işıl Öğretmen"); f.section("Türkçe", "Uzun metin ığüşöç ".repeat(60)); f.bullets(["Bir", "İki"], true); f.table(["Gün", "Etkinlik"], [["Pazartesi", "satır ".repeat(900)], ["Salı", "x"]], [1, 4]); f.lines(4); f.finish();
    const bytes = await pdf.save(); mkdirSync("tmp", { recursive: true }); writeFileSync("tmp/deneme.pdf", bytes);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(25);
  }, 60000);
});
it("kırpılan resim kutusunun dışına taşmaz: çeyrek kutuyu doldurur", async () => {
  const { elementPaths } = await import("@/scene/draw"); const p = elementPaths({ id: "a", t: "art", art: "kedi", x: 0, y: 0, w: 50, h: 50, kes: 3 })[0]; expect([p.sx, p.dx, p.dy]).toEqual([1, -50, -50]);
});
