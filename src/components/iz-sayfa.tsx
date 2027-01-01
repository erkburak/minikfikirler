"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { iz } from "@/lib/iz";

const UYELIK = new Set(["/fiyatlandirma", "/panel/uyelik"]);
let sayfa = 0;
/** Siteye dışarıdan mı gelindi: yenileme ve site içi geçiş yeni ziyaret sayılmaz. Cihazda bunun için bir şey saklanmaz. */
const disaridan = () => { try { return !document.referrer.startsWith(location.origin) && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "navigate"; } catch { return false; } };
export function IzSayfa({ uye }: { uye: boolean }) {
  const yol = usePathname();
  useEffect(() => {
    if (uye) return iz(UYELIK.has(yol) ? "uyelik" : "sayfa");
    if (!sayfa++) { if (disaridan()) iz("ziyaret"); else sayfa++; } else if (sayfa === 2) iz("devam");
    if (UYELIK.has(yol)) iz("uyelik");
  }, [yol, uye]);
  useEffect(() => { if (!uye) return; const f = () => { if (document.visibilityState === "hidden") iz("ayrildi"); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [uye]);
  return null;
}
