/* eslint-disable @next/next/no-img-element */
import Link from "./link";
import { Clock, Lock } from "lucide-react";
import { BOYAMA_LISTELERI, boyamaBul, boyamaKarti, boyamaSayfasi, type BoyamaKapak } from "@/content/boyama";
import type { ContentBody } from "@/content/types";
import { contentHref, cx, fmtDate, siteUrl } from "@/lib/utils";
import type { Viewer } from "@/server/auth";
import { boyamaEtiketi, boyamalar, cizimOku, type BoyamaOzet } from "@/server/boyama";
import type { Content, Theme } from "@/server/contents";
import type { Approved } from "@/server/maarif";
import { AiAdapt } from "./ai-tools";
import { BaskiSecici, KilitliDugme, KitabaEkle, KitapCubugu, TahtaDugmesi } from "./boyama-client";
import { AddToPlan, FavButton } from "./content-client";
import { MaarifCard } from "./maarif";
import { Minik } from "./minik";
import { KopyaButonu } from "./minik-atolye-client";
import { Badge, Crumbs, JsonLd } from "./ui";

/** acik: kullanıcı bu sayfayı açabiliyor mu? Açabildiği sayfayı boyama kitabına ekleyebilir. */
export function BoyamaKarti({ c, acik, H = "h3", hemen }: { c: BoyamaOzet; acik?: boolean; H?: "h2" | "h3"; hemen?: boolean }) {
  const k = boyamaBul(c); if (!k) return null; const e = boyamaEtiketi(c);
  return <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-paper transition hover:shadow-lift">
    <Link href={contentHref(c)} className="block flex-1"><span className="relative block overflow-hidden"><img src={boyamaKarti(k.kod)} alt={`${c.title}: çizgili sayfa ve boyanmış örneği`} width={640} height={480} loading={hemen ? "eager" : "lazy"} decoding="async" className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" /><span className="absolute top-2 left-2">{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}</span></span>
      <span className="block p-3 sm:p-4"><H className="text-base leading-snug group-hover:text-nar-d sm:text-lg">{c.title}</H><span className="mt-1 block text-xs font-bold text-soft sm:text-sm">{e.yas} · {e.tur}</span></span></Link>
    {acik && <div className="px-3 pb-3 sm:px-4 sm:pb-4"><KitabaEkle s={{ id: c.id, ad: c.title, kod: k.kod }} /></div>}</article>;
}
export const BoyamaIzgara = ({ l, premium, H }: { l: BoyamaOzet[]; premium: boolean; H?: "h2" | "h3" }) => <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">{l.map((c, i) => <BoyamaKarti key={c.id} c={c} acik={premium || !c.is_premium} H={H} hemen={i < 4} />)}</div>;
/** Hazır liste düğmeleri; boş liste gösterilmez. */
export const BoyamaListeleri = ({ dolu, etkin, yalin, className }: { dolu: Set<string>; etkin?: string; /** "Hepsi" düğmesi olmadan */ yalin?: boolean; className?: string }) => <nav aria-label="Boyama listeleri" className={cx("-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0", className)}>{[...(yalin ? [] : [{ slug: "", ad: "Hepsi" }]), ...BOYAMA_LISTELERI.filter((l) => dolu.has(l.slug))].map((l) => <Link key={l.slug} href={l.slug ? `/boyama/${l.slug}` : "/boyama"} aria-current={(etkin ?? "") === l.slug ? "page" : undefined} className={cx("shrink-0 rounded-xl border px-3.5 py-2 font-extrabold", (etkin ?? "") === l.slug ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar hover:text-nar")}>{l.ad}</Link>)}</nav>;
/** Seçkinin tekdüze olmaması için sayfaları yaş ve türe göre sırayla dağıtır. */
export function karisik(l: BoyamaOzet[], n: number): BoyamaOzet[] { const g = new Map<string, BoyamaOzet[]>(); for (const c of l) { const k = `${boyamaBul(c)?.tur}|${c.age_groups[0]}`; g.set(k, [...(g.get(k) ?? []), c]); } const kol = [...g.values()], out: BoyamaOzet[] = []; for (let i = 0; out.length < Math.min(n, l.length); i++) for (const x of kol) if (x[i] && out.length < n) out.push(x[i]); return out; }
/** Ana sayfa, panel ve Keşfet'teki tanıtım. Yayında sayfa yoksa hiç görünmez. */
export async function BoyamaSeridi({ className, yas, adet = 4 }: { className?: string; yas?: string; adet?: number }) {
  const hepsi = await boyamalar(), l = yas ? hepsi.filter((c) => c.age_groups.includes(yas)) : hepsi; if (!l.length) return null; const liste = yas ? BOYAMA_LISTELERI.find((x) => x.yas === yas) : undefined;
  return <section className={className}><div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3"><div className="flex items-end gap-4"><Minik d="boya" className="h-20 sm:h-28" /><div><h2 className="text-2xl sm:text-3xl">{liste ? `${liste.ad} boyama sayfaları` : "Okul öncesi boyama sayfaları"}</h2><p className="mt-1 max-w-2xl text-soft">{liste ? liste.giris : "Yaşa göre çizgi kalınlığı, sayıyla boyama, desen, simetri ve kendin tamamla. Beğendiklerinizden sınıfınıza boyama kitabı yapın."}</p></div></div><Link href={liste ? `/boyama/${liste.slug}` : "/boyama"} className="font-extrabold text-nar hover:underline">{l.length} sayfanın tümünü görün</Link></div>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{karisik(l, adet).map((c) => <BoyamaKarti key={c.id} c={c} />)}</div>
    {!yas && <ul className="mt-4 flex flex-wrap gap-2">{BOYAMA_LISTELERI.slice(0, 9).map((x) => <li key={x.slug}><Link href={`/boyama/${x.slug}`} className="block rounded-xl border border-line bg-card px-3.5 py-2 font-extrabold hover:border-nar hover:text-nar">{x.ad}</Link></li>)}</ul>}</section>;
}
export async function BoyamaBandi({ className }: { className?: string }) {
  const l = await boyamalar(); if (!l.length) return null;
  return <Link href="/boyama" className={cx("flex items-center gap-4 rounded-3xl bg-deniz-l px-5 pt-3 sm:px-7", className)}><Minik d="boya" className="h-20 shrink-0 self-end sm:h-24" /><span className="min-w-0 pb-3"><span className="block text-xl font-extrabold">Boyama sayfaları kendi bölümünde</span><span className="block text-soft">3-4, 4-5 ve 5-6 yaş için {l.length} sayfa. Yaşa, türe ve konuya göre seçin, boyama kitabı yapın.</span></span></Link>;
}
const Kutu = ({ t, a, x, className, children }: { t: string; a?: string[]; x?: string; className?: string; children?: React.ReactNode }) => (!a?.length && !x ? null : <section className={cx("rounded-3xl p-5 sm:p-6", className ?? "border border-line bg-card")}><h2 className="text-xl">{t}</h2>{a && <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-nar">{a.map((y) => <li key={y}>{y}</li>)}</ul>}{x && <p className="mt-1.5">{x}</p>}{children}</section>);

export async function BoyamaSayfasi({ c, k, b, v, fav, maarif, theme }: { c: Content; k: BoyamaKapak; b?: ContentBody; v: Viewer | null; fav: boolean; maarif: Approved | null; theme?: Theme }) {
  const [hepsi, cizim] = await Promise.all([boyamalar(), b ? cizimOku(k.kod) : null]), e = boyamaEtiketi(c), yas = c.age_groups[0], liste = BOYAMA_LISTELERI.find((x) => x.yas === yas), oteki = hepsi.filter((x) => x.id !== c.id && x.age_groups.includes(yas)), ayniTur = oteki.filter((x) => boyamaBul(x)!.tur === k.tur), ayniTema = oteki.filter((x) => x.theme_id === c.theme_id && !ayniTur.slice(0, 4).includes(x)), diger = [...ayniTema.slice(0, 4), ...ayniTur.slice(0, 4), ...oteki].filter((x, i, l) => l.indexOf(x) === i).slice(0, 8);
  // Büyük resim: ücretsiz sayfanın hazır dosyası vardır; Premium sayfa yetkiyi denetleyen adresten gelir.
  const buyuk = b ? (k.s && !c.is_premium ? boyamaSayfasi(k.kod) : `/api/boyama/${c.id}`) : null, anahtar = cizim?.kod?.r ?? cizim?.kare?.r ?? [], renkler = anahtar.map(([i, ad, hex]): [string, string, string] => [cizim?.kare?.model ? "" : cizim?.kod?.t === "zar" ? `z${i}` : i, ad, hex]), acik = v?.premium || !c.is_premium;
  return <div className="wrap py-8">
    <Crumbs items={[["Ana sayfa", "/"], ["Boyama sayfaları", "/boyama"], ...(liste ? [[liste.ad, `/boyama/${liste.slug}`] as [string, string]] : []), [c.title]]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "LearningResource", name: c.title, description: c.summary, image: [siteUrl() + boyamaKarti(k.kod), ...(k.s && !c.is_premium ? [siteUrl() + boyamaSayfasi(k.kod)] : [])], inLanguage: "tr", url: siteUrl() + contentHref(c), learningResourceType: "Boyama sayfası", isAccessibleForFree: !c.is_premium, typicalAgeRange: e.yas.replace(" yaş", ""), ...(c.duration_min ? { timeRequired: `PT${c.duration_min}M` } : {}), dateModified: c.updated_at }} />
    {c.status !== "yayinda" && <p className="card mb-4 bg-gunes-l p-3 font-bold">Bu sayfa yayında değil; yalnızca yönetim ekibi görüyor. {v?.profile.role === "admin" && <Link href="/yonetim/boyama" className="text-nar underline">İncele ve yayına al</Link>}</p>}
    <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr]">
      <figure className="lg:sticky lg:top-24 lg:self-start">{buyuk ? <div className="grid place-items-center rounded-3xl bg-gunes-l p-4 sm:p-6"><img src={buyuk} alt={`${c.title}, yazdırılacak çizgili sayfa`} width={k.d ? 1000 : 760} height={k.d ? 707 : 1075} fetchPriority="high" className="max-h-[78dvh] w-auto max-w-full rounded-md bg-white shadow-lift" /></div> : <img src={boyamaKarti(k.kod)} alt={`${c.title}: çizgili sayfa ve boyanmış örneği`} width={640} height={480} fetchPriority="high" className="w-full rounded-3xl shadow-lift" />}
        {buyuk && <figcaption className="mt-3 flex items-center gap-3 text-sm text-soft"><img src={boyamaKarti(k.kod)} alt="Boyanmış örnek" width={640} height={480} loading="lazy" className="w-32 rounded-xl" />{["kod", "sayi", "kareli"].includes(k.tur) ? "Yandaki, sayfa bitince ortaya çıkan resim. Çocuğa sonunda gösterin." : "Yandaki yalnızca bir örnek; çocuğa göstermeniz gerekmez. Renkleri o seçsin."}</figcaption>}</figure>
      <div><div className="flex flex-wrap gap-1.5"><Badge tone="nar">{e.tur}</Badge><Badge tone="deniz">{e.yas}</Badge>{c.is_premium ? <Badge tone="gunes"><Lock size={12} />Premium</Badge> : <Badge tone="yaprak">Ücretsiz</Badge>}</div>
        <h1 className="mt-3 text-3xl sm:text-4xl">{c.title}</h1><p className="mt-2 text-lg">{c.summary}</p>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-bold">{c.duration_min && <span className="flex items-center gap-1.5"><Clock size={17} />Yaklaşık {c.duration_min} dakika</span>}{theme && <Link href={`/temalar/${theme.slug}`} className="text-nar hover:underline">{theme.name} teması</Link>}</p>
        {b ? <><div className="mt-5"><BaskiSecici id={c.id} girisli={!!v} /></div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3"><TahtaDugmesi id={c.id} ad={c.title} renkler={renkler} firca={k.tur === "tamamla"} />{acik && <KitabaEkle uzun s={{ id: c.id, ad: c.title, kod: k.kod }} />}<AddToPlan id={c.id} title={c.title} signedIn={!!v} label="Planıma ekle" /><FavButton id={c.id} fav={fav} signedIn={!!v} label /></div>
          {b.metin && <section className="mt-6 rounded-3xl bg-gunes-l p-5 sm:p-6"><h2 className="flex items-center gap-3 text-xl"><Minik d="anlat" className="h-14" />Çocuğa söyleyin</h2><ol className="mt-3 space-y-2.5">{b.metin.split("\n").filter(Boolean).map((x, i) => <li key={x} className="flex gap-3 text-lg"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-card font-extrabold text-nar-d">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol></section>}
          <div className="mt-6 space-y-4"><Kutu t="Boyarken konuşalım" a={b.sorular} className="bg-deniz-l" /><Kutu t="Masadan kalkınca" x={b.fiziksel} className="bg-yaprak-l" />
            <section className="rounded-3xl border border-line bg-card p-5 sm:p-6"><h2 className="text-xl">Nasıl uygulanır?</h2><p className="mt-1.5 text-soft">{b.hazirlik}</p><ol className="mt-3 space-y-2.5">{b.adimlar?.map((x, i) => <li key={x} className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-nar-l text-sm font-extrabold text-nar-d">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol></section></div></>
          : <div className="mt-6 flex items-center gap-4 rounded-3xl bg-gunes-l p-6"><Minik d="boya" className="hidden h-28 sm:block" /><div><h2 className="text-xl">Bu sayfa Premium üyelere açık</h2><p className="mt-1.5">Baskıya hazır A4 sayfa, dev boy, tahtada boyama, sohbet soruları ve öğretmen yönergesi Premium üyelikle açılır.</p><div className="mt-4 flex flex-wrap gap-2"><KilitliDugme girisli={!!v} /><Link href="/boyama" className="btn btn-2">Ücretsiz sayfalara bak</Link><FavButton id={c.id} fav={fav} signedIn={!!v} label /></div></div></div>}
      </div></div>
    {b && <div className="mt-10 grid items-start gap-5 md:grid-cols-2 lg:grid-cols-3"><Kutu t="Öğretmen rehberi" x={b.rehber} /><Kutu t="Neye bakabilirim?" a={b.gozlem} /><Kutu t="Hedefler" a={b.hedef} /><Kutu t="Malzemeler" a={b.materyal} className="bg-gunes-l" />{(b.kolay || b.zor) && <section className="rounded-3xl bg-yaprak-l p-5 sm:p-6"><h2 className="text-xl">Çocuğa göre uyarlayın</h2>{b.kolay && <p className="mt-2"><b>Kolaylaştırmak için: </b>{b.kolay}</p>}{b.zor && <p className="mt-2"><b>Zenginleştirmek için: </b>{b.zor}</p>}</section>}<Kutu t="Güvenlik" a={b.guvenlik} className="border-2 border-gunes bg-card" /><Kutu t="Nasıl sergileyelim?" x={b.sergi} /><Kutu t="Bitince soralım" a={b.degerlendirme} />{b.aile && <Kutu t="Veliye kısa mesaj" x={b.aile} className="bg-lila-l"><KopyaButonu metin={b.aile} /></Kutu>}</div>}
    {b && v && <div className="mt-6"><AiAdapt contentId={c.id} /></div>}
    <MaarifCard a={maarif} ages={c.age_groups} signedIn={!!v} empty />
    <p className="mt-6 border-t border-line pt-5 text-sm text-soft">{c.reviewed_by ? `İnceleyen: ${c.reviewed_by}${c.reviewed_at ? `, ${fmtDate(c.reviewed_at)}` : ""}.` : "Etkinlik metni henüz uzman incelemesinden geçmedi."} Hazırlayan: {c.prepared_by || "belirtilmedi"}. Güncelleme: {fmtDate(c.updated_at)}. {c.license_note}</p>
    {diger.length > 0 && <section className="mt-12"><h2 className="mb-5 text-2xl">{liste ? `${liste.ad} için başka boyama sayfaları` : "Başka boyama sayfaları"}</h2><BoyamaIzgara l={diger} premium={!!v?.premium} /></section>}
    <KitapCubugu girisli={!!v} />
  </div>;
}
