"use client";
import { useState, useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { Cocuk, Eller } from "@/games/figur";
import { SAYI_EN, SAYI_TR, SOZLUK } from "@/games/ingilizce";
import { ingSesYok, sesDinle, soyle } from "@/games/ses";
import { en } from "@/games/varlik";
import { cx } from "@/lib/utils";
import { SessizNotu } from "./sessiz-notu";
import { ArtSvg } from "./art-svg";

/** Cihazda İngilizce okuyacak ses yoksa ve kayıt da yoksa söz yazılı kalır. */
function SesYok() { const yok = useSyncExternalStore(sesDinle, ingSesYok, () => false); return yok ? <p role="status" className="rounded-xl bg-gunes-l px-4 py-2 text-sm font-bold">Bu cihazda İngilizce ses bulunamadı; sözü siz okuyabilirsiniz.</p> : null; }

/** Parmaklara ya da sayılara dokununca eller sayıyı gösterir, sayı İngilizce okunur. */
export function SayiDenemesi() {
  const [n, setN] = useState(3), sec = (x: number) => { setN(x); void soyle(en(`${SAYI_EN[x - 1]}!`)); };
  return <div className="min-w-0 rounded-3xl bg-card p-4 shadow-lift sm:p-6"><div className="flex items-baseline justify-center gap-3" aria-live="polite"><b lang="en" className="text-4xl text-nar-d sm:text-5xl">{SAYI_EN[n - 1]}!</b><span className="text-xl text-soft">{SAYI_TR[n - 1]}</span></div>
    <Eller n={n} iki sayi sec={sec} className="mx-auto mt-1 h-36 min-[420px]:h-44 sm:h-60" />
    <div className="mt-3 grid grid-cols-5 gap-2" role="group" aria-label="Sayı seçin">{SAYI_EN.map((s, i) => <button key={s} type="button" aria-pressed={n === i + 1} aria-label={`${i + 1}, ${s}`} onClick={() => sec(i + 1)} className={cx("min-h-12 rounded-xl text-xl font-extrabold", n === i + 1 ? "bg-ink text-white" : "bg-paper hover:bg-gunes-l")}>{i + 1}</button>)}</div>
    <div className="mt-3 space-y-2"><p className="text-center text-sm font-bold text-soft">Bir sayıya dokunun, birlikte söyleyin.</p><SesYok /><SessizNotu className="justify-center" /></div></div>;
}

/** Oyunlarda geçen sözler; karta dokununca okunur. */
export function Sozluk() {
  const [k, setK] = useState(0), [son, setSon] = useState("");
  return <div><div role="group" aria-label="Sözcük konusu" className="flex flex-wrap gap-2">{SOZLUK.map((x, i) => <button key={x.ad} type="button" aria-pressed={i === k} onClick={() => setK(i)} className={cx("min-h-11 rounded-xl border px-4 font-extrabold", i === k ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar hover:text-nar")}><span lang="en">{x.ad}</span> <span className={cx("font-bold", i === k ? "text-white/85" : "text-soft")}>{x.tr}</span></button>)}</div>
    <div className="mt-3 space-y-2"><SesYok /><SessizNotu /></div>
    {SOZLUK.map((x, i) => <ul key={x.ad} hidden={i !== k} className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">{x.l.map((s) => <li key={s.ing}><button type="button" onClick={() => { setSon(s.ing); void soyle(en(s.ing)); }} aria-label={`Dinle: ${s.ing} ${s.tr}`} className="group relative flex h-full w-full flex-col items-center rounded-2xl border border-line bg-card px-2 pt-4 pb-3 text-center shadow-paper transition hover:shadow-lift">
      <Volume2 size={18} className="absolute top-2.5 right-2.5 text-lila" aria-hidden />
      <span className="grid h-24 place-items-center">{s.art ? <ArtSvg art={s.art} className="h-20 w-20" /> : s.renk ? <span className="h-16 w-16 rounded-full border-4 border-white shadow-lift" style={{ background: s.renk }} /> : s.sayi ? <Eller n={s.sayi} iki={s.sayi > 5} className="h-20" /> : <Cocuk poz={s.poz!} duran={son !== s.ing} className="h-24 w-auto" />}</span>
      <b lang="en" className="mt-2 leading-tight sm:text-lg">{s.ing}</b><span className="text-sm text-soft">{s.tr}</span></button></li>)}</ul>)}</div>;
}
