/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { Crumbs } from "@/components/ui";
import { tasarimOrnegi } from "@/content/tasarim-ornek";
import { YILLAR } from "@/lib/egitim-yili";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { fmtDate } from "@/lib/utils";
import { KILIF_GRUP, KILIF_SABLON } from "@/scene/kilif";

const YOL = "/tasarla/karne-hediye-kutusu", HAZIRLA = "/panel/tasarla?bicim=hediye-kutusu";
export const metadata = sayfaSeo(YOL, "tasarla");
const ADIM = [["Hediyeyi ölçün", "İçine koyacağınız hediyenin enini, boyunu ve kalınlığını cetvelle ölçüp yazın. Kutu tam o ölçüde hazırlanır."], ["Kutuyu ve adları seçin", "Sınıf listenizi yapıştırın; her çocuğun adı kendi kutusuna yazılır. Mesajı, çizimi ve renkleri değiştirebilirsiniz."], ["Yazdırın, kesin, katlayın", "PDF’i “Gerçek boyut” ayarıyla basın. Dış çizgiden kesin, kesikli çizgilerden katlayın, yan payı yapıştırıp hediyeyi koyun."]];
const [YIL, T] = Object.entries(YILLAR).at(-1)!, gun = (d: string) => fmtDate(d + "T12:00:00Z", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
const SORU = [["Yarıyıl tatili ne zaman?", `${YIL} eğitim yılında birinci dönem ${gun(T.don1Son)} günü biter. Yarıyıl tatili ${gun(T.yariyil[0])} başlar, ${gun(T.yariyil[1])} biter; okul ${gun(T.don2)} günü açılır. Kutulardaki hazır mesajlar bu tarihe göre yazılır, isterseniz değiştirirsiniz.`], ["İçine ne koyabilirim?", "Çikolata, kalem, kitap ayracı, çıkartma ya da küçük bir oyuncak koyabilirsiniz. Eni 2,5-8 cm, boyu 6-20 cm, kalınlığı 0,4-2,5 cm olan hediyelere kutu hazırlanır; A4 kâğıda sığmayan bir ölçü yazarsanız ekranda görürsünüz. Yiyecek koyacaksanız çocukların alerjilerini ailelere sorun."], ["Renkli yazıcım yok, ne yapabilirim?", "“Kendim Boyadım” şablonunu siyah-beyaz basın, kutuyu çocuklar boyasın. Öteki kutuların da siyah-beyaz PDF’i vardır."], ["Ücretsiz mi?", `Ücretsiz üyelikle ${KILIF_SABLON.filter((t) => !t.premium).length} kutuyu düzenleyip yazdırabilirsiniz. Öteki ${KILIF_SABLON.filter((t) => t.premium).length} kutu Premium üyelikle açılır.`]];
export default function Page() {
  return <div className="wrap max-w-6xl py-8"><Crumbs items={[["Ana sayfa", "/"], ["Materyal Tasarlayıcı", "/tasarla"], ["Karne Hediye Kutusu"]]} />
    <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.15fr]"><div><h1 className="text-4xl">{sayfaMetni(YOL).h1}</h1><p className="mt-3 text-lg text-soft">Yarıyıl tatiline girerken çocuklara “Kısa Bir Mola” yazılı, kendi adlarını taşıyan küçük bir kutu verin. {KILIF_SABLON.length} hazır kutudan birini seçin, adları ve mesajınızı yazın, yazdırıp katlayın.</p><Link href={HAZIRLA} className="btn btn-1 mt-6 text-lg">Kutumu hazırla</Link></div>
      <img src={tasarimOrnegi("kilif-sayfa")} alt="Ada ve Zeynep Nur için hazırlanmış, kesilip katlanan iki hediye kutusu" width={900} height={636} decoding="async" className="h-auto w-full rounded-xl shadow-paper" /></div>
    {KILIF_GRUP.map(([g, ad]) => <section key={g} className="mt-12"><h2 className="text-2xl">{ad}</h2><ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 md:grid-cols-6">{KILIF_SABLON.filter((t) => t.grup === g).map((t) => <li key={t.k}><Link href={HAZIRLA} className="group block"><img src={tasarimOrnegi(`kilif-${t.k}`)} alt={`${t.ad}: ${t.on} yazılı hediye kutusu`} width={246} height={726} loading="lazy" decoding="async" className="h-auto w-full rounded-lg shadow-paper transition group-hover:shadow-lift" /><span className="mt-2 block font-extrabold leading-tight group-hover:text-nar">{t.ad}</span><span className="block text-sm text-soft">{t.premium ? "Premium" : "Ücretsiz"}</span></Link></li>)}</ul></section>)}
    <h2 className="mt-14 text-2xl">Karne hediye kutusu nasıl yapılır?</h2><ol className="mt-4 grid gap-6 sm:grid-cols-3">{ADIM.map(([t, d], i) => <li key={t}><b className="text-lg font-extrabold">{i + 1}. {t}</b><span className="mt-1 block text-soft">{d}</span></li>)}</ol>
    <h2 className="mt-14 text-2xl">Merak edilenler</h2><dl className="mt-4 max-w-3xl space-y-5">{SORU.map(([s, c]) => <div key={s}><dt className="text-lg font-extrabold">{s}</dt><dd className="mt-1 text-soft">{c}</dd></div>)}</dl><Link href={HAZIRLA} className="btn btn-1 mt-8">Hemen başla</Link></div>;
}
