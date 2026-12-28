import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { ART } from "@/scene/art";
import { premiumCizimler, UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { designSchemas, takvimIstekSema } from "@/scene/schema";
import { toBlackWhite } from "@/scene/sheets";
import { AYLAR, ayBilgisi, diniBilinen, dogumOku, gunler, GUNLER, takvimParcalari, tasanYazi } from "@/scene/takvim";
import { kurTakvim, TAKVIM_SABLON } from "@/scene/takvim-sablon";
import type { TakvimEl, TakvimFoto, TakvimIstek } from "@/scene/types";
import { CIZIMLER } from "@/server/oyun-cizim";
import { Pdf } from "@/server/pdf";

const U = "00000000-0000-0000-0000-000000000000/", bilinen = new Set([...CIZIMLER.map((c) => c.key), ...Object.keys(ART)]), acik = (k: string) => UCRETSIZ_CIZIM.has(k);
const foto = (n: number, kes = false): TakvimFoto[] => Array.from({ length: n }, (_, i) => ({ p: `${U}f${i}.jpg`, w: 1200, h: i % 2 ? 900 : 1600, ad: i % 3 ? undefined : "Zeynep Nur", ...(kes ? { k: `${U}k${i}.png`, kw: 700, kh: 1100 } : {}) }));
const istek = (sablon: string, o: Partial<TakvimIstek> = {}): TakvimIstek => ({ sablon, yil: 2027, baslik: "Papatyalar Sınıfı", alt: "Birlikte büyüdüğümüz bir yıl", fotolar: foto(12), dogum: [{ ad: "Ada", g: 14, ay: 3 }, { ad: "Kerem", g: 29, ay: 2 }], tatil: true, ozel: true, ...o });
const el = (o: Partial<TakvimEl> = {}): TakvimEl => ({ id: "t", t: "takvim", x: 0, y: 0, w: 500, h: 300, yil: 2027, ay: 1, stil: "kutu", vurgu: "#C4502B", koyu: "#2F2E41", dolgu: "#FDEAE0", tatil: true, ozel: true, ...o });

describe("2027 takvimi", () => {
  it("ayların ilk günü ve gün sayısı doğrudur", () => { for (let ay = 1; ay <= 12; ay++) { const b = ayBilgisi(2027, ay), d = new Date(2027, ay - 1, 1); expect(b.bos).toBe((d.getDay() + 6) % 7); expect(b.n).toBe(new Date(2027, ay, 0).getDate()); } expect(ayBilgisi(2027, 1)).toMatchObject({ bos: 4, n: 31 }); expect(ayBilgisi(2027, 2)).toMatchObject({ bos: 0, n: 28, satir: 4 }); expect(ayBilgisi(2028, 2).n).toBe(29); });
  it("resmî tatiller, bayramlar ve değişen özel günler doğru güne düşer", () => {
    const g = (ay: number, o = { tatil: true, ozel: true }) => gunler(2027, ay, o).map((x) => `${x.g}${x.s ? `-${x.s}` : ""} ${x.ad}`);
    expect(g(3, { tatil: true, ozel: false })).toEqual(["8 Ramazan Bayramı arifesi", "9-11 Ramazan Bayramı"]); expect(g(5)).toEqual(["1 Emek ve Dayanışma Günü", "9 Anneler Günü", "15 Kurban Bayramı arifesi", "16-19 Kurban Bayramı", "19 Atatürk’ü Anma, Gençlik ve Spor Bayramı"]);
    expect(g(6)).toContain("20 Babalar Günü"); expect(g(4).join()).toContain("23 Ulusal Egemenlik ve Çocuk Bayramı"); expect(g(10).join()).toContain("29 Cumhuriyet Bayramı"); expect(g(11).join()).toContain("24 Öğretmenler Günü"); expect(g(1, { tatil: false, ozel: false })).toEqual([]);
    expect(diniBilinen(2027)).toBe(true); expect(diniBilinen(2028)).toBe(false); expect(gunler(2028, 3, { tatil: true })).toEqual([]);
  });
  it("doğum günü satırlarını okur, okuyamadığını söyler", () => {
    expect(dogumOku("Ada 14 Mart\nKerem, 3/11/2022\nZeynep Nur - 5 ağustos\nElif 9.2.\n\nyalnızca ad\nCan 31 Nisan\nEce 12 13")).toEqual({ liste: [{ ad: "Ada", g: 14, ay: 3 }, { ad: "Kerem", g: 3, ay: 11 }, { ad: "Zeynep Nur", g: 5, ay: 8 }, { ad: "Elif", g: 9, ay: 2 }], okunamadi: ["yalnızca ad", "Can 31 Nisan", "Ece 12 13"] });
  });
  it("her biçim ve boyda bütün günler yazılır, hiçbir şey kutudan taşmaz", () => {
    const kotu: string[] = []; for (const stil of ["sade", "kutu", "yuvarlak", "renkli", "cizgili", "mini"] as const) for (const [w, h] of [[527, 308], [312, 443], [130, 110], [782, 436], [210, 214]]) for (let ay = 1; ay <= 12; ay++) {
      const e = el({ stil, w, h, ay, ad: h > w, panel: "#FFFFFF", font: "tombul", notlar: [{ g: 14, ad: "Ada (doğum günü)" }] }), l = takvimParcalari(e), n = ayBilgisi(2027, ay).n, yazi = l.flatMap((q) => (q.t === "text" && /^\d+$/.test(q.text) ? [Number(q.text)] : []));
      if (new Set(yazi).size !== n) kotu.push(`${stil} ${w} ${ay}: ${new Set(yazi).size}/${n} gün`); if (l.some((q) => q.x < -1 || q.y < -1 || q.x + q.w > w + 1 || q.y + q.h > h + 1)) kotu.push(`${stil} ${w}x${h} ${ay} taştı`); if (tasanYazi(e).length) kotu.push(`${stil} ${w} ${ay} yazı: ${tasanYazi(e)}`);
    } expect(kotu).toEqual([]);
  });
});
describe("gün açıklamaları", () => {
  it("gün numarası adından ayrı satıra düşmez, açıklama eksilmez", () => { for (const w of [280, 397, 527, 535]) for (let ay = 1; ay <= 12; ay++) { const l = takvimParcalari(el({ w, h: 296, ay, notlar: [{ g: 14, ad: "Ada (doğum günü)" }] })).flatMap((q) => (q.t === "text" && /[a-zçğıöşü]{2}/.test(q.text) && !GUNLER.includes(q.text) ? [q.text] : [])); expect(l.filter((x) => /\d$/.test(x))).toEqual([]); const hep = l.join(" "); for (const g of gunler(2027, ay, { tatil: true, ozel: true })) expect(hep.replace(/ • /g, " ").replace(/\s+/g, " ")).toContain(g.ad); } });
});
describe("takvim şablonları", () => {
  it("fotoğraflı, kesilmiş, tek fotoğraflı ve fotoğrafsız hâlde geçerli sayfalar kurar", () => {
    const kotu: string[] = []; expect(new Set(TAKVIM_SABLON.map((t) => t.k)).size).toBe(TAKVIM_SABLON.length); expect(TAKVIM_SABLON.length).toBeGreaterThan(25);
    for (const t of TAKVIM_SABLON) for (const [ad, f] of [["dolu", foto(12)], ["kesik", foto(12, true)], ["tek", foto(1)], ["bos", []], ["kalabalik", foto(40)]] as const) {
      const s = kurTakvim(istek(t.k, { fotolar: [...f] })), r = designSchemas.serbest.safeParse({ scene: s }), im = `${t.k}/${ad}`; if (!r.success) kotu.push(`${im} ${r.error.issues[0].path.join(".")}`); if (s.w !== t.w || s.h !== t.h) kotu.push(im + " boy");
      s.pages.forEach((p, i) => { if (new Set(p.els.map((e) => e.id)).size !== p.els.length) kotu.push(`${im} ${i} yinelenen kimlik`); for (const e of p.els) { if (e.t === "cizim" && !bilinen.has(e.key)) kotu.push(`${im} çizim ${e.key}`); if (e.x < -5 || e.y < -5 || e.x + e.w > s.w + 9 || e.y + e.h > s.h + 6) kotu.push(`${im} ${i} taşan ${e.t} ${Math.round(e.x)},${Math.round(e.y)},${Math.round(e.w)}x${Math.round(e.h)}`); } });
      const ay = s.pages.flatMap((p) => p.els.flatMap((e) => (e.t === "takvim" ? [e.ay] : []))); if (new Set(ay).size !== 12) kotu.push(`${im} ${new Set(ay).size} ay`); if (f.length && !t.fotosuz && !JSON.stringify(s.pages).includes(U)) kotu.push(im + " fotoğraf yok");
    } expect(kotu).toEqual([]);
  });
  it("ücretsiz şablonlar yalnızca ücretsiz çizim kullanır; ön izleme sayfası gerçek sayfayla aynıdır", () => {
    for (const t of TAKVIM_SABLON) { if (!t.premium) expect([t.k, premiumCizimler(kurTakvim(istek(t.k), { acik }))]).toEqual([t.k, []]); const tam = kurTakvim(istek(t.k)), on = kurTakvim(istek(t.k), {}, 5); expect(on.pages[0]).toEqual(tam.pages[Math.min(5, tam.pages.length - 1)]); }
    expect(TAKVIM_SABLON.filter((t) => !t.premium).length).toBeGreaterThan(18);
  });
  it("uzun başlık ve boş alt yazı düzeni bozmaz, siyah-beyaza çevrilir", () => { for (const t of TAKVIM_SABLON) { const s = kurTakvim(istek(t.k, { baslik: "Yirmi Üç Nisan Anaokulu Papatyalar Sınıfı Çocukları", alt: "" })); expect(designSchemas.serbest.safeParse({ scene: s }).success).toBe(true); expect(toBlackWhite(s).pages.length).toBe(s.pages.length); } });
  it("bozuk istek reddedilir", () => { const q = istek("mevsim"); expect(takvimIstekSema.safeParse(q).success).toBe(true); expect(takvimIstekSema.safeParse({ ...q, fotolar: [{ p: "../baska.jpg", w: 1, h: 1 }] }).success).toBe(false); expect(takvimIstekSema.safeParse({ ...q, dogum: [{ ad: "Ada", g: 40, ay: 1 }] }).success).toBe(false); });
  it("PDF'te bütün sayfalar ve saydam fotoğraf basılır", async () => {
    const pdf = await Pdf.create("Takvim"), s = kurTakvim(istek("kahraman", { fotolar: foto(1, true) })); await pdf.fontlar(s); const jpg = new Uint8Array(await sharp({ create: { width: 60, height: 90, channels: 3, background: "#C4502B" } }).jpeg().toBuffer()), im = await pdf.saydamImage(jpg, new Uint8Array(60 * 90).fill(128)); expect([im.width, im.height]).toEqual([60, 90]);
    pdf.scene(s, { [`${U}k0.png`]: im }); const b = await pdf.save(), d = await PDFDocument.load(b); expect(d.getPageCount()).toBe(13); expect(d.context.enumerateIndirectObjects().some(([, o]) => String((o as { dict?: unknown }).dict ?? "").includes("/SMask"))).toBe(true);
  });
  it("arka plan silme aracının dosyaları yerindedir", () => { for (const f of ["index.html", "motor.js", "selfie_segmentation.js", "selfie_segmentation.binarypb", "selfie_segmentation.tflite"]) expect(existsSync(`public/arka-plan/${f}`)).toBe(true); expect(AYLAR.length).toBe(12); });
});
