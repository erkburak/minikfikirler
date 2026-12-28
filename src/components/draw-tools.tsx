"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { drawGroups, imageKey, missingImages, visualUrl, type ActData } from "@/lib/activity";
import { DRAW_LISTS } from "@/lib/draw-lists";
import { cx, type Result } from "@/lib/utils";
import * as S from "@/server/actions/studio";
import { Modal, useAction, useToast } from "./client";
import { AssetCard, type Asset } from "./studio-admin";

export const tl = (n: number) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: n < 100 ? 2 : 0 })} TL`;
type Fail = { subject: string; why: string; path?: string };
type Step = (g: string[]) => Promise<Result<{ drawn: { subject: string; path: string }[]; failed: Fail[] }>>;
/** Grupları sırayla çizdirir. Durdurulunca elindeki grup biter, sonraki başlamaz. */
function useDrawing() {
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
const Progress = ({ live, halt }: { live: { done: number; total: number }; halt: () => void }) => <div role="status"><p className="font-extrabold">{live.done} / {live.total} çizim işlendi</p><p className="text-sm">Bir grup yaklaşık bir dakika sürebilir. Bitene kadar bu sayfayı açık tutun.</p><progress className="mt-2 h-3 w-full accent-yaprak" max={live.total} value={live.done} /><button type="button" className="btn btn-2 btn-s mt-2" onClick={halt}>Durdur</button></div>;
const Fails = ({ list, use }: { list: Fail[]; use?: (f: Fail) => void }) => list.length ? <div className="mt-3 text-sm"><p className="font-bold">Gözden geçirilecek çizimler</p><ul className="mt-1 space-y-2">{list.map((f) => <li key={f.subject} className="flex items-center gap-3">{f.path && <img src={visualUrl(f.path)} alt={f.subject} className="h-20 w-20 shrink-0 rounded-lg border border-line bg-white object-contain" />}<span><b>{f.subject}:</b> {f.why}{f.path && use && <button type="button" className="btn btn-2 btn-s mt-1 block" onClick={() => use(f)}>Bunu kullan</button>}</span></li>)}</ul></div> : null;

/** Etkinliğin bütün eksik çizimlerini tek tuşla tamamlar. */
export function DrawAll({ id, d, price, onDrawn, onEnd }: { id: string; d: ActData; price?: number; onDrawn: (m: Record<string, string>) => void; onEnd: (m: Record<string, string>) => Promise<void> }) {
  const { live, failed, start, halt } = useDrawing(), miss = missingImages(d), alone = failed.filter((f) => miss.some((m) => imageKey(m) === imageKey(f.subject))).map((f) => f.subject), groups = alone.length ? [...Array.from({ length: Math.ceil(alone.length / 4) }, (_, i) => alone.slice(i * 4, i * 4 + 4)), ...drawGroups(d, alone.map(imageKey))] : drawGroups(d); if (!live && !miss.length) return null;
  const go = async () => { const all: Record<string, string> = {}; await start(groups, (g) => S.drawBatch(id, g), (x) => { const m = Object.fromEntries(x.map((y) => [imageKey(y.subject), y.path])); Object.assign(all, m); onDrawn(m); }); if (Object.keys(all).length) await onEnd(all); };
  return <div className="rounded-xl bg-yaprak-l p-4">{live ? <Progress live={live} halt={halt} /> : <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-extrabold">{miss.length} çizim eksik</p><p className="text-sm">Önce kütüphaneye bakılır, bulunamayanlar çizdirilir. {price ? `En çok yaklaşık ${tl(groups.length * price)}.` : `En çok ${groups.length} çizim hakkı kullanır.`}</p></div><button type="button" className="btn btn-1" onClick={go}><Sparkles size={18} />{alone.length ? "Kalanları yeniden dene" : "Eksik çizimlerin hepsini çiz"}</button></div>}<Fails list={failed.filter((f) => miss.some((m) => imageKey(m) === imageKey(f.subject)))} use={live ? undefined : (f) => { const m = { [imageKey(f.subject)]: f.path! }; onDrawn(m); void onEnd(m); }} /></div>;
}

/** Yönetim: ortak kütüphane için toplu çizim. */
export function LibraryDraw({ price, kur, have }: { price: number; kur: number; have: string[] }) {
  const { live, failed, start, halt } = useDrawing(), [text, setText] = useState(""), [tag, setTag] = useState(""), [ask, setAsk] = useState(false), toast = useToast(), router = useRouter(), old = new Set(have.map(imageKey));
  const all = [...new Map(text.split(/[\n,]/).map((x) => x.trim()).filter((x) => x.length > 1).map((x) => [imageKey(x), x])).values()], list = all.filter((x) => !old.has(imageKey(x))).slice(0, 80), groups = Array.from({ length: Math.ceil(list.length / 4) }, (_, i) => list.slice(i * 4, i * 4 + 4)), cost = groups.length * price * kur;
  const go = async () => { setAsk(false); const r = await start(groups, (g) => S.drawLibrary(g, tag)); toast(`${r.drawn} çizim hazır. Kullanıma girmeleri için aşağıdan onaylayın.`, r.drawn > 0); setText(r.bad.filter((b) => !b.path).map((b) => b.subject).join("\n")); router.refresh(); };
  return <section className="card mb-6 space-y-4 p-5"><div><h2 className="text-xl">Toplu çizim</h2><p className="text-sm text-soft">Kütüphaneye giren çizim sonraki etkinliklerde ücretsiz yeniden kullanılır. Dört çizim tek seferde üretildiği için maliyet dörtte bire iner.</p></div>
    {live ? <div className="rounded-xl bg-yaprak-l p-4"><Progress live={live} halt={halt} /></div> : <><div><p className="label">Hazır listeler</p><div className="flex flex-wrap gap-2">{Object.entries(DRAW_LISTS).map(([k, l]) => <button key={k} type="button" className="btn btn-2 btn-s capitalize" onClick={() => { setText(l.join("\n")); setTag(k); }}>{k} ({l.length})</button>)}</div></div>
      <div className="grid gap-4 sm:grid-cols-[1fr_14rem]"><label><span className="label">Neler çizilsin?</span><textarea className="input min-h-32" value={text} onChange={(e) => setText(e.target.value)} placeholder={"kedi\nköpek\nmutlu çocuk"} /><span className="mt-1 block text-sm text-soft">Her satıra bir konu. Bir seferde en çok 80.</span></label><label><span className="label">Etiket</span><input className="input" maxLength={40} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="hayvanlar" /></label></div>
      {all.length > 0 && <p>{all.length - list.length > 0 && `${all.length - list.length} konu kütüphanede var veya sınırı aşıyor, atlanacak. `}<b>{list.length} yeni çizim</b>{list.length > 0 && <>, yaklaşık <b>{price ? tl(cost) : "fiyat girilmemiş"}</b></>}</p>}<button type="button" className="btn btn-1" disabled={!list.length || !price} onClick={() => setAsk(true)}><Sparkles size={18} />Çizdir</button>{!price && <p className="text-sm text-nar-d">Önce Yapay zekâ sayfasında çizim fiyatını tamamlayın.</p>}</>}
    <Fails list={failed} /><Modal open={ask} onClose={() => setAsk(false)} title="Toplu çizimi onaylayın"><p><b>{list.length}</b> çizim, <b>{groups.length}</b> üretim çağrısıyla hazırlanacak.</p><p className="mt-2 text-lg">Tahmini maliyet: <b>{tl(cost)}</b></p><p className="mt-1 text-sm text-soft">Başarısız çizimler kendiliğinden yeniden denenmez; tutar bu yüzden kendiliğinden artmaz.</p><div className="mt-5 flex justify-end gap-2"><button type="button" className="btn btn-2" onClick={() => setAsk(false)}>Vazgeç</button><button type="button" className="btn btn-1" onClick={go}>Onaylıyorum, başlat</button></div></Modal></section>;
}
/** Çizimleri tek tek veya seçerek onaylama. */
export function AssetGrid({ rows, sources, pending }: { rows: Asset[]; sources: [string, string][]; pending: boolean }) {
  const [sel, setSel] = useState<string[]>([]), [run, busy] = useAction(), on = sel.filter((p) => rows.some((r) => r.path === p)), act = (status: "onaylandi" | "reddedildi") => run(() => S.setVisuals(on, status), { ok: status === "onaylandi" ? "Seçilenler kütüphaneye eklendi." : "Seçilenler reddedildi.", done: () => setSel([]) });
  return <>{pending && <div className="mb-4 flex flex-wrap items-center gap-2"><button type="button" className="btn btn-2 btn-s" onClick={() => setSel(on.length === rows.length ? [] : rows.map((r) => r.path))}>{on.length === rows.length ? "Seçimi kaldır" : `Tümünü seç (${rows.length})`}</button><button type="button" className="btn btn-1 btn-s" disabled={busy || !on.length} onClick={() => act("onaylandi")}>Seçilenleri onayla ({on.length})</button><button type="button" className="btn btn-3 btn-s" disabled={busy || !on.length} onClick={() => act("reddedildi")}>Seçilenleri reddet</button><span className="text-sm text-soft">Onaylamadan önce her çizime göz atın; yapay zekâ kontrolü hata kaçırabilir.</span></div>}
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-6">{rows.map((a) => <AssetCard key={a.path + a.status} a={a} sources={sources} pick={pending ? <label className={cx("flex min-h-10 cursor-pointer items-center gap-2 border-b border-line px-3 text-sm font-bold", sel.includes(a.path) && "bg-yaprak-l")}><input type="checkbox" className="h-4 w-4 accent-yaprak" checked={sel.includes(a.path)} onChange={(e) => setSel(e.target.checked ? [...sel, a.path] : sel.filter((p) => p !== a.path))} aria-label={`${a.title}: seç`} />Seç</label> : undefined} />)}</ul></>;
}
