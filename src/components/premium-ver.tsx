"use client";
import { useState } from "react";
import { Crown } from "lucide-react";
import { endMembership, giveMembership, setMembership } from "@/server/actions/admin";
import { cx, fmtDate } from "@/lib/utils";
import { Modal, useAction } from "./client";

const SURELER: [number, string][] = [[1, "1 ay"], [3, "3 ay"], [6, "6 ay"], [12, "1 yıl"]];
/** Ay sonundan taşan gün, sunucudaki gibi ayın son gününe çekilir. */
export const ayEkle = (d: Date, n: number) => { const x = new Date(d), g = x.getDate(); x.setDate(1); x.setMonth(x.getMonth() + n); x.setDate(Math.min(g, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate())); return x; };
/** Kullanıcı listesinden ve kişinin sayfasından Premium verir, uzatır veya sonlandırır. */
export function PremiumVer({ id, ad, bitis, className }: { id: string; ad: string; /** Süren üyeliğin bitişi */ bitis?: string; className?: string }) {
  const [open, setOpen] = useState(false), [ay, setAy] = useState<number>(1), [tarih, setTarih] = useState(""), [emin, setEmin] = useState(false), [run, busy] = useAction(), bas = bitis ? new Date(bitis) : new Date(), son = ay ? ayEkle(bas, ay) : tarih ? new Date(`${tarih}T12:00:00`) : null, kapat = () => setOpen(false);
  const ver = () => run(() => (ay ? giveMembership({ id, ay }) : setMembership({ id, date: tarih })) as ReturnType<typeof setMembership>, { ok: bitis ? `${ad} için süre güncellendi.` : `${ad} artık Premium üye.`, done: kapat });
  return <><button type="button" onClick={() => { setAy(1); setTarih(""); setEmin(false); setOpen(true); }} className={cx("btn btn-s whitespace-nowrap", bitis ? "btn-2" : "btn-1", className)}><Crown size={16} aria-hidden />{bitis ? "Süreyi uzat" : "Premium ver"}</button>
    <Modal open={open} onClose={kapat} title={`${bitis ? "Süreyi uzat" : "Premium ver"}: ${ad}`}><form className="text-left" onSubmit={(e) => { e.preventDefault(); ver(); }}>
      {bitis && <p className="mb-4">Premium üyeliği <b>{fmtDate(bitis)}</b> tarihine kadar sürüyor.{ay > 0 && " Seçtiğiniz süre bunun üzerine eklenir."}</p>}
      <fieldset><legend className="label">Ne kadar süreyle?</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{SURELER.map(([n, l]) => <label key={n} className={cx("flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 font-extrabold has-focus-visible:outline-3 has-focus-visible:outline-deniz", ay === n ? "border-nar bg-nar-l text-nar-d" : "border-line hover:border-nar/50")}><input type="radio" name="sure" className="sr-only" checked={ay === n} onChange={() => setAy(n)} />{l}</label>)}</div>
        <label className="mt-3 flex flex-wrap items-center gap-3"><span className="flex items-center gap-2"><input type="radio" name="sure" checked={!ay} onChange={() => setAy(0)} />Bitiş tarihini ben seçeyim</span><input type="date" aria-label="Bitiş tarihi" min={new Date().toLocaleDateString("en-CA")} className="input !w-auto" value={tarih} required={!ay} onChange={(e) => { setTarih(e.target.value); setAy(0); }} /></label></fieldset>
      <p className="mt-4 rounded-xl bg-yaprak-l p-3">{son ? <>Premium <b>{fmtDate(son)}</b> tarihine kadar açık olacak. {ay ? "Üyeye site içinde bildirim gider, ödeme kaydı oluşmaz." : "Ödeme kaydı oluşmaz, bildirim gitmez."}</> : "Bitiş tarihini seçin."}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">{bitis && (emin ? <button type="button" disabled={busy} onClick={() => run(() => endMembership(id), { ok: `${ad} için Premium üyelik sonlandırıldı.`, done: kapat })} className="btn mr-auto bg-[#a8332b] text-white hover:bg-[#8a2922]">Evet, şimdi sonlandır</button> : <button type="button" onClick={() => setEmin(true)} className="btn btn-3 mr-auto">Üyeliği sonlandır</button>)}<button type="button" className="btn btn-2" onClick={kapat}>Vazgeç</button><button className="btn btn-1" disabled={busy || !son}>{busy ? "Bekleyin..." : bitis ? "Süreyi uzat" : "Premium’u aç"}</button></div>
    </form></Modal></>;
}
