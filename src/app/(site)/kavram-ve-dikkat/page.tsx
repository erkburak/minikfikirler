import Link from "@/components/link";
import type { SP } from "@/components/explore";
import { HubNav } from "@/components/atolye";
import { GameExplorer } from "@/components/games";
import { ArtSvg } from "@/components/art-svg";
import { Crumbs, PageHead } from "@/components/ui";
import { LAB_BASE } from "@/games/href";
import { getGameCats, listGames } from "@/server/games";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
const D = "Görsel algı, dikkat, örüntü, matematiksel kavramlar, mekânsal algı ve sınıflandırma için okul öncesi etkinlikleri. Her etkinlik üç yaş grubuna ayrı uyarlanır; hem tahtada hem kâğıtta uygulanır.";
export const metadata = sayfaSeo("/kavram-ve-dikkat", "tahta");
export default async function Page({ searchParams }: { searchParams: SP }) {
  const [cats, all] = await Promise.all([getGameCats("laboratuvar"), listGames({}, "laboratuvar")]);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Kavram ve Dikkat Laboratuvarı"]]} /><HubNav at={LAB_BASE} /><PageHead title={sayfaMetni("/kavram-ve-dikkat").h1} desc={D} />
    <ul className="mb-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">{cats.map((c) => ({ c, n: all.filter((g) => g.category_id === c.id).length })).filter((x) => x.n).map(({ c, n }) => <li key={c.id}><Link href={`${LAB_BASE}/${c.slug}`} className="flex h-full flex-col gap-3 rounded-3xl p-4 transition hover:shadow-lift sm:flex-row sm:items-center sm:p-5" style={{ background: c.color }}><ArtSvg art={c.art} className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" /><span><span className="block text-lg font-extrabold leading-snug sm:text-xl">{c.name}</span><span className="hidden text-sm sm:block">{c.description}</span><span className="text-sm font-bold">{n} etkinlik</span></span></Link></li>)}</ul>
    <GameExplorer base={LAB_BASE} sp={searchParams} mod="laboratuvar" /></div>;
}
