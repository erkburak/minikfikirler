import Link from "@/components/link";
import { ArrowRight, Gamepad2, MessageCircle, Printer } from "lucide-react";
import { Kapak } from "@/components/planla/ortak";
import { Crumbs } from "@/components/ui";
import { DAYS, itemKind, itemParts } from "@/lib/plans";
import { sayfaMetni, sayfaSeo } from "@/lib/seo";
import { addDays, today } from "@/lib/utils";
import { getThemes } from "@/server/contents";
import { haftalikKur, temaKaynagi } from "@/server/plan-uret";
import { temaOzetleri } from "@/server/tema";
export const metadata = sayfaSeo("/planla", "plan");
const ADIM = [["Konuyu seçin", "Hazır temalardan birine dokunun ya da kendi konunuzu yazın. Yaş grubu ve tarih kendiliğinden gelir."], ["Planınız dolu gelsin", "Etkinlikler, malzemeler, öğrenme merkezleri, aile katılımı ve değerlendirme soruları yerleşmiş olur."], ["Beğenmediğinizi değiştirin", "Bir etkinliği başkasıyla değiştirin, metnini düzenleyin ya da kendiniz yazın. Bitince PDF indirin."]];
const F = [["Okul öncesi günlük plan", "Üç etkinlik, günün akışı, açık merkezler, malzeme listesi ve gün sonu soruları."], ["Okul öncesi haftalık plan", "Beş gün için sohbet sorusu, etkinlik, yazdırılacak sayfa ve tahta oyunu. Her gün tek dokunuşla ayrıntılı günlük plana dönüşür."], ["Okul öncesi aylık plan", "Aya uygun temalar ve belirli günler haftalara yerleşir; her haftanın planı ayrıca hazırlanır."], ["Öğrenme merkezi planı", "Bloktan duyuya sekiz merkez için konuya uygun etkinlik ve malzemeler."]];
export default async function Page() {
  const temalar = await temaOzetleri(addDays(today(), 7)), ilk = (await getThemes()).find((t) => t.slug === temalar[0]?.slug), ornek = ilk ? haftalikKur(await temaKaynagi(ilk, undefined, false)) : null;
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Eğitim Planlayıcı"]]} />
    <div className="max-w-3xl"><h1 className="text-4xl sm:text-5xl">{sayfaMetni("/planla").h1}</h1><p className="mt-3 text-lg text-soft">Konuyu seçin, günlük, haftalık veya aylık planınız etkinlikleriyle dolu gelsin. Boş kutu doldurmakla uğraşmazsınız.</p><Link href="/panel/planla" className="btn btn-1 mt-6 !min-h-14 !px-7 text-lg">Planımı hazırla<ArrowRight size={20} aria-hidden /></Link> <Link href="/planlar" className="btn btn-2 mt-3 sm:mt-6">Plan örneklerine bak</Link></div>
    <ol className="mt-12 grid gap-8 md:grid-cols-3">{ADIM.map(([t, d], i) => <li key={t}><span aria-hidden className="grid h-10 w-10 place-items-center rounded-full bg-nar text-lg font-extrabold text-white">{i + 1}</span><h2 className="mt-3 text-xl">{t}</h2><p className="mt-1 text-soft">{d}</p></li>)}</ol>
    {ornek && <section className="mt-14"><h2 className="text-3xl">Örnek hafta: {temalar[0].ad}</h2><p className="mt-1.5 text-soft">Ücretsiz üyelikte bu temayı seçince açılan haftalık plan.</p><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{ornek.gunler.map((g, i) => <div key={i} className="rounded-2xl bg-deniz-l/60 p-4"><h3 className="text-lg">{DAYS[i]}</h3><ul className="mt-2 space-y-2.5">{g.map((x) => { const k = itemKind(x), I = k === "soru" ? MessageCircle : k === "sayfa" ? Printer : k === "oyun" ? Gamepad2 : null; return <li key={x.id} className="flex gap-2 leading-snug">{I ? <I size={17} className="mt-0.5 shrink-0 text-soft" aria-hidden /> : <span aria-hidden className="mx-[5px] mt-2 h-[7px] w-[7px] shrink-0 rounded-full bg-nar" />}<span className={k === "soru" ? "" : "font-bold"}>{itemParts(x.text)[0]}</span></li>; })}</ul></div>)}</div></section>}
    <section className="mt-14"><h2 className="text-3xl">Bir konuyla başlayın</h2><ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{temalar.slice(0, 12).map((t) => <li key={t.slug}><Link href={`/panel/planla?tema=${t.slug}`} className="card block overflow-hidden transition hover:shadow-lift"><Kapak t={t} className="aspect-[8/5] w-full" /><span className="block p-3 font-extrabold">{t.ad}</span></Link></li>)}</ul></section>
    <section className="mt-14"><h2 className="text-3xl">Dört plan türü</h2><dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">{F.map(([t, d]) => <div key={t}><dt className="text-lg font-extrabold">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}</dl></section></div>;
}
