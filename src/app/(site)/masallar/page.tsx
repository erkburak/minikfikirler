import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { HubNav } from "@/components/atolye";
import { MasalKarti } from "@/components/masal";
import { Minik } from "@/components/minik";
import { Crumbs, JsonLd } from "@/components/ui";
import { OKUMALAR } from "@/content/masal";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { contentHref, siteUrl } from "@/lib/utils";
import { getViewer } from "@/server/auth";
import { masallar } from "@/server/masal";

export const generateMetadata = async (): Promise<Metadata> => ({ ...sayfaSeo("/masallar", "etkinlik"), ...((await masallar()).length ? {} : { robots: { index: false } }) });
const YASLAR = [["36-48", "3-4 yaş masalları", "Kısa, tekrarlı ve bol nakaratlı"], ["48-60", "4-5 yaş masalları", "Bir sorun, bir çözüm ve duygular"], ["60-72", "5-6 yaş masalları", "Daha uzun olaylar, kararlar ve nedenler"]], BG = ["bg-deniz-l", "bg-gunes-l", "bg-yaprak-l"];
export default async function Page() {
  const [l, v] = await Promise.all([masallar(), getViewer()]); if (!l.length && !v?.staff) notFound();
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Masallar"]]} /><HubNav at="/masallar" />
    <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: sayfaMetni("/masallar").h1, itemListElement: l.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: siteUrl() + contentHref(c) })) }} />
    <div className="flex flex-col items-center gap-5 rounded-3xl bg-lila-l p-6 text-center sm:flex-row sm:gap-8 sm:p-9 sm:text-left"><Minik d="kitap" hemen className="h-40 sm:h-52" /><div><h1 className="text-3xl sm:text-4xl">Bir varmış, bir yokmuş</h1><p className="mt-2 text-xl font-extrabold">{sayfaMetni("/masallar").h1}</p><p className="mt-2 max-w-2xl text-lg">Tahtada tam ekran açılan, sesli okunan ve durup konuşturan masallar. Her birinin yazdırılabilir kitabı ve öğretmen rehberi var.</p>{!v && <p className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start"><Link href="/kayit?sonraki=%2Fmasallar" className="btn btn-1">Ücretsiz üye ol, dinlemeye başla</Link><Link href="/giris?sonraki=%2Fmasallar" className="btn btn-2">Giriş yap</Link></p>}</div></div>
    {!l.length && <p className="card mt-8 p-6 text-lg">Henüz yayında masal yok; bu sayfayı şu anda yalnızca yönetim ekibi görüyor. <Link href="/yonetim/masallar" className="font-extrabold text-nar underline">Masalları incele ve yayına al</Link></p>}
    {YASLAR.map(([y, ad, not]) => { const g = l.filter((c) => c.age_groups[0] === y); return g.length > 0 && <section key={y} className="mt-10"><h2 className="text-2xl sm:text-3xl">{ad}</h2><p className="text-soft">{not}</p><div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">{g.map((c) => <MasalKarti key={c.id} c={c} buyuk />)}</div></section>; })}
    <section className="mt-14"><h2 className="text-2xl sm:text-3xl">Bir masal neden üç kez okunur?</h2><div className="mt-5 grid gap-4 md:grid-cols-3">{OKUMALAR.map((o, i) => <div key={o.k} className={`rounded-3xl p-6 ${BG[i]}`}><h3 className="text-xl">{o.ad}</h3><p className="mt-1">{o.not}</p></div>)}</div>
      <p className="mt-5 max-w-3xl text-soft">Bu düzen, Millî Eğitim Bakanlığı&apos;nın <a href="https://tymm.meb.gov.tr/assets/pdf/okul-oncesi-turkce-alani-ogretmen-kilavuz-kitabi_20261027_115336_968.pdf" target="_blank" rel="noopener noreferrer" className="font-bold text-nar underline">Okul Öncesi Türkçe Alanı kılavuzundaki</a> etkileşimli okuma önerilerinden yola çıkar: kapağa bakıp tahmin etme, yeni sözcükler, az ve yerinde sorular, okuma sonrası etkinlik. Masallar Bakanlık onayı taşımaz.</p></section>
  </div>;
}
