import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Grid } from "@/components/content";
import type { SP } from "@/components/explore";
import { GameExplorer } from "@/components/games";
import { Crumbs, JsonLd, PageHead } from "@/components/ui";
import { gameHref, LAB_BASE } from "@/games/href";
import { siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { favoriteIds } from "@/server/contents";
import { getGameCats, listGames, relatedContents } from "@/server/games";
type P = { params: Promise<{ kategori: string }>; searchParams: SP };
const find = async (p: P["params"]) => { const { kategori } = await p; return (await getGameCats("laboratuvar")).find((c) => c.slug === kategori); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const c = await find(params); if (!c) return {}; const n = (await listGames({ kategori: c.slug }, "laboratuvar")).length; return { title: `${c.name} Etkinlikleri – Okul Öncesi`, description: `${c.description} Tahtada ve kâğıtta, üç yaş grubuna göre.`, alternates: { canonical: `${LAB_BASE}/${c.slug}` }, robots: n ? undefined : { index: false } }; }
export default async function Page({ params, searchParams }: P) {
  const c = await find(params); if (!c) notFound(); const [rel, favs, v, list] = await Promise.all([relatedContents(c), favoriteIds(), getViewer(), listGames({ kategori: c.slug }, "laboratuvar")]);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Kavram ve Dikkat Laboratuvarı", LAB_BASE], [c.name]]} /><JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: c.name, itemListElement: list.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: siteUrl() + gameHref(g) })) }} /><PageHead title={c.name} desc={c.description} /><GameExplorer base={`${LAB_BASE}/${c.slug}`} sp={searchParams} cat={c} mod="laboratuvar" />
    {rel.length > 0 && <section className="mt-14"><h2 className="mb-5 text-2xl">İlgili materyaller</h2><Grid items={rel} favs={favs} signedIn={!!v} /></section>}</div>;
}
