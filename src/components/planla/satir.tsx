"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, Check, Trash2 } from "lucide-react";
import { planFarki, type PlanFarki } from "@/server/actions/plan";
import { ALANLAR, DAYS, isAlan, itemKind, itemParts } from "@/lib/plans";
import type { PlanItem } from "@/lib/plan-sema";
import { cx, fold } from "@/lib/utils";
import { AcBaglantisi } from "./ortak";

export const metinYap = (baslik: string, govde: string) => { const b = baslik.replace(/[:\n]+/g, " ").replace(/\s+/g, " ").trim(), g = govde.trim(); return (b && g ? `${b}: ${g}` : b || g).slice(0, 2000); };
/** Bir satırın başlığını, açıklamasını ve alanını düzenler. */
export function SatirDuzenle({ x, onKaydet, onVazgec }: { x: PlanItem; onKaydet: (x: PlanItem) => void; onVazgec: () => void }) {
  const [b, g] = itemParts(x.text), k = itemKind(x), tekParca = k === "soru" || b.length > 90, [baslik, setB] = useState(tekParca ? "" : b), [govde, setG] = useState(tekParca ? x.text : g), [alan, setAlan] = useState(x.alan ?? "oyun"), metin = tekParca ? govde.trim().slice(0, 2000) : metinYap(baslik, govde);
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (metin) onKaydet({ ...x, text: metin, ...(k === "etkinlik" ? { alan } : {}) }); }}>
    {!tekParca && <label className="block"><span className="label">Etkinliğin adı</span><input autoFocus className="input" value={baslik} maxLength={90} onChange={(e) => setB(e.target.value)} /></label>}
    <label className="block"><span className="label">{k === "soru" ? "Sohbet sorusu" : "Nasıl yapılır?"}</span><textarea autoFocus={tekParca} className="input field-sizing-content min-h-28 leading-relaxed" value={govde} maxLength={1900} onChange={(e) => setG(e.target.value)} /></label>
    {k === "etkinlik" && <fieldset><legend className="label">Alanı</legend><div className="flex flex-wrap gap-1.5">{Object.entries(ALANLAR).map(([a, [n, r]]) => <button key={a} type="button" aria-pressed={alan === a} onClick={() => setAlan(a)} className={cx("rounded-lg border-2 px-2.5 py-1 text-sm font-extrabold", alan === a ? "border-nar" : "border-transparent")} style={{ background: r }}>{n}</button>)}</div></fieldset>}
    <div className="flex gap-2 pt-1"><button className="btn btn-1 btn-s" disabled={!metin}><Check size={16} aria-hidden />Tamam</button><button type="button" className="btn btn-3 btn-s" onClick={onVazgec}>Vazgeç</button></div></form>;
}
/** Haftalık plandaki bir satırın tamamı: okuma, düzenleme, değiştirme, başka güne taşıma */
export function SatirAyrinti({ x, gun, onKaydet, onDegistir, onTasi, onSil }: { x: PlanItem; gun: number; onKaydet: (x: PlanItem) => void; onDegistir: () => void; onTasi: (gun: number) => void; onSil: () => void }) {
  const [duzenle, setDuzenle] = useState(!x.text), [b, g] = itemParts(x.text), k = itemKind(x); if (duzenle) return <SatirDuzenle x={x} onKaydet={onKaydet} onVazgec={() => (x.text ? setDuzenle(false) : onSil())} />;
  return <><p className="text-lg font-extrabold leading-snug">{b}</p>{g && <p className="mt-2 whitespace-pre-line">{g}</p>}
    <div className="mt-5 flex flex-wrap gap-2"><AcBaglantisi x={x} className="btn-1" />{k !== "sayfa" && k !== "oyun" && <button type="button" className="btn btn-2 btn-s" onClick={() => setDuzenle(true)}>Metni düzenle</button>}{k !== "soru" && <button type="button" className="btn btn-2 btn-s" onClick={onDegistir}><ArrowLeftRight size={16} aria-hidden />Başkasıyla değiştir</button>}<button type="button" className="btn btn-3 btn-s" onClick={onSil}><Trash2 size={16} aria-hidden />Sil</button></div>
    <fieldset className="mt-5 border-t border-line pt-4"><legend className="sr-only">Başka güne taşı</legend><p className="label">Günü</p><div className="flex flex-wrap gap-1.5">{DAYS.map((d, i) => <button key={d} type="button" aria-pressed={gun === i} onClick={() => gun !== i && onTasi(i)} className={cx("rounded-lg border px-3 py-1.5 text-sm font-extrabold", gun === i ? "border-nar bg-nar text-white" : "border-line bg-card hover:border-nar")}>{d}</button>)}</div></fieldset></>;
}

type Ref = { surum: string; ciktilar: string[]; bilesenler: string[] };
/** Onaylı eşleştirme farkını öğretmenin seçimine uygular. Plan eski bir program sürümüne bağlıysa dokunulmaz. */
export function ciktiUygula(m: Ref, f: PlanFarki["cikti"]): Ref {
  if (!f || (m.surum && m.surum !== f.surum && m.ciktilar.length)) return m; const u = (k: "ciktilar" | "bilesenler", n: number) => [...new Set([...m[k].filter((x) => !f.cikar[k].includes(x)), ...f.ekle[k]])].slice(0, n), ciktilar = u("ciktilar", 30);
  return { surum: ciktilar.length ? f.surum : "", ciktilar, bilesenler: ciktilar.length ? u("bilesenler", 300) : [] };
}
export function malzemeUygula(metin: string, f: PlanFarki["malzeme"]): string {
  const var1 = metin.split(/[,\n]/).map((x) => x.trim()).filter(Boolean), cik = new Set(f.cikar.map(fold)), l = var1.filter((x) => !cik.has(fold(x))), has = new Set(l.map(fold)), s = [...l, ...f.ekle.filter((x) => !has.has(fold(x)))].join(", "); return (s.charAt(0).toLocaleUpperCase("tr") + s.slice(1)).slice(0, 4000);
}
const oz = (l: PlanItem[]) => l.filter((x) => itemKind(x) === "etkinlik" || x.oyun).map((x) => ({ ...(x.slug ? { slug: x.slug } : {}), ...(x.oyun ? { oyun: x.oyun } : {}), text: x.text.slice(0, 200) }));
/** Etkinlikler değiştikçe malzeme listesini ve onaylı çıktıları arka planda günceller. Bağlantı koparsa sonraki değişiklikte tamamlanır. */
export function useFark(items: PlanItem[], tema: string, yas: string, uygula: (f: PlanFarki) => void) {
  const key = JSON.stringify(oz(items)), son = useRef(key), no = useRef(0), fn = useRef(uygula); useEffect(() => { fn.current = uygula; });
  useEffect(() => { if (son.current === key) return; const n = ++no.current, t = setTimeout(async () => { try { const r = await planFarki({ tema, yas: yas || undefined, once: JSON.parse(son.current), sonra: JSON.parse(key) }); if (n !== no.current || !r.ok) return; son.current = key; fn.current(r.data); } catch { /* sonraki değişiklikte yeniden denenir */ } }, 500); return () => clearTimeout(t); }, [key, tema, yas]);
}
export const alanRengi = (x: PlanItem) => (isAlan(x.alan) ? ALANLAR[x.alan][1] : "#F1ECE4");
