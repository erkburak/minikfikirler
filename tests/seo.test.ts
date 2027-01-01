import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COK_ARANAN, ICERIK_ADI, KATEGORI_SEO, LAB_SEO, SAYFA_SEO, TAHTA_SEO, TEMA_SEO, YAS_SAYFA, type SeoMetni } from "@/content/seo";
import { CATEGORIES } from "@/content/taxonomy";
import { siteAdresi } from "@/lib/utils";
import { ACIKLAMA_SINIRI, BASLIK_SINIRI, dogrulamaKodu, icerikMetni, kategoriMetni, kirp, labMetni, MARKA, oyunMetni, seo, seoBaslik, tamamla, temaMetni, yasAraligi } from "@/lib/seo";

const temalar = Object.entries(TEMA_SEO).flatMap(([slug, [ad]]) => { const m = temaMetni(slug, ad, ""); return [[`/etkinlikler/${slug}`, m.etkinlik], [`/temalar/${slug}`, m.paket]] as [string, SeoMetni][]; });
const hepsi: [string, SeoMetni][] = [...Object.entries(SAYFA_SEO) as [string, SeoMetni][], ...Object.entries(KATEGORI_SEO).filter(([s]) => s !== "egitim-planlari"), ...Object.entries(TAHTA_SEO).map(([s, m]) => [`tahta/${s}`, m] as [string, SeoMetni]), ...Object.entries(LAB_SEO).map(([s, m]) => [`lab/${s}`, m] as [string, SeoMetni]), ...YAS_SAYFA.map((y) => [y.slug, y.seo] as [string, SeoMetni]), ...temalar];
const yinelenen = (l: string[]) => l.filter((x, i) => l.indexOf(x) !== i);

describe("arama metinleri", () => {
  it("başlıklar sınırda, açıklamalar 110–160 karakter", () => {
    const kotu = hepsi.flatMap(([k, [h1, b, a]]) => [...(seoBaslik(b).endsWith("…") || b.length > BASLIK_SINIRI || b.length < 14 ? [`${k} başlık ${b.length}: ${b}`] : []), ...(a.length < 110 || a.length > 160 ? [`${k} açıklama ${a.length}`] : []), ...(h1.length > 50 ? [`${k} h1 ${h1.length}`] : [])]);
    expect(kotu).toEqual([]);
  });
  it("hiçbir başlık ve açıklama yinelenmez", () => { expect(yinelenen(hepsi.map(([, m]) => seoBaslik(m[1])))).toEqual([]); expect(yinelenen(hepsi.map(([, m]) => m[2]))).toEqual([]); });
  it("her kategorinin metni vardır", () => {
    const s = CATEGORIES.flatMap((c) => [c.slug, ...c.children.map((x) => x[0])]).filter((x) => !["sinif-panosu", "okul-oncesi-etkinlikleri"].includes(x));
    expect(s.filter((x) => !KATEGORI_SEO[x])).toEqual([]);
  });
  it("oyun ve kavram kategorilerinin metni vardır", () => {
    const sql = readFileSync("supabase/seed.sql", "utf8"), slug = [...sql.matchAll(/insert into public\.interactive_game_categories[^;]*?values \('([^']+)'/g)].map((m) => m[1]);
    expect(slug.length).toBeGreaterThan(15); expect(slug.filter((x) => x !== "ingilizce-oyunlar" && !TAHTA_SEO[x] && !LAB_SEO[x])).toEqual([]);
  });
  it("Bakanlık onayı ya da uydurma sayı izlenimi vermez", () => { expect(hepsi.filter(([, m]) => /MEB onay|Bakanlık onay|yüzlerce|binlerce|en iyi|\d{3,}\+?\s*(etkinlik|materyal)/i.test(m.join(" "))).map(([k]) => k)).toEqual([]); });
  it("ana sayfa bağlantıları bilinen adreslere gider ve yinelenmez", () => {
    const yol = COK_ARANAN.flatMap(([, l]) => l.map(([, y]) => y)); expect(yinelenen(yol)).toEqual([]);
    expect(yol.filter((y) => !(y in SAYFA_SEO) && !KATEGORI_SEO[y.split("/")[2]])).toEqual([]);
  });
});
describe("site adresi", () => {
  it("yayında localhost ya da boş ayar alan adına döner", () => {
    for (const a of [undefined, "", " ", "http://localhost:3000", "http://127.0.0.1:3000/", "minikfikirler.com"]) expect(siteAdresi(a, true, true)).toBe("https://minikfikirler.com");
    expect(siteAdresi("https://baska.example/", true, true)).toBe("https://baska.example"); expect(siteAdresi(undefined, false, true)).toBe("https://minikfikirler.com");
  });
  it("bilgisayarda yerel adres korunur", () => { expect(siteAdresi("http://localhost:3210", false, true)).toBe("http://localhost:3210"); expect(siteAdresi(undefined, false, false)).toBe("http://localhost:3000"); });
});
describe("arama metni kuralları", () => {
  it("marka yalnızca sığarsa eklenir", () => { expect(seoBaslik("Okul Öncesi Etkinlikleri, Boyama ve Planlar")).toBe("Okul Öncesi Etkinlikleri, Boyama ve Planlar | Minik Fikirler"); expect(seoBaslik("x".repeat(50))).toBe("x".repeat(50)); expect(seoBaslik("a".repeat(70), "kısa")).toBe(`kısa | ${MARKA}`); });
  it("sözcük bölmeden kısaltır", () => { expect(kirp("bir iki üç dört beş altı", 14)).toBe("bir iki üç…"); expect(tamamla("Kısa cümle", "Ek.")).toBe("Kısa cümle. Ek."); expect(tamamla("a".repeat(150), "sığmaz bu").length).toBeLessThanOrEqual(ACIKLAMA_SINIRI); });
  it("yaş aralığı", () => { expect(yasAraligi(["36-48", "48-60"])).toBe("3-5 yaş"); expect(yasAraligi(["60-72"])).toBe("5-6 yaş"); expect(yasAraligi([])).toBe("3-6 yaş"); });
  it("içerik başlığı türü tekrar etmez ve sınırı aşmaz", () => {
    const c = { title: "Hava Durumu Kartları", summary: "Sekiz hava olayı.", material_type: "kart-seti", age_groups: ["36-48"], duration_min: 10, is_premium: false, has_pdf: true };
    expect(icerikMetni(c).baslik).toBe("Hava Durumu Kartları – Okul Öncesi Kavram Kartları PDF"); expect(icerikMetni({ ...c, title: "Uzay Boyama Sayfası" }, "boyama").baslik).toBe("Uzay Boyama Sayfası – Okul Öncesi PDF | Minik Fikirler");
    for (const ad of Object.keys(ICERIK_ADI)) { const m = icerikMetni({ ...c, title: "Çok Uzun Adlı Neşeli Hayvanlarla Birlikte Sayı Avı" }, ad); expect(m.baslik.length).toBeLessThanOrEqual(BASLIK_SINIRI); expect(m.aciklama.length).toBeLessThanOrEqual(ACIKLAMA_SINIRI); }
    expect(icerikMetni({ ...c, seo_title: "Yöneticinin başlığı", seo_description: "Yöneticinin açıklaması." }).baslik).toBe("Yöneticinin başlığı | Minik Fikirler");
    expect(icerikMetni({ ...c, is_premium: true }).aciklama).not.toContain("Ücretsiz");
  });
  it("oyun ve kavram metinleri", () => { const g = { name: "Hafıza Kartları", summary: "Kapalı kartları çevirip aynı çiftleri bulma.", age_groups: ["36-48", "60-72"], duration_min: 10 }; expect(oyunMetni(g).baslik).toContain("Akıllı Tahta Oyunu"); expect(oyunMetni(g).aciklama.length).toBeGreaterThan(110); expect(labMetni(g).aciklama.length).toBeLessThanOrEqual(ACIKLAMA_SINIRI); });
  it("yönetimden eklenen kategori de tam metin alır", () => { const m = kategoriMetni({ slug: "yeni-kategori", name: "Yeni Kategori", description: "" }); expect(m[1]).toBe("Okul Öncesi Yeni Kategori"); expect(m[2].length).toBeGreaterThan(60); });
  it("her sayfada kanonik adres, paylaşım görseli ve X kartı vardır", () => { const m = seo({ baslik: "Başlık | Minik Fikirler", aciklama: "Açıklama", yol: "/x" }) as { alternates: { canonical: string }; openGraph: { url: string; images: { url: string }[] }; twitter: { card: string }; robots: object }; expect(m.alternates.canonical).toBe("/x"); expect(m.openGraph.url).toBe("/x"); expect(existsSync("public" + m.openGraph.images[0].url)).toBe(true); expect(m.twitter.card).toBe("summary_large_image"); expect(seo({ baslik: "a", aciklama: "b", yol: "/x", gizli: true }).robots).toEqual({ index: false }); });
  it("Google doğrulama satırından kodu alır", () => { expect(dogrulamaKodu('<meta name="google-site-verification" content="aB_c-12" />')).toBe("aB_c-12"); expect(dogrulamaKodu(" aB_c-12 ")).toBe("aB_c-12"); });
});
