import Link from "./link";
import { Download, Lock } from "lucide-react";
import { TEMA_SAYFALARI, hazirOnizleme, kapakResmi, temaSahnesi, type TemaSayfa } from "@/scene/tema-seti";
import { SceneView } from "@/scene/SceneView";
import { cx } from "@/lib/utils";
import type { Theme } from "@/server/contents";
import { DuzenleButonu } from "./tema-client";
import { ArtSvg } from "./art-svg";
import { Badge } from "./ui";

/** Temanın resimli kapağı; yönetimden eklenen temada çizimi ve rengi gösterilir. */
export function TemaKapagi({ t, buyuk, className }: { t: Theme; buyuk?: boolean; className?: string }) {
  const u = kapakResmi(t, buyuk ? "" : "-k");
  // eslint-disable-next-line @next/next/no-img-element
  return u ? <img src={u} alt="" width={buyuk ? 1280 : 640} height={buyuk ? 800 : 400} loading={buyuk ? "eager" : "lazy"} fetchPriority={buyuk ? "high" : undefined} decoding="async" className={cx("aspect-[8/5] w-full object-cover", className)} /> : <span className={cx("grid aspect-[8/5] w-full place-items-center", className)} style={{ background: t.color }}><ArtSvg art={t.art} className="h-3/5 w-3/5" /></span>;
}
export function TemaKarti({ t, sayi, baslik: H = "h3" }: { t: Theme; sayi?: { icerik: number; resimli: number }; baslik?: "h2" | "h3" }) {
  return <Link href={`/temalar/${t.slug}`} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-paper transition hover:shadow-lift">
    <span className="block overflow-hidden"><TemaKapagi t={t} className="transition duration-300 group-hover:scale-[1.03]" /></span>
    <span className="flex flex-1 flex-col p-4 sm:p-5"><H className="text-xl group-hover:text-nar-d">{t.name}</H><span className="mt-1 text-sm text-soft">{t.summary}</span>
      <span className="mt-auto pt-3 text-sm font-extrabold">{TEMA_SAYFALARI.length} hazır sayfa{sayi?.icerik ? `, ${sayi.icerik} içerik` : ""}</span></span></Link>;
}
/** Tek hazır sayfa: önizleme, indirme ve düzenleme. Kilitli sayfa da görünür; ne alınacağı baştan bellidir. */
export function SayfaKarti({ t, p, signedIn, premium }: { t: Theme; p: TemaSayfa; signedIn: boolean; premium: boolean }) {
  const acik = premium || !!p.acik, yatay = ["pano", "flama", "belge", "tombala"].includes(p.k), pdf = `/api/tema/${t.slug}/pdf?sayfa=${p.k}`, href = !acik ? "/fiyatlandirma" : signedIn ? pdf : `/giris?sonraki=${encodeURIComponent(`/temalar/${t.slug}#hazir-sayfalar`)}`;
  // eslint-disable-next-line @next/next/no-img-element
  const resim = hazirOnizleme(t) ? <img src={`/temalar/sayfalar/${t.slug}-${p.k}.webp`} alt={`${t.name} teması: ${p.ad.toLocaleLowerCase("tr")}`} loading="lazy" decoding="async" className="min-h-0 max-h-full max-w-full rounded-md shadow-lift" /> : <SceneView scene={temaSahnesi(t, p)} className={cx("max-h-full max-w-full rounded-md shadow-lift", yatay ? "w-full" : "h-full")} />;
  return <article className={cx("group flex flex-col rounded-3xl border border-line bg-card p-3 shadow-paper", yatay && "col-span-2")}>
    <a href={href} target={acik && signedIn ? "_blank" : undefined} rel={acik && signedIn ? "noopener" : undefined} tabIndex={-1} aria-hidden className={cx("flex items-center justify-center overflow-hidden rounded-2xl p-3 sm:h-72", yatay ? "h-52" : "h-56")} style={{ background: t.color }}>{resim}</a>
    <div className="flex flex-1 flex-col px-1.5 pb-0.5 pt-3"><h4 className="font-extrabold">{p.ad}</h4><p className="text-sm text-soft">{p.ne}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-2.5">{acik ? <a href={href} className="btn btn-2 btn-s !px-2.5" aria-label={`${p.ad}: ${signedIn ? "PDF indir" : "giriş yapıp indir"}`}><Download size={16} aria-hidden />İndir</a> : <Link href="/fiyatlandirma" className="btn btn-2 btn-s" aria-label={`${p.ad}: Premium ile aç`}><Lock size={15} aria-hidden />Premium</Link>}{premium ? <DuzenleButonu slug={t.slug} sayfa={p.k} ad={p.ad} /> : p.acik && <Badge tone="yaprak">Ücretsiz</Badge>}</div></div></article>;
}
