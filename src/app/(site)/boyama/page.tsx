/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { BoyamaIzgara, BoyamaListeleri, karisik } from "@/components/boyama";
import { KitapCubugu } from "@/components/boyama-client";
import { Minik } from "@/components/minik";
import { Crumbs, JsonLd } from "@/components/ui";
import { BOYAMA_LISTELERI, BOYAMA_TURLERI, boyamaKarti, boyamaBul } from "@/content/boyama";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { contentHref, siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { boyamalar, listedekiler } from "@/server/boyama";

export const generateMetadata = async (): Promise<Metadata> => ({ ...sayfaSeo("/boyama", "etkinlik"), ...((await boyamalar()).length ? {} : { robots: { index: false } }) });
const YAS_RENK: Record<string, string> = { "36-48": "bg-gunes-l", "48-60": "bg-yaprak-l", "60-72": "bg-deniz-l" };
export default async function Page() {
  const [l, v] = await Promise.all([boyamalar(), getViewer()]); if (!l.length && !v?.staff) notFound();
  const listeler = await Promise.all(BOYAMA_LISTELERI.map(async (x) => ({ x, s: await listedekiler(x) }))), dolu = new Set(listeler.filter((y) => y.s.length).map((y) => y.x.slug)), yaslar = listeler.filter((y) => y.x.yas && y.s.length), turler = listeler.filter((y) => y.x.tur && y.s.length), ucretsiz = l.filter((c) => !c.is_premium);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Boyama sayfaları"]]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: sayfaMetni("/boyama").h1, itemListElement: l.slice(0, 100).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: siteUrl() + contentHref(c), image: siteUrl() + boyamaKarti(boyamaBul(c)!.kod) })) }} />
    <div className="flex flex-col items-center gap-5 rounded-3xl bg-gunes-l p-6 text-center sm:flex-row sm:gap-8 sm:p-9 sm:text-left"><Minik d="boya" hemen className="h-36 sm:h-48" /><div><h1 className="text-3xl sm:text-4xl">{sayfaMetni("/boyama").h1}</h1><p className="mt-3 max-w-2xl text-lg">Üç yaşın kalın çizgisi, beş yaşın ince ayrıntısı ayrı. Yazdırın, yere dev boy serin, tahtada birlikte boyayın ya da seçtiklerinizden sınıfınıza kitap yapın.</p></div></div>
    {!l.length ? <p className="card mt-8 p-6 text-lg">Henüz yayında boyama sayfası yok; bu sayfayı şu anda yalnızca yönetim ekibi görüyor. <Link href="/yonetim/boyama" className="font-extrabold text-nar underline">Sayfaları incele ve yayına al</Link></p> : <>
      <section className="mt-10"><h2 className="text-2xl sm:text-3xl">Sınıfınızın yaşını seçin</h2><div className="mt-5 grid gap-4 md:grid-cols-3">{yaslar.map(({ x, s }) => <Link key={x.slug} href={`/boyama/${x.slug}`} className={`group rounded-3xl p-5 transition hover:shadow-lift ${YAS_RENK[x.yas!]}`}><span className="flex">{karisik(s, 3).map((c, i) => <img key={c.id} src={boyamaKarti(boyamaBul(c)!.kod)} alt="" width={640} height={480} loading="lazy" className={`${i ? "-ml-[13%] " : ""}w-[42%] rounded-xl border-4 border-card shadow-paper transition ${i === 1 ? "translate-y-2" : "group-hover:-translate-y-1"}`} />)}</span><span className="mt-5 block text-2xl font-extrabold group-hover:text-nar-d">{x.ad} <span className="text-lg font-bold text-soft">{s.length} sayfa</span></span><span className="mt-1 block">{x.giris.split(". ")[0]}.</span></Link>)}</div></section>
      <section className="mt-12"><h2 className="text-2xl sm:text-3xl">Bugün ne çalışalım?</h2><div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{turler.map(({ x, s }) => <Link key={x.slug} href={`/boyama/${x.slug}`} className="group overflow-hidden rounded-3xl border border-line bg-card shadow-paper hover:shadow-lift"><img src={boyamaKarti(boyamaBul(s[0])!.kod)} alt="" width={640} height={480} loading="lazy" className="aspect-[4/3] w-full object-cover" /><span className="block p-4"><span className="block text-lg leading-snug font-extrabold group-hover:text-nar-d">{x.ad}</span><span className="block text-sm text-soft">{BOYAMA_TURLERI[x.tur!][1]}</span></span></Link>)}</div><BoyamaListeleri yalin dolu={new Set([...dolu].filter((s) => listeler.find((y) => y.x.slug === s)?.x.temalar))} className="mt-4" /></section>
      {ucretsiz.length > 0 && <section className="mt-12"><h2 className="text-2xl sm:text-3xl">Ücretsiz boyama sayfaları</h2><p className="mt-1.5 mb-5 text-soft">Ücretsiz üyelikle hemen indirip yazdırabilirsiniz.</p><BoyamaIzgara l={karisik(ucretsiz, 12)} premium={!!v?.premium} />{ucretsiz.length > 12 && <details className="mt-4"><summary className="btn btn-2 inline-flex">Kalan {ucretsiz.length - 12} ücretsiz sayfayı göster</summary><div className="mt-4"><BoyamaIzgara l={ucretsiz.filter((c) => !karisik(ucretsiz, 12).includes(c))} premium={!!v?.premium} /></div></details>}</section>}
      <section className="mt-12 flex flex-col items-start gap-5 rounded-3xl border border-line bg-card p-6 sm:flex-row sm:items-center sm:p-8"><Minik d="anlat" className="h-32" /><div className="max-w-3xl"><h2 className="text-2xl">Boyama sayfası ne zaman işe yarar?</h2><p className="mt-2">Boyama; eli güçlendirir, dikkati toplar ve resim hakkında konuşturur. Serbest resmin yerini tutmaz. Bu yüzden sayfalarda sohbet soruları, masadan kaldıran bir hareket önerisi ve resmi çocuğun bitirdiği “kendin tamamla” sayfaları var. Çizgiden taşmak yanlış değildir; mor ördek de olur.</p><p className="mt-2 text-sm text-soft">Çizgi kalınlığı ve ayrıntı yaşa göre ayarlandı. Sayfalar Bakanlık onayı taşımaz; uzman incelemesi tamamlanan sayfada bu ayrıca yazılır.</p></div></section></>}
    <KitapCubugu girisli={!!v} /></div>;
}
