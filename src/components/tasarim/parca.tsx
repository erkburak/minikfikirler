"use client";
import { useId, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { PALETLER } from "@/scene/cizimler";
import { cx } from "@/lib/utils";

/** Stüdyo araç çubuğundaki düğme */
export const Dugme = ({ ad, acik, on, children, disabled, yazi }: { ad: string; acik?: boolean; on: () => void; children: ReactNode; disabled?: boolean; yazi?: boolean }) => <button type="button" aria-label={yazi ? undefined : ad} title={ad} aria-pressed={acik} disabled={disabled} onClick={on} className={cx("inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-extrabold transition disabled:opacity-35", acik ? "bg-nar-l text-nar" : "text-ink hover:bg-nar-l hover:text-nar")}>{children}</button>;
export const Ayrac = () => <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 bg-line" />;

/** Düğmeye bağlı küçük pencere. Tarayıcının açılır pencere katmanında durur; kaydırılan araç çubuğunda kesilmez, dışına dokununca kapanır. */
export function Acilir({ ad, etiket, children, genis }: { ad: string; etiket: ReactNode; children: ReactNode | ((kapat: () => void) => ReactNode); genis?: boolean }) {
  const id = useId(), d = useRef<HTMLButtonElement>(null), k = useRef<HTMLDivElement>(null), kapat = () => document.getElementById(id)?.hidePopover();
  const yer = () => { const b = d.current!.getBoundingClientRect(), p = k.current!, w = p.offsetWidth, h = p.offsetHeight, alt = b.bottom + 6 + h < window.innerHeight - 8; p.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, b.left + b.width / 2 - w / 2))}px`; p.style.top = `${alt ? b.bottom + 6 : Math.max(8, b.top - h - 6)}px`; };
  return <><button ref={d} type="button" popoverTarget={id} aria-label={ad} title={ad} className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-lg px-2 text-sm font-extrabold hover:bg-nar-l hover:text-nar">{etiket}<ChevronDown size={13} className="opacity-60" /></button>
    <div ref={k} id={id} popover="auto" onToggle={(e) => e.newState === "open" && yer()} className={cx("fixed m-0 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line bg-card p-3 text-ink shadow-lift", genis ? "w-72" : "w-60")}>{typeof children === "function" ? children(kapat) : children}</div></>;
}

const TEMEL = ["#2F2E41", "#65627A", "#FFFFFF", "#E5484D", "#F28B36", "#F9CF3A", "#4CA65A", "#1F8172", "#3F7FD0", "#8656B0", "#F28FB0", "#8A5A3C"], PASTEL = [...PALETLER.map((p) => p.zemin), ...PALETLER.map((p) => p.orta)], KOYU = PALETLER.map((p) => p.vurgu);
const RenkGrubu = ({ ad, l, v, on }: { ad: string; l: string[]; v?: string; on: (c: string) => void }) => <><p className="mb-1 mt-2.5 text-xs font-extrabold text-soft first:mt-0">{ad}</p><div className="grid grid-cols-8 gap-1.5">{l.map((c, i) => <button key={i} type="button" aria-label={`Renk ${c}`} aria-pressed={v?.toUpperCase() === c.toUpperCase()} onClick={() => on(c)} className={cx("aspect-square w-full rounded-lg border", v?.toUpperCase() === c.toUpperCase() ? "border-nar ring-2 ring-nar" : "border-line")} style={{ background: c }} />)}</div></>;
export function Renkler({ v, on, yok, kullanilan = [] }: { v?: string; on: (c?: string) => void; yok?: string; kullanilan?: string[] }) {
  return <div>{yok && <button type="button" aria-pressed={!v} onClick={() => on(undefined)} className={cx("btn btn-s mb-2 w-full", !v ? "btn-1" : "btn-2")}>{yok}</button>}{kullanilan.length > 0 && <RenkGrubu ad="Bu tasarımda" l={kullanilan.slice(0, 8)} v={v} on={on} />}<RenkGrubu ad="Canlı" l={TEMEL} v={v} on={on} /><RenkGrubu ad="Koyu" l={KOYU} v={v} on={on} /><RenkGrubu ad="Yumuşak" l={PASTEL} v={v} on={on} />
    <label className="mt-3 flex items-center justify-between gap-2 text-sm font-bold">Başka renk<input type="color" value={/^#[0-9a-f]{6}$/i.test(v ?? "") ? v : "#C4502B"} onChange={(e) => on(e.target.value.toUpperCase())} className="h-9 w-16 cursor-pointer rounded-lg border border-line bg-card p-1" /></label></div>;
}
export const RenkDugme = ({ ad, v, on, yok, kullanilan, harf }: { ad: string; v?: string; on: (c?: string) => void; yok?: string; kullanilan?: string[]; harf?: ReactNode }) => <Acilir ad={ad} etiket={<span className="grid h-6 w-6 place-items-center rounded-md border border-line text-xs" style={v ? { background: v } : { background: "linear-gradient(to top right, #fff 46%, #c4502b 47% 53%, #fff 54%)" }}>{harf}</span>}><p className="mb-2 font-extrabold">{ad}</p><Renkler v={v} on={on} yok={yok} kullanilan={kullanilan} /></Acilir>;
export const Kaydir = ({ ad, v, min, max, adim = 1, on, birim = "" }: { ad: string; v: number; min: number; max: number; adim?: number; on: (v: number) => void; birim?: string }) => <label className="mb-2 block text-sm font-bold last:mb-0"><span className="flex justify-between">{ad}<span className="text-soft">{Math.round(v)}{birim}</span></span><input type="range" min={min} max={max} step={adim} value={v} onChange={(e) => on(Number(e.target.value))} className="mt-1 w-full accent-nar" /></label>;
