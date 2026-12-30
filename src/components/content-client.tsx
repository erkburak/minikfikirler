"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { CalendarPlus, Download, Eye, Heart } from "lucide-react";
import { addToPlan, planChoices, toggleFavorite } from "@/server/actions/content";
import { addGameToPlan } from "@/server/actions/games";
import { DAYS } from "@/lib/plans";
import { cx, fmtDate } from "@/lib/utils";
import { Modal, useAction, useToast } from "./client";

/** Resim inmezse önce `ikinci` adresten yeniden denenir, o da olmazsa yerine `yedek` çizim gelir; kart hiçbir durumda boş kalmaz. */
export function CoverImage({ src, srcSet, sizes, ikinci, yedek, alt, color, fill, hemen }: { src: string; srcSet?: string; sizes?: string; ikinci?: string; yedek: string; alt: string; color?: string; fill?: boolean; hemen?: boolean }) {
  const [n, set] = useState(0), bozuk = () => set((k) => k + 1);
  // eslint-disable-next-line @next/next/no-img-element
  if (n > 1) return <img src={yedek} alt={alt} className="h-[62%] object-contain" />;
  return <span className="absolute inset-0 grid place-items-center overflow-hidden" style={{ background: color }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img key={n} src={n ? (ikinci ?? `${src}${src.includes("?") ? "&" : "?"}yeniden=1`) : src} srcSet={n ? undefined : srcSet} sizes={n ? undefined : sizes} alt={alt} loading={hemen ? "eager" : "lazy"} decoding="async" onError={bozuk}
      // Sayfa hazır olmadan başarısız olan resmin hata olayı kaçar; durumuna bir kez de burada bakılır.
      ref={(i) => { if (i?.complete && i.currentSrc && !i.naturalWidth) bozuk(); }} className={fill ? "h-full w-full object-cover" : "mt-[16%] w-[62%] self-start rounded-md bg-white shadow-lift transition duration-300 group-hover:-translate-y-1.5"} /></span>;
}
export function FavButton({ id, fav, signedIn, label }: { id: string; fav: boolean; signedIn: boolean; label?: boolean }) {
  const [on, setOn] = useOptimistic(fav), [, start] = useTransition(), [run] = useAction(), router = useRouter();
  return <button type="button" aria-pressed={on} aria-label={on ? "Favorilerden çıkar" : "Favorilere ekle"} title={on ? "Favorilerden çıkar" : "Favorilere ekle"} className={cx("btn", label ? "btn-2" : "btn-3 btn-s", on && "!text-nar")}
    onClick={() => { if (!signedIn) return router.push("/giris"); start(() => setOn(!on)); run(() => toggleFavorite(id, !on), { ok: on ? "Favorilerden çıkarıldı." : "Favorilere eklendi." }); }}><Heart size={20} fill={on ? "currentColor" : "none"} />{label && (on ? "Favorilerimde" : "Favorilere ekle")}</button>;
}
/** oyun verilirse id oyunun adresidir. */
export function AddToPlan({ id, title, signedIn, primary, label, oyun, yas }: { yas?: string; oyun?: boolean; id: string; title: string; signedIn: boolean; primary?: boolean; label?: string }) {
  const [open, setOpen] = useState(false), [plans, setPlans] = useState<{ id: string; type: string; title: string; plan_date: string }[] | null>(null), [sel, setSel] = useState(""), [day, setDay] = useState(0), [run, busy] = useAction(), toast = useToast(), router = useRouter();
  const pick = plans?.find((p) => p.id === sel);
  const show = async () => { if (!signedIn) return router.push("/giris"); setOpen(true); try { const r = await planChoices(); if (r.ok) setPlans(r.data); else { setOpen(false); toast(r.error, false); } } catch { setOpen(false); toast("Planlar yüklenemedi.", false); } };
  return (
    <>
      <button type="button" onClick={show} aria-label={label ? undefined : "Planıma ekle"} title="Planıma ekle" className={cx("btn", label ? (primary ? "btn-1" : "btn-2") : "btn-3 btn-s")}><CalendarPlus size={20} />{label}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Planıma ekle">
        <p className="mb-4 text-soft">“{title}” hangi plana eklensin?</p>
        <label className="label" htmlFor={`p-${id}`}>Plan</label>
        <select id={`p-${id}`} className="input" value={sel} onChange={(e) => setSel(e.target.value)} disabled={!plans}><option value="">{plans ? "Yeni plan oluştur" : "Yükleniyor..."}</option>{plans?.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.type === "haftalik" ? "haftalık" : "günlük"}, {fmtDate(p.plan_date, { day: "numeric", month: "short" })})</option>)}</select>
        {pick?.type === "haftalik" && <><label className="label mt-4" htmlFor={`d-${id}`}>Gün</label><select id={`d-${id}`} className="input" value={day} onChange={(e) => setDay(+e.target.value)}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></>}
        <button type="button" className="btn btn-1 mt-6 w-full" disabled={busy || !plans} onClick={() => run(() => (oyun ? addGameToPlan({ slug: id, planId: sel || null, day, yas }) : addToPlan({ contentId: id, planId: sel || null, day })), { ok: "Planınıza eklendi.", refresh: false, done: (d) => { setOpen(false); router.push(`/panel/planla/${d.planId}`); } })}>{busy ? "Ekleniyor..." : "Ekle ve planı aç"}</button>
      </Modal>
    </>
  );
}
export function CardActions({ id, href, title, fav, signedIn, hasPdf }: { id: string; href: string; title: string; fav: boolean; signedIn: boolean; hasPdf: boolean }) {
  return <div className="-mx-2 -mb-1.5 mt-3 flex items-center border-t border-line pt-1.5"><Link href={href} className="btn btn-3 btn-s mr-auto" aria-label={`${title}: ön izle`}><Eye size={18} />Ön izle</Link><FavButton id={id} fav={fav} signedIn={signedIn} /><AddToPlan id={id} title={title} signedIn={signedIn} />{hasPdf && <a href={signedIn ? `/api/icerik/${id}/pdf` : "/giris"} className="btn btn-3 btn-s" aria-label={`${title}: PDF indir`} title="PDF indir"><Download size={20} /></a>}</div>;
}
