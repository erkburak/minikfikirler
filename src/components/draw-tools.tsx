"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { drawGroups, imageKey, missingImages, visualUrl } from "@/lib/activity";
import type { ActData } from "@/lib/activity-sema";
import type { Result } from "@/lib/utils";
import * as S from "@/server/actions/studio";
import { useToast } from "./client";

export const tl = (n: number) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: n < 100 ? 2 : 0 })} TL`;
type Fail = { subject: string; why: string; path?: string };
type Step = (g: string[]) => Promise<Result<{ drawn: { subject: string; path: string }[]; failed: Fail[] }>>;
/** Grupları sırayla çizdirir. Durdurulunca elindeki grup biter, sonraki başlamaz. */
export function useDrawing() {
  const [live, setLive] = useState<{ done: number; total: number } | null>(null), [failed, setFailed] = useState<Fail[]>([]), stop = useRef(false), toast = useToast();
  const start = async (groups: string[][], step: Step, each?: (d: { subject: string; path: string }[]) => void) => {
    stop.current = false; const bad: Fail[] = [], total = groups.flat().length; let done = 0, drawn = 0; setFailed([]); setLive({ done, total });
    for (const g of groups) {
      if (stop.current) break; let r; try { r = await step(g); } catch { toast("Bağlantı koptu. Kaldığınız yerden yeniden başlatabilirsiniz.", false); break; }
      if (!r.ok) { toast(r.error, false); break; } bad.push(...r.data.failed); drawn += r.data.drawn.length; done += g.length; each?.(r.data.drawn); setFailed([...bad]); setLive({ done, total });
    }
    setLive(null); return { drawn, bad };
  };
  return { live, failed, start, halt: () => { stop.current = true; toast("Sıradaki grup bitince duracak."); } };
}
export const Progress = ({ live, halt }: { live: { done: number; total: number }; halt: () => void }) => <div role="status"><p className="font-extrabold">{live.done} / {live.total} çizim işlendi</p><p className="text-sm">Bir grup yaklaşık bir dakika sürebilir. Bitene kadar bu sayfayı açık tutun.</p><progress className="mt-2 h-3 w-full accent-yaprak" max={live.total} value={live.done} /><button type="button" className="btn btn-2 btn-s mt-2" onClick={halt}>Durdur</button></div>;
export const Fails = ({ list, use }: { list: Fail[]; use?: (f: Fail) => void }) => list.length ? <div className="mt-3 text-sm"><p className="font-bold">Gözden geçirilecek çizimler</p><ul className="mt-1 space-y-2">{list.map((f) => <li key={f.subject} className="flex items-center gap-3">{f.path && <img src={visualUrl(f.path)} alt={f.subject} className="h-20 w-20 shrink-0 rounded-lg border border-line bg-white object-contain" />}<span><b>{f.subject}:</b> {f.why}{f.path && use && <button type="button" className="btn btn-2 btn-s mt-1 block" onClick={() => use(f)}>Bunu kullan</button>}</span></li>)}</ul></div> : null;

/** Etkinliğin bütün eksik çizimlerini tek tuşla tamamlar. */
export function DrawAll({ id, d, price, onDrawn, onEnd }: { id: string; d: ActData; price?: number; onDrawn: (m: Record<string, string>) => void; onEnd: (m: Record<string, string>) => Promise<void> }) {
  const { live, failed, start, halt } = useDrawing(), miss = missingImages(d), alone = failed.filter((f) => miss.some((m) => imageKey(m) === imageKey(f.subject))).map((f) => f.subject), groups = alone.length ? [...Array.from({ length: Math.ceil(alone.length / 4) }, (_, i) => alone.slice(i * 4, i * 4 + 4)), ...drawGroups(d, alone.map(imageKey))] : drawGroups(d); if (!live && !miss.length) return null;
  const go = async () => { const all: Record<string, string> = {}; await start(groups, (g) => S.drawBatch(id, g), (x) => { const m = Object.fromEntries(x.map((y) => [imageKey(y.subject), y.path])); Object.assign(all, m); onDrawn(m); }); if (Object.keys(all).length) await onEnd(all); };
  return <div className="rounded-xl bg-yaprak-l p-4">{live ? <Progress live={live} halt={halt} /> : <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-extrabold">{miss.length} çizim eksik</p><p className="text-sm">Önce kütüphaneye bakılır, bulunamayanlar çizdirilir. {price ? `En çok yaklaşık ${tl(groups.length * price)}.` : `En çok ${groups.length} çizim hakkı kullanır.`}</p></div><button type="button" className="btn btn-1" onClick={go}><Sparkles size={18} />{alone.length ? "Kalanları yeniden dene" : "Eksik çizimlerin hepsini çiz"}</button></div>}<Fails list={failed.filter((f) => miss.some((m) => imageKey(m) === imageKey(f.subject)))} use={live ? undefined : (f) => { const m = { [imageKey(f.subject)]: f.path! }; onDrawn(m); void onEnd(m); }} /></div>;
}
