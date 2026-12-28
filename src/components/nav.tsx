"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Bell, ChevronDown, ChevronLeft, ChevronRight, MessageCircle, X } from "lucide-react";
import { signOut } from "@/server/actions/auth";
import { readNotifications } from "@/server/actions/work";
import { cx, fmtDate, safeNext } from "@/lib/utils";

export function NavLinks({ items, mobile }: { items: [string, string, ReactNode?, string[]?][]; mobile?: boolean }) {
  const path = usePathname();
  return items.map(([h, n, icon, also]) => {
    const on = h === "/" || h === "/panel" || h === "/yonetim" ? path === h : [h, ...(also ?? [])].some((x) => path.startsWith(x));
    return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={mobile ? cx("flex min-h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[11px] font-bold sm:text-xs", on ? "text-nar" : "text-soft") : cx("whitespace-nowrap rounded-lg px-2 py-2 font-extrabold xl:px-3", on ? "bg-nar-l text-nar-d" : "text-ink hover:text-nar")}>{icon}{n}</Link>;
  });
}
/** Düğmenin altında açılan kutu: dışarı dokununca, Escape'e basınca veya sayfa değişince kapanır. */
function useDrop() {
  const [open, set] = useState(false), ref = useRef<HTMLDivElement>(null), path = usePathname();
  const [last, setLast] = useState(path);
  if (last !== path) { setLast(path); set(false); }
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && set(false), esc = (e: KeyboardEvent) => e.key === "Escape" && set(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return [open, set, ref] as const;
}
export type Notice = { id: number; title: string; body: string; link: string | null; read_at: string | null; created_at: string };
/** Duyurular ayrı sayfaya gitmeden burada okunur. Kutu açılınca okunmuş sayılır; yeni olanlar bu açılışta işaretli kalır. */
export function Notices({ items, unread }: { items: Notice[]; unread: number }) {
  const [open, set, ref] = useDrop(), [seen, setSeen] = useState(0), [fresh, setFresh] = useState<number[]>([]), [big, setBig] = useState<number | null>(null), top = items[0]?.id ?? 0, n = seen >= top && top ? 0 : unread;
  const toggle = () => { set(!open); if (open) return; const yeni = items.filter((x) => !x.read_at && x.id > seen).map((x) => x.id); setFresh(yeni); setBig(yeni[0] ?? null); setSeen(top); if (n) readNotifications().catch(() => {}); };
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} onClick={toggle} className={cx("btn btn-3 relative", open && "bg-nar-l text-nar")} aria-label={n ? `Duyurular, ${n} okunmamış` : "Duyurular"}><Bell size={22} />{n > 0 && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-nar px-1 text-[11px] font-extrabold text-white">{n > 9 ? "9+" : n}</span>}</button>
      {open && <section aria-label="Duyurular" className="card fixed inset-x-3 top-[4.5rem] flex max-h-[70dvh] flex-col overflow-hidden !shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-13 sm:w-96">
        <div className="flex items-center justify-between border-b border-line py-2 pl-5 pr-2"><h2 className="text-lg">Duyurular</h2><button type="button" onClick={() => set(false)} className="btn btn-3 btn-s" aria-label="Duyuruları kapat"><X size={20} /></button></div>
        {items.length ? <ul className="divide-y divide-line overflow-y-auto overscroll-contain">{items.map((x) => { const on = big === x.id, uzun = x.body.length > 110; return <li key={x.id} className={cx(fresh.includes(x.id) && "bg-gunes-l/60")}>
          <button type="button" aria-expanded={on} onClick={() => setBig(on ? null : x.id)} className="block w-full px-5 pb-2 pt-3.5 text-left hover:text-nar-d"><span className="flex items-baseline justify-between gap-3"><b>{x.title}</b><span className="shrink-0 text-xs text-soft">{fmtDate(x.created_at, { day: "numeric", month: "short" })}</span></span>{x.body && <span className={cx("mt-1 block whitespace-pre-line text-soft", !on && "line-clamp-2")}>{x.body}</span>}{uzun && !on && <span className="mt-0.5 block text-sm font-bold text-nar">Devamını oku</span>}</button>
          <div className="px-5 pb-3">{x.link && on && <Link href={safeNext(x.link)} onClick={() => set(false)} className="btn btn-2 btn-s">İlgili sayfayı aç</Link>}</div></li>; })}</ul> : <p className="px-5 py-8 text-center text-soft">Henüz duyuru yok. Yeni içerik ve üyelik haberleri burada görünür.</p>}
      </section>}
    </div>
  );
}
const WA = "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z", WA_KEY = "mf-destek-kapali";
/** Küçültülünce sayfanın kenarında ok olarak kalır; oka dokununca geri gelir. Tercih bu cihazda hatırlanır. */
export function WhatsApp({ href }: { href: string }) {
  const kapali = useSyncExternalStore((f) => { window.addEventListener(WA_KEY, f); return () => window.removeEventListener(WA_KEY, f); }, () => { try { return localStorage.getItem(WA_KEY) === "1"; } catch { return false; } }, () => null), path = usePathname();
  if (kapali === null || /^\/panel\/(tasarla|oyunlarim)\/./.test(path)) return null;
  const ayarla = (v: "0" | "1") => { try { localStorage.setItem(WA_KEY, v); } catch {} window.dispatchEvent(new Event(WA_KEY)); };
  if (kapali) return <button type="button" onClick={() => ayarla("0")} aria-label="WhatsApp destek düğmesini aç" title="WhatsApp destek" className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-0 z-30 grid h-12 w-8 place-items-center rounded-l-xl bg-[#1f9d55] text-white shadow-lift transition-[width] hover:w-10 hover:bg-[#178246] lg:bottom-6 print:hidden"><ChevronLeft size={20} strokeWidth={3} aria-hidden /></button>;
  return (
    <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-30 lg:bottom-5 lg:right-5 print:hidden">
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp destek hattına yazın" title="WhatsApp destek" className="grid h-13 w-13 place-items-center rounded-full bg-[#1f9d55] text-white shadow-lift transition hover:bg-[#178246]"><svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden><path d={WA} /></svg></a>
      <button type="button" aria-label="WhatsApp destek düğmesini küçült" title="Küçült" onClick={() => ayarla("1")} className="absolute -left-3 -top-3 grid h-8 w-8 place-items-center rounded-full"><span className="grid h-5.5 w-5.5 place-items-center rounded-full border border-line bg-card text-soft shadow-paper hover:text-nar"><ChevronRight size={14} strokeWidth={3} /></span></button>
    </div>
  );
}
export function ProfileMenu({ name, premium, staff, destek }: { name: string; premium: boolean; staff: boolean; destek?: string }) {
  const [open, set, ref] = useDrop();
  const links = [["Profil bilgilerim", "/panel/profil"], ["Üyeliğim", "/panel/uyelik"], ["Favorilerim", "/panel/favoriler"], ["Planlarım", "/panel/planla"], ["Tasarımlarım", "/panel/tasarla"], ["Oyunlarım", "/panel/oyunlarim"], ["Evraklarım", "/panel/evraklar"], ["İndirme geçmişim", "/panel/indirmeler"], ["Şifre değiştir", "/panel/profil#sifre"], ...(staff ? [["Yönetim paneli", "/yonetim"]] : [])];
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-label="Profil menüsü" onClick={() => set(!open)} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 hover:bg-nar-l"><span className="grid h-9 w-9 place-items-center rounded-full bg-deniz font-extrabold text-white">{name[0]?.toLocaleUpperCase("tr")}</span><ChevronDown size={16} className="hidden sm:block" /></button>
      {open && <div className="card absolute right-0 top-13 w-60 p-2 !shadow-lift"><p className="px-3 pb-2 pt-1.5"><span className="block truncate font-extrabold">{name}</span><span className="text-sm text-soft">{premium ? "Premium üye" : "Ücretsiz üye"}</span></p>{links.map(([n, h]) => <Link key={h} href={h} onClick={() => set(false)} className="block rounded-lg px-3 py-2 font-bold hover:bg-nar-l hover:text-nar">{n}</Link>)}{destek && <a href={destek} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 font-bold hover:bg-nar-l hover:text-nar"><MessageCircle size={17} />WhatsApp destek</a>}<form action={signOut} className="mt-1 border-t border-line pt-1"><button className="w-full rounded-lg px-3 py-2 text-left font-bold hover:bg-nar-l hover:text-nar">Çıkış yap</button></form></div>}
    </div>
  );
}
