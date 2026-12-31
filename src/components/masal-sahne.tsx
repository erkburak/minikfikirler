/* eslint-disable @next/next/no-img-element */
import { SAHNE_BOY, SAHNE_EN, type Kisi } from "@/content/masal";
import { cizimUrl } from "@/games/varlik";
import { cx } from "@/lib/utils";

const yuzde = (n: number, d: number) => `${Math.round((n / d) * 10000) / 100}%`;
/** Masal sayfasının resmi: zemin ve üstüne yerleşen çizimler. Ölçü kutunun enine göre değişir. */
export function MasalSahnesi({ zemin, resim, canli, gecikme = 0, alt = "", className }: { zemin: string; resim: Kisi[]; /** Hafif kıpırtı */ canli?: boolean; /** Çizimler belirmeden önceki bekleyiş (sn) */ gecikme?: number; alt?: string; className?: string }) {
  return <div role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={cx("relative aspect-video overflow-hidden", className)}><img src={cizimUrl(zemin)} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
    {resim.map((k, i) => <span key={i} className="absolute block -translate-x-1/2 -translate-y-full" style={{ left: yuzde(k.x, SAHNE_EN), top: yuzde(k.y, SAHNE_BOY), height: yuzde(k.b, SAHNE_BOY) }}><span className="block h-full" style={canli ? { animation: `belir .5s ${gecikme + 0.12 * i}s both` } : undefined}><span className={cx("block h-full", canli && "surekli")} style={canli ? { animation: `salin ${4.2 + (i % 3) * 0.7}s ${i * 0.5}s ease-in-out infinite`, transformOrigin: "50% 100%" } : undefined}><img src={cizimUrl(k.a)} alt="" draggable={false} className="block h-full w-auto max-w-none select-none" style={k.t || k.d ? { transform: [k.d && `rotate(${k.d}deg)`, k.t && "scaleX(-1)"].filter(Boolean).join(" ") } : undefined} /></span></span></span>)}</div>;
}
export const sahneResimleri = (s: { zemin: string; resim: Kisi[] }) => [s.zemin, ...s.resim.map((k) => k.a)].map((a) => cizimUrl(a));
