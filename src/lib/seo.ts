import type { Metadata } from "next";
import { ING_KAT } from "@/content/ingilizce";
import { ICERIK_ADI, KATEGORI_SEO, LAB_SEO, SAYFA_SEO, TAHTA_SEO, TEMA_SEO, YAS_SAYFA, type SeoMetni } from "@/content/seo";

/** Aramada görünen marka adı. Google başlığı yaklaşık 60, açıklamayı yaklaşık 155 karakterde keser. */
export const MARKA = "Minik Fikirler", BASLIK_SINIRI = 60, ACIKLAMA_SINIRI = 158;
/** Paylaşım görselleri: public/paylasim (1200×630) */
export type Paylasim = "genel" | "etkinlik" | "plan" | "tahta" | "tasarla" | "pano";

/** Sözcüğü bölmeden kısaltır. */
export function kirp(s: string, n: number) {
  const t = s.replace(/\s+/g, " ").trim(); if (t.length <= n) return t;
  const k = t.slice(0, n - 1), i = k.lastIndexOf(" "); return (i > n * 0.6 ? k.slice(0, i) : k).replace(/[\s,;:–-]+$/, "") + "…";
}
/** Adaylardan sınıra sığan ilkini seçer; yer kalıyorsa markayı ekler. */
export function seoBaslik(...aday: string[]) {
  for (const a of aday) { if (`${a} | ${MARKA}`.length <= BASLIK_SINIRI) return `${a} | ${MARKA}`; if (a.length <= BASLIK_SINIRI) return a; }
  return kirp(aday.at(-1)!, BASLIK_SINIRI);
}
/** Açıklamaya, sığdığı sürece ek cümleler katar. */
export function tamamla(ana: string, ...ek: (string | false | null | undefined)[]) {
  const t = ana.replace(/\s+/g, " ").trim(); let s = t && !/[.!?…]$/.test(t) ? t + "." : t;
  for (const e of ek) if (e && s.length + e.length + 1 <= ACIKLAMA_SINIRI) s = s ? `${s} ${e}` : e;
  return kirp(s, ACIKLAMA_SINIRI);
}
/** Bir sayfanın bütün arama ve paylaşım bilgisi. Next.js iç içe alanları birleştirmediği için openGraph her sayfada tam yazılır. */
export function seo({ baslik, aciklama, yol, gorsel = "genel", resim, tur = "website", gizli }: { baslik: string; aciklama: string; yol: string; gorsel?: Paylasim; resim?: { url: string; alt: string }; tur?: "website" | "article"; gizli?: boolean }): Metadata {
  const images = [resim ?? { url: `/paylasim/${gorsel}.jpg`, width: 1200, height: 630, alt: `${MARKA}: ${baslik.replace(` | ${MARKA}`, "")}` }];
  return { title: { absolute: baslik }, description: aciklama, alternates: { canonical: yol }, robots: gizli ? { index: false } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 }, openGraph: { type: tur, locale: "tr_TR", siteName: MARKA, url: yol, title: baslik, description: aciklama, images }, twitter: { card: "summary_large_image", title: baslik, description: aciklama, images: images.map((i) => i.url) } };
}
/** Bölüm ana sayfası */
export const sayfaSeo = (yol: keyof typeof SAYFA_SEO, gorsel?: Paylasim) => { const [, b, a] = SAYFA_SEO[yol] as SeoMetni; return seo({ baslik: seoBaslik(b), aciklama: a, yol, gorsel }); };
export const sayfaMetni = (yol: keyof typeof SAYFA_SEO) => ({ h1: SAYFA_SEO[yol][0], aciklama: SAYFA_SEO[yol][2] });

/** ["36-48","48-60"] → "3-5 yaş" */
export function yasAraligi(yas: string[]) {
  const n = yas.flatMap((y) => y.split(/[^0-9]+/).map(Number)).filter((x) => x >= 12); return n.length ? `${Math.floor(Math.min(...n) / 12)}-${Math.ceil(Math.max(...n) / 12)} yaş` : "3-6 yaş";
}
export const yasSayfasi = (slug: string) => YAS_SAYFA.find((y) => y.slug === slug);
export type SeoIcerik = { title: string; summary: string; material_type: string; age_groups: string[]; duration_min: number | null; is_premium: boolean; has_pdf: boolean; seo_title?: string | null; seo_description?: string | null };
/** Özel gün adları cümle içinde de büyük harfle kalır: "10 Kasım etkinliği". */
const cumlede = (ad: string) => (/^(\d|Yerli Malı|Orman Haftası|Çocuk Hakları)/.test(ad) ? ad.replace(/ Etkinliği$/, " etkinliği") : ad.toLocaleLowerCase("tr"));
/** Tek içerik: yöneticinin yazdığı SEO alanı varsa o, yoksa adı, türü ve yaşı ile kurulan metin. */
export function icerikMetni(c: SeoIcerik, kategori?: string) {
  if (c.material_type === "masal") return { baslik: c.seo_title ? seoBaslik(c.seo_title) : seoBaslik(`${c.title} – Okul Öncesi Sesli ve Resimli Masal`, `${c.title} – Okul Öncesi Sesli Masal`, `${c.title} – Sesli Masal`, c.title), aciklama: tamamla(c.seo_description || `${yasAraligi(c.age_groups)} için sesli masal. ${c.summary}`, c.has_pdf && (c.is_premium ? "Kitabı A4 PDF olarak yazdırılır." : "Ücretsiz üyelikle dinleyin, kitabını PDF indirin."), "Soruları ve etkinliği hazır.") };
  if (c.material_type === "boyama") { const y = yasAraligi(c.age_groups); return { baslik: c.seo_title ? seoBaslik(c.seo_title) : seoBaslik(`${c.title} – ${y} PDF`, `${c.title} – ${y}`, `${c.title} PDF`, c.title), aciklama: tamamla(c.seo_description || c.summary, `${y} için okul öncesi boyama sayfası.`, c.has_pdf && (c.is_premium ? "A4 PDF olarak yazdırılır." : "Ücretsiz üyelikle A4 PDF indirin, yazdırın."), "Sohbet soruları hazır.") }; }
  const ad = ICERIK_ADI[kategori ?? ""] ?? ICERIK_ADI[c.material_type] ?? "Etkinlik", kucuk = (s: string) => s.toLocaleLowerCase("tr"), gecer = kucuk(ad).split(" ").every((w) => kucuk(c.title).includes(w)), pdf = c.has_pdf ? " PDF" : "", yas = yasAraligi(c.age_groups);
  const baslik = c.seo_title ? seoBaslik(c.seo_title) : gecer ? seoBaslik(`${c.title} – Okul Öncesi${pdf}`, `${c.title} – Okul Öncesi`, c.title) : seoBaslik(`${c.title} – Okul Öncesi ${ad}${pdf}`, `${c.title} – Okul Öncesi ${ad}`, `${c.title} – ${ad}`, c.title);
  const indir = c.has_pdf && (c.is_premium ? "A4 PDF olarak yazdırılır." : "Ücretsiz üyelikle A4 PDF indirin, yazdırın.");
  return { baslik, aciklama: tamamla(c.seo_description || c.summary, `${yas} için okul öncesi ${cumlede(ad)}.`, indir, !!c.duration_min && `Yaklaşık ${c.duration_min} dakika sürer.`, "Adımları ve soruları hazır.") };
}
export const temaMetni = (slug: string, ad: string, ozet: string): { etkinlik: SeoMetni; paket: SeoMetni } => {
  const [n, konu, paket] = TEMA_SEO[slug] ?? [ad, "", ""];
  return {
    etkinlik: [`Okul Öncesi ${n} Etkinlikleri`, `Okul Öncesi ${n} Etkinlikleri PDF`, tamamla(konu ? `Okul öncesi ${n} etkinlikleri: ${konu}.` : ozet, "3-6 yaş için hazır materyal ve plan örneklerini PDF indirin, yazdırın.", "Aynı temanın günlük planı da hazır.")],
    paket: [`${ad} Teması`, `${ad} Teması – Okul Öncesi Günlük Plan`, tamamla(paket ? `Okul öncesi ${ad} teması: ${paket}.` : ozet, "Haftalık akış, yazdırılabilir sayfalar, pano ve oyunlar tek yerde.", "Planınıza ekleyin.")],
  };
};
export const oyunMetni = (g: { name: string; summary: string; age_groups: string[]; duration_min: number | null; cat_slug?: string }) => g.cat_slug === ING_KAT ? { baslik: seoBaslik(`${g.name} – Okul Öncesi İngilizce Oyun`, `${g.name} – İngilizce Oyun`, g.name), aciklama: tamamla(g.summary, `${yasAraligi(g.age_groups)} için okul öncesi İngilizce oyun.`, "Yönergesi Türkçe, sözleri İngilizce; akıllı tahtada sınıfça oynanır.", !!g.duration_min && `Yaklaşık ${g.duration_min} dakika.`) } : ({ baslik: seoBaslik(`${g.name} – Okul Öncesi Akıllı Tahta Oyunu`, `${g.name} – Akıllı Tahta Oyunu`, g.name), aciklama: tamamla(g.summary, `${yasAraligi(g.age_groups)} için okul öncesi akıllı tahta oyunu.`, "Tam ekran, dokunmatik ve sesli yönergeyle sınıfça oynanır.", !!g.duration_min && `Yaklaşık ${g.duration_min} dakika.`) });
export const labMetni = (g: { name: string; summary: string; age_groups: string[] }) => ({ baslik: seoBaslik(`${g.name} – Okul Öncesi Kavram Etkinliği`, `${g.name} – Kavram Etkinliği`, g.name), aciklama: tamamla(g.summary, `${yasAraligi(g.age_groups)} için okul öncesi kavram etkinliği.`, "Yaşa göre oyunu, çalışma sayfası ve rehberi hazır.", "Hem tahtada hem kâğıtta uygulanır.") });
/** Kategori sayfaları: elle yazılmış metin yoksa (yönetimden eklenen kategori) adından ve açıklamasından kurulur. */
const kategori = (elde: Record<string, SeoMetni>, c: { slug: string; name: string; description: string }, ek: string): SeoMetni => elde[c.slug] ?? [c.name, `Okul Öncesi ${c.name}`, tamamla(c.description || `Okul öncesi ${c.name.toLocaleLowerCase("tr")}.`, ek)];
export const kategoriMetni = (c: { slug: string; name: string; description: string }) => kategori(KATEGORI_SEO, c, "3-6 yaş için hazır okul öncesi etkinlik ve materyalleri inceleyin, PDF indirin.");
export const tahtaMetni = (c: { slug: string; name: string; description: string }) => kategori(TAHTA_SEO, c, "Akıllı tahtada tam ekran ve sesli yönergeyle sınıfça oynanan okul öncesi oyunları.");
export const labKategoriMetni = (c: { slug: string; name: string; description: string }) => kategori(LAB_SEO, c, "Yaşa göre uyarlanmış okul öncesi oyun ve yazdırılabilir çalışma sayfaları.");
/** Search Console'un verdiği kodu ya da bütün <meta> satırını kabul eder. */
export const dogrulamaKodu = (s: string) => (s.match(/content=["']([^"']+)["']/)?.[1] ?? s).trim();
