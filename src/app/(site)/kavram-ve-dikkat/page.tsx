import type { Metadata } from "next";
import Link from "next/link";
import type { SP } from "@/components/explore";
import { HubNav } from "@/components/atolye";
import { GameExplorer } from "@/components/games";
import { ArtSvg, Crumbs, PageHead } from "@/components/ui";
import { LAB_BASE } from "@/games/href";
import { getGameCats, listGames } from "@/server/games";
const D = "Görsel algı, dikkat, örüntü, matematiksel kavramlar, mekânsal algı ve sınıflandırma için okul öncesi etkinlikleri. Her etkinlik üç yaş grubuna ayrı uyarlanır; hem tahtada hem kâğıtta uygulanır.";
export const metadata: Metadata = { title: "Kavram ve Dikkat Etkinlikleri – Okul Öncesi", description: D.slice(0, 160), alternates: { canonical: LAB_BASE } };
export default async function Page({ searchParams }: { searchParams: SP }) {
  const [cats, all] = await Promise.all([getGameCats("laboratuvar"), listGames({}, "laboratuvar")]);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Kavram ve Dikkat Laboratuvarı"]]} /><HubNav at={LAB_BASE} /><PageHead title="Kavram ve Dikkat Laboratuvarı" desc={D} />
    <ul className="mb-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">{cats.map((c) => ({ c, n: all.filter((g) => g.category_id === c.id).length })).filter((x) => x.n).map(({ c, n }) => <li key={c.id}><Link href={`${LAB_BASE}/${c.slug}`} className="flex h-full flex-col gap-3 rounded-3xl p-4 transition hover:shadow-lift sm:flex-row sm:items-center sm:p-5" style={{ background: c.color }}><ArtSvg art={c.art} className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" /><span><span className="block text-lg font-extrabold leading-snug sm:text-xl">{c.name}</span><span className="hidden text-sm sm:block">{c.description}</span><span className="text-sm font-bold">{n} etkinlik</span></span></Link></li>)}</ul>
    <GameExplorer base={LAB_BASE} sp={searchParams} mod="laboratuvar" /></div>;
}
