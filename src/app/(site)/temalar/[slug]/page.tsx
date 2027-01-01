import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Download, Gamepad2, Lock, MessageCircleQuestion, Palette } from "lucide-react";
import { BoyamaIzgara } from "@/components/boyama";
import { KitapCubugu } from "@/components/boyama-client";
import { AddToPlan } from "@/components/content-client";
import { Grid } from "@/components/content";
import type { SP } from "@/components/explore";
import { GameGrid } from "@/components/games";
import { MaarifCard } from "@/components/maarif";
import { SayfaKarti, TemaKapagi, TemaKarti } from "@/components/tema";
import { HaftaButonu } from "@/components/tema-client";
import { Crumbs } from "@/components/ui";
import { HAFTA, gunEtkinlikleri } from "@/content/tema-haftasi";
import { temaSeti } from "@/content/tema-setleri";
import { gameHref } from "@/games/href";
import { seo, seoBaslik, temaMetni } from "@/lib/seo";
import { AGES, contentHref, cx } from "@/lib/utils";
import { SAYFA_GRUP, TEMA_SAYFALARI, kapakResmi, temaSayfasi, type SayfaGrup } from "@/scene/tema-seti";
import { getViewer } from "@/server/auth";
import { favoriteIds, getThemes, temaSayilari } from "@/server/contents";
import { gameFavIds } from "@/server/games";
import { approvedFor } from "@/server/maarif";
import { boyamaSirala } from "@/server/boyama";
import { temaIcerikleri, temaOyunlari } from "@/server/tema";

type P = { params: Promise<{ slug: string }>; searchParams: SP };
const find = async (p: P["params"]) => { const s = (await p).slug; return (await getThemes()).find((t) => t.slug === s); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = await find(params); if (!t) return {}; const [, b, a] = temaMetni(t.slug, t.name, t.summary).paket; return seo({ baslik: seoBaslik(b), aciklama: a, yol: `/temalar/${t.slug}`, gorsel: "etkinlik", ...(kapakResmi(t) ? { resim: { url: `/temalar/${t.slug}.jpg`, alt: `${t.name} teması` } } : {}) }); }
/** Başlık soru ya da ünlemle bitiyorsa ardından nokta konmaz. */
const noktala = (s: string) => (/[.?!…]$/.test(s) ? s : s + ".");

export default async function Page({ params, searchParams }: P) {
  const t = await find(params); if (!t) notFound();
  const y = (await searchParams).yas, yas = typeof y === "string" && y in AGES ? y : undefined, s = temaSeti(t);
  const [mm, { paket, body, resimli, boyama, diger }, favs, v, oyunlar, oyunFav, hepsi, sayilar] = await Promise.all([approvedFor("tema", t.id, yas), temaIcerikleri(t, yas), favoriteIds(), getViewer(), temaOyunlari(t), gameFavIds(), getThemes(), temaSayilari()]);
  const premium = !!v?.premium, signedIn = !!v, gunler = gunEtkinlikleri(resimli), benzer = hepsi.filter((x) => x.id !== t.id && x.is_published).sort((a, b) => +(temaSeti(b).grup === s.grup) - +(temaSeti(a).grup === s.grup)).slice(0, 4), tumu = `/etkinlikler/${t.slug}${yas ? `?yas=${yas}` : ""}`;
  const bolum: [string, string][] = [["hazir-sayfalar", "Hazır sayfalar"], ["bes-gun", "Beş günlük akış"], ...(resimli.length ? [["etkinlikler", "Resimli etkinlikler"] as [string, string]] : []), ...(boyama.length ? [["boyama", "Boyama"] as [string, string]] : []), ...(oyunlar.length ? [["oyunlar", "Oyunlar"] as [string, string]] : []), ["aile", "Aile ve hedefler"], ...(diger.length ? [["materyaller", "Diğer materyaller"] as [string, string]] : [])];
  return (
    <div className="pb-8">
      <div style={{ background: t.color }}><div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Temalar", "/temalar"], [t.name]]} />
        <div className="grid items-center gap-8 lg:grid-cols-2"><TemaKapagi t={t} buyuk className="rounded-3xl shadow-lift lg:order-2" />
          <div><h1 className="text-4xl sm:text-5xl">{temaMetni(t.slug, t.name, t.summary).paket[0]}</h1><p className="mt-3 text-lg">{t.intro}</p>
            <ul className="mt-5 flex flex-wrap gap-2 font-extrabold">{[`${TEMA_SAYFALARI.length} hazır sayfa`, "5 günlük akış", ...(resimli.length ? [`${resimli.length} resimli etkinlik`] : []), ...(oyunlar.length ? [`${oyunlar.length} oyun`] : [])].map((x) => <li key={x} className="rounded-lg bg-card/80 px-3 py-1.5">{x}</li>)}</ul>
            <div className="mt-6 flex flex-wrap gap-2"><HaftaButonu slug={t.slug} yas={yas} signedIn={signedIn} />{premium ? <a href={`/api/tema/${t.slug}/pdf`} className="btn btn-2"><Download size={20} aria-hidden />Bütün sayfaları indir</a> : <a href="#hazir-sayfalar" className="btn btn-2">Hazır sayfalara bak</a>}</div></div></div></div></div>
      <div className="wrap mt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-4"><nav aria-label="Tema bölümleri" className="flex flex-wrap gap-x-5 gap-y-1 font-extrabold">{bolum.map(([k, n]) => <a key={k} href={`#${k}`} className="py-1.5 hover:text-nar hover:underline">{n}</a>)}</nav>
          <nav aria-label="Yaş grubu" className="flex flex-wrap gap-1.5">{[["", "Tüm yaşlar"], ...Object.entries(AGES)].map(([k, n]) => <Link key={k} href={`/temalar/${t.slug}${k ? `?yas=${k}` : ""}`} scroll={false} aria-current={(yas ?? "") === k ? "page" : undefined} className={cx("rounded-lg border px-3 py-1.5 text-sm font-extrabold", (yas ?? "") === k ? "border-nar bg-nar text-white" : "border-line bg-card hover:text-nar")}>{n}</Link>)}</nav></div>

        <section id="hazir-sayfalar" className="mt-10 scroll-mt-24"><h2 className="text-3xl">Yazdırmaya hazır sayfalar</h2><p className="mt-1.5 max-w-2xl text-soft">Hepsi A4 boyutunda, aynı çizimlerle hazırlandı. {premium ? "İndirin ya da stüdyoda kendi sınıfınıza göre düzenleyin." : "Ücretsiz işaretli sayfaları hemen indirebilirsiniz; Premium üyelikte tamamı açılır ve stüdyoda düzenlenir."}</p>
          {(Object.entries(SAYFA_GRUP) as [SayfaGrup, readonly [string, string]][]).map(([g, [ad, ne]]) => <div key={g} className="mt-8"><h3 className="text-xl">{ad}</h3><p className="text-soft">{ne}</p><div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{TEMA_SAYFALARI.filter((p) => p.grup === g).map((p) => <SayfaKarti key={p.k} t={t} p={p} signedIn={signedIn} premium={premium} />)}</div></div>)}</section>

        <section id="bes-gun" className="mt-14 scroll-mt-24"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-3xl">Beş günde {t.name}</h2><p className="mt-1.5 max-w-2xl text-soft">Günleri sınıfınızın ilgisine göre değiştirebilirsiniz. Tek dokunuşla haftalık planınıza da aktarılır.</p></div><HaftaButonu slug={t.slug} yas={yas} signedIn={signedIn} className="btn-s" /></div>
          <ol className="mt-6 space-y-3">{HAFTA.map((g, i) => { const l = body?.alanlar?.filter((a) => g.alan.includes(a.alan)) ?? [], o = g.oyun === undefined ? undefined : oyunlar[g.oyun]; return (
            <li key={g.gun} className="grid gap-5 rounded-3xl p-5 sm:p-6 lg:grid-cols-[13rem_1fr_15rem]" style={{ background: g.renk }}>
              <div><p className="font-extrabold text-nar-d">{g.gun}</p><h3 className="text-xl">{g.ad}</h3><p className="text-sm">{g.ne}</p></div>
              <div className="space-y-3">{s.sorular[i] && <p className="flex gap-2.5 text-lg font-extrabold"><MessageCircleQuestion size={22} className="mt-0.5 shrink-0 text-nar" aria-hidden />{s.sorular[i]}</p>}
                {l.map((a) => <p key={a.alan}><b>{noktala(a.baslik)}</b> {a.metin}</p>)}{!body && <p className="flex items-center gap-2 text-sm"><Lock size={15} aria-hidden />Günün etkinlik anlatımları <Link href="/fiyatlandirma" className="font-extrabold text-nar-d underline">Premium üyelikle</Link> açılır.</p>}
                {gunler[i].map((c) => <Link key={c.id} href={contentHref(c)} className="block w-fit rounded-xl bg-card px-3.5 py-2 font-extrabold shadow-paper hover:text-nar">{c.title}</Link>)}</div>
              <ul className="space-y-1.5 self-start text-sm font-extrabold">{g.sayfa.map((k) => temaSayfasi(k)!).map((p) => <li key={p.k}><a href="#hazir-sayfalar" className="flex items-center gap-2 rounded-lg bg-card/70 px-3 py-2 hover:text-nar"><Palette size={16} aria-hidden />{p.ad}</a></li>)}{o && <li><Link href={gameHref(o)} className="flex items-center gap-2 rounded-lg bg-card/70 px-3 py-2 hover:text-nar"><Gamepad2 size={16} aria-hidden />{o.name}</Link></li>}</ul>
            </li>); })}</ol></section>

        {resimli.length > 0 && <section id="etkinlikler" className="mt-14 scroll-mt-24"><h2 className="mb-5 text-3xl">Resimli etkinlikler</h2><Grid items={resimli.slice(0, 12)} favs={favs} signedIn={signedIn} />{resimli.length > 12 && <p className="mt-5"><Link href={tumu} className="btn btn-2">Tümünü görün ({resimli.length})</Link></p>}</section>}
        {boyama.length > 0 && <section id="boyama" className="mt-14 scroll-mt-24"><h2 className="mb-5 text-3xl">Boyama sayfaları</h2><BoyamaIzgara l={boyamaSirala(boyama).slice(0, 8)} premium={premium} />{boyama.length > 8 && <p className="mt-5"><Link href={`/etkinlikler/boyama?tema=${t.slug}${yas ? `&yas=${yas}` : ""}`} className="btn btn-2">Tümünü görün ({boyama.length})</Link></p>}</section>}
        {oyunlar.length > 0 && <section id="oyunlar" className="mt-14 scroll-mt-24"><h2 className="text-3xl">Akıllı tahtada sınıfça</h2><p className="mb-5 mt-1.5 text-soft">Temanın konularını birlikte tekrar eden oyunlar ve dikkat etkinlikleri.</p><GameGrid items={oyunlar} favs={oyunFav} signedIn={signedIn} /></section>}

        <section id="aile" className="mt-14 grid scroll-mt-24 gap-5 lg:grid-cols-2">
          <div className="rounded-3xl bg-yaprak-l p-6"><h2 className="text-2xl">Evde devam etsin</h2>{s.veli.map((x) => <p key={x} className="mt-3">{x}</p>)}<p className="mt-3 text-sm">Bu metin veli mektubunda hazır gelir.</p></div>
          <div className="rounded-3xl bg-card p-6 shadow-paper"><h2 className="text-2xl">Neleri destekler?</h2><ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-nar">{t.goals.map((g) => <li key={g}>{g}</li>)}</ul>{body?.uyarlama && <p className="mt-4 text-sm"><b>Yaşa göre: </b>{yas ? body.uyarlama.match(new RegExp(`${yas} ay: ([^.]+\\.)`))?.[1] ?? body.uyarlama : body.uyarlama}</p>}<p className="mt-4 text-sm text-soft">Bu hedefler temaya yönelik örnek ifadelerdir, resmî öğrenme çıktısı değildir.</p></div></section>
        <MaarifCard a={mm} ages={yas ? [yas] : []} signedIn={signedIn} />

        {diger.length > 0 && <section id="materyaller" className="mt-14 scroll-mt-24"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><h2 className="text-3xl">Bu temaya uyan diğer materyaller</h2>{paket && body && <AddToPlan id={paket.id} title={paket.title} signedIn={signedIn} label="Günlük plana ekle" />}</div><Grid items={diger.slice(0, 8)} favs={favs} signedIn={signedIn} />{diger.length > 8 && <p className="mt-5"><Link href={tumu} className="btn btn-2">Tümünü görün ({diger.length})</Link></p>}</section>}
        {benzer.length > 0 && <section className="mt-14"><h2 className="text-3xl">Sırada hangi tema var?</h2><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{benzer.map((x) => <TemaKarti key={x.id} t={x} sayi={sayilar.get(x.id)} />)}</div></section>}
        <KitapCubugu girisli={signedIn} />
      </div>
    </div>
  );
}
