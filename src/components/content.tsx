import Link from "next/link";
import { Clock, Lock } from "lucide-react";
import type { Card } from "@/server/contents";
import { coverUrl } from "@/server/contents";
import { MATERIAL_TYPES, PRINTABLE } from "@/content/types";
import { AGES, contentHref } from "@/lib/utils";
import { ArtSvg, Badge } from "./ui";
import { CardActions, CoverImage } from "./content-client";

export function Cover({ c, big }: { c: Card; big?: boolean }) {
  // Çizimi olmayan stüdyo etkinliğinde yer tutucu resim yerine başlıkla sade bir kapak gösterilir.
  if (c.origin === "studyo" && !c.cover_path) return <div className="flex aspect-[4/3] flex-col justify-end p-5" style={{ background: c.cover.color ?? "#E3F1E3" }} aria-hidden><span className="text-sm font-bold">{c.skill_area}</span><span className={big ? "text-4xl font-extrabold leading-tight" : "line-clamp-4 text-2xl font-extrabold leading-tight"}>{c.title}</span></div>;
  const sheet = PRINTABLE.includes(c.material_type);
  return (
    <div className="relative grid aspect-[4/3] place-items-center overflow-hidden" style={{ background: c.cover.color ?? "#FDE9C9" }}>
      {c.origin !== "studyo" && <ArtSvg art={c.cover.art ?? "kitap"} className={big ? "h-[62%]" : "h-[66%]"} label={c.title} />}
      {c.cover_path ? <CoverImage src={coverUrl(c.cover_path)} alt={c.title} fill /> : sheet && <CoverImage src={`/api/onizleme/${c.id}`} alt={`${c.title} sayfa ön izlemesi`} color={c.cover.color} />}
    </div>
  );
}
export function ContentCard({ c, fav, signedIn }: { c: Card; fav: boolean; signedIn: boolean }) {
  return (
    <article className="card group flex flex-col overflow-hidden transition hover:shadow-lift">
      <Link href={contentHref(c)} className="relative block" tabIndex={-1} aria-hidden><Cover c={c} />
        <span className="absolute left-2.5 top-2.5 flex gap-1">{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}{c.is_demo && <Badge>Örnek</Badge>}</span></Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-extrabold text-nar">{MATERIAL_TYPES[c.material_type] ?? c.material_type}{c.skill_area && <span className="text-soft"> · {c.skill_area}</span>}</p>
        <h3 className="mt-1 text-lg leading-snug"><Link href={contentHref(c)} className="hover:text-nar">{c.title}</Link></h3>
        <p className="mt-1 line-clamp-2 text-sm text-soft">{c.summary}</p>
        <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs font-bold text-soft"><span>{c.age_groups.length === 3 ? "36–72 ay" : c.age_groups.map((a) => AGES[a] ?? a).join(", ")}</span>{c.duration_min && <span className="flex items-center gap-1"><Clock size={13} />{c.duration_min} dk</span>}</p>
        <CardActions id={c.id} href={contentHref(c)} title={c.title} fav={fav} signedIn={signedIn} hasPdf={c.has_pdf} />
      </div>
    </article>
  );
}
export const Grid = ({ items, favs, signedIn }: { items: Card[]; favs: Set<string>; signedIn: boolean }) => <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((c) => <ContentCard key={c.id} c={c} fav={favs.has(c.id)} signedIn={signedIn} />)}</div>;
