"use client";
import { useSyncExternalStore } from "react";
import { BellOff } from "lucide-react";
import { cx } from "@/lib/utils";

/** iPhone ve iPad sessizdeyken tarayıcının çaldığı masal ve oyun sesini kısar; sayfa bunu öğrenemez. Oradaki bütün tarayıcılar aynı davrandığı için Safari'ye değil cihaza bakılır. Yeni iPad'ler kendini Mac olarak tanıtır, dokunmatik oluşundan ayrılır. */
export const appleCihazi = (ua: string, dokunma: number): "telefon" | "tablet" | null => /iPhone|iPod/.test(ua) ? "telefon" : /iPad/.test(ua) || (/Macintosh/.test(ua) && dokunma > 1) ? "tablet" : null;

/** Ses çalmadan önce gösterilen kısa hatırlatma; öteki cihazlarda hiç görünmez. */
export function SessizNotu({ className }: { className?: string }) {
  const c = useSyncExternalStore(() => () => {}, () => appleCihazi(navigator.userAgent, navigator.maxTouchPoints), () => null); if (!c) return null;
  return <p className={cx("flex items-center gap-2 text-left text-sm font-bold text-soft", className)}><BellOff size={18} className="shrink-0" aria-hidden />{c === "telefon" ? "Telefonunuz" : "iPad'iniz"} sessizdeyse lütfen sesliye alın.</p>;
}
