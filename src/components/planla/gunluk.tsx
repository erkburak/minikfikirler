"use client";
import { useState } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { planParcasi, type Secenek } from "@/server/actions/plan";
import { itemKind, itemParts } from "@/lib/plans";
import type { PlanData, PlanItem } from "@/lib/plan-sema";
import { cx } from "@/lib/utils";
import { useAction } from "../client";
import { PlanMaarifPanel } from "../plan-maarif";
import { AcBaglantisi, AlanEtiketi, Bolum, Metin, sayfaResmi, SayfaResmi, SecimPenceresi, yeniId, type SecimIstegi, type TemaOzet } from "./ortak";
import { alanRengi, ciktiUygula, malzemeUygula, SatirDuzenle, useFark } from "./satir";

type D = PlanData["gunluk"];
export function GunlukPlan({ d, set, yas, temalar, onSil }: { d: D; set: (f: (d: D) => Partial<D>) => void; yas: string; temalar: TemaOzet[]; onSil: (geri: () => void) => void }) {
  const [istek, setIstek] = useState<(SecimIstegi & { yerine?: string }) | null>(null), [yeni, setYeni] = useState<string | null>(null), [run, busy] = useAction(), l = d.etkinlikler;
  const etkinlik = l.filter((x) => itemKind(x) === "etkinlik" || itemKind(x) === "soru"), ek = l.filter((x) => itemKind(x) === "sayfa" || itemKind(x) === "oyun"), dolu = l.length >= 40;
  useFark(l, d.tema, yas, (f) => set((x) => ({ maarif: ciktiUygula(x.maarif, f.cikti), materyaller: malzemeUygula(x.materyaller, f.malzeme) })));
  const yaz = (x: PlanItem) => set((d) => ({ etkinlikler: d.etkinlikler.map((y) => (y.id === x.id ? x : y)) })), sil = (x: PlanItem) => { const i = l.indexOf(x); set((d) => ({ etkinlikler: d.etkinlikler.filter((y) => y.id !== x.id) })); onSil(() => set((d) => ({ etkinlikler: d.etkinlikler.toSpliced(i, 0, x) }))); };
  const kaydir = (x: PlanItem, yon: number) => { const j = etkinlik.indexOf(x) + yon, y = etkinlik[j]; if (y) set((d) => ({ etkinlikler: d.etkinlikler.map((z) => (z.id === x.id ? y : z.id === y.id ? x : z)) })); };
  const koy = (item: Omit<PlanItem, "id">, ekl?: { aile: string; degerlendirme: string }) => { const id = istek?.yerine; set((d) => ({ etkinlikler: id ? d.etkinlikler.map((y) => (y.id === id ? { id, ...item } : y)) : [...d.etkinlikler, { id: yeniId(), ...item }].slice(0, 40), ...(ekl?.aile && !d.aile ? { aile: ekl.aile } : {}), ...(ekl?.degerlendirme && !d.degerlendirme ? { degerlendirme: ekl.degerlendirme } : {}) })); setIstek(null); };
  const sec = (s: Secenek, tema: string) => { if (!s.icerik && !s.paket) return koy(s.item); run(() => planParcasi({ icerik: s.icerik, paket: s.paket, tema }), { refresh: false, done: (p) => koy(p.item, p) }); };
  return <div className="grid items-start gap-x-8 gap-y-9 lg:grid-cols-[minmax(0,1fr)_21rem]">
    <div className="space-y-9">
      <Bolum kart={false} baslik="Günün etkinlikleri" sag={<button type="button" disabled={dolu} className="btn btn-2 btn-s" onClick={() => setIstek({ tur: "etkinlik", baslik: "Etkinlik ekle" })}><Plus size={17} aria-hidden />Etkinlik ekle</button>}>
        <ul className="space-y-3">{etkinlik.map((x, i) => <EtkinlikKarti key={x.id} x={x} ilk={!i} son={i === etkinlik.length - 1} onKaydir={(y) => kaydir(x, y)} onYaz={yaz} onSil={() => sil(x)} onDegistir={() => setIstek({ tur: "etkinlik", alan: x.alan, baslik: "Yerine ne koyalım?", sabit: true, yerine: x.id })} />)}</ul>
        {!etkinlik.length && yeni === null && <button type="button" className="w-full rounded-2xl border-2 border-dashed border-line p-8 text-center font-bold text-soft hover:border-nar hover:text-nar" onClick={() => setIstek({ tur: "etkinlik", baslik: "Etkinlik ekle" })}>Henüz etkinlik yok. Hazır etkinliklerden seçin ya da kendiniz yazın.</button>}
        {yeni !== null && <div className="card mt-3 p-4"><SatirDuzenle x={{ id: "yeni", text: "", alan: yeni || "oyun" }} onVazgec={() => setYeni(null)} onKaydet={(x) => { set((d) => ({ etkinlikler: [...d.etkinlikler, { ...x, id: yeniId() }].slice(0, 40) })); setYeni(null); }} /></div>}
      </Bolum>
      <Bolum kart={false} baslik="Hazır sayfalar ve oyunlar" sag={<span className="flex gap-1"><button type="button" disabled={dolu} className="btn btn-3 btn-s !px-2" onClick={() => setIstek({ tur: "sayfa", baslik: "Hazır sayfa ekle", sabit: true })}><Plus size={16} aria-hidden />Sayfa</button><button type="button" disabled={dolu} className="btn btn-3 btn-s !px-2" onClick={() => setIstek({ tur: "oyun", baslik: "Oyun ekle", sabit: true })}><Plus size={16} aria-hidden />Oyun</button></span>}>
        {ek.length ? <ul className="grid gap-3 sm:grid-cols-2">{ek.map((x) => { const [b, g] = itemParts(x.text), r = sayfaResmi(x, temalar), k = itemKind(x) as "sayfa" | "oyun"; return <li key={x.id} className="card flex gap-3 p-3">{r && <SayfaResmi src={r} className="h-28 w-20 rounded-lg" />}<div className="flex min-w-0 flex-1 flex-col"><span className="text-xs font-extrabold text-soft">{k === "sayfa" ? "Yazdırılacak sayfa" : "Akıllı tahta oyunu"}</span><b className="leading-snug">{b}</b><span className="line-clamp-2 text-sm text-soft">{g}</span><span className="mt-auto flex items-center gap-1 pt-2"><AcBaglantisi x={x} /><button type="button" className="btn btn-3 btn-s !px-2" aria-label={`${b}: değiştir`} title="Değiştir" onClick={() => setIstek({ tur: k, baslik: "Yerine ne koyalım?", sabit: true, yerine: x.id })}><ArrowLeftRight size={16} /></button><button type="button" className="btn btn-3 btn-s !px-2" aria-label={`${b}: sil`} title="Sil" onClick={() => sil(x)}><Trash2 size={16} /></button></span></div></li>; })}</ul> : <p className="text-soft">Bugün için yazdırılacak sayfa ya da oyun seçilmedi.</p>}
      </Bolum>
      <Bolum baslik="Günün akışı"><Metin baslik="Günün akışı" bicim="akis" ekle="Akış yaz" value={d.akis} onChange={(akis) => set(() => ({ akis }))} /></Bolum>
    </div>
    <div className="space-y-7">
      <Bolum baslik="Gerekli malzemeler"><Metin baslik="Gerekli malzemeler" bicim="cip" ekle="Malzeme yaz" value={d.materyaller} onChange={(materyaller) => set(() => ({ materyaller }))} /></Bolum>
      <Bolum baslik="Açık merkezler"><Metin baslik="Açık merkezler" bicim="liste" ekle="Merkez yaz" value={d.merkezler} onChange={(merkezler) => set(() => ({ merkezler }))} /></Bolum>
      <Bolum baslik="Aile katılımı"><Metin baslik="Aile katılımı" ekle="Aile katılımı yaz" value={d.aile} onChange={(aile) => set(() => ({ aile }))} /></Bolum>
      <Bolum baslik="Gün sonu değerlendirme"><Metin baslik="Gün sonu değerlendirme" bicim="liste" ekle="Değerlendirme yaz" value={d.degerlendirme} onChange={(degerlendirme) => set(() => ({ degerlendirme }))} /></Bolum>
      <Bolum baslik="Konu ve kavramlar"><div className="flex flex-col gap-3"><Metin baslik="Günün konusu" ekle="Konu yaz" value={d.konu} onChange={(konu) => set(() => ({ konu }))} /><Metin baslik="Kavramlar" bicim="cip" ekle="Kavram yaz" value={d.kavramlar} onChange={(kavramlar) => set(() => ({ kavramlar }))} /></div></Bolum>
    </div>
    <div className="lg:col-span-2"><PlanMaarifPanel value={d.maarif} onChange={(maarif) => set(() => ({ maarif }))} age={yas} weekly={false} busy={busy} onAdd={(c) => run(() => planParcasi({ icerik: c.id }), { ok: "Planınıza eklendi.", refresh: false, done: (p) => koy(p.item, p) })} /><Metin baslik="Öğrenme çıktısı notları" ekle="Öğrenme çıktısı notu yaz" value={d.ciktilar} onChange={(ciktilar) => set(() => ({ ciktilar }))} /></div>
    <SecimPenceresi istek={istek} onClose={() => setIstek(null)} tema={d.tema} temalar={temalar} yas={yas} busy={busy} planda={l} onSec={sec} onYaz={istek?.yerine ? undefined : (a) => { setIstek(null); setYeni(a); }} />
  </div>;
}
function EtkinlikKarti({ x, ilk, son, onKaydir, onYaz, onSil, onDegistir }: { x: PlanItem; ilk: boolean; son: boolean; onKaydir: (yon: number) => void; onYaz: (x: PlanItem) => void; onSil: () => void; onDegistir: () => void }) {
  const [duzenle, setDuzenle] = useState(false), [b, g] = itemParts(x.text), ad = b.slice(0, 60), i = "btn btn-3 btn-s !px-2";
  if (duzenle) return <li className="card p-4 sm:p-5"><SatirDuzenle x={x} onVazgec={() => setDuzenle(false)} onKaydet={(y) => { onYaz(y); setDuzenle(false); }} /></li>;
  return <li className="card overflow-hidden"><div className="h-1.5" style={{ background: alanRengi(x) }} aria-hidden /><div className="p-4 sm:p-5"><div className="flex items-start justify-between gap-2"><AlanEtiketi alan={x.alan} /><span className="-mr-2 -mt-2 flex">{!ilk && <button type="button" className={i} aria-label={`${ad}: yukarı taşı`} title="Yukarı taşı" onClick={() => onKaydir(-1)}><ArrowUp size={16} /></button>}{!son && <button type="button" className={i} aria-label={`${ad}: aşağı taşı`} title="Aşağı taşı" onClick={() => onKaydir(1)}><ArrowDown size={16} /></button>}<button type="button" className={i} aria-label={`${ad}: sil`} title="Sil" onClick={onSil}><Trash2 size={16} /></button></span></div>
    <h3 className={cx("mt-1", g ? "text-lg" : "text-base font-bold")}>{b}</h3>{g && <p className="mt-1.5 whitespace-pre-line leading-relaxed">{g}</p>}
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" className="btn btn-2 btn-s" aria-label={`${ad}: başkasıyla değiştir`} onClick={onDegistir}><ArrowLeftRight size={16} aria-hidden />Değiştir</button><button type="button" className="btn btn-3 btn-s" aria-label={`${ad}: düzenle`} onClick={() => setDuzenle(true)}><Pencil size={16} aria-hidden />Düzenle</button><AcBaglantisi x={x} className="btn-3" /></div></div></li>;
}
