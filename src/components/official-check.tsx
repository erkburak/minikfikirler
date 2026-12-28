"use client";
import { useState } from "react";
import * as M from "@/server/actions/maarif";
import { pdfPage } from "@/lib/maarif";
import { useAction } from "./client";
/** Resmî PDF ile karşılaştırma ve yöneticinin beyanıyla toplu doğrulama. */
export function OfficialCheck({ id, url, active }: { id: string; url: string; active: boolean }) {
  const [r, setR] = useState<M.PdfCompare | null>(null), [seen, setSeen] = useState(false), [run, busy] = useAction();
  return <div className="mt-4 rounded-xl bg-yaprak-l p-4"><p className="font-extrabold">Resmî belgeyle hızlı doğrulama</p><p className="text-sm">MEB&apos;in PDF&apos;i yeniden okunur ve buradaki kayıtlarla harfi harfine karşılaştırılır. Son karar sizindir.</p>
    {!r ? <button type="button" className="btn btn-1 btn-s mt-3" disabled={busy} onClick={() => run(() => M.compareWithOfficial(id), { refresh: false, done: setR })}>{busy ? "Belge okunuyor, bir dakika sürebilir..." : "MEB belgesiyle karşılaştır"}</button> : <div className="mt-3 space-y-3">
      <p role="status"><b>{r.okunan.toLocaleString("tr-TR")} satır okundu, {r.farkSayisi ? `${r.farkSayisi} fark bulundu` : "fark yok"}.</b></p>
      {r.farkSayisi > 0 && <><ul className="max-h-60 list-inside list-disc overflow-y-auto text-sm">{r.farklar.map((f) => <li key={f}>{f}</li>)}</ul><p className="text-sm">Fark varken toplu doğrulama yapılamaz. Farklı kayıtları Müfredat kayıtları bölümünden düzeltin.</p></>}
      {r.uyarilar.length > 0 && <p className="text-sm">Belgede okunurken not edilenler: {r.uyarilar.join("; ")}</p>}
      {!r.farkSayisi && <><div><p className="font-bold">Aşağıdaki rastgele kayıtlara belgeden bakın</p><ul className="mt-1 space-y-1.5 text-sm">{r.ornek.map((o) => <li key={o.ust + o.ad}>{o.ad} <span className="text-soft">({o.ust}) </span>{url && <a className="font-bold text-deniz underline" href={pdfPage(url, o.sayfa)} target="_blank" rel="noopener noreferrer">Belgede {o.sayfa}. sayfa</a>}</li>)}</ul></div>
        <label className="flex gap-2"><input type="checkbox" className="mt-1 h-4 w-4 accent-yaprak" checked={seen} onChange={(e) => setSeen(e.target.checked)} />Bu kayıtları resmî belgeyle karşılaştırdım; müfredat verisini doğruluyorum.</label>
        <button type="button" className="btn btn-1" disabled={!seen || busy} onClick={() => run(() => M.approveOfficial(id), { ok: "Müfredat doğrulandı ve etkin.", done: () => setR(null) })}>{busy ? "Bekleyin..." : active ? "Kalan kayıtları doğrula" : "Tümünü doğrula ve etkinleştir"}</button></>}</div>}</div>;
}
