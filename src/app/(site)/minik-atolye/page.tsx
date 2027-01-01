import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Minik } from "@/components/minik";
import { KitKarti } from "@/components/minik-atolye";
import { Crumbs, JsonLd } from "@/components/ui";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { contentHref, siteUrl, today } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { atolyeSetleri } from "@/server/contents";

export const generateMetadata = async (): Promise<Metadata> => ({ ...sayfaSeo("/minik-atolye", "etkinlik"), ...((await atolyeSetleri()).length ? {} : { robots: { index: false } }) });
const SURUM = [["Renkli hazır", "Küçük yaşta ve zamanın kısa olduğu günlerde: kes, yapıştır, bitir.", "bg-nar-l"], ["Boyamalı", "Çocuk boyar, keser ve birleştirir. Siyah-beyaz yazıcıyla da çıkar.", "bg-deniz-l"], ["Kendi tasarımım", "Boş kalıp. Resmi, dokusu ve fikri tamamen çocuktan gelir.", "bg-yaprak-l"]];
export default async function Page() {
  const [l, v] = await Promise.all([atolyeSetleri(+today().slice(5, 7)), getViewer()]); if (!l.length && !v?.staff) notFound();
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Minik Atölye"]]} />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: sayfaMetni("/minik-atolye").h1, itemListElement: l.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: siteUrl() + contentHref(c) })) }} />
    <div className="flex flex-col items-center gap-5 rounded-3xl bg-gunes-l p-6 text-center sm:flex-row sm:gap-8 sm:p-9 sm:text-left"><Minik d="makas" hemen className="h-40 sm:h-52" /><div><h1 className="text-3xl sm:text-4xl">Minik Atölye</h1><p className="mt-2 text-xl font-extrabold">{sayfaMetni("/minik-atolye").h1}</p><p className="mt-2 max-w-2xl text-lg">Pencereye asılan kar küresinden sallanan penguene: kalıbı hazır, adımları resimli setler. Yazdırın, kesin, birlikte sergileyin.</p></div></div>
    {l.length ? <div className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">{l.map((c) => <KitKarti key={c.id} c={c} H="h2" buyuk />)}</div> : <p className="card mt-8 p-6 text-lg">Henüz yayında set yok; bu sayfayı şu anda yalnızca yönetim ekibi görüyor. <Link href="/yonetim/atolye" className="font-extrabold text-nar underline">Setleri incele ve yayına al</Link></p>}
    <section className="mt-14"><h2 className="text-2xl sm:text-3xl">Her setin üç sürümü var</h2><div className="mt-5 grid gap-4 md:grid-cols-3">{SURUM.map(([t, d, bg]) => <div key={t} className={`rounded-3xl p-6 ${bg}`}><h3 className="text-xl">{t}</h3><p className="mt-1">{d}</p></div>)}</div></section>
    <section className="mt-10 flex flex-col items-start gap-5 rounded-3xl border border-line bg-card p-6 sm:flex-row sm:items-center sm:p-8"><Minik d="anlat" className="h-32" /><div className="max-w-3xl"><h2 className="text-2xl">Neden boş kalıp da var?</h2><p className="mt-2">Hazır kalıp öğretmene zaman kazandırır; ama bütün çalışmalar birbirinin aynısı olunca çocuğun fikri kaybolur. Millî Eğitim Bakanlığı&apos;nın <a href="https://tymm.meb.gov.tr/kitap/546/okul-oncesi-sanat-alani-ogretmen-kilavuz-kitabi" target="_blank" rel="noopener noreferrer" className="font-bold text-nar underline">Okul Öncesi Sanat Alanı kılavuzu</a> da çocuğun seçim yapmasını ve sürecin üründen önce gelmesini önerir. Bu yüzden her sette karar çocuğa bırakılan bir yol bulunur. Setler Bakanlık onayı taşımaz.</p></div></section>
  </div>;
}
