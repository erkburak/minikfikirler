import { TemaKarti } from "@/components/tema";
import { Crumbs, JsonLd } from "@/components/ui";
import { TEMA_GRUP, ayinTemalari, temaSeti, type TemaGrup } from "@/content/tema-setleri";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { addDays, siteUrl, today } from "@/lib/utils";
import { TEMA_SAYFALARI } from "@/scene/tema-seti";
import { getThemes, temaSayilari } from "@/server/contents";
export const metadata = sayfaSeo("/temalar", "etkinlik");
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export default async function Page() {
  // Öğretmen önümüzdeki haftayı hazırlar: ay sonunda bir sonraki ayın temaları önerilir.
  const [hepsi, sayilar] = await Promise.all([getThemes(), temaSayilari()]), themes = hepsi.filter((t) => t.is_published), gun = addDays(today(), 7), ay = +gun.slice(5, 7), oneri = ayinTemalari(themes, gun);
  return <div className="pb-8">
    <div className="bg-gunes-l"><div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Temalar"]]} /><div className="max-w-3xl"><h1 className="text-4xl sm:text-5xl">{sayfaMetni("/temalar").h1}</h1><p className="mt-3 text-lg">Bir tema seçin, haftanız hazır olsun. Her temada yazdırmaya hazır {TEMA_SAYFALARI.length} sayfa, beş günlük akış, resimli etkinlikler, akıllı tahta oyunları ve veli mektubu birlikte gelir.</p></div>
      <nav aria-label="Tema grupları" className="mt-6 flex flex-wrap gap-2">{Object.entries(TEMA_GRUP).map(([k, ad]) => <a key={k} href={`#${k}`} className="rounded-xl bg-card px-4 py-2.5 font-extrabold shadow-paper hover:text-nar">{ad}</a>)}</nav></div></div>
    <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: sayfaMetni("/temalar").h1, itemListElement: themes.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: `${t.name} teması`, url: `${siteUrl()}/temalar/${t.slug}` })) }} />
    {oneri.length > 0 && <section className="wrap mt-10"><h2 className="text-3xl">{AYLAR[ay - 1]} ayı için öneriler</h2><p className="mt-1.5 text-soft">Mevsime ve eğitim yılının akışına uyan temalar.</p><div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{oneri.map((t) => <TemaKarti key={t.id} t={t} sayi={sayilar.get(t.id)} />)}</div></section>}
    {(Object.keys(TEMA_GRUP) as TemaGrup[]).map((g) => { const l = themes.filter((t) => temaSeti(t).grup === g); return l.length > 0 && <section key={g} id={g} className="wrap mt-12 scroll-mt-24"><h2 className="text-3xl">{TEMA_GRUP[g]}</h2><div className={`mt-5 grid gap-5 sm:grid-cols-2 ${l.length % 5 === 0 ? "lg:grid-cols-3 xl:grid-cols-5" : l.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>{l.map((t) => <TemaKarti key={t.id} t={t} sayi={sayilar.get(t.id)} />)}</div></section>; })}
  </div>;
}
