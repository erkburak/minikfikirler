/* eslint-disable @next/next/no-img-element */
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import EKRAN from "@/games/ekran.json";
import { cx } from "@/lib/utils";
import { ArtSvg } from "./art-svg";

/** Oyunun içinden gerçek ekran görüntüsü (public/oyun-ekran/<ad>.webp). Görüntüsü olmayan oyunda kapak çizimi gösterilir. */
const VAR = new Set(EKRAN as string[]);
export const OyunEkrani = ({ g, className, hemen }: { g: { slug: string; name: string; art: string; color: string }; className?: string; hemen?: boolean }) => (
  <span className={cx("grid aspect-[16/10] w-full place-items-center overflow-hidden [grid-template:100%/100%]", className)} style={{ background: g.color }}>
    {VAR.has(g.slug) ? <img src={`/oyun-ekran/${g.slug}.webp`} width={960} height={600} alt={`${g.name} oyunundan ekran görüntüsü`} loading={hemen ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" /> : <ArtSvg art={g.art} label={g.name} className="h-[70%] w-[70%]" />}
  </span>
);
/** Premium olmayan üyeye oyunun nasıl göründüğünü gösterir; telefonda görüntü üstte, geniş ekranda (yan) metnin yanında durur. */
export const KilitliOyun = ({ g, title, children, yan }: { g: { slug: string; name: string; art: string; color: string }; title: string; children: ReactNode; yan?: boolean }) => (
  <div className={cx("grid overflow-hidden rounded-3xl", yan && "lg:grid-cols-[3fr_2fr]")} style={{ background: g.color }}>
    <OyunEkrani g={g} hemen />
    <div className="grid content-center justify-items-center p-6 text-center sm:p-8"><span className="grid h-12 w-12 place-items-center rounded-full bg-white/80" aria-hidden><Lock size={22} /></span><p className="mt-3 text-2xl font-extrabold">{title}</p>{children}</div>
  </div>
);
