import Link from "./link";
import { Clock, Lock } from "lucide-react";
import type { Card } from "@/server/contents";
import { coverUrl } from "@/server/contents";
import { cizimUrl } from "@/games/varlik";
import { kapakCizimi, kapakSrc, kapakSrcSet } from "@/lib/kapak";
import { boyamaBul, boyamaKarti } from "@/content/boyama";
import { kitBul, kitResmi } from "@/content/minik-atolye";
import { MASAL_TURU, masalKapagi } from "@/content/masal";
import { MATERIAL_TYPES, PRINTABLE } from "@/content/types";
import { AGES, contentHref } from "@/lib/utils";
import { paketKapagi } from "@/scene/tema-seti";
import { ArtSvg } from "./art-svg";
import { Badge } from "./ui";
import { CardActions, CoverImage } from "./content-client";

export function Cover({ c, big }: { c: Card; big?: boolean }) {
  // Kapağı henüz çizilmemiş etkinlikte konusuna uygun bir çizim gösterilir; aynı çizim, resim indirilemezse de yedektir.
  const art = kapakCizimi(c), yedek = cizimUrl(art), paket = c.material_type === "tema-paketi" ? paketKapagi(c.slug) : null, kit = kitBul(c), boya = boyamaBul(c);
  return (
    <div className="relative grid aspect-[4/3] place-items-center overflow-hidden [grid-template:100%/100%]" style={{ background: c.cover.color ?? "#FDE9C9" }}>
      {c.cover_path ? <CoverImage src={kapakSrc(c.cover_path)} srcSet={kapakSrcSet(c.cover_path)} sizes={big ? "(min-width: 1024px) 46vw, 94vw" : "(min-width: 1280px) 300px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"} ikinci={coverUrl(c.cover_path)} yedek={yedek} alt={c.title} fill hemen={big} />
        : kit ? <CoverImage src={kitResmi(kit, big ? "" : "-k")} yedek={yedek} alt={kit.alt} fill hemen={big} />
        : boya ? <CoverImage src={boyamaKarti(boya.kod)} yedek={yedek} alt={`${c.title}: çizgili sayfa ve boyanmış örneği`} fill hemen={big} />
        : c.material_type === MASAL_TURU && "masal" in c.cover ? <CoverImage src={masalKapagi(c.slug, big ? "" : "-k")} yedek={yedek} alt={`${c.title} masalının kapağı`} fill hemen={big} />
        : paket ? <CoverImage src={paket} yedek={yedek} alt={c.title} fill hemen={big} />
        : PRINTABLE.includes(c.material_type) ? <CoverImage src={`/api/onizleme/${c.id}`} yedek={yedek} alt={`${c.title} sayfa ön izlemesi`} color={c.cover.color} />
          : <ArtSvg art={art} className={big ? "h-[62%]" : "h-[66%]"} label={c.title} />}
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
