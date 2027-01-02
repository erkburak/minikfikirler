/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { Crumbs } from "@/components/ui";
import { BICIMLER } from "@/scene/duzen";
import { UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { tasarimOrnegi } from "@/content/tasarim-ornek";
import { KilifTanitim } from "@/components/tasarim/tanitim";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
export const metadata = sayfaSeo("/tasarla", "tasarla");
const F = [["Boş sayfaya bakmazsınız", "Biçimi ve temayı seçersiniz, düzen hazır gelir. Her yazıyı, çizimi ve rengi değiştirebilirsiniz."], ["Tek çizim, üç kullanım", "Aynı çizimi renkli, boyama sayfası ya da gölge olarak kullanın."], ["Yazdırmaya ve paylaşmaya hazır", "A4, A5 ve A3 PDF alın, siyah-beyaz basın ya da resim olarak veli grubunda paylaşın."]];
export default function Page() {
  return <div className="wrap max-w-6xl py-8"><Crumbs items={[["Ana sayfa", "/"], ["Materyal Tasarlayıcı"]]} /><h1 className="max-w-2xl text-4xl">{sayfaMetni("/tasarla").h1}</h1><p className="mt-3 max-w-2xl text-lg text-soft">Sınıfınız için afiş, davetiye, hediye kutusu, boyama sayfası, isimlik ve pano yazısı hazırlayın. Temayı seçin, yazınızı yazın, gerisini sürükleyip bırakın.</p><Link href="/panel/tasarla" className="btn btn-1 mt-6">Tasarlamaya başla</Link>
    <div className="mt-10"><KilifTanitim href="/tasarla/karne-hediye-kutusu" /></div><ul className="grid grid-cols-2 gap-4 md:grid-cols-4">{BICIMLER.slice(0, 8).map((b) => <li key={b.k}><Link href={`/panel/tasarla?bicim=${b.k}`} className="card block overflow-hidden transition hover:shadow-lift"><span className="grid h-56 place-items-center bg-gunes-l p-4"><img src={tasarimOrnegi(`bicim-${b.k}`)} alt={`${b.ad} örneği`} width={b.w} height={b.h} loading="lazy" decoding="async" className="h-auto max-h-48 w-auto max-w-full rounded shadow-paper" /></span><span className="block p-3 font-extrabold">{b.ad}</span></Link></li>)}</ul>
    <dl className="mt-12 grid gap-6 sm:grid-cols-3">{F.map(([t, d]) => <div key={t}><dt className="text-lg font-extrabold">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}</dl><p className="mt-8 text-soft">Tüm yazı tipleri, şekiller, desenler ve {UCRETSIZ_CIZIM.size} çizim ücretsizdir. Premium üyelikte 140’tan fazla çizim, sahne ve arka plan açılır.</p></div>;
}
