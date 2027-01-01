import type { ReactNode } from "react";
import { cizimUrl, RENKLER } from "@/games/varlik";
import { cx } from "@/lib/utils";
import { artPaths, type ArtMode } from "@/scene/art";
import Link from "./link";

/** Yayındaki resimli çizim; yoksa sunucu elle çizilmiş hâlini döndürür. `vektor`: baskıdaki çizimin aynısı gösterilmesi gereken yerler (tasarımcı). */
export function ArtSvg({ art, mode = "renkli", tint, className, label, style, vektor, hemen }: { art: string; mode?: ArtMode; tint?: string; className?: string; label?: string; style?: React.CSSProperties; vektor?: boolean; /** Oyun ekranında: önceden indirilen resim beklemeden çizilir */ hemen?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (!vektor && ((mode === "renkli" && (!tint || RENKLER.has(tint))) || (mode === "golge" && !tint))) return <img src={cizimUrl(art, { golge: mode === "golge", renk: tint })} alt={label ?? ""} loading={hemen ? "eager" : "lazy"} decoding={hemen ? "sync" : "async"} draggable={false} className={cx("object-contain", className)} style={style} />;
  return (
    <svg viewBox="-3 -3 106 106" className={className} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {artPaths(art, mode, tint).map((p, i) => <path key={i} d={p.d} fill={p.f ?? "none"} stroke={p.s} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
/** Premium olmayan üyeye neyin kapalı olduğunu ve neyle devam edebileceğini söyler. */
export const PremiumKutu = ({ art, title, desc, signedIn, children }: { art: string; title: string; desc: string; signedIn: boolean; children?: ReactNode }) => <div className="grid place-items-center rounded-3xl bg-gunes-l p-8 text-center"><div className="max-w-lg"><ArtSvg art={art} className="mx-auto h-28 w-28" /><p className="mt-3 text-2xl font-extrabold">{title}</p><p className="mt-1.5">{desc}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Link href={signedIn ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1">Premium&apos;u incele</Link>{children}</div></div></div>;
