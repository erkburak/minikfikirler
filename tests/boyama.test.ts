import { existsSync, readdirSync, readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { BOYAMA_LISTELERI, BOYAMA_TURLERI, BOYAMA_TURU, boyamaBul } from "@/content/boyama";
import { BOYAMALAR } from "@/content/seed-boyama";
import { SAYFA_SEO, KATEGORI_SEO } from "@/content/seo";
import { THEMES } from "@/content/seed-themes";
import { maarifOneri } from "@/content/oyun-maarif";
import { icerikMetni, seoBaslik } from "@/lib/seo";
import { boyamaSahnesi, cizgiYolu, type BoyamaCizim } from "@/scene/boyama";
import { boyamaKitabi, boyamaPdf, boyamaSirala, boyamaSvg, cizimOku } from "@/server/boyama";
import type { Card, Content } from "@/server/contents";
import { toBlackWhite } from "@/scene/sheets";

vi.mock("server-only", () => ({}));
const oku = (kod: string) => JSON.parse(readFileSync(`src/assets/boyama/${kod}.json`, "utf8")) as BoyamaCizim, tumu = BOYAMALAR.map((b) => ({ b, c: oku(b.kod) }));
const kart = (b: (typeof BOYAMALAR)[number]) => ({ id: b.slug, slug: b.slug, title: b.title, summary: b.ozet, age_groups: [b.yas], is_premium: !b.ucretsiz, material_type: BOYAMA_TURU, cover: { boyama: { kod: b.kod, tur: b.tur } }, skill_area: b.alan, duration_min: b.dk, license_note: "Not", has_pdf: true }) as unknown as Content;

describe("boyama sayfaları", () => {
  it("her sayfanın çizgisi, kartı ve metni var; fazlalık dosya yok", () => {
    const kod = BOYAMALAR.map((b) => b.kod).sort(); expect(new Set(kod).size).toBe(kod.length); expect(new Set(BOYAMALAR.map((b) => b.slug)).size).toBe(kod.length); expect(new Set(BOYAMALAR.map((b) => b.title)).size).toBe(kod.length);
    expect(readdirSync("src/assets/boyama").map((f) => f.replace(".json", "")).sort()).toEqual(kod); expect(BOYAMALAR.filter((b) => !existsSync(`public/boyama/${b.kod}.jpg`))).toEqual([]);
  });
  it("Premium sayfanın büyük resmi herkese açık klasörde durmaz", () => {
    expect(readdirSync("public/boyama").filter((f) => f.endsWith("-s.webp")).map((f) => f.replace("-s.webp", "")).sort()).toEqual(BOYAMALAR.filter((b) => b.ucretsiz).map((b) => b.kod).sort());
  });
  it("üç yaşın her birinde en az 40 sayfa ve ücretsiz seçenek var", () => { for (const y of ["36-48", "48-60", "60-72"]) { const l = BOYAMALAR.filter((b) => b.yas === y); expect(l.length).toBeGreaterThanOrEqual(40); expect(l.filter((b) => b.ucretsiz).length).toBeGreaterThanOrEqual(5); } });
  it("metinler dolu, soruları üçer tane, tema bilinen bir tema", () => {
    const tema = new Set(THEMES.map((t) => t.slug));
    expect(BOYAMALAR.filter((b) => !tema.has(b.tema) || b.ozet.length > 150 || b.ozet.length < 40 || b.body.sorular?.length !== 3 || !b.body.sorular.every((s) => s.endsWith("?") || s.endsWith("."))  || !b.body.fiziksel || b.etiket.length < 2).map((b) => b.kod)).toEqual([]);
    expect(BOYAMALAR.filter((b) => b.tur === "dinle" && (b.body.metin?.split("\n").length ?? 0) < 3).map((b) => b.kod)).toEqual([]);
    expect(BOYAMALAR.filter((b) => /MEB onay|Bakanlık onay|uzman onaylı/i.test(JSON.stringify(b))).map((b) => b.kod)).toEqual([]);
  });
  it("çizgi sayfanın içinde kalır ve kodlu alanların işareti anahtarda bulunur", () => {
    for (const { b, c } of tumu) {
      for (const q of c.c) { let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; if (x < -10 || y < -10 || x > c.w * 10 + 10 || y > c.h * 10 + 10) throw new Error(`${b.kod}: ${x / 10},${y / 10}`); } }
      if (c.kod) { expect(c.kod.e.length, b.kod).toBeGreaterThan(3); expect(c.kod.e.every(([, , , i]) => c.kod!.r[i]), b.kod).toBe(true); expect(c.kod.r.every((_, i) => c.kod!.e.some((e) => e[3] === i)), b.kod).toBe(true); }
      if (c.kare) { expect(new Set(c.kare.s.map((s) => s.length)).size, b.kod).toBe(1); expect([...c.kare.s.join("")].every((t) => t === "." || t === "x" || c.kare!.r[+t - 1]), b.kod).toBe(true); }
    }
  });
  it("küçük yaşın çizgisi daha kalın: aynı uzunluğa düşen alan yaşla azalır", () => {
    const kalinlik = (y: string) => { const l = tumu.filter((t) => t.b.yas === y && t.c.c.length && !["kod", "sayi"].includes(t.b.tur)).map(({ c }) => { let alan = 0, cevre = 0; for (const q of c.c) { let x = q[0], y0 = q[1], a = 0; const [bx, by] = [x, y0]; for (let i = 2; i < q.length; i += 2) { const nx = x + q[i], ny = y0 + q[i + 1]; a += x * ny - nx * y0; cevre += Math.hypot(q[i], q[i + 1]); x = nx; y0 = ny; } a += x * by - bx * y0; alan += a / 2; } return (Math.abs(alan) / cevre) * 0.2; }).sort((a, b) => a - b); return l[l.length >> 1]; };
    const [k, o, b] = ["36-48", "48-60", "60-72"].map(kalinlik); expect(k).toBeGreaterThan(o); expect(o).toBeGreaterThan(b);
  });
  it("sahne: A4 ölçüsünde, iki sayfa bir kâğıda sığar, renksiz baskıda dolgu kalmaz", () => {
    for (const { b, c } of tumu) {
      const s = boyamaSahnesi(c), iki = boyamaSahnesi(c, { iki: true }), sb = boyamaSahnesi(c, { sb: true }); expect([s.w, s.h].sort(), b.kod).toEqual([595, 842]); expect([iki.w, iki.h], b.kod).toEqual([s.h, s.w]);
      const disari = (x: typeof s) => x.pages[0].els.filter((e) => e.x < -1 || e.y < -1 || e.x + e.w > x.w + 1 || e.y + e.h > x.h + 1); expect(disari(s), b.kod).toEqual([]); expect(disari(iki), b.kod).toEqual([]);
      expect(sb.pages[0].els.filter((e) => "fill" in e && e.fill && !["#000000", "#ffffff", "#2F2E41", "#7A7788"].includes(e.fill)), b.kod).toEqual([]); expect(toBlackWhite(s).pages.length).toBe(1);
    }
  });
  it("yollar yalnızca çizilebilir komut içerir", () => { for (const { b, c } of tumu) expect(cizgiYolu(c.c), b.kod).toMatch(/^[MLQZ0-9., -]*$/); });
});
describe("boyama çıktısı", () => {
  const b0 = BOYAMALAR.find((b) => b.kod === "sayiyla-kelebek")!, yap = (o: Parameters<typeof boyamaPdf>[3]) => boyamaPdf(kart(b0), b0.body, null, o), sayfa = async (x: Uint8Array | null) => (await PDFDocument.load(x!)).getPageCount();
  it("tek, iki, dev ve yönergeli baskı", async () => { expect(await sayfa(await yap({}))).toBe(1); expect(await sayfa(await yap({ iki: true, sb: true }))).toBe(1); expect(await sayfa(await yap({ dev: true }))).toBe(4); expect(await sayfa(await yap({ rehber: "hepsi" }))).toBeGreaterThan(1); expect((await yap({}))!.length).toBeLessThan(700_000); });
  it("bütün sayfalar PDF olur", async () => { for (const b of BOYAMALAR) expect((await boyamaPdf(kart(b), b.body, null, {}))?.length ?? 0, b.kod).toBeGreaterThan(3000); }, 60_000);
  it("öğretmen yönergesi tek kâğıda sığar", async () => { const l: string[] = []; for (const b of BOYAMALAR) { const n = await sayfa(await boyamaPdf(kart(b), b.body, null, { rehber: "yalniz" })); if (n !== 1) l.push(`${b.kod} ${n}`); } expect(l).toEqual([]); }, 60_000);
  it("kitap: kapak ve seçilen sayfalar, sırasıyla", async () => { const l = BOYAMALAR.slice(0, 5).map(kart); expect(await sayfa(await boyamaKitabi("Çiğdem Sınıfı Boyama Kitabı", l, {}))).toBe(6); expect(await sayfa(await boyamaKitabi("Kitap", l, { kapak: false }))).toBe(5); expect(await boyamaKitabi("Boş", [], {})).toBeNull(); });
  it("bilinmeyen ya da klasör dışına çıkan kod okunmaz", async () => { expect(await cizimOku("../../../package")).toBeNull(); expect(boyamaBul({ material_type: BOYAMA_TURU, cover: { boyama: { kod: "../x", tur: "buyuk" } } })).toBeUndefined(); expect(boyamaBul({ material_type: "sanat", cover: { boyama: { kod: "ordek", tur: "buyuk" } } })).toBeUndefined(); });
  it("ekran resmi: tahta sürümünde renk anahtarı ve ad satırı yok", () => { const c = oku("sayiyla-kelebek"), a = boyamaSvg(c), y = boyamaSvg(c, true); expect(a).toContain("Adım:"); expect(y).not.toContain("Adım:"); expect(y.length).toBeLessThan(a.length); expect(boyamaSvg(oku("modele-bak-boya"), true)).toContain("<path"); });
});
describe("boyama listeleri ve arama metinleri", () => {
  it("her liste dolu, tür adları tam", () => { for (const l of BOYAMA_LISTELERI) expect(BOYAMALAR.filter((b) => (!l.yas || b.yas === l.yas) && (!l.tur || b.tur === l.tur) && (!l.temalar || l.temalar.includes(b.tema))).length, l.slug).toBeGreaterThanOrEqual(4); expect(new Set(BOYAMALAR.map((b) => b.tur))).toEqual(new Set(Object.keys(BOYAMA_TURLERI))); });
  it("liste metinleri sınırda ve yinelenmiyor", () => {
    for (const l of BOYAMA_LISTELERI) { expect(seoBaslik(l.baslik).endsWith("…"), l.slug).toBe(false); expect(l.baslik.length, l.slug).toBeLessThanOrEqual(60); expect(l.aciklama.length, l.slug).toBeGreaterThanOrEqual(110); expect(l.aciklama.length, l.slug).toBeLessThanOrEqual(160); }
    const b = [...BOYAMA_LISTELERI.map((l) => l.baslik), SAYFA_SEO["/boyama"][1], KATEGORI_SEO.boyama[1]]; expect(new Set(b).size).toBe(b.length);
  });
  it("tek sayfaların başlık ve açıklaması uygun", () => { const m = BOYAMALAR.map((b) => icerikMetni(kart(b), "boyama")); expect(m.filter((x) => x.baslik.length > 60 || x.baslik.endsWith("…") || x.aciklama.length > 160 || x.aciklama.length < 90).map((x) => x.baslik)).toEqual([]); expect(new Set(m.map((x) => x.baslik)).size).toBe(m.length); });
  it("sıralama küçük yaştan ve ücretsizden başlar", () => { const l = boyamaSirala(BOYAMALAR.map(kart) as unknown as Card[]); expect(l[0].age_groups).toEqual(["36-48"]); expect(l[0].is_premium).toBe(false); expect(l.at(-1)!.age_groups).toEqual(["60-72"]); });
});
describe("program eşleştirme önerileri", () => {
  const satir = (JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")) as { satirlar: { tur: string; kod: string; ust?: string; yas?: string; ad: string }[] }).satirlar;
  it("her öneri resmî programdaki yaşa uygun kayıtlara dayanır", () => {
    for (const b of BOYAMALAR) { const o = maarifOneri(b.maarif); expect(o.bilesen.length, b.kod).toBeGreaterThan(1); expect(o.bilesen.filter(([c, y, k]) => y !== b.yas || !satir.some((s) => s.tur === "surec-bileseni" && s.ust === c && s.yas === y && s.kod === k)), b.kod).toEqual([]); expect(o.oge.filter(([t, k]) => !satir.some((s) => s.tur === t && (t === "kavram" ? s.ad : s.kod) === k)), b.kod).toEqual([]); }
  });
});
