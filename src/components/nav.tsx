"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { signOut } from "@/server/actions/auth";
import { cx } from "@/lib/utils";

export function NavLinks({ items, mobile }: { items: [string, string, ReactNode?, string[]?][]; mobile?: boolean }) {
  const path = usePathname();
  return items.map(([h, n, icon, also]) => {
    const on = h === "/" || h === "/panel" || h === "/yonetim" ? path === h : [h, ...(also ?? [])].some((x) => path.startsWith(x));
    return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={mobile ? cx("flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-bold", on ? "text-nar" : "text-soft") : cx("rounded-lg px-3 py-2 font-extrabold", on ? "bg-nar-l text-nar-d" : "text-ink hover:text-nar")}>{icon}{n}</Link>;
  });
}
export function ProfileMenu({ name, premium, staff }: { name: string; premium: boolean; staff: boolean }) {
  const [open, set] = useState(false), ref = useRef<HTMLDivElement>(null), path = usePathname();
  const [last, setLast] = useState(path);
  if (last !== path) { setLast(path); set(false); }
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && set(false), esc = (e: KeyboardEvent) => e.key === "Escape" && set(false);
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const links = [["Profil bilgilerim", "/panel/profil"], ["Üyeliğim", "/panel/uyelik"], ["Favorilerim", "/panel/favoriler"], ["Planlarım", "/panel/planla"], ["Tasarımlarım", "/panel/tasarla"], ["Oyunlarım", "/panel/oyunlarim"], ["Evraklarım", "/panel/evraklar"], ["İndirme geçmişim", "/panel/indirmeler"], ["Şifre değiştir", "/panel/profil#sifre"], ...(staff ? [["Yönetim paneli", "/yonetim"]] : [])];
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} aria-label="Profil menüsü" onClick={() => set(!open)} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 hover:bg-nar-l"><span className="grid h-9 w-9 place-items-center rounded-full bg-deniz font-extrabold text-white">{name[0]?.toLocaleUpperCase("tr")}</span><ChevronDown size={16} className="hidden sm:block" /></button>
      {open && <div className="card absolute right-0 top-13 w-60 p-2 !shadow-lift"><p className="px-3 pb-2 pt-1.5"><span className="block truncate font-extrabold">{name}</span><span className="text-sm text-soft">{premium ? "Premium üye" : "Ücretsiz üye"}</span></p>{links.map(([n, h]) => <Link key={h} href={h} onClick={() => set(false)} className="block rounded-lg px-3 py-2 font-bold hover:bg-nar-l hover:text-nar">{n}</Link>)}<form action={signOut} className="mt-1 border-t border-line pt-1"><button className="w-full rounded-lg px-3 py-2 text-left font-bold hover:bg-nar-l hover:text-nar">Çıkış yap</button></form></div>}
    </div>
  );
}
