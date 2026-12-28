"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Download, Loader2, Pencil, Save, Star, Trash2 } from "lucide-react";
import { deleteWork, duplicateWork, favoritePlan, saveWork, type WorkTable } from "@/server/actions/work";
import type { Result } from "@/lib/utils";
import { cx } from "@/lib/utils";
import { ConfirmButton, useAction, useToast } from "./client";

const PDF: Partial<Record<WorkTable, string>> = { plans: "plan", user_designs: "tasarim", teacher_documents: "evrak", user_stories: "hikaye" };
export const pdfUrl = (t: WorkTable, id: string) => `/api/calisma/${PDF[t]}/${id}/pdf`;

type Save = { title: string; data: unknown; plan_date?: string; age_group?: string | null };
/** Bu sekmede en son kaydedilen hâl. Geri tuşuyla dönülen sayfa tarayıcının sakladığı eski veriyle açılır; daha yenisi buradaysa o kullanılır. */
const sonKayit = new Map<string, { at: string; v: Save }>();
export function enSonHal<T extends { id: string; updated_at: string }>(row: T): T { const s = sonKayit.get(row.id); return s && Date.parse(s.at) > Date.parse(row.updated_at) ? { ...row, ...s.v } : row; }
/** Değişiklikten 1,5 sn sonra kaydeder; istekler sıraya girer, en son hâl mutlaka yazılır. */
export function useAutosave(table: WorkTable, id: string, v: Save) {
  const [status, set] = useState<"kayitli" | "bekliyor" | "kaydediliyor" | "hata">("kayitli"), toast = useToast();
  const key = JSON.stringify(v), cur = useRef(key), saved = useRef(key), busy = useRef<Promise<boolean> | null>(null);
  const flush = useCallback(async (): Promise<boolean> => {
    if (busy.current) await busy.current;
    if (cur.current === saved.current) return true;
    const body = cur.current; set("kaydediliyor");
    busy.current = (async () => {
      let r: Result<string>; try { r = await saveWork({ table, id, ...(JSON.parse(body) as Save) }); } catch { r = { ok: false, error: "Bağlantı yok. Değişiklikleriniz bu sayfada duruyor; bağlantı gelince tekrar kaydedin." }; }
      if (r.ok) { saved.current = body; if (r.data) sonKayit.set(id, { at: r.data, v: JSON.parse(body) as Save }); } else toast(r.error, false);
      set(!r.ok ? "hata" : cur.current === body ? "kayitli" : "bekliyor"); return r.ok;
    })();
    const ok = await busy.current; busy.current = null; return ok;
  }, [table, id, toast]);
  useEffect(() => { cur.current = key; if (key === saved.current) return; const t0 = setTimeout(() => set("bekliyor"), 0), t = setTimeout(flush, 1500); return () => { clearTimeout(t0); clearTimeout(t); }; }, [key, flush]);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (cur.current !== saved.current) e.preventDefault(); }; window.addEventListener("beforeunload", f); return () => { window.removeEventListener("beforeunload", f); if (cur.current !== saved.current) void flush(); }; }, [flush]);
  // Telefonda başka uygulamaya geçince sekme uyarısız kapanabilir; gizlenirken beklemeden kaydedilir.
  useEffect(() => { const f = () => { if (document.visibilityState === "hidden" && cur.current !== saved.current) void flush(); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [flush]);
  return { status, flush };
}
export function EditorBar({ back, title, onTitle, save, table, id, children }: { back: string; title: string; onTitle: (s: string) => void; save: ReturnType<typeof useAutosave>; table: WorkTable; id: string; children?: React.ReactNode }) {
  const [dl, start] = useTransition();
  return (
    <div className="sticky top-16 z-30 border-b border-line bg-paper/95 backdrop-blur"><div className="wrap flex flex-wrap items-center gap-1 py-2.5 sm:gap-2">
      <Link href={back} className="btn btn-3 btn-s" aria-label="Listeye dön"><ArrowLeft size={20} /></Link>
      <input value={title} onChange={(e) => onTitle(e.target.value)} maxLength={160} aria-label="Başlık" className="min-h-11 min-w-20 flex-1 rounded-lg border border-transparent bg-transparent px-2 text-lg sm:min-w-32 font-extrabold hover:border-line focus:bg-card" />
      <button type="button" onClick={() => save.flush()} className={cx("btn btn-3 btn-s", save.status === "hata" && "!text-nar")} aria-live="polite">{save.status === "kaydediliyor" ? <><Loader2 size={17} className="animate-spin" /><span className="max-sm:sr-only">Kaydediliyor</span></> : save.status === "kayitli" ? <><Check size={17} /><span className="max-sm:sr-only">Kaydedildi</span></> : save.status === "hata" ? "Tekrar kaydet" : <><Save size={17} className="sm:hidden" /><span className="max-sm:sr-only">Kaydet</span></>}</button>
      {children}
      {table in PDF && <button type="button" disabled={dl} onClick={() => start(async () => { if (await save.flush()) window.location.assign(pdfUrl(table, id)); })} className="btn btn-1 btn-s"><Download size={18} /><span>PDF<span className="max-sm:sr-only"> indir</span></span></button>}
    </div></div>
  );
}
export function RowActions({ table, id, title, href, fav }: { table: WorkTable; id: string; title: string; href: string; fav?: boolean }) {
  const [run, busy] = useAction(), router = useRouter(), b = "btn btn-3 btn-s !px-2.5";
  return (
    <div className="flex items-center">
      {fav !== undefined && <button type="button" disabled={busy} className={cx(b, fav && "!text-[#b57c00]")} aria-pressed={fav} aria-label={fav ? "Favoriden çıkar" : "Favorile"} title={fav ? "Favoriden çıkar" : "Favorile"} onClick={() => run(() => favoritePlan(id, !fav), { ok: fav ? "Favoriden çıkarıldı." : "Favorilere eklendi." })}><Star size={18} fill={fav ? "currentColor" : "none"} /></button>}
      <Link href={href} className={b} aria-label={`${title}: düzenle`} title="Düzenle"><Pencil size={18} /></Link>
      <button type="button" disabled={busy} className={b} aria-label={`${title}: kopyala`} title="Kopyala" onClick={() => run(() => duplicateWork(table, id), { ok: "Kopyası oluşturuldu.", done: (d) => router.push(href.replace(id, d.id)) })}><Copy size={18} /></button>
      {table in PDF && <a href={pdfUrl(table, id)} className={b} aria-label={`${title}: PDF indir`} title="PDF indir"><Download size={18} /></a>}
      <ConfirmButton className={b} label={`${title}: sil`} disabled={busy} title="Silinsin mi?" text={`“${title}” kalıcı olarak silinecek. Bu işlem geri alınamaz.`} onConfirm={() => run(() => deleteWork(table, id), { ok: "Silindi." })}><Trash2 size={18} /></ConfirmButton>
    </div>
  );
}
export function CreateButton({ action, base, children, className, disabled }: { action: () => Promise<Result<{ id: string }>>; base: string; children: React.ReactNode; className?: string; disabled?: boolean }) {
  const [run, busy] = useAction(), router = useRouter();
  return <button type="button" disabled={busy || disabled} aria-busy={busy} className={className} onClick={() => run(action, { refresh: false, done: (d) => router.push(`${base}/${d.id}`) })}>{children}</button>;
}
