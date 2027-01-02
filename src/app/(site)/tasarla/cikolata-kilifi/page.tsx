/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { Crumbs } from "@/components/ui";
import { tasarimOrnegi } from "@/content/tasarim-ornek";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { KILIF_GRUP, KILIF_SABLON } from "@/scene/kilif";

const YOL = "/tasarla/cikolata-kilifi", HAZIRLA = "/panel/tasarla?bicim=kilif";
export const metadata = sayfaSeo(YOL, "tasarla");
const ADIM = [["Çikolatanızı ölçün", "Paketin enini, boyunu ve kalınlığını cetvelle ölçüp yazın. Kılıf tam o ölçüde hazırlanır."], ["Kılıfı ve adları seçin", "Sınıf listenizi yapıştırın; her çocuğun adı kendi kılıfına yazılır. Mesajı, çizimi ve renkleri değiştirebilirsiniz."], ["Yazdırın, kesin, sarın", "PDF’i “Gerçek boyut” ayarıyla basın. Dış çizgiden kesin, kesikli çizgilerden katlayın, yan payı yapıştırın."]];
const SORU = [["Hangi çikolatalara uyar?", "Eni 2,5-8 cm, boyu 6-20 cm, kalınlığı 0,4-2,5 cm olan paketlere kılıf hazırlayabilirsiniz; A4 kâğıda sığmayan bir ölçü yazarsanız ekranda görürsünüz. Markaların paketi zamanla değiştiği için ölçüyü elinizdeki paketten alın."], ["Renkli yazıcım yok, ne yapabilirim?", "“Boyama kılıfı” şablonunu siyah-beyaz basın, kılıfı çocuklar boyasın. Öteki kılıfların da siyah-beyaz PDF’i vardır."], ["Ücretsiz mi?", `Ücretsiz üyelikle ${KILIF_SABLON.filter((t) => !t.premium).length} kılıfı düzenleyip yazdırabilirsiniz. Öteki ${KILIF_SABLON.filter((t) => t.premium).length} kılıf Premium üyelikle açılır.`]];
export default function Page() {
  return <div className="wrap max-w-6xl py-8"><Crumbs items={[["Ana sayfa", "/"], ["Materyal Tasarlayıcı", "/tasarla"], ["Çikolata Kılıfı"]]} />
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr]"><div><h1 className="text-4xl">{sayfaMetni(YOL).h1}</h1><p className="mt-3 text-lg text-soft">“Kısa Bir Mola” yazılı kılıfla çikolatayı karne hediyesine dönüştürün. {KILIF_SABLON.length} hazır kılıftan birini seçin, çocukların adını ve mesajınızı yazın, yazdırıp çikolataya sarın.</p><Link href={HAZIRLA} className="btn btn-1 mt-6 text-lg">Kılıfımı hazırla</Link></div>
      <img src={tasarimOrnegi("kilif-sayfa")} alt="Ada ve Zeynep Nur için hazırlanmış, kesilip katlanan iki çikolata kılıfı" width={900} height={636} decoding="async" className="h-auto w-full rounded-xl shadow-paper" /></div>
    {KILIF_GRUP.map(([g, ad]) => <section key={g} className="mt-12"><h2 className="text-2xl">{ad}</h2><ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6">{KILIF_SABLON.filter((t) => t.grup === g).map((t) => <li key={t.k}><Link href={HAZIRLA} className="group block"><img src={tasarimOrnegi(`kilif-${t.k}`)} alt={`${t.ad}: ${t.on} yazılı çikolata kılıfı`} width={246} height={726} loading="lazy" decoding="async" className="h-auto w-full rounded-lg shadow-paper transition group-hover:shadow-lift" /><span className="mt-2 block font-extrabold leading-tight group-hover:text-nar">{t.ad}</span><span className="block text-sm text-soft">{t.premium ? "Premium" : "Ücretsiz"}</span></Link></li>)}</ul></section>)}
    <h2 className="mt-14 text-2xl">Çikolata kılıfı nasıl yapılır?</h2><ol className="mt-4 grid gap-6 sm:grid-cols-3">{ADIM.map(([t, d], i) => <li key={t}><b className="text-lg font-extrabold">{i + 1}. {t}</b><span className="mt-1 block text-soft">{d}</span></li>)}</ol>
    <h2 className="mt-14 text-2xl">Merak edilenler</h2><dl className="mt-4 max-w-3xl space-y-5">{SORU.map(([s, c]) => <div key={s}><dt className="text-lg font-extrabold">{s}</dt><dd className="mt-1 text-soft">{c}</dd></div>)}</dl><Link href={HAZIRLA} className="btn btn-1 mt-8">Hemen başla</Link></div>;
}
