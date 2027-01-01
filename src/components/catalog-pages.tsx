import Link from "./link";
import { MapBadge } from "@/components/maarif-admin";
import { NewCatalogGame } from "@/components/games-admin";
import { ArtSvg } from "@/components/art-svg";
import { Badge, Empty, PageHead } from "@/components/ui";
import { fold } from "@/lib/utils";
import { requireStaff } from "@/server/auth";
import { gameAdmin } from "@/games/href";
import { allGames, getGameCats, type GameModule } from "@/server/games";
import { activeVersion } from "@/server/maarif";
import { db, must } from "@/server/supabase";
const ST: Record<string, string> = { taslak: "Taslak", yayinda: "Yayında", arsivlendi: "Arşivlendi" };
export type AdminSP = Promise<{ q?: string; durum?: string; kategori?: string }>;
/** Akıllı tahta ve laboratuvar aynı listeyi kullanır. */
export async function CatalogList({ mod, searchParams }: { mod: GameModule; searchParams: AdminSP }) {
  const lab = mod === "laboratuvar", base = lab ? "/yonetim/laboratuvar" : "/yonetim/oyunlar", ad = lab ? "etkinlik" : "oyun";
  await requireStaff(); const p = await searchParams, [games, cats, ver] = await Promise.all([allGames(mod), getGameCats(mod), activeVersion()]), sets = ver ? (must(await (await db()).from("content_curriculum_sets").select("game_slug,status").eq("curriculum_version_id", ver.id).not("game_slug", "is", null)) as { game_slug: string; status: string }[]) : [], w = fold(p.q ?? "").trim();
  const rows = games.filter((g) => (!p.durum || g.status === p.durum) && (!p.kategori || g.category_id === p.kategori) && (!w || fold(g.name).includes(w)));
  return <><PageHead title={lab ? "Kavram ve Dikkat Laboratuvarı" : "Akıllı tahta oyunları"} desc={lab ? "Etkinlikleri yaşa göre hazırlayın, erişimini ve yayın durumunu yönetin." : "Oyunları, erişimini ve yayın durumunu yönetin."}><Link href={`${base}/kategoriler`} className="btn btn-2">Kategoriler</Link><NewCatalogGame mod={mod} cats={cats.map((c) => [c.id, c.name])} /></PageHead>
    <form className="mb-4 flex flex-wrap gap-2"><input name="q" defaultValue={p.q} className="input max-w-xs" placeholder={lab ? "Etkinlik adı" : "Oyun adı"} aria-label={lab ? "Etkinlik ara" : "Oyun ara"} /><select name="kategori" aria-label="Kategori" defaultValue={p.kategori ?? ""} className="input max-w-56"><option value="">Tüm kategoriler</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><select name="durum" aria-label="Durum" defaultValue={p.durum ?? ""} className="input max-w-44"><option value="">Tüm durumlar</option>{Object.entries(ST).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><button className="btn btn-2">Süz</button></form>
    {rows.length ? <ul className="card divide-y divide-line">{rows.map((g) => <li key={g.id} className="flex flex-wrap items-center gap-3 px-4 py-2"><span className="rounded-lg p-1.5" style={{ background: g.color }}><ArtSvg art={g.art} className="h-9 w-9" /></span><Link href={gameAdmin(g)} className="min-w-48 flex-1 font-extrabold hover:text-nar">{g.name}<span className="block text-sm font-normal text-soft">{cats.find((c) => c.id === g.category_id)?.name}, sürüm {g.revision}</span></Link><Badge tone={g.status === "yayinda" ? "yaprak" : "gunes"}>{ST[g.status]}</Badge>{g.is_premium && <Badge tone="lila">Premium</Badge>}<Link href={`/yonetim/maarif/eslestir/oyun/${g.slug}`} aria-label={`${g.name}: eşleştirmeyi aç`}><MapBadge s={sets.find((s) => s.game_slug === g.slug)?.status ?? "yok"} /></Link></li>)}</ul> : <Empty minik="buyutec" title={`Bu ölçütlere uyan ${ad} yok`} desc={`Filtreleri kaldırın veya yeni ${ad} ekleyin.`} />}</>;
}
