import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { TemaKapagi } from "@/components/tema";
import { getCategories, getThemes, listContents, type Filters } from "@/server/contents";
import { BoyamaBandi, BoyamaSeridi } from "./boyama";
import { catHref, Explore, type SP } from "./explore";
import { Crumbs, JsonLd, PageHead } from "./ui";
import { contentHref, cx, siteUrl } from "@/lib/utils";
import { kategoriMetni, seo, seoBaslik, temaMetni, yasSayfasi, type Paylasim } from "@/lib/seo";
import { YAS_SAYFA } from "@/content/seo";
import type { Section } from "@/content/taxonomy";
import { TypeTiles } from "./atolye";

const NAMES: Record<Section, string> = { etkinlikler: "Etkinlikler", planlar: "Eğitim planları", "sinif-panosu": "Sınıf Panosu", "yazdirilabilir-materyaller": "Yazdırılabilir Materyaller" };
const GORSEL: Record<Section, Paylasim> = { etkinlikler: "etkinlik", planlar: "plan", "sinif-panosu": "pano", "yazdirilabilir-materyaller": "pano" };
type S = Section;
/** /etkinlikler/hayvanlar gibi adresler tema, kategori ya da yaş sayfası olabilir. */
async function resolve(section: S, slug: string) {
  const yas = section === "etkinlikler" ? yasSayfasi(slug) : undefined;
  if (yas) return { yas, cat: undefined, theme: undefined, metin: yas.seo, fixed: { yas: yas.yas } as Filters };
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (cat) { const yer = catHref(cat); if (yer !== `/${section}/${slug}`) permanentRedirect(yer); return { yas, cat, theme: undefined, metin: kategoriMetni(cat), fixed: { kategori: slug } as Filters }; }
  const theme = section === "etkinlikler" ? (await getThemes()).find((t) => t.slug === slug) : undefined;
  if (!theme) notFound();
  return { yas, cat: undefined, theme, metin: temaMetni(theme.slug, theme.name, theme.summary).etkinlik, fixed: { themeId: theme.id, tema: slug } as Filters };
}
export async function categoryMeta(section: S, slug: string): Promise<Metadata> {
  const { metin: [, baslik, aciklama], fixed } = await resolve(section, slug), n = (await listContents({ limit: 1, ...fixed })).total;
  return seo({ baslik: seoBaslik(baslik), aciklama, yol: `/${section}/${slug}`, gorsel: GORSEL[section], gizli: !n });
}
export async function CategoryPage({ section, slug, sp }: { section: S; slug: string; sp: SP }) {
  const { cat, theme, yas, metin: [title], fixed } = await resolve(section, slug), atolye = section === "sinif-panosu" || section === "yazdirilabilir-materyaller", cats = await getCategories(), parent = cats.find((c) => c.id === cat?.parent_id), kids = cat && atolye ? cats.filter((c) => c.parent_id === cat.id) : [];
  const all = (await listContents({ ...fixed, limit: yas ? 300 : 24 })).items, list = all.slice(0, 24), dolu = new Set(all.flatMap((c) => [c.category_id, cats.find((x) => x.id === c.category_id)?.parent_id])), ara = yas ? ["boyama", "cizgi-calismalari", "sayi-calismalari", "kes-yapistir", "eslestirme", "sanat-ve-el-isi", "fen-ve-doga", "gunluk-egitim-plani"].flatMap((s) => cats.find((c) => c.slug === s && dolu.has(c.id)) ?? []) : [];
  return (
    <div className="wrap py-8">
      <Crumbs items={[["Ana sayfa", "/"], [NAMES[section], `/${section}`], ...(parent && catHref(parent) !== `/${section}` ? [[parent.name, catHref(parent)] as [string, string]] : []), [cat?.name ?? (yas ? `${yas.ad} etkinlikleri` : title)]]} />
      <PageHead title={title} desc={cat?.description ?? theme?.intro ?? yas!.metin[0]} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: title, itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: siteUrl() + contentHref(c) })) }} />
      {yas && <nav aria-label="Yaş grubu" className="mb-6 flex flex-wrap gap-2">{YAS_SAYFA.map((y) => <Link key={y.slug} href={`/etkinlikler/${y.slug}`} aria-current={y === yas ? "page" : undefined} className={cx("rounded-xl border px-4 py-2.5 font-extrabold", y === yas ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar hover:text-nar")}>{y.ad} <span className="font-normal">({y.ay})</span></Link>)}</nav>}
      {kids.length > 0 && <TypeTiles cats={kids} />}
      {theme && <Link href={`/temalar/${theme.slug}`} className="card mb-6 flex items-center gap-4 p-4 hover:shadow-lift" style={{ background: theme.color }}><TemaKapagi t={theme} className="!w-28 shrink-0 rounded-xl sm:!w-40" /><span><span className="block text-lg font-extrabold">{theme.name} teması</span>Yazdırmaya hazır sayfalar, beş günlük akış ve oyunlar bir arada.</span></Link>}
      {yas && <BoyamaSeridi yas={yas.yas} className="mb-9" />}{cat?.slug === "boyama" && <BoyamaBandi className="mb-7" />}
      <Explore base={`/${section}/${slug}`} sp={sp} fixed={fixed} cat={cat} atolye={atolye} />
      {yas && <section className="mt-14 grid gap-8 rounded-3xl p-6 sm:p-8 lg:grid-cols-2" style={{ background: yas.renk }}><div><h2 className="text-2xl">{yas.ad} etkinliği seçerken</h2><p className="mt-2 text-lg">{yas.metin[1]}</p></div><div><h2 className="text-2xl">Bu yaşta çok arananlar</h2><ul className="mt-3 flex flex-wrap gap-2">{ara.map((c) => <li key={c.id}><Link href={`${catHref(c)}?yas=${yas.yas}`} className="block rounded-lg bg-card px-3 py-2 font-extrabold hover:text-nar">{c.name}</Link></li>)}</ul></div></section>}
    </div>
  );
}
