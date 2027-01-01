import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Play } from "lucide-react";
import { HubNav } from "@/components/atolye";
import { GameGrid } from "@/components/games";
import { SayiDenemesi, Sozluk } from "@/components/ingilizce-client";
import { Minik } from "@/components/minik";
import { Crumbs, JsonLd } from "@/components/ui";
import { ING_ADIM, ING_HAFTA, ING_KAT, ING_PROGRAM, ING_YAS, ING_YOL, ingSorular } from "@/content/ingilizce";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { cx, siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { ekranDisi, gameApprovals, gameFavIds, listGames } from "@/server/games";

const oyunlar = () => listGames({ kategori: ING_KAT });
export const generateMetadata = async (): Promise<Metadata> => ({ ...sayfaSeo(ING_YOL, "tahta"), ...((await oyunlar()).length ? {} : { robots: { index: false } }) });
const BG = ["bg-gunes-l", "bg-yaprak-l", "bg-lila-l", "bg-nar-l"];
export default async function Page() {
  const [l, v, favs, ok] = await Promise.all([oyunlar(), getViewer(), gameFavIds(), gameApprovals()]); if (!l.length && !v?.staff) notFound();
  const bul = (slug: string) => l.find((g) => g.slug === slug), acik = l.filter((g) => !g.is_premium), sss = ingSorular(acik.map((g) => g.name)), hafta = ING_HAFTA.flatMap(([gun, s]) => { const g = bul(s); return g ? [{ gun, g }] : []; }), sonra = await ekranDisi(hafta.map((x) => x.g.slug)), M = sayfaMetni(ING_YOL);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["İngilizce oyunlar"]]} /><HubNav at={ING_YOL} />
    <JsonLd data={{ "@context": "https://schema.org", "@graph": [{ "@type": "CollectionPage", name: M.h1, description: M.aciklama, url: siteUrl() + ING_YOL, inLanguage: "tr", about: "Okul öncesi İngilizce", mainEntity: { "@type": "ItemList", itemListElement: l.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.name, url: `${siteUrl()}/oyunlar/${g.slug}` })) } }, { "@type": "FAQPage", mainEntity: sss.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] }} />
    <section className="grid items-center gap-8 rounded-3xl bg-deniz-l p-5 sm:p-9 lg:grid-cols-[1.1fr_1fr]">
      <div><div className="flex items-end gap-4"><Minik d="selam" hemen className="h-28 sm:h-36" /><p className="mb-3 rounded-2xl bg-card px-4 py-2 text-lg font-extrabold shadow-paper"><span lang="en">Hello!</span> <span className="font-bold text-soft">Merhaba!</span></p></div>
        <h1 className="mt-4 text-3xl sm:text-5xl">{M.h1}</h1><p className="mt-3 max-w-xl text-lg">Minik yönergeyi Türkçe söyler, sözü İngilizce öğretir. Çocuklar şarkı söyler, parmaklarını sayar, zıplar, boyar ve hayvanları bulur. İngilizce bilmeniz gerekmez.</p>
        <div className="mt-6 flex flex-wrap gap-3">{acik[0] && <Link href={`/oyunlar/${acik[0].slug}?tam=1`} className="btn btn-1 text-lg"><Play size={20} fill="currentColor" />{acik[0].name}</Link>}<a href="#oyunlar" className="btn btn-2 text-lg">Bütün oyunlar</a></div>{acik.length > 0 && !v && <p className="mt-3 text-sm font-bold">Bu şarkı ücretsizdir, üye olmadan açılır.</p>}</div>
      <SayiDenemesi />
    </section>
    {!l.length && <p className="card mt-8 p-6 text-lg">Henüz yayında İngilizce oyun yok; bu sayfayı şu anda yalnızca yönetim ekibi görüyor.</p>}
    <section id="oyunlar" className="scroll-mt-20 pt-12"><h2 className="text-2xl sm:text-3xl">Akıllı tahtada İngilizce şarkı ve oyunlar</h2><p className="mt-1 mb-5 max-w-3xl text-soft">Hepsi sınıfça oynanır, tam ekran açılır ve her açılışta soruları değişir. Kartına dokunursanız amacı, soruları ve ekrandan sonra yapılacak etkinliği de okursunuz.</p><GameGrid items={l} favs={favs} signedIn={!!v} ok={ok} /></section>
    <section className="pt-14"><h2 className="text-2xl sm:text-3xl">Yaşa göre okul öncesi İngilizce etkinlikleri</h2><div className="mt-5 grid gap-4 md:grid-cols-3">{ING_YAS.map((y) => <div key={y.yas} className={cx("rounded-3xl p-6", y.renk)}><h3 className="text-xl">{y.yas}: {y.ad}</h3><p className="mt-1.5">{y.metin}</p><ul className="mt-3 space-y-1">{y.sluglar.map((s) => { const g = bul(s); return g && <li key={s}><Link href={`/oyunlar/${s}`} className="font-extrabold hover:text-nar-d hover:underline">{g.name}</Link></li>; })}</ul></div>)}</div></section>
    <section className="pt-14"><h2 className="text-2xl sm:text-3xl">Oyunlardaki İngilizce sözcükler</h2><p className="mt-1 mb-4 max-w-3xl text-soft">Karta dokunun, sözü birlikte dinleyin. Sayılar, renkler, hayvanlar, yiyecekler, duygular ve hareketler herkese açıktır.</p><Sozluk /></section>
    <section className="pt-14"><h2 className="text-2xl sm:text-3xl">Sınıfta nasıl kullanılır?</h2><ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ING_ADIM.map(([b, m], i) => <li key={b} className={cx("rounded-3xl p-6", BG[i])}><h3 className="text-xl">{i + 1}. {b}</h3><p className="mt-1.5">{m}</p></li>)}</ol></section>
    {hafta.length > 0 && <section className="grid items-center gap-8 pt-14 lg:grid-cols-[1.6fr_1fr]"><div><h2 className="text-2xl sm:text-3xl">Bir haftalık İngilizce köşesi</h2><p className="mt-1 text-soft">Her gün on dakika tahta, sonra ekran kapalı.</p><ol className="mt-4 divide-y divide-line border-y border-line">{hafta.map(({ gun, g }) => <li key={gun} className="grid gap-x-5 gap-y-0.5 py-3.5 sm:grid-cols-[8rem_1fr]"><span className="font-extrabold text-soft">{gun}</span><span><Link href={`/oyunlar/${g.slug}`} className="text-lg font-extrabold hover:text-nar hover:underline">{g.name}</Link>{sonra.has(g.slug) && <span className="block">Sonra: {sonra.get(g.slug)}</span>}</span></li>)}</ol></div><Minik d="plan" className="mx-auto hidden h-72 lg:block" /></section>}
    <section className="max-w-3xl pt-14"><h2 className="text-2xl sm:text-3xl">Sık sorulan sorular</h2><div className="mt-4 divide-y divide-line border-y border-line">{sss.map(([q, a]) => <details key={q} className="py-4"><summary className="list-none text-lg font-extrabold hover:text-nar">{q}</summary><p className="mt-2 text-soft">{a}</p></details>)}</div>
      <p className="mt-5 text-sm text-soft">Sözcük konularını seçerken Millî Eğitim Bakanlığı&apos;nın özel okul öncesi kurumları için 2016&apos;da yayımladığı <a href={ING_PROGRAM} target="_blank" rel="noopener noreferrer" className="font-bold text-nar underline">İngilizce öğretim programından</a> yararlandık. Şarkıların sözleri minikfikirler için yazıldı, ezgileri anonimdir.</p></section>
    {!v?.premium && <section className="mt-14 flex flex-col items-center gap-5 rounded-3xl bg-gunes-l p-7 text-center sm:flex-row sm:text-left"><Minik d="kutla" className="h-36" /><div><h2 className="text-2xl">{v ? "Bütün İngilizce oyunlar Premium'da" : "Sınıfınız için hesabınızı açın"}</h2><p className="mt-1 max-w-2xl">{v ? "Akıllı tahta oyunlarının tamamı, uzman onaylı etkinlikler ve sınırsız plan aynı üyelikte." : "Ücretsiz üyelikle boyama sayfalarına, masallara ve plan aracına da ulaşırsınız. Kart bilgisi istenmez."}</p><div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">{v ? <Link href="/panel/uyelik" className="btn btn-1">Premium&apos;u incele</Link> : <><Link href={`/kayit?sonraki=${encodeURIComponent(ING_YOL)}`} className="btn btn-1">Ücretsiz üye ol</Link><Link href="/fiyatlandirma" className="btn btn-2">Üyelikte neler var?</Link></>}</div></div></section>}
  </div>;
}
