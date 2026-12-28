import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { BLOKLAR, SEKILLER, T, YAZI_BICIM } from "@/components/tasarim/hazir";
import { boyDegistir, boyutla, BOYLAR, dagit, dondur, hizala, kopyala, kutu, olcekle, paletDegistir, sirala, yapis } from "@/components/tasarim/islem";
import { BOARD_TEMPLATES, CARD_SETS, SHEET_TEMPLATES } from "@/content/design-templates";
import { ART } from "@/scene/art";
import { cizimListesi, PALETLER, premiumCizimler, resimli, TEMALAR, UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { satirAraligi, textLines, textWidth } from "@/scene/draw";
import { BICIMLER, kur, oneriSayisi } from "@/scene/duzen";
import { designSchemas } from "@/scene/schema";
import { buildSheet, toBlackWhite } from "@/scene/sheets";
import type { El, Scene } from "@/scene/types";
import { YAZILAR } from "@/scene/yazilar";
import { CIZIMLER } from "@/server/oyun-cizim";
import { Pdf } from "@/server/pdf";

const bilinen = new Set([...CIZIMLER.map((c) => c.key), ...Object.keys(ART)]), acik = (k: string) => UCRETSIZ_CIZIM.has(k);
const hepsi = (secim: { acik?: (k: string) => boolean } = {}) => BICIMLER.flatMap((b, i) => TEMALAR.flatMap((t, j) => (j % 3 === i % 3 ? Array.from({ length: oneriSayisi(b) }, (_, no) => ({ ad: `${b.k} ${t.k} ${no}`, s: kur({ bicim: b.k, tema: t.k, baslik: b.baslik, alt: b.alt ?? "", liste: b.liste ?? [], no, tohum: j, ...secim }) })) : [])));
const oge = (s: Scene, f: (e: El) => void) => s.pages.forEach((p) => p.els.forEach(f));
const E = (id: string, x: number, y: number, w = 40, h = 40, o: object = {}): El => ({ id, t: "shape", shape: "dikdortgen", x, y, w, h, fill: "#FF0000", ...o }) as El;

describe("hazır düzenler", () => {
  const l = hepsi();
  it("her biçim ve temada geçerli, sayfadan taşmayan ve bilinen çizimlerden oluşan sayfa kurar", () => {
    expect(l.length).toBeGreaterThan(300); const kotu: string[] = [];
    for (const { ad, s } of l) { if (!designSchemas.serbest.safeParse({ scene: s }).success) kotu.push(ad + " şema"); oge(s, (e) => { if (e.t === "cizim" && !bilinen.has(e.key)) kotu.push(`${ad} çizim ${e.key}`); if (e.x < -46 || e.y < -6 || e.x + e.w > s.w + 6 || e.y + e.h > s.h + 6) kotu.push(`${ad} taşma ${e.id}`); if (e.t === "text" && !e.kavis && textLines(e).some((x) => textWidth(x.s, e.size, e.bold, e.font, e.ara) > e.w + 2)) kotu.push(`${ad} yazı ${e.text}`); }); }
    expect(kotu).toEqual([]);
  });
  it("uzun başlıkta da yazı kutusunun içinde kalır", () => { for (const b of BICIMLER.filter((x) => x.k !== "flama")) for (let no = 0; no < oneriSayisi(b); no++) { const s = kur({ bicim: b.k, tema: "okul", baslik: "Yirmi Üç Nisan Ulusal Egemenlik ve Çocuk Bayramı kutlu olsun", alt: "Bütün velilerimizi okulumuzun bahçesindeki gösterimize sevgiyle bekliyoruz", liste: b.listeAd === "cizim" ? [] : ["Abdurrahman Gazi", "Muhammed Emin"], no, tohum: 1 }); oge(s, (e) => { if (e.t === "text") expect(e.y + textLines(e).length * e.size * satirAraligi(e.font), `${b.k} ${no} ${e.text}`).toBeLessThanOrEqual(s.h + 4); }); } });
  it("aynı istek hep aynı sayfayı verir, tohum değişince sayfa da değişir", () => { const q = { bicim: "afis", tema: "orman", baslik: "A", alt: "", liste: [], no: 1, tohum: 4 }; expect(kur(q)).toEqual(kur(q)); expect(kur({ ...q, tohum: 5 })).not.toEqual(kur(q)); });
  it("ücretsiz üyeye yalnızca ücretsiz çizimlerle öneri çıkar", () => { expect(hepsi({ acik }).flatMap(({ ad, s }) => premiumCizimler(s).map((k) => `${ad} ${k}`))).toEqual([]); });
  it("duygu kartlarında yalnızca duygu yüzleri vardır", () => { const k = new Set<string>(); oge(kur({ bicim: "kart", tema: "duygu", baslik: "x", alt: "", liste: [], no: 0, tohum: 1 }), (e) => { if (e.t === "cizim") k.add(e.key); }); expect([...k].sort()).toEqual(["kizgin", "korkmus", "mutlu", "sakin", "saskin", "uzgun"]); });
  it("isimlik listesi sayfalara bölünür, hiçbir ad kaybolmaz", () => { const ad = Array.from({ length: 21 }, (_, i) => `Çocuk ${i + 1}`), s = kur({ bicim: "isimlik", tema: "uzay", baslik: "", alt: "", liste: ad, no: 0, tohum: 1 }), v: string[] = []; oge(s, (e) => { if (e.t === "text") v.push(e.text.replace(/\n/g, " ")); }); expect(s.pages).toHaveLength(3); for (const a of ad) expect(v).toContain(a); });
});
describe("çizim listesi", () => {
  it("yayındaki çizimler gruplanır, ücretsiz olanlar işaretlenir ve gerçekten vardır", () => { const l = cizimListesi(CIZIMLER.map((c) => ({ key: c.key, title: c.ad ?? c.key }))); expect(new Set(l.map((c) => c.key)).size).toBe(l.length); expect(l.filter((c) => c.acik).length).toBe(UCRETSIZ_CIZIM.size); expect(l.every((c) => c.grup && c.ad)).toBe(true); });
  it("hazır sayfalardaki elle çizilmiş görseller aynı adlı çizimlere döner, kapalı olanlara dokunulmaz", () => { for (const t of [...SHEET_TEMPLATES, ...BOARD_TEMPLATES]) { const s = resimli(buildSheet(t.spec, t.ad), acik); expect(premiumCizimler(s)).toEqual([]); expect(designSchemas.serbest.safeParse({ scene: s }).success, t.ad).toBe(true); } expect(CARD_SETS.length).toBeGreaterThan(0); });
});
describe("stüdyo işlemleri", () => {
  const s: Scene = { w: 595, h: 842, pages: [{ bg: PALETLER[0].zemin, els: [E("a", 10, 10), E("b", 100, 60), E("c", 300, 90, 40, 40, { grp: "g" }), E("d", 350, 90, 40, 40, { grp: "g" })] }] }, e = s.pages[0].els;
  it("köşeden boyutlandırırken karşı köşe yerinde kalır, döndürülmüş öğede de", () => { const n = boyutla(E("x", 100, 100), "se", 20, 30); expect([n.x, n.y, n.w, n.h]).toEqual([100, 100, 60, 70]); const m = boyutla(E("x", 100, 100), "nw", 10, 10); expect([m.x + m.w, m.y + m.h]).toEqual([140, 140]); const r = boyutla(E("x", 100, 100, 40, 40, { rot: 90 }), "se", 0, 20), sol = (q: El) => { const c = [q.x + q.w / 2, q.y + q.h / 2], a = ((q.rot ?? 0) * Math.PI) / 180, dx = -q.w / 2, dy = -q.h / 2; return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)].map((v) => Math.round(v)); }; expect(sol(r)).toEqual(sol(E("x", 100, 100, 40, 40, { rot: 90 }))); });
  it("yazı köşeden büyüyünce punto da büyür", () => { const t: El = { id: "t", t: "text", text: "Merhaba", x: 0, y: 0, w: 200, h: 26, size: 20 }, n = boyutla(t, "se", 200, 26); expect(n.t === "text" && n.size).toBeGreaterThan(30); });
  it("sayfa ortasına ve komşu kenara yapışır", () => { const y = yapis({ x: 276, y: 400, w: 40, h: 40 }, 595, 842, [], 6); expect(y.dx).toBeCloseTo(1.5); expect(y.dy).toBeCloseTo(1); expect(yapis({ x: 103, y: 300, w: 40, h: 40 }, 595, 842, [{ x: 100, y: 60, w: 40, h: 40 }], 6).dx).toBe(-3); });
  it("hizalarken grup dağılmaz, eşit aralıkta boşluklar eşitlenir", () => { const h = hizala(e, "sol", 595, 842); expect(h.map((x) => x.x)).toEqual([10, 10, 10, 60]); const d = dagit([E("a", 0, 0), E("b", 50, 0), E("c", 200, 0)], true).sort((a, b) => a.x - b.x); expect(d[1].x - d[0].x).toBe(d[2].x - d[1].x); });
  it("sıra, kopya, ölçek ve dönüş öğeleri bozmaz", () => { expect(sirala(e, new Set(["a"]), "on").at(-1)!.id).toBe("a"); expect(sirala(e, new Set(["d"]), "arka")[0].id).toBe("d"); const k = kopyala(e); expect(new Set([...k, ...e].map((x) => x.id)).size).toBe(8); expect(k[2].grp).toBe(k[3].grp); expect(k[2].grp).not.toBe("g"); expect(kutu(olcekle(e, 2, 10, 10)).w).toBeCloseTo(kutu(e).w * 2); expect(dondur([e[0]], 90, 30, 30)[0].rot).toBe(90); });
  it("boy ve renk değişince sayfa geçerli kalır", () => { const a = kur({ bicim: "afis", tema: "yaz", baslik: "Yaz geldi", alt: "Merhaba", liste: [], no: 0, tohum: 2 }); for (const [ad, w, h] of BOYLAR) { const b = boyDegistir(a, w, h); expect(designSchemas.serbest.safeParse({ scene: b }).success, ad).toBe(true); expect([b.w, b.h]).toEqual([w, h]); } for (const p of PALETLER) expect(designSchemas.serbest.safeParse({ scene: paletDegistir(a, p) }).success).toBe(true); });
  it("bütün bloklar, şekiller ve yazı biçimleri kaydedilebilir öğe üretir", () => { const l = [...BLOKLAR.map((b) => b.yap()), ...YAZI_BICIM.map((b) => [T(b.metin, 0, 0, 300, b.o.size, b.o)])]; for (const els of l) { const v = Array.isArray(els) ? els : [els]; expect(v.length).toBeGreaterThan(0); expect(designSchemas.serbest.safeParse({ scene: { w: 595, h: 842, pages: [{ els: v }] } }).success).toBe(true); } expect(SEKILLER.length).toBeGreaterThan(15); });
});
describe("çıktı", () => {
  it("her yazı tipinin dosyası, ekrandaki tanımı ve ölçüsü vardır", () => { const css = readFileSync("src/app/globals.css", "utf8"); for (const [k, f] of Object.entries(YAZILAR)) { expect(existsSync(`src/assets/fonts/${f.dosya}.ttf`), k).toBe(true); expect(css).toContain(`"mf-${k}"`); expect(css).toContain(f.dosya); expect(textWidth("ğüşıöçİĞÜŞÖÇ", 20, false, k as keyof typeof YAZILAR)).toBeGreaterThan(60); } });
  it("büyük harfli yazı tipinde i harfinin noktası kaybolmaz, kayıtlı metin değişmez", () => { const e = { id: "a", t: "text" as const, text: "Davetlisiniz, ılık", x: 0, y: 0, w: 900, h: 40, size: 30, font: "afis" as const }; expect(textLines(e)[0].s).toBe("DAVETLİSİNİZ, ILIK"); expect(textLines({ ...e, font: undefined })[0].s).toBe(e.text); });
  it("siyah-beyazda arka plan resmi basılmaz, çizimler çizgiye döner", () => { const s = toBlackWhite(kur({ bicim: "afis", tema: "deniz", baslik: "A", alt: "B", liste: [], no: 0, tohum: 1 })); oge(s, (e) => { if (e.t === "cizim") { expect(e.key).not.toMatch(/^zemin-/); expect(["cizgi", "golge"]).toContain(e.mode); } }); });
  it("yeni yazı tipleri, kemerli yazı, maske ve desen PDF'e çizilir", async () => { 
    const els: El[] = Object.keys(YAZILAR).map((k, i) => ({ id: `y${i}`, t: "text", text: "Çiğ köfte İĞÜŞ", x: 40, y: 40 + i * 60, w: 500, h: 40, size: 30, font: k as keyof typeof YAZILAR, kontur: i % 2 ? "#FFFFFF" : undefined, golge: i % 3 ? "#333333" : undefined, kavis: i === 2 ? 40 : undefined, nokta: i === 3 || undefined, color: "#2F2E41" })), pdf = await Pdf.create("Deneme"), s: Scene = { w: 595, h: 842, pages: [{ desen: { k: "puan", c: "#DDEEFF" }, cerceve: { k: "renkli", c: "#C4502B" }, els }] }; await pdf.fontlar(s); pdf.scene(s); const b = await pdf.save(); expect((await PDFDocument.load(b)).getPageCount()).toBe(1); expect(b.length).toBeGreaterThan(20000); });
});
