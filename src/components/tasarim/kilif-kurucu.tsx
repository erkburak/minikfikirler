"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/link";
import { ArrowLeft, Loader2, Lock, Users } from "lucide-react";
import { createDesign } from "@/server/actions/work";
import { cx } from "@/lib/utils";
import type { Cizim } from "@/scene/cizimler";
import { adSiniri, arkaYazi, kalip, KILIF_GRUP, KILIF_SABLON, kilifYuzleri, kurKilif, OLCU_SINIR, OLCULER, type KilifSablon } from "@/scene/kilif";
import { SceneView } from "@/scene/SceneView";
import type { KilifIstek, Olcu, Scene } from "@/scene/types";
import { Modal, useAction } from "../client";
import { ucretsizMi } from "./paneller";

/** on ve arka boşsa (null) her şablonun kendi yazısı kullanılır. */
type Form = { on: string | null; arka: string | null; imza: string; adlar: string; olcu: Olcu };
const adListesi = (s: string) => s.split(/[\n,;]/).map((x) => x.trim().replace(/\s+/g, " ").slice(0, 40)).filter(Boolean), cm = (mm: number) => String(mm / 10).replace(".", ","), ALAN = [["en", "En"], ["boy", "Boy"], ["kal", "Kalınlık"]] as const;
const istek = (f: Form, t: KilifSablon): KilifIstek => ({ sablon: t.k, on: f.on?.trim() || t.on, arka: f.arka?.trim() || arkaYazi(t), imza: f.imza.trim(), adlar: adListesi(f.adlar).slice(0, adSiniri(f.olcu)), olcu: f.olcu });
/** Veritabanı alanların sırasını değiştirdiği için tek tek karşılaştırılır. */
const ayniIstek = (a: KilifIstek, b: KilifIstek) => a.sablon === b.sablon && a.on === b.on && a.arka === b.arka && a.imza === b.imza && a.adlar.join("\n") === b.adlar.join("\n") && ALAN.every(([k]) => a.olcu[k] === b.olcu[k]);
const secim = (t: KilifSablon, premium: boolean, ad: (k: string) => string) => ({ acik: premium || t.premium ? undefined : ucretsizMi, ad });
const Kilit = () => <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-gunes px-2 py-0.5 text-xs font-extrabold"><Lock size={11} aria-hidden />Premium</span>;
const Cipler = ({ grup, setGrup, hepsi }: { grup: string; setGrup: (k: string) => void; hepsi?: boolean }) => <>{[...(hepsi ? [["", "Hepsi"]] : []), ...KILIF_GRUP].map(([k, n]) => <button key={k} type="button" aria-pressed={grup === k} onClick={() => setGrup(k)} className={cx("shrink-0 rounded-full border px-3.5 py-2 text-sm font-bold", grup === k ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar")}>{n}</button>)}</>;

/** Santimetreyle yazılan ölçü; geçersizken yazılan kalır, son geçerli ölçü kullanılmaya devam eder. */
function OlcuAlani({ k, ad, olcu, set }: { k: keyof Olcu; ad: string; olcu: Olcu; set: (o: Olcu) => void }) {
  const [yazi, setYazi] = useState(cm(olcu[k])), [az, cok] = OLCU_SINIR[k], oku = (s: string) => Math.round(Number(s.replace(",", ".")) * 10), v = oku(yazi), hata = !yazi.trim() || !(v >= az && v <= cok);
  return <label className="block"><span className="text-sm font-bold">{ad} (cm)</span><input className="input mt-1" inputMode="decimal" value={yazi} maxLength={5} aria-invalid={hata} onChange={(e) => { setYazi(e.target.value); const y = oku(e.target.value); if (e.target.value.trim() && y >= az && y <= cok) set({ ...olcu, [k]: y }); }} />{hata && <span role="alert" className="mt-1 block text-xs font-bold text-nar">{cm(az)} ile {cm(cok)} arası</span>}</label>;
}
function Alanlar({ f, set, t, cocuklar }: { f: Form; set: (f: Form) => void; /** Yazıları örnek gösterilen şablon */ t?: KilifSablon; cocuklar: string[] }) {
  const [elle, setElle] = useState(0), { adet } = kalip(f.olcu), sinir = adSiniri(f.olcu), n = adListesi(f.adlar).length, ayni = (o: Olcu) => ALAN.every(([k]) => o[k] === f.olcu[k]);
  return <div className="space-y-6">
    <fieldset><legend className="mb-1 text-lg font-extrabold">Hediyenin ölçüsü</legend><p className="mb-3 text-sm text-soft">İçine koyacağınız hediyeyi (çikolata, kalem, küçük bir oyuncak) cetvelle ölçüp yazın. Kutu, kolay geçsin diye 1 mm pay bırakılarak hazırlanır.</p>
      <div className="flex flex-wrap gap-2">{OLCULER.map(([ad, o]) => <button key={ad} type="button" aria-pressed={ayni(o)} onClick={() => { set({ ...f, olcu: o }); setElle((x) => x + 1); }} className={cx("rounded-xl border-2 px-3 py-1.5 text-left text-sm", ayni(o) ? "border-nar bg-nar-l" : "border-line hover:border-nar")}><b className="block">{ad}</b>{cm(o.en)} × {cm(o.boy)} cm</button>)}</div>
      <div key={elle} className="mt-3 grid grid-cols-3 gap-2">{ALAN.map(([k, ad]) => <OlcuAlani key={k} k={k} ad={ad} olcu={f.olcu} set={(olcu) => set({ ...f, olcu })} />)}</div>
      <p role="status" className={cx("mt-2 text-sm font-bold", adet ? "text-yaprak" : "text-nar")}>{adet ? `Bir A4 kâğıda ${adet} kutu sığıyor.` : "Bu ölçü A4 kâğıda sığmıyor. Daha küçük bir hediye deneyin."}</p></fieldset>
    <fieldset><legend className="mb-1 text-lg font-extrabold">Çocukların adları</legend><p className="mb-3 text-sm text-soft">Her satıra bir ad yazın; her çocuğa kendi kutusu hazırlanır. Boş bırakırsanız adı elle yazacağınız bir çizgi kalır.</p>
      {cocuklar.length > 0 && <button type="button" className="btn btn-2 btn-s mb-2" onClick={() => set({ ...f, adlar: cocuklar.join("\n") })}><Users size={16} />Sınıf listemi getir ({cocuklar.length})</button>}
      <textarea className="input" rows={6} value={f.adlar} maxLength={2000} aria-label="Çocukların adları" placeholder={"Ada\nZeynep Nur\nKerem"} onChange={(e) => set({ ...f, adlar: e.target.value })} />
      {n > 0 && adet > 0 && <p role="status" className={cx("mt-1 text-sm font-bold", n > sinir ? "text-nar" : "text-yaprak")}>{n > sinir ? `Bir tasarıma en çok ${sinir} ad sığar. Kalan ${n - sinir} ad için ikinci bir tasarım hazırlayın.` : `${n} kutu, ${Math.ceil(n / adet)} sayfa.`}</p>}</fieldset>
    <details open={!!t}><summary className="text-lg font-extrabold">Yazılar ve imza</summary><div className="mt-3 space-y-4">
      <label className="block"><span className="label">Ön yüzdeki yazı</span><input className="input" value={f.on ?? t?.on ?? ""} placeholder={t ? t.on : "Her şablonun kendi yazısı"} maxLength={60} onChange={(e) => set({ ...f, on: e.target.value })} /></label>
      <label className="block"><span className="label">Arkadaki mesaj</span><textarea className="input" rows={4} value={f.arka ?? (t ? arkaYazi(t) : "")} placeholder={t ? arkaYazi(t) : "Her şablonun kendi mesajı"} maxLength={240} onChange={(e) => set({ ...f, arka: e.target.value })} /></label>
      <label className="block"><span className="label">İmza</span><input className="input" value={f.imza} placeholder="Öğretmenin" maxLength={40} onChange={(e) => set({ ...f, imza: e.target.value })} /></label></div></details>
  </div>;
}
/** Katlanmış hâlinin iki yüzü yan yana */
const Yuzler = ({ q, t, premium, ad }: { q: KilifIstek; t: KilifSablon; premium: boolean; ad: (k: string) => string }) => { const s = secim(t, premium, ad); return <>{kilifYuzleri(q, s).map((y, i) => <SceneView key={i} scene={y} title="" className="max-h-full min-w-0 rounded shadow-paper" />)}</>; };
const YAPIM = [["Yazdırın", "Yazdırma penceresinde “Gerçek boyut” ya da %100 seçin. Kalın kâğıt kutuyu sağlam tutar."], ["Kesin", "Dış çizgiden kesin, kesikli çizgilerden katlayın."], ["Yapıştırıp doldurun", "Yan payı yapıştırın, hediyeyi koyun, kapakları içeri kıvırıp kapatın."]];

export function KilifKurucu({ liste, premium, imza, cocuklar, tatil }: { liste: Cizim[]; premium: boolean; imza: string; cocuklar: string[]; /** Yaklaşan yarıyıl tatilinin günleri */ tatil: string }) {
  const [f, setF] = useState<Form>({ on: null, arka: null, imza, adlar: "", olcu: OLCULER[0][1] }), [grup, setGrup] = useState(""), [secili, setSecili] = useState<KilifSablon | null>(null), [run, busy] = useAction(), router = useRouter(), g = useDeferredValue(f);
  const ad = useMemo(() => { const m = new Map(liste.map((c) => [c.key, c.ad])); return (k: string) => m.get(k) ?? ""; }, [liste]), sigar = kalip(g.olcu).adet > 0;
  const kartlar = useMemo(() => !sigar ? [] : KILIF_SABLON.filter((t) => !grup || t.grup === grup).map((t) => <li key={t.k}><button type="button" onClick={() => setSecili(t)} className="card group block h-full w-full overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-lift"><span className="relative flex h-64 items-center justify-center gap-2 bg-gunes-l p-3 sm:h-72"><Yuzler q={istek(g, t)} t={t} premium={premium} ad={ad} />{t.premium && !premium && <Kilit />}</span><span className="block p-3"><span className="block font-extrabold leading-tight group-hover:text-nar">{t.ad}</span><span className="mt-0.5 block text-sm text-soft">{t.ne}</span></span></button></li>), [g, grup, premium, ad, sigar]);
  const tam = secili && sigar ? kurKilif(istek(g, secili), secim(secili, premium, ad)) : null, kilitli = !!secili?.premium && !premium;
  return <><Link href="/panel/tasarla" className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-extrabold text-nar hover:underline"><ArrowLeft size={18} />Başka bir şey hazırla</Link><h1 className="text-3xl">Hediye kutusu hazırla</h1><p className="mb-6 mt-1 max-w-3xl text-soft">Karne günü ve yarıyıl tatili için. {tatil && `${tatil} `}Ölçüyü ve adları yazın, beğendiğiniz kutuya dokunun; açılan stüdyoda her yazıyı ve çizimi değiştirebilirsiniz.</p>
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]"><div className="card p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"><Alanlar f={f} set={setF} cocuklar={cocuklar} /></div>
      <div className="min-w-0"><h2 className="mb-3 text-xl">Kutunuzu seçin</h2><div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] max-lg:-mx-4 max-lg:px-4 lg:flex-wrap"><Cipler grup={grup} setGrup={setGrup} hepsi /></div>
        {sigar ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">{kartlar}</ul> : <p className="card p-6 text-soft">Bu ölçüde kutu A4 kâğıda sığmıyor. Ölçüyü küçültünce şablonlar burada görünür.</p>}
        {!premium && <p className="mt-8 rounded-xl bg-gunes-l p-4 text-sm">{KILIF_SABLON.filter((t) => !t.premium).length} kutu ücretsizdir; PDF alabilir, her yerini değiştirebilirsiniz. Öteki {KILIF_SABLON.filter((t) => t.premium).length} kutu ve bütün çizimler Premium üyelikle açılır. <Link href="/panel/uyelik" className="font-extrabold text-nar hover:underline">İnceleyin</Link></p>}</div></div>
    <Modal open={!!secili} onClose={() => !busy && setSecili(null)} title={secili?.ad ?? ""} wide>{secili && tam && <><div className="mb-4 flex flex-wrap items-center gap-3">{kilitli ? <Link href="/panel/uyelik" className="btn btn-1"><Lock size={17} />Premium ile aç</Link> : <button type="button" disabled={busy} onClick={() => run(() => createDesign({ kind: "serbest", kilif: istek(f, secili) }), { refresh: false, done: (d) => router.push(`/panel/tasarla/${d.id}`) })} className="btn btn-1">{busy && <Loader2 size={18} className="animate-spin" />}{busy ? "Açılıyor" : "Bu kutuyu hazırla"}</button>}<p className="text-sm text-soft">A4, {tam.pages.length} sayfa. Açılınca yazıları, renkleri ve çizimleri değiştirebilirsiniz.</p></div>
      <div className={cx("grid gap-3 rounded-xl bg-paper p-3", tam.w > tam.h ? "sm:grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>{tam.pages.slice(0, 6).map((_, i) => <SceneView key={i} scene={tam} page={i} title={`Sayfa ${i + 1}`} className="w-full rounded shadow-paper" />)}</div>{tam.pages.length > 6 && <p className="mt-2 text-sm text-soft">Burada ilk 6 sayfa görünüyor; PDF’te {tam.pages.length} sayfanın hepsi yer alır.</p>}
      <ol className="mt-5 grid gap-4 sm:grid-cols-3">{YAPIM.map(([a, b], i) => <li key={a}><b>{i + 1}. {a}</b><span className="block text-sm text-soft">{b}</span></li>)}</ol></>}</Modal></>;
}
/** Stüdyoda açık olan kutunun ölçüsünü, yazılarını, adlarını ve şablonunu birlikte değiştirir. */
export function KilifSablonPaneli({ istek: q, premium, ad, uygula, onKilit }: { istek: KilifIstek; premium: boolean; ad: (k: string) => string; uygula: (s: Scene) => void; onKilit: () => void }) {
  const t = KILIF_SABLON.find((x) => x.k === q.sablon) ?? KILIF_SABLON[0], ilk: Form = { on: q.on === t.on ? null : q.on, arka: q.arka === arkaYazi(t) ? null : q.arka, imza: q.imza, adlar: q.adlar.join("\n"), olcu: q.olcu }, [f, setF] = useState(ilk), [grup, setGrup] = useState<string>(t.grup), g = useDeferredValue(f), sigar = kalip(g.olcu).adet > 0, degisti = !ayniIstek(istek(f, t), q);
  const kur = (x: KilifSablon) => uygula(kurKilif(istek(f, x), secim(x, premium, ad)));
  return <><p className="mb-3 text-sm text-soft">Buradaki değişiklik bütün kutuları yeniden kurar; tek tek yaptığınız düzenlemeler taşınmaz. Beğenmezseniz geri alabilirsiniz.</p>
    <details className="mb-4 rounded-xl border border-line p-3"><summary className="font-extrabold">Ölçü, yazılar ve adlar</summary><div className="mt-3"><Alanlar f={f} set={setF} t={t} cocuklar={[]} /></div></details>
    {degisti && <button type="button" disabled={!kalip(f.olcu).adet} onClick={() => (t.premium && !premium ? onKilit() : kur(t))} className="btn btn-1 mb-4 w-full">Bütün kutulara uygula</button>}
    <div className="mb-3 flex flex-wrap gap-1.5"><Cipler grup={grup} setGrup={setGrup} /></div>
    {sigar && <div className="grid grid-cols-2 gap-2">{KILIF_SABLON.filter((x) => x.grup === grup).map((x) => <button key={x.k} type="button" aria-pressed={x.k === t.k} onClick={() => (x.premium && !premium ? onKilit() : kur(x))} className={cx("relative flex flex-col overflow-hidden rounded-xl border-2 text-left", x.k === t.k ? "border-nar" : "border-line hover:border-nar")}><span className="flex h-44 items-center justify-center gap-1 bg-gunes-l p-2"><Yuzler q={istek(g, x)} t={x} premium={premium} ad={ad} /></span><span className="mt-auto block w-full border-t border-line px-2 py-1.5 text-xs font-bold">{x.ad}</span>{x.premium && !premium && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-gunes"><Lock size={11} aria-hidden /></span>}</button>)}</div>}</>;
}
