"use client";
import { useState } from "react";
import type { Bilgi } from "@/content/evrak/tipler";
import { AGES } from "@/lib/utils";
import { saveClassInfo } from "@/server/actions/evrak";
import { Modal, useAction } from "../client";

/** e-Okul ya da Excel'den yapıştırılan listedeki sıra numaralarını ve boş satırları temizler. */
export const satirlar = (s: string) => s.split(/\r?\n/).map((x) => x.replace(/^\s*\d+\s*[.)\-\t ]\s*/, "").replace(/\s+/g, " ").trim()).filter(Boolean);
const G = ({ ad, ipucu, children, genis }: { ad: string; ipucu?: string; children: React.ReactNode; genis?: boolean }) => <label className={genis ? "block sm:col-span-2" : "block"}><span className="label">{ad}</span>{children}{ipucu && <span className="mt-1 block text-sm text-soft">{ipucu}</span>}</label>;
/** Okul, sınıf ve çocuk adları bir kez burada yazılır; bütün evraklara kendiliğinden gelir. */
export function SinifBilgisi({ bilgi, open, onClose, onSaved }: { bilgi: Bilgi; open: boolean; onClose: () => void; onSaved?: (b: Bilgi) => void }) { return <Modal open={open} onClose={onClose} title="Sınıf bilgilerim" wide><Form bilgi={bilgi} onSaved={(b) => { onSaved?.(b); onClose(); }} /></Modal>; }
function Form({ bilgi, onSaved }: { bilgi: Bilgi; onSaved: (b: Bilgi) => void }) {
  const [f, setF] = useState(bilgi), [zumre, setZumre] = useState(bilgi.zumre.join("\n")), [cocuk, setCocuk] = useState(bilgi.cocuklar.join("\n")), [run, busy] = useAction(), up = (p: Partial<Bilgi>) => setF({ ...f, ...p }), n = satirlar(cocuk).length, y = Number(f.yil.slice(0, 4)), T = (k: "okul" | "ilce" | "il" | "sinif" | "mudur" | "ogretmen" | "rehber", max: number, ph: string) => <input className="input" value={f[k]} maxLength={max} placeholder={ph} onChange={(e) => up({ [k]: e.target.value })} />;
  return <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); run(() => saveClassInfo({ ...f, zumre: satirlar(zumre), cocuklar: satirlar(cocuk) }), { ok: "Sınıf bilgileriniz kaydedildi.", done: onSaved }); }}>
    <p className="text-soft">Bir kez yazın; evraklarınızın başlığına, imza yerlerine ve sınıf çizelgelerine kendiliğinden gelsin. Bu bilgileri yalnızca siz görürsünüz.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <G ad="Okulun adı" genis>{T("okul", 160, "Papatya Anaokulu")}</G><G ad="İlçe">{T("ilce", 60, "Çankaya")}</G><G ad="İl">{T("il", 60, "Ankara")}</G>
      <G ad="Sınıfın adı">{T("sinif", 80, "Güneş Sınıfı")}</G><G ad="Yaş grubu"><select className="input" value={f.yas} onChange={(e) => up({ yas: e.target.value })}><option value="">Seçin</option>{Object.entries(AGES).map(([k, a]) => <option key={k} value={k}>{a}</option>)}</select></G>
      <G ad="Öğretmen">{T("ogretmen", 120, "Adınız soyadınız")}</G><G ad="Okul müdürü">{T("mudur", 120, "Adı soyadı")}</G>
      <G ad="Rehber öğretmen (varsa)">{T("rehber", 120, "Adı soyadı")}</G><div className="grid grid-cols-2 gap-4"><G ad="Okul başlama saati"><input type="time" className="input" required value={f.saat} onChange={(e) => up({ saat: e.target.value })} /></G><G ad="Eğitim yılı"><select className="input" value={f.yil} onChange={(e) => up({ yil: e.target.value })}>{[y, y + 1].map((x) => <option key={x}>{`${x}-${x + 1}`}</option>)}</select></G></div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">
      <G ad={`Sınıf listesi (${n} çocuk)`} ipucu="Her satıra bir çocuk. Listenizi kopyalayıp yapıştırabilirsiniz; sıra numaraları temizlenir. Yalnızca ad ya da rumuz yeterlidir."><textarea className="input min-h-56" value={cocuk} maxLength={4000} placeholder={"Ada\nEge\nDefne"} onChange={(e) => setCocuk(e.target.value)} /></G>
      <G ad="Zümre öğretmenleri (isteğe bağlı)" ipucu="Her satıra bir ad, sizin dışınızdakiler. Toplantı tutanaklarının imza yerlerine gelir."><textarea className="input min-h-56" value={zumre} maxLength={3000} onChange={(e) => setZumre(e.target.value)} /></G>
    </div>
    <p className="rounded-xl bg-gunes-l p-3 text-sm">Telefon, T.C. kimlik no ve sağlık bilgisi istemiyoruz. Evraklarda bu sütunlar boş çıkar, kâğıtta elle doldurursunuz.</p>
    <div className="flex justify-end"><button className="btn btn-1" disabled={busy}>{busy ? "Kaydediliyor" : "Kaydet"}</button></div>
  </form>;
}
