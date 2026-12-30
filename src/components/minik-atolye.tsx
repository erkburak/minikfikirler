/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Clock, FileStack, Lock, Pencil } from "lucide-react";
import { kitAdimi, kitBul, kitResmi, yaslaraAyir, type Kit } from "@/content/minik-atolye";
import type { ContentBody } from "@/content/types";
import { gameHref } from "@/games/href";
import { AGES, contentHref, cx, fmtDate, siteUrl, today } from "@/lib/utils";
import { createDesign } from "@/server/actions/work";
import type { Viewer } from "@/server/auth";
import { atolyeSetleri, type Card, type Content, type Theme } from "@/server/contents";
import { getGame } from "@/server/games";
import type { Approved } from "@/server/maarif";
import { AiAdapt } from "./ai-tools";
import { AddToPlan, FavButton } from "./content-client";
import { MaarifCard } from "./maarif";
import { Minik } from "./minik";
import { KopyaButonu, SurumSecici } from "./minik-atolye-client";
import { Badge, Crumbs, JsonLd } from "./ui";
import { CreateButton } from "./work";

const yasYaz = (a: string[]) => (a.length === 3 ? "36–72 ay" : a.map((x) => AGES[x] ?? x).join(", "));
/** Bitmiş ürünün büyük resmiyle tanıtılan set kartı */
export function KitKarti({ c, H = "h3", buyuk }: { c: Card; H?: "h2" | "h3"; buyuk?: boolean }) {
  const k = kitBul(c); if (!k) return null;
  return <Link href={contentHref(c)} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-paper transition hover:shadow-lift">
    <span className="relative block overflow-hidden"><img src={kitResmi(k, "-k")} srcSet={`${kitResmi(k, "-k")} 640w, ${kitResmi(k)} 1200w`} sizes={buyuk ? "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw" : "(min-width: 1024px) 23vw, 46vw"} alt={k.alt} width={640} height={480} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" /><span className="absolute top-2.5 left-2.5">{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}</span></span>
    <span className={cx("flex flex-1 flex-col", buyuk ? "p-4 sm:p-5" : "p-3 sm:p-4")}><H className={cx("leading-snug group-hover:text-nar-d", buyuk ? "text-xl" : "text-base sm:text-lg")}>{c.title}</H>{buyuk && <span className="mt-1 text-soft">{c.summary}</span>}<span className="mt-auto flex flex-wrap gap-x-3 pt-2.5 text-xs font-bold text-soft sm:text-sm"><span>{yasYaz(c.age_groups)}</span>{c.duration_min && <span className="flex items-center gap-1"><Clock size={14} />{c.duration_min} dk</span>}</span></span></Link>;
}
/** Ana sayfa, panel ve Keşfet'te gösterilen tanıtım. Yayında set yoksa hiç görünmez. */
export async function AtolyeSeridi({ ay, adet = 4, className, baslik = "Minik Atölye: kes, yapıştır, sergile" }: { ay: number; adet?: number; className?: string; baslik?: string }) {
  const l = await atolyeSetleri(ay); if (!l.length) return null;
  return <section className={className}><div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div className="flex items-end gap-4"><Minik d="makas" className="h-20 sm:h-28" /><div><h2 className="text-2xl sm:text-3xl">{baslik}</h2><p className="mt-1 max-w-xl text-soft">Kalıbı hazır, adımları resimli sanat etkinlikleri. Her sette çocuğun kendi tasarımı için boş kalıp da var.</p></div></div><Link href="/minik-atolye" className="font-extrabold text-nar hover:underline">{l.length > adet ? `${l.length} setin tümünü görün` : "Minik Atölye'yi açın"}</Link></div>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{l.slice(0, adet).map((c) => <KitKarti key={c.id} c={c} />)}</div></section>;
}
/** Etkinlikler sayfasında setler zaten listede; yalnızca toplu sayfalarına götüren ince bant. */
export async function AtolyeBandi({ className }: { className?: string }) {
  const l = await atolyeSetleri(); if (!l.length) return null;
  return <Link href="/minik-atolye" className={cx("flex items-center gap-4 rounded-3xl bg-gunes-l px-5 pt-3 sm:px-7", className)}><Minik d="makas" className="h-20 shrink-0 self-end sm:h-24" /><span className="min-w-0 pb-3"><span className="block text-xl font-extrabold">Minik Atölye: kes, yapıştır, sergile</span><span className="block text-soft">Kalıbı hazır, adımları resimli {l.length} sanat etkinliği seti bir arada.</span></span></Link>;
}
const Kutu = ({ t, a, x, className, children }: { t: string; a?: string[]; x?: string; className?: string; children?: React.ReactNode }) => (!a?.length && !x ? null : <section className={cx("rounded-3xl p-5 sm:p-6", className ?? "border border-line bg-card")}><h2 className="text-xl">{t}</h2>{a && <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-nar">{a.map((y) => <li key={y}>{y}</li>)}</ul>}{x && <p className="mt-1.5">{x}</p>}{children}</section>);

export async function KitSayfasi({ c, kit, b, v, fav, maarif, theme }: { c: Content; kit: Kit; b?: ContentBody; v: Viewer | null; fav: boolean; maarif: Approved | null; theme?: Theme }) {
  const [oyun, hepsi] = await Promise.all([getGame(kit.oyun[0]), atolyeSetleri(+today().slice(5, 7))]), diger = hepsi.filter((x) => x.id !== c.id).slice(0, 4), yaslar = yaslaraAyir(b?.uyarlama);
  return <div className="wrap py-8">
    <Crumbs items={[["Ana sayfa", "/"], ["Minik Atölye", "/minik-atolye"], [c.title]]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "LearningResource", name: c.title, description: c.summary, image: siteUrl() + kitResmi(kit), inLanguage: "tr", url: siteUrl() + contentHref(c), learningResourceType: "Sanat etkinliği", isAccessibleForFree: !c.is_premium, typicalAgeRange: c.age_groups.length === 3 ? "3-6" : "4-6", ...(c.duration_min ? { timeRequired: `PT${c.duration_min}M` } : {}), dateModified: c.updated_at }} />
    {c.status !== "yayinda" && <p className="card mb-4 bg-gunes-l p-3 font-bold">Bu set yayında değil; yalnızca yönetim ekibi görüyor. {v?.profile.role === "admin" && <Link href="/yonetim/atolye" className="text-nar underline">İncele ve yayına al</Link>}</p>}
    <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
      <figure><img src={kitResmi(kit)} srcSet={`${kitResmi(kit, "-k")} 640w, ${kitResmi(kit)} 1200w`} sizes="(min-width: 1024px) 50vw, 94vw" alt={kit.alt} width={1200} height={900} fetchPriority="high" className="w-full rounded-3xl shadow-lift" /><figcaption className="mt-2 text-sm text-soft">Bu setin kalıplarıyla bilgisayarda hazırlanmış örnek görseldir. Çocuklarınızınki farklı görünecek; güzel olan da bu.</figcaption></figure>
      <div><div className="flex flex-wrap gap-1.5"><Badge tone="nar">Kalıplı sanat etkinliği</Badge>{c.skill_area && <Badge tone="deniz">{c.skill_area}</Badge>}{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}</div>
        <h1 className="mt-3 text-3xl sm:text-4xl">{c.title}</h1><p className="mt-2 text-lg">{c.summary}</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-bold"><span>{yasYaz(c.age_groups)}</span>{c.duration_min && <span className="flex items-center gap-1.5"><Clock size={18} />Yaklaşık {c.duration_min} dakika</span>}<span className="flex items-center gap-1.5"><FileStack size={18} />{kit.sayfa} kalıp sayfası, 3 sürüm</span>{theme && <Link href={`/temalar/${theme.slug}`} className="text-nar hover:underline">{theme.name} teması</Link>}</p>
        <div className="mt-5 flex flex-wrap gap-2"><a href="#kaliplar" className="btn btn-1">Kalıpları gör</a><AddToPlan id={c.id} title={c.title} signedIn={!!v} label="Planıma ekle" /><FavButton id={c.id} fav={fav} signedIn={!!v} label /></div></div></div>
    <section className="mt-12"><div className="flex items-end gap-3"><Minik d="makas" className="h-16 sm:h-20" /><h2 className="pb-1 text-2xl sm:text-3xl">Nasıl yapılır?</h2></div>
      <ol className="mt-4 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{kit.adim.map((t, i) => <li key={t} className="overflow-hidden rounded-3xl border border-line bg-card"><img src={i === 3 ? kitResmi(kit, "-k") : kitAdimi(kit, i + 1)} alt="" loading="lazy" width={640} height={480} className="aspect-[4/3] w-full object-cover" /><p className="flex gap-2.5 p-3 leading-snug font-bold sm:p-4"><span className="text-nar">{i + 1}.</span>{t}</p></li>)}</ol></section>
    <section id="kaliplar" className="mt-12 scroll-mt-20"><h2 className="text-2xl sm:text-3xl">Sınıfınıza uygun kalıbı seçin</h2><p className="mt-1.5 mb-5 max-w-3xl text-soft">Aynı sınıfta üç sürümü birlikte kullanabilirsiniz: isteyen çocuk boş kalıpla kendi fikrini yapsın.</p><SurumSecici id={c.id} slug={c.slug} sayfa={kit.sayfa} ad={c.title} acik={!!b} girisli={!!v} />
      {b && <div className="mt-4 flex flex-wrap gap-2">{v && <CreateButton action={createDesign.bind(null, { kind: "calisma-kagidi", contentId: c.id })} base="/panel/tasarla" className="btn btn-2"><Pencil size={18} />Renkli kalıbı stüdyoda düzenle</CreateButton>}</div>}</section>
    {b ? <div className="mt-12 grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className="space-y-5"><section className="rounded-3xl border border-line bg-card p-5 sm:p-7"><h2 className="text-2xl">Sınıfta uygulama</h2><ol className="mt-4 space-y-3.5">{b.adimlar?.map((x, i) => <li key={x} className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-nar-l font-extrabold text-nar-d">{i + 1}</span><span className="pt-1">{x}</span></li>)}</ol></section>
        {yaslar.length > 0 && <section className="rounded-3xl bg-yaprak-l p-5 sm:p-7"><h2 className="text-2xl">Yaşa göre nasıl değişir?</h2><dl className="mt-3 space-y-3">{yaslar.map((y) => <div key={y.metin} className="rounded-2xl bg-card p-4">{y.yas && <dt className="text-lg font-extrabold text-yaprak">{y.yas}</dt>}<dd>{y.metin}</dd></div>)}</dl></section>}
        <Kutu t="Birlikte konuşalım" a={b.sorular} className="bg-deniz-l" /><Kutu t="Öğretmen rehberi" x={b.rehber} /><Kutu t="Neye bakabilirim?" a={b.gozlem} /><Kutu t="Hedefler" a={b.hedef} /><Kutu t="Bitince soralım" a={b.degerlendirme} />{v && <AiAdapt contentId={c.id} />}</div>
      <div className="space-y-5"><Kutu t="Malzemeler" a={b.materyal} className="bg-gunes-l" /><Kutu t="Hazırlık" x={b.hazirlik} /><Kutu t="Güvenlik" a={b.guvenlik} className="border-2 border-gunes bg-card" />{(b.grup || b.ortam) && <Kutu t="Çalışma düzeni" x={[b.grup, b.ortam].filter(Boolean).join(", ")} />}<Kutu t="Nasıl sergileyelim?" x={b.sergi} /><Kutu t="Hareketle destekleyin" x={b.fiziksel} />
        {b.aile && <Kutu t="Veliye kısa mesaj" x={b.aile} className="bg-lila-l"><KopyaButonu metin={b.aile} /></Kutu>}
        {oyun?.status === "yayinda" && <Link href={gameHref(oyun)} className="group flex items-center gap-4 rounded-3xl border border-line bg-card p-5 hover:shadow-lift"><Minik d="goster" className="h-20" /><span><span className="block text-sm font-bold text-soft">Aynı konuyu tahtada sürdürün</span><span className="text-xl font-extrabold group-hover:text-nar">{oyun.name}</span></span></Link>}</div></div>
      : <div className="mt-12 flex flex-col items-center gap-4 rounded-3xl bg-gunes-l p-7 text-center sm:flex-row sm:text-left"><Minik d="anlat" className="h-36" /><div><h2 className="text-2xl">Bu set Premium üyelere açık</h2><p className="mt-1.5 max-w-2xl">Üç sürüm kalıp, malzeme listesi, yaşa göre uygulama, sohbet soruları, sergileme önerisi ve veli mesajı Premium üyelikle açılır.</p><Link href={v ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1 mt-4">Premium&apos;u incele</Link></div></div>}
    <MaarifCard a={maarif} ages={c.age_groups} signedIn={!!v} empty />
    <p className="mt-6 border-t border-line pt-5 text-sm text-soft">{c.reviewed_by ? `İnceleyen: ${c.reviewed_by}${c.reviewed_at ? `, ${fmtDate(c.reviewed_at)}` : ""}.` : "Etkinlik metni henüz uzman incelemesinden geçmedi."} Hazırlayan: {c.prepared_by || "belirtilmedi"}. Güncelleme: {fmtDate(c.updated_at)}. {c.license_note}</p>
    {diger.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">Atölyeden başka setler</h2><div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{diger.map((x) => <KitKarti key={x.id} c={x} />)}</div></section>}
  </div>;
}
