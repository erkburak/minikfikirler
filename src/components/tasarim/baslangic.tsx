"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Loader2, RefreshCw } from "lucide-react";
import { cizimUrl } from "@/games/varlik";
import { createDesign } from "@/server/actions/work";
import { cx } from "@/lib/utils";
import { TEMALAR, type Cizim } from "@/scene/cizimler";
import { BICIMLER, kur, oneriSayisi } from "@/scene/duzen";
import { SceneView } from "@/scene/SceneView";
import { TAKVIM_SABLON } from "@/scene/takvim-sablon";
import { useAction } from "../client";
import { CizimPaneli, ucretsizMi } from "./paneller";
import { BOYLAR } from "./islem";
import { takvimOrnegi } from "./takvim-ornek";

/** Biçim kartları: her birinde o biçimin gerçek bir örneği görünür. */
export function BicimSecici({ adlar }: { adlar: Record<string, string> }) {
  const l = useMemo(() => BICIMLER.map((b, i) => ({ b, s: kur({ bicim: b.k, tema: b.tema, baslik: b.baslik, alt: b.alt ?? "", liste: b.liste ?? [], no: [0, 1, 0, 2, 0, 1, 1, 1, 0, 1, 1, 0][i] ?? 0, tohum: 2, ad: (k) => adlar[k] ?? "" }) })), [adlar]);
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">{l.map(({ b, s }) => <li key={b.k}><Link href={`/panel/tasarla?bicim=${b.k}`} className="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-44 place-items-center overflow-hidden bg-gunes-l p-3"><SceneView scene={s} title="" className="max-h-38 max-w-full rounded shadow-paper transition group-hover:scale-105" /></span><span className="p-3"><span className="block font-extrabold leading-tight group-hover:text-nar">{b.ad}</span><span className="mt-0.5 block text-sm text-soft">{b.ne}</span></span></Link></li>)}</ul>;
}
const TANITIM: [string, number][] = [["mevsim", 4], ["kahraman", 5], ["ani", 10], ["deniz", 7]];
export function TakvimTanitim({ premium, href = "/panel/tasarla?bicim=takvim" }: { premium: boolean; href?: string }) {
  const l = useMemo(() => TANITIM.map(([k, a]) => takvimOrnegi(k, a, premium || k === "deniz" ? undefined : ucretsizMi)), [premium]);
  return <Link href={href} className="card group mb-8 grid items-center gap-5 overflow-hidden bg-gunes-l p-5 transition hover:shadow-lift sm:p-7 md:grid-cols-[1fr_1.1fr]"><span><span className="block text-2xl font-extrabold leading-tight sm:text-3xl">2027 takvimi hazırla</span><span className="mt-2 block max-w-md text-soft">Çocukların fotoğraflarını ekleyin, arka planını silin, {TAKVIM_SABLON.length} şablondan birini seçin. Bayramlar ve doğum günleri işaretli gelsin.</span><span className="btn btn-1 mt-4">Takvime başla<ArrowRight size={18} /></span></span><span aria-hidden className="flex justify-center gap-2 sm:gap-3">{l.map((s, i) => <SceneView key={i} scene={s} title="" className={cx("w-1/4 min-w-0 max-w-32 rounded shadow-paper transition duration-300", ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3"][i], "group-hover:rotate-0")} />)}</span></Link>;
}
export function BosSayfalar() {
  const [run, busy] = useAction(), router = useRouter(), [k, setK] = useState("");
  return <div className="flex flex-wrap gap-2">{BOYLAR.map(([ad, w, h]) => <button key={ad} type="button" disabled={busy} onClick={() => { setK(ad); run(() => createDesign({ kind: "serbest", bos: { w, h } }), { refresh: false, done: (d) => router.push(`/panel/tasarla/${d.id}`) }); }} className="btn btn-2">{busy && k === ad ? <Loader2 size={17} className="animate-spin" /> : <span aria-hidden className="border-2 border-current" style={{ width: (w / 1191) * 24 + 3, height: (h / 1191) * 24 + 3 }} />}{ad}</button>)}</div>;
}

/** Seçilen biçim için tema ve yazı sorulur; beğenilen öneri stüdyoda açılır. */
export function Kurucu({ bicim, liste, premium }: { bicim: string; liste: Cizim[]; premium: boolean }) {
  const b = BICIMLER.find((x) => x.k === bicim)!, [tema, setTema] = useState(b.tema), [baslik, setBaslik] = useState(b.baslik), [alt, setAlt] = useState(b.alt ?? ""), [satir, setSatir] = useState((b.liste ?? []).join("\n")), [kart, setKart] = useState<string[]>([]), [tohum, setTohum] = useState(1), [sec, setSec] = useState<number | null>(null), [run, busy] = useAction(), router = useRouter();
  const ad = useMemo(() => { const m = new Map(liste.map((c) => [c.key, c.ad])); return (k: string) => m.get(k) ?? ""; }, [liste]), gorsel = b.listeAd === "cizim";
  const ortak = { bicim: b.k, tema, baslik: baslik.trim() || b.baslik, alt: alt.trim(), liste: gorsel ? kart : satir.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 120), tohum };
  const l = Array.from({ length: oneriSayisi(b) }, (_, no) => kur({ ...ortak, no, acik: premium ? undefined : ucretsizMi, ad }));
  const ac = (no: number) => { setSec(no); run(() => createDesign({ kind: "serbest", istek: { ...ortak, no } }), { refresh: false, done: (d) => router.push(`/panel/tasarla/${d.id}`) }); };
  return <><Link href="/panel/tasarla" className="mb-4 inline-flex min-h-11 items-center gap-1.5 font-extrabold text-nar hover:underline"><ArrowLeft size={18} />Başka bir şey hazırla</Link><h1 className="text-3xl">{b.ad}</h1><p className="mb-6 mt-1 text-soft">Temayı ve yazıyı seçin, beğendiğiniz düzene dokunun. Açılan stüdyoda her şeyi değiştirebilirsiniz.</p>
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_1fr]"><div className="card space-y-5 p-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
      <fieldset><legend className="label">Tema</legend><div className="grid grid-cols-4 gap-2 lg:grid-cols-3">{TEMALAR.map((t) => <button key={t.k} type="button" aria-pressed={tema === t.k} onClick={() => setTema(t.k)} className={cx("relative rounded-xl border-2 px-1 pb-1.5 pt-1 text-xs font-extrabold leading-tight", tema === t.k ? "border-nar bg-nar-l" : "border-line hover:border-nar")}>{/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cizimUrl(t.kahraman)} alt="" loading="lazy" className="mx-auto h-11 w-11 object-contain" />{t.ad}{tema === t.k && <Check size={14} className="absolute right-1 top-1 text-nar" />}</button>)}</div></fieldset>
      <label className="block"><span className="label">{b.k === "flama" ? "Flamada ne yazsın?" : "Başlık"}</span><input className="input" value={baslik} maxLength={b.k === "flama" ? 40 : 80} onChange={(e) => setBaslik(e.target.value)} /></label>
      {b.altAd && <label className="block"><span className="label">{b.altAd}</span><textarea className="input" rows={2} value={alt} maxLength={160} onChange={(e) => setAlt(e.target.value)} /></label>}
      {b.listeAd && !gorsel && <label className="block"><span className="label">{b.listeAd}</span><textarea className="input" rows={8} value={satir} maxLength={4000} onChange={(e) => setSatir(e.target.value)} />{b.k === "isimlik" && <span className="mt-1 block text-sm text-soft">Sınıf listenizi buraya yapıştırabilirsiniz. Yalnızca adları yazın, soyadı gerekmez.</span>}</label>}
      {gorsel && <div><p className="label">Kart çizimleri</p><p className="mb-2 text-sm text-soft">{kart.length ? `${kart.length} çizim seçtiniz.` : "Seçmezseniz temanın çizimleri kullanılır."}{kart.length > 0 && <button type="button" className="ml-2 font-extrabold text-nar" onClick={() => setKart([])}>Temizle</button>}</p><details className="rounded-xl border border-line p-3"><summary className="font-extrabold">Çizim seç</summary><div className="mt-3 max-h-96 overflow-y-auto px-1"><CizimPaneli liste={liste.filter((c) => c.grup !== "Sahneler")} premium={premium} tekil ekle={() => {}} onKilit={() => router.push("/panel/uyelik")} sec={(k) => setKart((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k].slice(0, 40)))} /></div></details></div>}
      {!premium && <p className="rounded-xl bg-gunes-l p-3 text-sm">Öneriler ücretsiz çizimlerle hazırlandı. Premium üyelikte her temanın kendi çizimleri açılır. <Link href="/panel/uyelik" className="font-extrabold text-nar hover:underline">İnceleyin</Link></p>}
    </div>
    <div><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-xl">Size özel öneriler</h2><button type="button" className="btn btn-2 btn-s" onClick={() => setTohum((t) => t + 1)}><RefreshCw size={16} />Başka öner</button></div>
      <ul className={cx("grid gap-4", b.w > b.h ? "sm:grid-cols-2" : "grid-cols-2 xl:grid-cols-4 md:grid-cols-3")}>{l.map((s, i) => <li key={i}><button type="button" disabled={busy} onClick={() => ac(i)} aria-label={`${b.ad}: ${i + 1}. öneriyi düzenle`} className="group relative block w-full overflow-hidden rounded-xl border border-line bg-card shadow-paper transition hover:-translate-y-0.5 hover:border-nar hover:shadow-lift"><SceneView scene={s} title="" className="w-full" />{s.pages.length > 1 && <span className="absolute left-2 top-2 rounded-md bg-ink/80 px-2 py-0.5 text-xs font-extrabold text-white">{s.pages.length} sayfa</span>}<span className={cx("absolute inset-x-0 bottom-0 bg-nar py-2 text-center text-sm font-extrabold text-white transition", busy && sec === i ? "" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100")}>{busy && sec === i ? "Açılıyor..." : "Bunu düzenle"}</span></button></li>)}</ul></div></div></>;
}
