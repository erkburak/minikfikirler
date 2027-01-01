"use client";
import Link from "@/components/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ExternalLink, Gamepad2, Lock, Pencil, Plus, Printer, Search } from "lucide-react";
import { planSecenekleri, type Secenek } from "@/server/actions/plan";
import { ALANLAR, itemKind, itemParts, isAlan, type ItemKind } from "@/lib/plans";
import type { PlanItem } from "@/lib/plan-sema";
import { cx, fold } from "@/lib/utils";
import { Modal } from "../client";
import { ArtSvg } from "../art-svg";

/** Seçim ekranlarında kullanılan tema özeti */
export type TemaOzet = { slug: string; ad: string; ozet: string; kapak: string | null; renk: string; art: string; /** Hazır sayfaların resimleri var mı? */ onizleme: boolean };
export const yeniId = () => crypto.randomUUID();
// eslint-disable-next-line @next/next/no-img-element
export const Kapak = ({ t, className }: { t: Pick<TemaOzet, "kapak" | "renk" | "art">; className?: string }) => (t.kapak ? <img src={t.kapak} alt="" loading="lazy" decoding="async" className={cx("object-cover", className)} /> : <span className={cx("grid place-items-center", className)} style={{ background: t.renk }}><ArtSvg art={t.art} className="h-3/5 w-3/5" /></span>);

// eslint-disable-next-line @next/next/no-img-element
export const SayfaResmi = ({ src, className }: { src: string; className: string }) => <img src={src} alt="" loading="lazy" className={cx("shrink-0 border border-line bg-white object-contain", className)} />;

/** Yazı okunur hâlde durur; dokununca düzenlenir. Boşsa yalnızca küçük bir ekleme düğmesi görünür. */
export function Metin({ baslik, value, onChange, ekle, max = 4000, bicim = "metin", className }: { baslik: string; value: string; onChange: (v: string) => void; /** Boşken görünen düğmenin yazısı */ ekle: string; max?: number; bicim?: "metin" | "liste" | "cip" | "akis"; className?: string }) {
  const [ac, setAc] = useState(false), l = value.split("\n").map((x) => x.trim()).filter(Boolean), dolu = l.length > 0;
  if (!ac && !dolu) return <button type="button" className={cx("btn btn-3 btn-s self-start !px-2", className)} onClick={() => setAc(true)}><Plus size={16} aria-hidden />{ekle}</button>;
  return <div className={cx("group/m relative", className)}>
    {ac ? <div><textarea autoFocus aria-label={baslik} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setAc(false)} className="input field-sizing-content min-h-24 leading-relaxed" /><button type="button" className="btn btn-1 btn-s mt-2" onClick={() => setAc(false)}><Check size={16} aria-hidden />Tamam</button></div>
      : <div className="flex items-start gap-1"><div className="min-w-0 flex-1 cursor-text" onClick={() => !getSelection()?.toString() && setAc(true)}>
        {bicim === "cip" ? <ul className="flex flex-wrap gap-1.5">{value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean).map((x, i) => <li key={i} className="rounded-lg bg-paper px-2.5 py-1 text-sm font-bold">{x}</li>)}</ul>
          : bicim === "akis" ? <ol className="relative space-y-4 border-l-2 border-line pl-5">{l.map((x, i) => { const [b, g] = itemParts(x); return <li key={i} className="relative"><span aria-hidden className="absolute -left-[1.69rem] top-1.5 h-3 w-3 rounded-full border-2 border-nar bg-card" /><b className="block">{b}</b>{g && <span>{g}</span>}</li>; })}</ol>
          : bicim === "liste" ? <ul className="space-y-2">{l.map((x, i) => { const [b, g] = itemParts(x); return <li key={i}>{g ? <><b>{b}:</b> {g}</> : x}</li>; })}</ul>
          : <p className="whitespace-pre-line">{value}</p>}</div>
        <button type="button" aria-label={`${baslik}: düzenle`} title="Düzenle" className="-mr-1 -mt-1 shrink-0 rounded-lg p-2 text-soft hover:bg-nar-l hover:text-nar" onClick={() => setAc(true)}><Pencil size={17} /></button></div>}
  </div>;
}
export const Bolum = ({ baslik, children, sag, className, kart = true }: { baslik: string; children: ReactNode; sag?: ReactNode; className?: string; kart?: boolean }) => <section className={className}><div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{baslik}</h2>{sag}</div>{kart ? <div className="card flex flex-col p-4 sm:p-5">{children}</div> : children}</section>;

/** Satırın açılacağı yer: etkinlik sayfası, yazdırılacak PDF ya da tam ekran oyun */
export const satirBaglantisi = (x: PlanItem) => (x.sayfa ? `/api/tema/${x.sayfa.split("/")[0]}/pdf?sayfa=${x.sayfa.split("/")[1]}&ac` : x.oyun ? `/oyunlar/${x.oyun}?tam=1` : x.slug ? `/icerik/${x.slug}` : null);
export const SATIR_ACMA: Record<ItemKind, string> = { sayfa: "Yazdır", oyun: "Tahtada aç", etkinlik: "Etkinliği aç", soru: "" };
export const sayfaResmi = (x: PlanItem, temalar: TemaOzet[]) => { const [s, k] = x.sayfa?.split("/") ?? []; return s && temalar.find((t) => t.slug === s)?.onizleme ? `/temalar/sayfalar/${s}-${k}.webp` : null; };
export const AlanEtiketi = ({ alan }: { alan?: string }) => (isAlan(alan) ? <span className="inline-block rounded-md px-2 py-0.5 text-xs font-extrabold" style={{ background: ALANLAR[alan][1] }}>{ALANLAR[alan][0]}</span> : null);
export function AcBaglantisi({ x, className, kisa }: { x: PlanItem; className?: string; kisa?: boolean }) {
  const u = satirBaglantisi(x), k = itemKind(x), ad = itemParts(x.text)[0]; if (!u) return null; const I = k === "sayfa" ? Printer : k === "oyun" ? Gamepad2 : ExternalLink;
  const ic = <><I size={16} aria-hidden />{!kisa && SATIR_ACMA[k]}</>, o = { className: cx("btn btn-s", className ?? "btn-2"), target: "_blank", "aria-label": `${ad}: ${SATIR_ACMA[k].toLocaleLowerCase("tr")}`, title: SATIR_ACMA[k] };
  return k === "sayfa" ? <a href={u} rel="noopener" {...o}>{ic}</a> : <Link href={u} {...o}>{ic}</Link>;
}

/** Konu seçimi: tema kapakları ve öğretmenin kendi konusu */
export function TemaIzgarasi({ temalar, sec, onSec, ilk = 6 }: { temalar: TemaOzet[]; sec: string; onSec: (slug: string) => void; ilk?: number }) {
  const [hepsi, setHepsi] = useState(false), on = temalar.slice(0, ilk), l = hepsi ? temalar : on.some((t) => t.slug === sec) || !sec ? on : [...on.slice(0, -1), temalar.find((t) => t.slug === sec)!].filter(Boolean);
  return <><div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6">{l.map((t) => <button key={t.slug} type="button" aria-pressed={sec === t.slug} onClick={() => onSec(t.slug)} className={cx("relative flex flex-col overflow-hidden rounded-2xl border-2 bg-card text-left transition", sec === t.slug ? "border-nar shadow-lift" : "border-line hover:border-nar/50")}><Kapak t={t} className="aspect-[8/5] w-full" /><span className="px-2.5 py-2 text-sm font-extrabold leading-tight sm:text-base">{t.ad}</span>{sec === t.slug && <span className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-nar text-white"><Check size={17} aria-hidden /></span>}</button>)}</div>
    {temalar.length > ilk && <button type="button" className="btn btn-2 btn-s mr-2 mt-3" aria-expanded={hepsi} onClick={() => setHepsi(!hepsi)}>{hepsi ? "Daha az göster" : `Bütün temalar (${temalar.length})`}</button>}</>;
}
export function TemaPenceresi({ open, onClose, temalar, sec, onSec, onKonu }: { open: boolean; onClose: () => void; temalar: TemaOzet[]; sec: string; onSec: (t: TemaOzet) => void; onKonu: (konu: string) => void }) {
  const [q, setQ] = useState(""), l = temalar.filter((t) => fold(t.ad).includes(fold(q.trim())));
  return <Modal open={open} onClose={onClose} title="Haftanın konusunu seçin" wide><form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 1) onKonu(q.trim()); }}><input className="input" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Tema arayın ya da kendi konunuzu yazın" aria-label="Tema ya da konu" /><button className="btn btn-2" disabled={q.trim().length < 2}>Bu konuyu yaz</button></form>{l.length ? <TemaIzgarasi temalar={l} sec={sec} ilk={99} onSec={(s) => onSec(temalar.find((t) => t.slug === s)!)} /> : <p className="text-soft">Bu adla hazır tema yok. “Bu konuyu yaz” düğmesiyle kendi konunuzu kullanabilirsiniz.</p>}</Modal>;
}

const TUR = [["etkinlik", "Etkinlikler"], ["sayfa", "Hazır sayfalar"], ["oyun", "Oyunlar"]] as const;
export type SecimIstegi = { tur: (typeof TUR)[number][0]; alan?: string; baslik: string; /** Var olan satırı değiştirirken yalnızca aynı türden seçilir */ sabit?: boolean };
/** Plana eklenecek ya da yerine konacak şeyi seçtirir. Temaya uyanlar önce gelir. */
export function SecimPenceresi({ istek, onClose, tema, temalar, yas, onSec, onYaz, busy, planda }: { /** Plandaki satırlar; yeniden önerilmez */ planda: PlanItem[]; istek: SecimIstegi | null; onClose: () => void; tema: string; temalar: TemaOzet[]; yas: string; onSec: (s: Secenek, tema: string) => void; onYaz?: (alan: string) => void; busy: boolean }) {
  return <Modal open={!!istek} onClose={onClose} title={istek?.baslik ?? ""} wide>{istek && <Secim key={istek.baslik + istek.tur + istek.alan} istek={istek} tema={tema} temalar={temalar} yas={yas} onSec={onSec} onYaz={onYaz} busy={busy} planda={planda} />}</Modal>;
}
function Secim({ istek, tema: ilkTema, temalar, yas, onSec, onYaz, busy, planda }: { planda: PlanItem[]; istek: SecimIstegi; tema: string; temalar: TemaOzet[]; yas: string; onSec: (s: Secenek, tema: string) => void; onYaz?: (alan: string) => void; busy: boolean }) {
  const [tur, setTur] = useState(istek.tur), [alan, setAlan] = useState(istek.alan ?? ""), [tema, setTema] = useState(ilkTema || (istek.tur === "sayfa" ? temalar[0]?.slug ?? "" : "")), [q, setQ] = useState(""), [r, setR] = useState<{ k: string; l: Secenek[]; hata: string } | null>(null), k = JSON.stringify([tur, alan, tema, q, yas]), no = useRef(0);
  useEffect(() => { const n = ++no.current, t = setTimeout(async () => { const [tr, al, te, ar, ya] = JSON.parse(k) as [SecimIstegi["tur"], string, string, string, string]; let x: { l: Secenek[]; hata: string }; try { const c = await planSecenekleri({ tur: tr, alan: al, tema: te, q: ar, yas: ya || undefined }); x = c.ok ? { l: c.data, hata: "" } : { l: [], hata: c.error }; } catch { x = { l: [], hata: "Bağlantı kurulamadı. Tekrar deneyin." }; } if (n === no.current) setR({ k, ...x }); }, q ? 250 : 0); return () => clearTimeout(t); }, [k, q]);
  const yeni = r?.k !== k, var1 = new Set(planda.map((x) => x.sayfa ?? x.oyun ?? itemParts(x.text)[0] + "|" + itemParts(x.text)[1].slice(0, 30))), liste = r?.l.filter((s) => !var1.has(s.item.sayfa ?? s.item.oyun ?? itemParts(s.item.text)[0] + "|" + itemParts(s.item.text)[1].slice(0, 30))) ?? [];
  return <><div className="flex flex-wrap items-center gap-2">{!istek.sabit && <div role="group" aria-label="Ne eklensin?" className="flex rounded-xl bg-paper p-1">{TUR.map(([t, n]) => <button key={t} type="button" aria-pressed={tur === t} onClick={() => { setTur(t); if (t === "sayfa" && !tema) setTema(temalar[0]?.slug ?? ""); }} className={cx("rounded-lg px-3 py-1.5 text-sm font-extrabold", tur === t ? "bg-card text-nar shadow-paper" : "text-soft")}>{n}</button>)}</div>}
    <label className="relative min-w-44 flex-1"><span className="sr-only">Ara</span><Search size={17} className="absolute left-3 top-3.5 text-soft" aria-hidden /><input className="input pl-9" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Ara" /></label>
    <select aria-label="Tema" className="input !w-auto max-w-44" value={tema} onChange={(e) => setTema(e.target.value)}>{tur !== "sayfa" && <option value="">Tema fark etmez</option>}{temalar.map((t) => <option key={t.slug} value={t.slug}>{t.ad}</option>)}</select></div>
    {tur === "etkinlik" && <div className="mt-3 flex flex-wrap gap-1.5">{[["", "Tümü"], ...Object.entries(ALANLAR).map(([a, [n]]) => [a, n])].map(([a, n]) => <button key={a} type="button" aria-pressed={alan === a} onClick={() => setAlan(a)} className={cx("rounded-lg border px-3 py-1.5 text-sm font-extrabold", alan === a ? "border-nar bg-nar text-white" : "border-line bg-card")}>{n}</button>)}</div>}
    <ul className={cx("mt-4 grid gap-2.5 sm:grid-cols-2", yeni && r && "opacity-50")} aria-busy={yeni}>{!r ? <li className="py-8 text-soft">Yükleniyor...</li> : liste.map((s) => <li key={s.anahtar}>{s.kilit ? <Link href="/panel/uyelik" target="_blank" className="flex h-full items-center gap-3 rounded-2xl border border-line p-2.5 opacity-75 hover:opacity-100"><Gorsel s={s} /><Yazi s={s} /></Link> : <button type="button" disabled={busy} onClick={() => onSec(s, tema)} className="flex h-full w-full items-center gap-3 rounded-2xl border border-line p-2.5 text-left transition hover:border-nar hover:shadow-paper disabled:opacity-60"><Gorsel s={s} /><Yazi s={s} /></button>}</li>)}</ul>
    {r && !yeni && !liste.length && <p className="py-6 text-center text-soft">{r.hata || "Burada uygun bir şey bulunamadı. Başka bir alan ya da tema seçin."}</p>}
    {onYaz && tur === "etkinlik" && <button type="button" className="btn btn-2 mt-4 w-full" onClick={() => onYaz(alan)}><Pencil size={17} aria-hidden />Kendi etkinliğimi yazacağım</button>}</>;
}
// eslint-disable-next-line @next/next/no-img-element
const Gorsel = ({ s }: { s: Secenek }) => <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl" style={{ background: s.renk }}>{s.gorsel ? <img src={s.gorsel} alt="" loading="lazy" className={cx("h-full w-full", s.item.sayfa ? "object-contain p-1" : "object-cover")} /> : s.art ? <ArtSvg art={s.art} className="h-14 w-14" /> : <span aria-hidden className="text-2xl font-extrabold text-ink/50">{s.baslik.charAt(0)}</span>}</span>;
const Yazi = ({ s }: { s: Secenek }) => <span className="min-w-0"><span className="block text-xs font-extrabold text-soft">{s.etiket}{s.kilit && <span className="ml-2 inline-flex items-center gap-1 text-[#7a5200]"><Lock size={11} aria-hidden />Premium</span>}</span><span className="block font-extrabold leading-snug">{s.baslik}</span><span className="line-clamp-2 text-sm text-soft">{s.ozet}</span></span>;
