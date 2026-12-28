"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, Pencil } from "lucide-react";
import { temaHaftasi } from "@/server/actions/tema";
import { createDesign } from "@/server/actions/work";
import { cx } from "@/lib/utils";
import { useAction } from "./client";

/** Temayı öğretmenin haftalık planına dönüştürür ve planı açar. */
export function HaftaButonu({ slug, yas, signedIn, className }: { slug: string; yas?: string; signedIn: boolean; className?: string }) {
  const [run, busy] = useAction(), [bitti, setBitti] = useState(false), router = useRouter();
  return <button type="button" className={cx("btn btn-1", className)} disabled={busy || bitti} onClick={() => (signedIn ? run(() => temaHaftasi({ slug, yas }), { ok: "Haftalık planınız hazır.", refresh: false, done: (d) => { setBitti(true); router.push(`/panel/planla/${d.id}`); } }) : router.push(`/giris?sonraki=${encodeURIComponent(`/temalar/${slug}`)}`))}><CalendarDays size={20} aria-hidden />{busy || bitti ? "Hazırlanıyor..." : "Haftalık planımı oluştur"}</button>;
}
/** Hazır sayfanın düzenlenebilir bir kopyasını tasarım stüdyosunda açar. */
export function DuzenleButonu({ slug, sayfa, ad }: { slug: string; sayfa: string; ad: string }) {
  const [run, busy] = useAction(), router = useRouter();
  return <button type="button" className="btn btn-3 btn-s !px-2" disabled={busy} aria-label={`${ad}: stüdyoda düzenle`} title="Stüdyoda düzenle" onClick={() => run(() => createDesign({ kind: "serbest", tema: { slug, sayfa } }), { refresh: false, done: (d) => router.push(`/panel/tasarla/${d.id}`) })}><Pencil size={15} aria-hidden />{busy ? "Açılıyor..." : "Düzenle"}</button>;
}
