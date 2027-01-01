import { describe, expect, it, vi } from "vitest";
vi.mock("@/server/oyun-varlik", () => ({ cizimKatalogu: async () => [] }));
vi.mock("@/server/contents", async (o) => ({ ...(await o<object>()), getDetails: async (id: string) => ({ body: { adimlar: ["Hazırlanın.", "Başlayın."], materyal: ["kâğıt", "boya, su"], aile: `Aile ${id}`, degerlendirme: ["Ne gördünüz?"] } }) }));
import { ayDegis } from "@/components/planla/aylik";
import { tarihSecenekleri } from "@/components/planla/olustur";
import { ciktiUygula, malzemeUygula, metinYap } from "@/components/planla/satir";
import { THEMES } from "@/content/seed-themes";
import { TEMA_PLAN, temaPlani } from "@/content/tema-plan";
import { temaSeti } from "@/content/tema-setleri";
import { ALANLAR, ayHaftalari, CENTERS, haftaAraligi, itemKind, itemParts, okulGunu } from "@/lib/plans";
import { emptyPlan, planSchemas, readPlan, type PlanItem } from "@/lib/plan-sema";
import { temaSayfasi } from "@/scene/tema-seti";
import type { Card, Theme } from "@/server/contents";
import type { GameRow } from "@/server/games";
import { aylikKur, gunlukKur, haftalikKur, malzemeMetni, merkezKur, yasaGore, type Kaynak } from "@/server/plan-uret";

const alanlar = (s: string) => s.split("\n").map((l) => { const [alan, baslik, metin] = l.split(">"); return { alan, baslik, metin }; });
const kart = (slug: string, skill_area: string | null, o: Partial<Card> = {}) => ({ id: slug, slug, title: slug, summary: "Özet", skill_area, origin: "studyo", material_type: "etkinlik", ...o }) as Card;
const kaynak = (slug: string, o: Partial<Kaynak> = {}): Kaynak => { const t = THEMES.find((x) => x.slug === slug)!; return { slug, ad: t.name, ozet: t.summary, sorular: temaSeti(t).sorular, hedef: t.goals ?? [], alanlar: alanlar(t.fields), uyarlama: "Tek yönerge verin.", kartlar: [], kagitlar: [], oyunlar: temaSeti(t).oyunlar.map((s) => ({ slug: s, name: s, summary: "Oyun" }) as GameRow), sayfa: () => true, plan: temaPlani(t), ...o }; };

describe("tema içeriği", () => {
  it("her temada kavram, yedi alanın malzemesi ve sekiz merkez doludur", () => {
    expect(Object.keys(TEMA_PLAN).sort()).toEqual(THEMES.map((t) => t.slug).sort());
    for (const [s, p] of Object.entries(TEMA_PLAN)) { expect(p.kavram.split(", ").length, s).toBeGreaterThan(4); expect(Object.keys(p.merkez), s).toEqual(CENTERS.map((c) => c[0])); for (const [e, m] of Object.values(p.merkez)) { expect(e.length, `${s}: ${e}`).toBeGreaterThan(10); expect(m.length, `${s}: ${e}`).toBeGreaterThan(3); } expect(Object.keys(p.malzeme).length, s).toBeGreaterThan(3); }
  });
  it("malzemeler o temada gerçekten bulunan alanlara aittir", () => { for (const t of THEMES) { const a = alanlar(t.fields).map((x) => x.alan); expect(Object.keys(TEMA_PLAN[t.slug].malzeme).filter((k) => !a.includes(k)), t.slug).toEqual([]); } });
  it("yönetimden eklenen tema ve özel konu da merkez alır", () => { const p = temaPlani({ name: "Dinozorlar" }); expect(Object.keys(p.merkez)).toHaveLength(8); expect(p.merkez.blok[0]).toContain("Dinozorlar"); expect(temaPlani({ slug: "constructor", name: "X" }).merkez.blok[0]).toContain("X"); });
});
describe("haftalık plan", () => {
  it("her tema dolu ve geçerli bir hafta verir", () => {
    for (const t of THEMES) { const p = haftalikKur(kaynak(t.slug, { kartlar: [kart("a", "Fen"), kart("b", "Sanat")] })); expect(planSchemas.haftalik.safeParse(p).success, t.slug).toBe(true); const l = p.gunler.flat(); expect(p.gunler.every((g) => g.filter((x) => itemKind(x) === "etkinlik").length >= 3 && itemKind(g[0]) === "soru"), t.slug).toBe(true); expect(new Set(l.map((x) => x.text)).size, t.slug).toBe(l.length); expect(l.filter((x) => x.slug)).toHaveLength(2); expect(l.filter((x) => x.sayfa && !temaSayfasi(x.sayfa.split("/")[1]))).toEqual([]); expect(new Set(l.map((x) => x.id)).size).toBe(l.length); expect(p.maarif.ciktilar).toEqual([]); expect(p.notlar).toContain("Aile katılımı"); }
  });
  it("ücretsiz üyenin planına kilitli sayfa girmez", () => { const p = haftalikKur(kaynak("kis", { sayfa: (k) => !!temaSayfasi(k)?.acik, oyunlar: [] })), s = p.gunler.flat().flatMap((x) => x.sayfa ?? []); expect(s.sort()).toEqual(["kis/boyama", "kis/sayma"]); expect(p.gunler.flat().some((x) => x.oyun)).toBe(false); const q = haftalikKur(kaynak("kis", { sayfa: (k) => !!temaSayfasi(k)?.acik, oyunlar: [], kagitlar: [kart("k1", "Matematik"), kart("k2", "Fen")] })); expect(q.gunler.map((g) => g.flatMap((x) => x.slug ?? []))).toEqual([["k1"], [], ["k2"], [], []]); });
});
describe("günlük plan", () => {
  it("her gün üç farklı etkinlik, dolu akış, malzeme, merkez ve değerlendirme gelir", async () => {
    for (const t of THEMES) for (let i = 0; i < 5; i++) { const d = await gunlukKur(kaynak(t.slug), i), e = d.etkinlikler.filter((x) => itemKind(x) === "etkinlik"), ad = `${t.slug} ${i}`; expect(planSchemas.gunluk.safeParse(d).success, ad).toBe(true); expect(e, ad).toHaveLength(3); expect(new Set(e.map((x) => x.text)).size, ad).toBe(3); expect(e.every((x) => x.alan! in ALANLAR)).toBe(true); expect(d.akis.split("\n")).toHaveLength(6); expect(d.merkezler.split("\n")).toHaveLength(4); expect(d.merkezler.split("\n").filter((m) => e.some((x) => x.text.split(":")[0] === m.split(":")[0])), ad).toEqual([]); for (const k of ["kavramlar", "aile", "degerlendirme", "materyaller", "konu"] as const) expect(d[k].length, `${ad} ${k}`).toBeGreaterThan(k === "materyaller" ? 2 : 5); expect(d.materyaller).not.toMatch(/, ,|^,|,$/); }
  });
  it("resimli etkinlik adımlarıyla girer; haftalık planda değiştirilen metin korunur", async () => {
    const k = kaynak("orman", { kartlar: [kart("a", "Türkçe")] }), d = await gunlukKur(k, 0), x = d.etkinlikler.find((y) => y.slug === "a")!; expect(x.text).toContain("1. Hazırlanın."); expect(d.materyaller).toMatch(/kâğıt/i);
    const h: PlanItem[] = [{ id: "1", tur: "soru", text: "Kim var?" }, { id: "2", slug: "a", alan: "turkce", text: "Benim yazdığım: metin" }], g = await gunlukKur(k, 0, h); expect(g.etkinlikler.map((y) => y.text)).toEqual(["Benim yazdığım: metin"]); expect(g.akis).toContain("Kim var?");
  });
  it("aynı temayla beş gün plan yapılınca hiçbir etkinlik yinelenmez", async () => { for (const s of ["kis", "duygular", "uzay"]) { const l = (await Promise.all([0, 1, 2, 3, 4].map((i) => gunlukKur(kaynak(s), i)))).flatMap((d) => d.etkinlikler.map((x) => x.text)); expect(new Set(l).size, s).toBe(l.length); } });
  it("özel konuda bulunan etkinlikler kullanılır, bulunmayan uydurulmaz", async () => { const o = { slug: "", ad: "Dinozorlar", ozet: "", alanlar: [], uyarlama: "", plan: temaPlani({ name: "Dinozorlar" }), oyunlar: [], sayfa: () => false }, bos = await gunlukKur(kaynak("orman", { ...o, kartlar: [] }), 0); expect(bos.etkinlikler.map((x) => x.text.split(":")[0])).toEqual(["Sanat merkezi", "Dramatik oyun merkezi", "Blok merkezi"]); expect(bos.konu).toBe("Dinozorlar"); expect((await gunlukKur(kaynak("orman", { ...o, kartlar: [kart("a", "Fen"), kart("b", null)] }), 0)).etkinlikler.flatMap((x) => x.slug ?? [])).toEqual(["a", "b"]); });
  it("eski planların alan kutuları kartlara dönüşür, metin kaybolmaz", () => {
    const d = readPlan("gunluk", { konu: "Kış", turkce: "Bavul: Kış eşyalarını konuşun.\n\nTekerleme söyleyin.", oyun: "Tilki tilki" }); expect(d.etkinlikler.map((x) => [x.alan, x.text])).toEqual([["turkce", "Bavul: Kış eşyalarını konuşun."], ["turkce", "Tekerleme söyleyin."], ["oyun", "Tilki tilki"]]); expect(d.turkce).toBe(""); expect(readPlan("gunluk", d)).toEqual(d);
    const uzun = readPlan("gunluk", { fen: "a".repeat(4000) }); expect(uzun.etkinlikler.map((x) => x.text).join("")).toHaveLength(4000); expect(planSchemas.gunluk.safeParse(uzun).success).toBe(true);
    const cok = readPlan("gunluk", { fen: Array(50).fill("x").join("\n\n") }); expect(cok.fen).not.toBe(""); expect(emptyPlan("gunluk").etkinlikler).toEqual([]);
  });
});
describe("aylık ve merkez planı", () => {
  const temalar = THEMES.map((t) => ({ ...t, id: t.slug }) as unknown as Theme);
  it("ayın her haftasına farklı ve mevsime uygun tema gelir; belirli günler takvime yazılır", () => {
    for (let a = 1; a <= 12; a++) { const g = `2027-${String(a).padStart(2, "0")}-01`, p = aylikKur(g, temalar); expect(planSchemas.aylik.safeParse(p).success).toBe(true); expect(p.haftalar).toHaveLength(ayHaftalari(g).length); expect(new Set(p.haftalar.map((h) => h.tema)).size, g).toBe(p.haftalar.length); expect(p.haftalar.every((h) => h.tema && h.konu)).toBe(true); expect(p.hedefler.split("\n")).toHaveLength(p.haftalar.length); }
    const n = aylikKur("2027-04-01", temalar); expect(n.gunler["23"]).toBe("Ulusal Egemenlik ve Çocuk Bayramı"); expect(n.haftalar.find((h) => h.notlar.includes("Çocuk Bayramı"))!.tema).toBe("ulkemi-taniyorum"); expect(aylikKur("2027-01-01", temalar).haftalar.some((h) => h.tema === "kis")).toBe(true);
  });
  it("ay değişince yalnızca kendiliğinden yazılan belirli günler değişir", () => { const d = { ...aylikKur("2027-04-01", temalar) }; d.gunler = { ...d.gunler, "5": "Gezi" }; d.ozelGunler += "\nVeli toplantısı"; const y = ayDegis(d, "2027-04-01", "2027-10-01"); expect(y.gunler).toEqual({ "4": "Hayvanları Koruma Günü", "5": "Gezi", "29": "Cumhuriyet Bayramı" }); expect(y.ozelGunler).toContain("Veli toplantısı"); expect(y.ozelGunler).not.toContain("Nisan"); expect(ayDegis(d, "2027-04-01", "2027-04-01")).toEqual({}); });
  it("merkez planının sekizi de doludur", () => { for (const t of THEMES) { const p = merkezKur(kaynak(t.slug)); expect(planSchemas.merkez.safeParse(p).success).toBe(true); expect(Object.values(p.merkezler).every((m) => m.etkinlik && m.materyal)).toBe(true); } });
});
describe("tarih ve metin yardımcıları", () => {
  it("hafta sonu, cuma ve ay sonunda sıradaki dönem önerilir", () => {
    expect(okulGunu("2027-01-02")).toBe("2027-01-04"); expect(okulGunu("2027-01-06")).toBe("2027-01-06");
    expect(tarihSecenekleri("gunluk", "2027-01-02").map((x) => [x.gun, x.ad])).toEqual([["2027-01-04", "Pazartesi"], ["2027-01-05", "Salı"]]); expect(tarihSecenekleri("gunluk", "2027-01-06").map((x) => x.ad)).toEqual(["Bugün", "Yarın"]);
    expect(tarihSecenekleri("haftalik", "2027-01-06").map((x) => x.ad)).toEqual(["Bu hafta", "Gelecek hafta"]); expect(tarihSecenekleri("haftalik", "2027-01-08")[0].ad).toBe("Gelecek hafta"); expect(tarihSecenekleri("haftalik", "2027-01-09").map((x) => x.ad)).toEqual(["Gelecek hafta", "Sonraki hafta"]);
    expect(tarihSecenekleri("aylik", "2026-12-28").map((x) => x.gun)).toEqual(["2027-01-01", "2026-12-01"]); expect(haftaAraligi("2026-12-28")).toBe("28 Aralık – 1 Ocak"); expect(haftaAraligi("2027-01-04")).toBe("4–8 Ocak");
  });
  it("satır başlığı ve açıklaması ayrılır, yeniden birleşir", () => { expect(itemParts("Ad: açıklama: devam")).toEqual(["Ad", "açıklama: devam"]); expect(itemParts("Tek satır")).toEqual(["Tek satır", ""]); expect(itemParts(metinYap("A: B", "metin"))).toEqual(["A B", "metin"]); expect(yasaGore("36-48 ay: kısa tutun. 48-60 ay: grup kurun.", "48-60")).toBe("grup kurun."); });
  it("etkinlik değişince malzeme ve onaylı çıktı farkı uygulanır, öğretmenin eklediği kalır", () => {
    expect(malzemeUygula("Kâğıt, boya, bizim kutumuz", { ekle: ["Makas", "kâğıt"], cikar: ["boya"] })).toBe("Kâğıt, bizim kutumuz, Makas"); expect(malzemeMetni(["top, ip", "Top", ""])).toBe("Top, ip"); expect(malzemeMetni(["Kâğıt", "Boya, A4 kâğıt.", "Atatürk resmi"])).toBe("Kâğıt, boya, A4 kâğıt, Atatürk resmi");
    const m = { surum: "s", ciktilar: ["1", "2"], bilesenler: ["a"] }, f = { surum: "s", ekle: { ciktilar: ["3"], bilesenler: ["c"] }, cikar: { ciktilar: ["1"], bilesenler: ["a"] } }; expect(ciktiUygula(m, f)).toEqual({ surum: "s", ciktilar: ["2", "3"], bilesenler: ["c"] }); expect(ciktiUygula({ ...m, surum: "eski" }, f).ciktilar).toEqual(["1", "2"]); expect(ciktiUygula({ surum: "", ciktilar: [], bilesenler: [] }, { surum: "s", ekle: { ciktilar: [], bilesenler: [] }, cikar: { ciktilar: [], bilesenler: [] } })).toEqual({ surum: "", ciktilar: [], bilesenler: [] });
  });
});
