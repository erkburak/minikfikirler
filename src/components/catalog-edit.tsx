import Link from "next/link";
import type { ComponentProps } from "react";
import { CatalogForm } from "@/components/games-admin";
import { PageHead } from "@/components/ui";
import type { GameMeta } from "@/server/actions/games";
import { fmtDate } from "@/lib/utils";
import type { GameCategory, GameRow } from "@/server/games";
type F = ComponentProps<typeof CatalogForm>;
export function CatalogEdit({ g, cats, custom, admin, lab }: { g: GameRow; cats: GameCategory[]; custom: F["custom"]; admin: boolean; lab?: F["lab"] }) {
  const k = g.guide;
  const init: GameMeta = { name: g.name, summary: g.summary, instruction: g.instruction, category_id: g.category_id, age_groups: g.age_groups, skill_area: g.skill_area as GameMeta["skill_area"], duration_min: g.duration_min, difficulty: (g.engine === "ozel" && g.difficulty === "ayarlanir" ? "orta" : g.difficulty) as GameMeta["difficulty"], is_premium: g.is_premium, status: g.status as GameMeta["status"], art: g.art, color: g.color, tags: g.tags, sort: g.sort, prepared_by: g.prepared_by, license_note: g.license_note, guide: { amac: k.amac ?? "", materyal: k.materyal ?? [], hazirlik: k.hazirlik ?? "", adimlar: k.adimlar ?? [], sorular: k.sorular ?? [], gozlem: k.gozlem ?? [], kolay: k.kolay ?? "", zor: k.zor ?? "", fiziksel: k.fiziksel ?? "", gunluk: k.gunluk ?? "", ...(k.yaslar ? { yaslar: k.yaslar as GameMeta["guide"]["yaslar"] } : {}) } };
  return <><PageHead title={g.name} desc={`Sürüm ${g.revision}, son değişiklik ${fmtDate(g.updated_at)}. ${g.engine === "hazir" ? "Hazır" : "Panelde hazırlandı"}.`}><Link href={`/yonetim/maarif/eslestir/oyun/${g.slug}`} className="btn btn-2">Maarif eşleştirmesi</Link></PageHead><CatalogForm id={g.id} slug={g.slug} init={init} cats={cats.map((c) => [c.id, c.name])} custom={custom} admin={admin} lab={lab} /></>;
}
