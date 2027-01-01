/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Crumbs } from "@/components/ui";
import { BOS_BILGI, DOSYALAR, dosyaKartlari, EVRAKLAR, type Evrak } from "@/content/evrak";
import { kurEvrak, yerlestir } from "@/content/evrak/kur";
import { egitimYili } from "@/lib/egitim-yili";
import { evrakMetni } from "@/lib/evrak-seo";
import { seo } from "@/lib/seo";
import { today } from "@/lib/utils";
import { getViewer } from "@/server/auth";
const bul = (slug: string) => EVRAKLAR.find((e) => e.slug === slug);
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const e = bul((await params).slug); if (!e) return {}; const m = evrakMetni(e, egitimYili(today())); return seo({ ...m, yol: `/ogretmen-evraklari/${e.slug}`, gorsel: "plan" }); }
const B = ({ ad, children }: { ad: string; children: ReactNode }) => <section><h3 className="text-xl">{ad}</h3><div className="mt-2">{children}</div></section>;
const L = ({ l }: { l: string[] }) => <ul className="list-disc space-y-1 pl-5">{l.map((x, i) => <li key={i}>{x}</li>)}</ul>;
/** Evrakta gerçekten yazılı gelen bölümler: gündem, satırlar, hazır metinler */
function Icerik({ e }: { e: Evrak }) {
  const v = kurEvrak(e, { bilgi: BOS_BILGI, bugun: today() });
  const alanlar = e.alanlar.flatMap((a) => ("ad" in a && ["metin", "tarih", "saat", "secim", "ay"].includes(a.tip) ? [a.ad] : []));
  return <div className="space-y-7">{alanlar.length > 1 && <B ad="Dolduracağınız bilgiler"><p>{alanlar.join(", ")}.</p></B>}{e.alanlar.map((a, i) => {
    if (a.tip === "gundem") return <div key={i} className="space-y-7"><B ad="Gündem maddeleri"><ol className="list-decimal space-y-1 pl-5">{a.satir.map(([m]) => <li key={m}>{m}</li>)}</ol></B><B ad="Örnek kararlar"><L l={a.satir.flatMap(([, , k]) => (k ? [yerlestir(k, v)] : [])).slice(0, 5)} /></B></div>;
    if (a.tip === "tablo") { const r = (v[a.k] as string[][]).filter((x) => x[0] && !x[0].startsWith("# ")), ozet = r.slice(0, 8).map((x) => x.filter(Boolean).slice(0, 3).join(": ").replace("\n", ", ")); return <B key={i} ad={a.ad}><p className="text-soft">Sütunlar: {a.ay ? "çocuklar, ayın günleri, toplam" : a.sutun.map((s) => s.ad.toLocaleLowerCase("tr")).join(", ")}.</p>{ozet.length > 0 && <div className="mt-2"><L l={ozet} />{r.length > 8 && <p className="mt-1 text-soft">ve {r.length - 8} satır daha.</p>}</div>}{e.slug === "aylik-plan-kontrol" || e.slug === "beceri-gozlem" ? <p className="mt-1">Satırlar, Türkiye Yüzyılı Maarif Modeli Okul Öncesi Eğitim Programı’ndaki öğrenme çıktılarından gelir.</p> : null}</B>; }
    if (a.tip === "uzun" && (a.kalip || Array.isArray(a.oneri))) return <B key={i} ad={a.ad}>{a.kalip && <p>Hazır metinler: {a.kalip.map(([ad]) => ad.toLocaleLowerCase("tr")).join(", ")}.</p>}{Array.isArray(a.oneri) && <><p className="text-soft">Dokunarak ekleyebileceğiniz cümlelerden:</p><L l={a.oneri.flatMap(([, l]) => l).slice(0, 4)} /></>}</B>;
    if (a.tip === "liste") return <B key={i} ad={a.ad}><L l={a.satir} /></B>;
    if (a.tip === "secenekler") return <B key={i} ad={a.ad}><L l={a.madde.slice(0, 8)} /></B>;
    if (a.tip === "cizgili" && a.ad) return <B key={i} ad={a.ad}><p>{a.satir.filter(Boolean).join(", ") || "Ailenin elle yazacağı bölüm"}</p></B>;
    return null; })}</div>;
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const e = bul((await params).slug); if (!e) notFound(); const yil = egitimYili(today()), v = await getViewer(), m = evrakMetni(e, yil), d = DOSYALAR[e.dosya], ac = `/panel/evraklar?ac=${e.slug}`, hedef = v ? ac : `/kayit?sonraki=${encodeURIComponent(ac)}`, takim = e.takim ? EVRAKLAR.filter((x) => x.takim === e.takim && x !== e) : [], diger = dosyaKartlari(e.dosya).filter((k) => !k.evraklar.includes(e)).slice(0, 8);
  return <div className="wrap py-8"><Crumbs items={[["Ana sayfa", "/"], ["Öğretmen evrakları", "/ogretmen-evraklari"], [e.ad]]} />
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <article className="min-w-0"><h1 className="text-4xl">{m.h1}</h1><p className="mt-3 text-lg">{e.ozet}</p><Link href={hedef} className="btn btn-1 mt-5 !min-h-13 !px-6 text-lg">{v ? "Bu evrakı doldur" : "Ücretsiz üye ol, doldur"}<ArrowRight size={20} aria-hidden /></Link>
        <dl className="mt-8 grid gap-5 rounded-3xl p-6 sm:grid-cols-2" style={{ background: d.renk }}>{([["Ne zaman hazırlanır?", e.zaman], ["Kim doldurur, kime verilir?", e.kim], ["Nereye konur?", d.ad], ["Dayanağı", e.dayanak]] as const).map(([t, x]) => x && <div key={t}><dt className="font-extrabold">{t}</dt><dd>{x}</dd></div>)}</dl>
        <h2 className="mt-10 text-3xl">Evrakta neler hazır geliyor?</h2><p className="mt-1 text-soft">{yil} eğitim öğretim yılı için. Hepsini değiştirebilirsiniz.</p>{e.ornekler && <p className="mt-4 rounded-2xl bg-card p-4 shadow-paper"><b>Baştan sona hazır örnekler:</b> {e.ornekler.map(([ad]) => ad.toLocaleLowerCase("tr")).join(", ")}. Birini seçince yazı alanları dolar, siz yalnızca düzeltirsiniz.</p>}<div className="mt-5"><Icerik e={e} /></div>
        <p className="mt-8 text-sm text-soft">{e.kaynak ? `Kaynak: ${e.kaynak}. ` : "Resmî bir MEB formu değil, düzenleyebileceğiniz bir örnektir. "}Okulunuzun ya da ilçenizin verdiği bir form varsa onu esas alın. minikfikirler bağımsız bir hizmettir, Bakanlık onayı taşımaz.</p></article>
      <aside className="space-y-8 lg:sticky lg:top-24"><figure><img src={`/evrak/${e.slug}.webp`} alt={`${e.ad} örneğinin ilk sayfası`} width={620} height={e.yatay ? 438 : 877} className="h-auto w-full rounded-lg border border-line shadow-lift" /><figcaption className="mt-2 text-sm text-soft">Örnekteki okul ve kişi adları uydurmadır.</figcaption></figure>
        {takim.length > 0 && <nav aria-label="Diğer dönemler"><h2 className="text-xl">Diğer dönemler</h2><ul className="mt-2">{takim.map((x) => <li key={x.slug}><Link href={`/ogretmen-evraklari/${x.slug}`} className="block py-1 font-bold text-nar hover:underline">{x.ad}</Link></li>)}</ul></nav>}
        <nav aria-label={d.ad}><h2 className="text-xl">{d.ad} için</h2><ul className="mt-2">{diger.map((k) => <li key={k.ad}><Link href={`/ogretmen-evraklari/${k.evraklar[0].slug}`} className="block py-1 font-bold hover:text-nar hover:underline">{k.ad}</Link></li>)}</ul></nav></aside>
    </div></div>;
}
