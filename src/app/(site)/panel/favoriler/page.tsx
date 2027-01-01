import Link from "@/components/link";
import { Grid } from "@/components/content";
import { Empty, PageHead } from "@/components/ui";
import { GameGrid } from "@/components/games";
import { favoriteIds, listContents } from "@/server/contents";
import { everyGame, gameFavIds } from "@/server/games";
export const metadata = { title: "Favorilerim" };
export default async function Page() { const favs = await favoriteIds(), { items } = await listContents({ ids: [...favs].slice(0, 200), limit: 200 }), gf = await gameFavIds(), games = gf.size ? (await everyGame()).filter((g) => g.status === "yayinda" && gf.has(g.id)) : []; return <div className="wrap py-8"><PageHead title="Favorilerim" />{games.length > 0 && <section className="mb-10"><h2 className="mb-4 text-2xl">Oyunlar ve kavram etkinlikleri</h2><GameGrid items={games} favs={gf} signedIn /></section>}{games.length > 0 && items.length > 0 && <h2 className="mb-4 text-2xl">İçerikler</h2>}{items.length ? <Grid items={items} favs={favs} signedIn /> : games.length ? null : <Empty minik="goster" title="Henüz favoriniz yok" desc="Beğendiğiniz içeriklerdeki kalbe dokunun, sonra buradan kolayca bulun."><Link href="/etkinlikler" className="btn btn-1">Etkinliklere göz at</Link></Empty>}</div>; }
