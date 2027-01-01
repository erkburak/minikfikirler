"use client";
import { useCallback, useEffect, useState } from "react";
import { Undo2, X } from "lucide-react";
import { CENTERS, haftaAraligi, PLAN_NAMES, type PlanRow } from "@/lib/plans";
import { readPlan, type PlanData } from "@/lib/plan-sema";
import { AGES, cx, fmtDate, mondayOf } from "@/lib/utils";
import { ayDegis, AylikPlan } from "./planla/aylik";
import { GunlukPlan } from "./planla/gunluk";
import { HaftalikPlan } from "./planla/haftalik";
import { Bolum, Kapak, Metin, type TemaOzet } from "./planla/ortak";
import { ArtSvg } from "./art-svg";
import { EditorBar, enSonHal, useAutosave } from "./work";

/** Planı okunur kartlar hâlinde gösterir; her parça yerinde düzenlenir ve kendiliğinden kaydedilir. */
export function PlanEditor({ plan: satir, temalar, bagli }: { plan: PlanRow; temalar: TemaOzet[]; bagli: Record<string, string> }) {
  const [plan] = useState(() => enSonHal(satir)), [title, setTitle] = useState(plan.title), [date, setDate] = useState(plan.plan_date), [age, setAge] = useState(plan.age_group ?? ""), [data, setData] = useState<PlanData[typeof plan.type]>(() => readPlan(plan.type, plan.data)), [geri, setGeri] = useState<{ f: () => void; no: number } | null>(null);
  const save = useAutosave("plans", plan.id, { title, data, plan_date: date, age_group: age || null }), t = plan.type;
  const set = useCallback((f: (d: never) => object) => setData((x) => ({ ...x, ...f(x as never) }) as typeof x), []), onSil = useCallback((f: () => void) => setGeri((g) => ({ f, no: (g?.no ?? 0) + 1 })), []);
  useEffect(() => { if (!geri) return; const z = setTimeout(() => setGeri(null), 8000); return () => clearTimeout(z); }, [geri]);
  const tema = "tema" in data ? temalar.find((x) => x.slug === data.tema) : undefined, tarihYazi = t === "haftalik" ? haftaAraligi(date) : t === "aylik" ? fmtDate(date, { month: "long", year: "numeric" }) : fmtDate(date, { weekday: "long", day: "numeric", month: "long" });
  const tarihDegis = (v: string) => { if (!v) return; const y = t === "aylik" ? `${v}-01` : t === "haftalik" ? mondayOf(v) : v; if (t === "aylik") set((d) => ayDegis(d as PlanData["aylik"], date, y)); setDate(y); };
  return <>
    <EditorBar back="/panel/planla" title={title} onTitle={setTitle} save={save} table="plans" id={plan.id} />
    <div className="wrap py-6">
      <div className="mb-7 flex items-center gap-4 sm:gap-5">{tema && <Kapak t={tema} className="hidden aspect-[8/5] w-44 shrink-0 rounded-2xl sm:block" />}<div className="min-w-0 flex-1"><p className="text-xl font-extrabold sm:text-2xl">{tarihYazi}</p><p className="text-soft">{[PLAN_NAMES[t], tema?.ad].filter(Boolean).join(", ")}</p>
        <div className="mt-2.5 flex flex-wrap gap-2"><label><span className="sr-only">{t === "haftalik" ? "Hafta" : t === "aylik" ? "Ay" : "Tarih"}</span><input type={t === "aylik" ? "month" : "date"} className="input !min-h-10 !w-auto !py-1.5 text-sm font-bold" value={t === "aylik" ? date.slice(0, 7) : date} onChange={(e) => tarihDegis(e.target.value)} /></label><label><span className="sr-only">Yaş grubu</span><select className="input !min-h-10 !w-auto !py-1.5 text-sm font-bold" value={age} onChange={(e) => { setAge(e.target.value); if (t === "gunluk" || t === "haftalik") set((d) => ({ maarif: { ...(d as PlanData["gunluk"]).maarif, bilesenler: [] } })); }}><option value="">Yaş seçilmedi</option>{Object.entries(AGES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div></div></div>
      {t === "gunluk" && <GunlukPlan d={data as PlanData["gunluk"]} set={set as never} yas={age} temalar={temalar} onSil={onSil} />}
      {t === "haftalik" && <HaftalikPlan d={data as PlanData["haftalik"]} set={set as never} tarih={date} yas={age} temalar={temalar} planId={plan.id} bagli={bagli} kaydet={save.flush} onSil={onSil} />}
      {t === "aylik" && <AylikPlan d={data as PlanData["aylik"]} set={set as never} tarih={date} yas={age} temalar={temalar} bagli={bagli} />}
      {t === "merkez" && <MerkezPlan d={data as PlanData["merkez"]} set={set as never} />}
    </div>
    {geri && <div role="status" className="fixed inset-x-0 bottom-24 z-40 mx-auto flex w-fit items-center gap-2 rounded-xl bg-ink py-2 pl-4 pr-2 font-bold text-white shadow-lift md:bottom-6">Plandan çıkarıldı.<button type="button" className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 hover:bg-white/25" onClick={() => { geri.f(); setGeri(null); }}><Undo2 size={16} aria-hidden />Geri al</button><button type="button" aria-label="Kapat" className="rounded-lg p-1.5 hover:bg-white/15" onClick={() => setGeri(null)}><X size={16} /></button></div>}
  </>;
}
function MerkezPlan({ d, set }: { d: PlanData["merkez"]; set: (f: (d: PlanData["merkez"]) => Partial<PlanData["merkez"]>) => void }) {
  return <><Bolum baslik="Amaç"><Metin baslik="Amaç" max={1000} ekle="Amaç yaz" value={d.amac} onChange={(amac) => set(() => ({ amac }))} /></Bolum><ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{CENTERS.map(([k, n, art], i) => { const v = d.merkezler[k] ?? { etkinlik: "", materyal: "" }, up = (p: Partial<typeof v>) => set((x) => ({ merkezler: { ...x.merkezler, [k]: { ...(x.merkezler[k] ?? { etkinlik: "", materyal: "" }), ...p } } })); return <li key={k} className={cx("flex flex-col rounded-3xl p-5", ["bg-gunes-l", "bg-deniz-l", "bg-nar-l", "bg-yaprak-l", "bg-lila-l"][i % 5])}><h2 className="flex items-center gap-3 text-xl"><ArtSvg art={art} className="h-11 w-11 shrink-0" />{n}</h2><Metin className="mt-3 font-bold" baslik={`${n} etkinliği`} max={1500} ekle="Etkinlik yaz" value={v.etkinlik} onChange={(etkinlik) => up({ etkinlik })} /><Metin className="mt-3 text-sm" baslik={`${n} materyalleri`} max={1000} ekle="Malzeme yaz" value={v.materyal} onChange={(materyal) => up({ materyal })} /></li>; })}</ul></>;
}
