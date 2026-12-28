"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Pencil, Printer, Search, Users } from "lucide-react";
import type { Bilgi, DosyaKodu } from "@/content/evrak/tipler";
import { cx, fold } from "@/lib/utils";
import { createDocument } from "@/server/actions/evrak";
import { useAction } from "../client";
import { SinifBilgisi } from "./sinif-bilgisi";

export type RafEvrak = { slug: string; ad: string; kisa?: string; hemen: boolean; coklu: boolean };
export type RafKart = { ad: string; ozet: string; dosya: DosyaKodu; resim: string; yatay: boolean; ara: string; evraklar: RafEvrak[] };
export type RafDosya = { kod: DosyaKodu; ad: string; ozet: string; renk: string; koyu: string };

/** Sınıf bilgisi: yazılmadıysa öne çıkan çağrı, yazıldıysa tek satırlık özet */
export function SinifKarti({ bilgi, kayitli }: { bilgi: Bilgi; kayitli: boolean }) {
  const [open, setOpen] = useState(false);
  return <>{kayitli ? <section className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl bg-yaprak-l/70 px-5 py-3.5"><Users size={22} className="shrink-0 text-yaprak" aria-hidden /><p className="min-w-52 flex-1"><b>{[bilgi.okul, bilgi.sinif].filter(Boolean).join(", ") || "Sınıfım"}</b><span className="block text-sm">{bilgi.cocuklar.length ? `${bilgi.cocuklar.length} çocuk, ${bilgi.yil}` : "Sınıf listesi henüz boş"}. Bütün evraklara kendiliğinden gelir.</span></p><button type="button" className="btn btn-2 btn-s" onClick={() => setOpen(true)}><Pencil size={16} aria-hidden />Sınıf bilgilerimi düzenle</button></section>
    : <section className="flex flex-wrap items-center gap-5 rounded-3xl bg-gunes-l p-6 sm:p-7"><div className="min-w-64 flex-1"><h2 className="text-2xl">Önce sınıfınızı bir kez yazın</h2><p className="mt-1.5 max-w-xl">Okul adı, müdür, öğretmen ve sınıf listesi bundan sonra her evrakın başlığına, imza yerine ve çizelgesine kendiliğinden gelir. Bir dakika sürer.</p></div><button type="button" className="btn btn-1 text-lg" onClick={() => setOpen(true)}>Sınıf bilgilerimi yaz</button></section>}
    <SinifBilgisi key={String(open)} bilgi={bilgi} open={open} onClose={() => setOpen(false)} /></>;
}
function Kart({ k, premium, renk }: { k: RafKart; premium: boolean; renk: RafDosya }) {
  const [run, busy] = useAction(), router = useRouter(), ac = (slug: string) => run(() => createDocument(slug), { refresh: false, done: (d) => router.push(`/panel/evraklar/${d.id}`) }), tek = k.evraklar.length === 1 ? k.evraklar[0] : null;
  return <li className="card flex flex-col overflow-hidden">
    <div className={cx("flex h-44 justify-center overflow-hidden", k.yatay ? "items-center" : "items-start pt-5")} style={{ background: renk.renk }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={k.resim} alt="" loading="lazy" decoding="async" width={k.yatay ? 420 : 297} height={k.yatay ? 297 : 420} className={cx("rounded shadow-lift", k.yatay ? "h-auto w-52" : "h-auto w-48")} /></div>
    <div className="flex flex-1 flex-col p-4"><h3 className="text-lg leading-snug">{k.ad}</h3><p className="mt-1 text-[15px] text-soft">{k.ozet}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">{tek ? <>{tek.hemen && <a href={`/api/evrak/${tek.slug}/pdf?ac`} target="_blank" className="btn btn-1 btn-s"><Printer size={16} aria-hidden />Hemen yazdır</a>}{tek.hemen && tek.coklu && premium && <a href={`/api/evrak/${tek.slug}/pdf?ac&cocuklar`} target="_blank" className="btn btn-2 btn-s"><Users size={16} aria-hidden />Bütün sınıfa</a>}<button type="button" disabled={busy} className={cx("btn btn-s", tek.hemen ? "btn-2" : "btn-1")} onClick={() => ac(tek.slug)}><FilePlus2 size={16} aria-hidden />{busy ? "Hazırlanıyor" : tek.hemen ? "Düzenle" : "Doldur"}</button></> : k.evraklar.map((e) => <button key={e.slug} type="button" disabled={busy} className="btn btn-2 btn-s" onClick={() => ac(e.slug)} aria-label={`${e.ad}: doldur`}>{e.kisa}</button>)}</div></div></li>;
}
/** Evraklar gerçek dosya düzeninde: beş dosya, arama ve dosya süzgeci */
export function EvrakRafi({ kartlar, dosyalar, premium }: { kartlar: RafKart[]; dosyalar: RafDosya[]; premium: boolean }) {
  const [q, setQ] = useState(""), [sec, setSec] = useState<DosyaKodu | "">(""), ara = fold(q.trim()), l = kartlar.filter((k) => (!sec || k.dosya === sec) && (!ara || ara.split(/\s+/).every((w) => k.ara.includes(w))));
  return <section><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="text-3xl">Bütün evraklar</h2><label className="relative block w-full sm:w-80"><span className="sr-only">Evrak ara</span><Search size={19} className="absolute left-3.5 top-3.5 text-soft" aria-hidden /><input type="search" className="input pl-11" placeholder="Zümre, izin, gezi, rehberlik" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
    <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Dosyaya göre süz">{[{ kod: "" as const, ad: "Hepsi", renk: "", koyu: "" }, ...dosyalar].map((d) => <button key={d.kod} type="button" aria-pressed={sec === d.kod} onClick={() => setSec(d.kod)} className={cx("min-h-11 shrink-0 rounded-full border-2 px-4 font-extrabold", sec === d.kod ? "border-ink" : "border-transparent hover:border-line")} style={{ background: d.renk || "#ffffff", color: d.koyu || undefined }}>{d.ad}</button>)}</div>
    {!l.length && <p className="mt-6 rounded-2xl bg-card p-6 text-center">Aradığınız evrakı bulamadık. Daha kısa bir sözcükle deneyin; örneğin “izin” ya da “toplantı”.</p>}
    {dosyalar.map((d) => { const m = l.filter((k) => k.dosya === d.kod); return m.length > 0 && <section key={d.kod} id={d.kod} className="mt-8 scroll-mt-24"><h3 className="flex flex-wrap items-baseline gap-x-3 text-2xl"><span className="h-3.5 w-3.5 self-center rounded" style={{ background: d.koyu }} aria-hidden />{d.ad}<span className="text-base font-normal tracking-normal text-soft">{d.ozet}</span></h3><ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{m.map((k) => <Kart key={k.ad} k={k} premium={premium} renk={d} />)}</ul></section>; })}</section>;
}
/** Bu ay gerekenler: dokununca hazırlanmış olarak açılır */
export function SiradaDugme({ slug, children, className }: { slug: string; children: React.ReactNode; className?: string }) {
  const [run, busy] = useAction(), router = useRouter();
  return <button type="button" disabled={busy} aria-busy={busy} className={className} onClick={() => run(() => createDocument(slug), { refresh: false, done: (d) => router.push(`/panel/evraklar/${d.id}`) })}>{children}</button>;
}
