import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoyamaIzgara, BoyamaListeleri } from "@/components/boyama";
import { KitapCubugu } from "@/components/boyama-client";
import { Crumbs, JsonLd, PageHead } from "@/components/ui";
import { BOYAMA_LISTELERI, BOYAMA_TURLERI, boyamaBul, boyamaKarti, boyamaListesi, YAS_ADI, type BoyamaTur } from "@/content/boyama";
import { seo, seoBaslik } from "@/lib/seo";
import { contentHref, siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { listedekiler } from "@/server/boyama";

type P = { params: Promise<{ liste: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = boyamaListesi((await params).liste); if (!l) return {};
  return seo({ baslik: seoBaslik(l.baslik), aciklama: l.aciklama, yol: `/boyama/${l.slug}`, gorsel: "etkinlik", gizli: !(await listedekiler(l)).length });
}
export default async function Page({ params }: P) {
  const l = boyamaListesi((await params).liste); if (!l) notFound(); const [s, v, dolu] = await Promise.all([listedekiler(l), getViewer(), Promise.all(BOYAMA_LISTELERI.map(async (x) => ((await listedekiler(x)).length ? x.slug : "")))]); if (!s.length) notFound();
  // Yaş sayfasında türlere, öteki listelerde yaşlara göre bölünür.
  const bolum: [string, typeof s][] = l.yas ? (Object.keys(BOYAMA_TURLERI) as BoyamaTur[]).map((t) => [BOYAMA_TURLERI[t][0], s.filter((c) => boyamaBul(c)!.tur === t)]) : Object.entries(YAS_ADI).map(([y, ad]) => [ad, s.filter((c) => c.age_groups.includes(y))]);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Boyama sayfaları", "/boyama"], [l.ad]]} /><PageHead minik="boya" title={l.h1} desc={l.giris} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: l.h1, itemListElement: s.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: siteUrl() + contentHref(c), image: siteUrl() + boyamaKarti(boyamaBul(c)!.kod) })) }} />
    <BoyamaListeleri dolu={new Set(dolu)} etkin={l.slug} />
    {bolum.filter(([, x]) => x.length).map(([ad, x]) => <section key={ad} className="mt-9"><h2 className="mb-4 text-2xl">{ad} <span className="text-lg font-bold text-soft">{x.length} sayfa</span></h2><BoyamaIzgara l={x} premium={!!v?.premium} /></section>)}
    <KitapCubugu girisli={!!v} /></div>;
}
