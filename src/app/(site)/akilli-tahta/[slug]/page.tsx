import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Grid } from "@/components/content";
import type { SP } from "@/components/explore";
import { GameExplorer } from "@/components/games";
import { Crumbs, JsonLd, PageHead } from "@/components/ui";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { seo, seoBaslik, tahtaMetni } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { favoriteIds } from "@/server/contents";
import { getGameCats, listGames, relatedContents } from "@/server/games";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
const find = async (p: P["params"]) => { const { slug } = await p; return (await getGameCats()).find((c) => c.slug === slug); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const c = await find(params); if (!c) return {}; const n = (await listGames({ kategori: c.slug })).length; const m = tahtaMetni(c); return seo({ baslik: seoBaslik(m[1]), aciklama: m[2], yol: `/akilli-tahta/${c.slug}`, gorsel: "tahta", gizli: !n }); }
export default async function Page({ params, searchParams }: P) {
  if ((await params).slug === ING_KAT) permanentRedirect(ING_YOL); const c = await find(params); if (!c) notFound(); const [rel, favs, v, games] = await Promise.all([relatedContents(c), favoriteIds(), getViewer(), listGames({ kategori: c.slug })]);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Akıllı Tahta Merkezi", "/akilli-tahta"], [c.name]]} /><JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: c.name, itemListElement: games.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${siteUrl()}/oyunlar/${g.slug}` })) }} /><PageHead title={tahtaMetni(c)[0]} desc={c.description} /><GameExplorer base={`/akilli-tahta/${c.slug}`} sp={searchParams} cat={c} />
    {rel.length > 0 && <section className="mt-14"><h2 className="mb-5 text-2xl">İlgili materyaller</h2><Grid items={rel} favs={favs} signedIn={!!v} /></section>}</div>;
}
