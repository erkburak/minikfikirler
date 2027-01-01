import Link from "./link";
import { CategoryForm, DeleteCategory } from "@/components/games-admin";
import { ArtSvg } from "@/components/art-svg";
import { PageHead } from "@/components/ui";
import { requireStaff } from "@/server/auth";
import { LAB_BASE } from "@/games/href";
import { allGames, getGameCats, type GameModule } from "@/server/games";
export async function CatalogCats({ mod }: { mod: GameModule }) { const lab = mod === "laboratuvar"; await requireStaff(); const [cats, games] = await Promise.all([getGameCats(mod), allGames(mod)]); return <><PageHead title={lab ? "Laboratuvar kategorileri" : "Oyun kategorileri"} desc="İçinde yayında kayıt olmayan kategori öğretmenlere gösterilmez."><Link href={lab ? "/yonetim/laboratuvar" : "/yonetim/oyunlar"} className="btn btn-2">{lab ? "Etkinlikler" : "Oyunlar"}</Link><CategoryForm mod={mod} /></PageHead><ul className="card divide-y divide-line">{cats.map((c) => <li key={c.id} className="flex items-center gap-3 px-4 py-2"><span className="rounded-lg p-1.5" style={{ background: c.color }}><ArtSvg art={c.art} className="h-9 w-9" /></span><span className="flex-1 font-extrabold">{c.name}<span className="block text-sm font-normal text-soft">{games.filter((g) => g.category_id === c.id).length} {lab ? "etkinlik" : "oyun"}, {lab ? LAB_BASE : "/akilli-tahta"}/{c.slug}</span></span><CategoryForm c={c} mod={mod} /><DeleteCategory id={c.id} name={c.name} /></li>)}</ul></>; }
