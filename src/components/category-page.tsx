import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getCategories, getThemes, listContents } from "@/server/contents";
import { catHref, Explore, type SP } from "./explore";
import { ArtSvg, Crumbs, JsonLd, PageHead } from "./ui";
import { siteUrl } from "@/lib/utils";
import type { Section } from "@/content/taxonomy";
import { TypeTiles } from "./atolye";

const NAMES: Record<Section, string> = { etkinlikler: "Etkinlikler", planlar: "Eğitim planları", "sinif-panosu": "Sınıf Panosu", "yazdirilabilir-materyaller": "Yazdırılabilir Materyaller" };
type S = Section;
/** /etkinlikler/hayvanlar gibi adresler tema ya da kategori olabilir. */
async function resolve(section: S, slug: string) {
  const cat = (await getCategories()).find((c) => c.slug === slug);
  if (cat) { if (cat.section !== section) permanentRedirect(catHref(cat)); return { cat, theme: undefined }; }
  const theme = section === "etkinlikler" ? (await getThemes()).find((t) => t.slug === slug) : undefined;
  if (!theme) notFound();
  return { cat: undefined, theme };
}
export async function categoryMeta(section: S, slug: string): Promise<Metadata> {
  const { cat, theme } = await resolve(section, slug), title = cat ? `${cat.name} – Okul Öncesi` : `${theme!.name} Etkinlikleri – Okul Öncesi`, description = (cat ? cat.description : `${theme!.name} temalı okul öncesi etkinlikleri. ${theme!.summary}`).slice(0, 160);
  const n = (await listContents({ limit: 1, ...(cat ? { kategori: slug } : { themeId: theme!.id }) })).total;
  return { title, description, alternates: { canonical: `/${section}/${slug}` }, robots: n ? undefined : { index: false }, openGraph: { title, description } };
}
export async function CategoryPage({ section, slug, sp }: { section: S; slug: string; sp: SP }) {
  const { cat, theme } = await resolve(section, slug), title = cat?.name ?? `${theme!.name} Etkinlikleri`, atolye = section === "sinif-panosu" || section === "yazdirilabilir-materyaller", cats = await getCategories(), parent = cats.find((c) => c.id === cat?.parent_id), kids = cat && atolye ? cats.filter((c) => c.parent_id === cat.id) : [];
  const list = atolye ? (await listContents({ kategori: slug })).items : [];
  return (
    <div className="wrap py-8">
      <Crumbs items={[["Ana sayfa", "/"], [NAMES[section], `/${section}`], ...(parent && parent.slug !== section ? [[parent.name, catHref(parent)] as [string, string]] : []), [title]]} />
      <PageHead title={title} desc={cat?.description ?? theme!.intro} />
      {atolye && <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: title, itemListElement: list.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: `${siteUrl()}/icerik/${c.slug}` })) }} />}
      {kids.length > 0 && <TypeTiles cats={kids} />}
      {theme && <Link href={`/temalar/${theme.slug}`} className="card mb-6 flex items-center gap-4 p-4 hover:shadow-lift" style={{ background: theme.color }}><ArtSvg art={theme.art} className="h-14 w-14 shrink-0" /><span><span className="block text-lg font-extrabold">{theme.name} tema paketi</span>Bütün bir eğitim gününü tek adımda planınıza ekleyin.</span></Link>}
      <Explore base={`/${section}/${slug}`} sp={sp} fixed={cat ? { kategori: slug } : { themeId: theme!.id, tema: slug }} cat={cat} atolye={atolye} />
    </div>
  );
}
