"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, X, XCircle } from "lucide-react";
import type { Result } from "@/lib/utils";
import { cx } from "@/lib/utils";

type Toast = { id: number; text: string; ok: boolean };
const Ctx = createContext<(text: string, ok?: boolean) => void>(() => {});
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, set] = useState<Toast[]>([]);
  const n = useRef(0);
  const show = useCallback((text: string, ok = true) => {
    const id = ++n.current;
    set((l) => [...l.slice(-2), { id, text, ok }]);
    setTimeout(() => set((l) => l.filter((t) => t.id !== id)), ok ? 3500 : 7000);
  }, []);
  return (
    <Ctx value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 lg:bottom-6">
        {list.map((t) => <div key={t.id} role={t.ok ? "status" : "alert"} className={cx("pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl px-4 py-3 font-bold text-white shadow-lift", t.ok ? "bg-yaprak" : "bg-[#a8332b]")}>{t.ok ? <CheckCircle2 size={20} className="shrink-0" /> : <XCircle size={20} className="shrink-0" />}{t.text}</div>)}
      </div>
    </Ctx>
  );
}
/** Server Action çalıştırır; sonucu bildirir. Bağlantı hatalarını da kullanıcıya gösterir. */
export function useAction() {
  const [pending, start] = useTransition(), toast = useToast(), router = useRouter();
  const run = useCallback(<T,>(fn: () => Promise<Result<T>>, o: { ok?: string; refresh?: boolean; done?: (d: T) => void } = {}) => start(async () => {
    let r: Result<T>;
    try { r = await fn(); } catch { toast("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.", false); return; }
    if (!r) return;
    if (!r.ok) { toast(r.error, false); return; }
    if (o.ok) toast(o.ok);
    o.done?.(r.data);
    if (o.refresh !== false) router.refresh();
  }), [router, toast]);
  return [run, pending] as const;
}
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return (
    // "close" olayı gecikmeli gelir; pencere bu arada yeniden açıldıysa eski olay onu kapatmamalı
    <dialog ref={ref} onClose={() => !ref.current?.open && onClose()} onClick={(e) => e.target === ref.current && onClose()} aria-label={title} className={cx("m-auto max-h-[88dvh] w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-card p-0 text-ink shadow-lift backdrop:bg-ink/40", wide ? "max-w-4xl" : "max-w-lg")}>
      {open && <div className="flex max-h-[88dvh] flex-col"><div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="text-lg">{title}</h2><button type="button" onClick={onClose} aria-label="Kapat" className="btn btn-3 btn-s"><X size={20} /></button></div><div className="overflow-y-auto p-5">{children}</div></div>}
    </dialog>
  );
}
export function ConfirmButton({ children, title, text, confirm = "Sil", onConfirm, className, label, disabled }: { children: ReactNode; title: string; text: string; confirm?: string; onConfirm: () => void; className?: string; label?: string; disabled?: boolean }) {
  const [open, set] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} disabled={disabled} onClick={() => set(true)}>{children}</button>
      <Modal open={open} onClose={() => set(false)} title={title}><p className="text-soft">{text}</p><div className="mt-5 flex justify-end gap-2"><button type="button" className="btn btn-2" onClick={() => set(false)}>Vazgeç</button><button type="button" className="btn btn-1" onClick={() => { set(false); onConfirm(); }}>{confirm}</button></div></Modal>
    </>
  );
}
