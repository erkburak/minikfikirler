"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import { Copy, Download, Eye, Lock } from "lucide-react";
import { kitYayini } from "@/server/actions/atolye";
import { kitSayfasi } from "@/content/minik-atolye";
import { cx } from "@/lib/utils";
import { useAction, useToast } from "./client";

const SIRA = [["renkli", "Renkli hazır", "Kes, yapıştır, bitir. Küçük yaş ve kısa süre için."], ["boyama", "Boyamalı", "Çocuk boyar, keser, birleştirir. Siyah-beyaz yazdırılır."], ["bos", "Kendi tasarımım", "Boş kalıp: resmi, dokusu ve fikri çocuktan gelir."]] as const;
/** Sürüm seçilir, o sürümün bütün sayfaları görünür, PDF indirilir. */
export function SurumSecici({ id, slug, sayfa, ad, acik, girisli }: { id: string; slug: string; sayfa: number; ad: string; acik: boolean; girisli: boolean }) {
  const [s, set] = useState<string>("renkli"), pdf = `/api/icerik/${id}/pdf?surum=${s}`, adi = SIRA.find(([k]) => k === s)![1];
  return <div>
    <div role="radiogroup" aria-label="Kalıbın sürümü" className="grid gap-3 md:grid-cols-3">{SIRA.map(([k, n, d]) => <label key={k} className={cx("flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card p-3 transition has-focus-visible:outline-3 has-focus-visible:outline-deniz", s === k ? "border-nar shadow-paper" : "border-line hover:border-nar/50")}>
      <input type="radio" name="surum" value={k} checked={s === k} onChange={() => set(k)} className="sr-only" /><img src={kitSayfasi({ slug }, k, 1)} alt="" loading="lazy" width={360} height={509} className="h-24 w-auto shrink-0 rounded border border-line" /><span><span className="block text-lg font-extrabold">{n}</span><span className="text-sm text-soft">{d}</span></span></label>)}</div>
    <div className="mt-5 flex snap-x gap-4 overflow-x-auto rounded-3xl bg-gunes-l p-4 sm:p-6" tabIndex={0} aria-label={`${adi} sürümünün sayfaları`}>{Array.from({ length: sayfa }, (_, i) => <img key={s + i} src={kitSayfasi({ slug }, s, i + 1)} alt={`${ad}, ${adi.toLocaleLowerCase("tr")} sürümü, sayfa ${i + 1}`} loading="lazy" width={360} height={509} className="h-72 w-auto shrink-0 snap-center rounded-md shadow-lift sm:h-96" />)}</div>
    <div className="mt-4 flex flex-wrap items-center gap-3">{acik ? (girisli ? <><a href={pdf} className="btn btn-1"><Download size={19} />{adi} PDF indir</a><a href={`${pdf}&ac`} target="_blank" rel="noopener" className="btn btn-2"><Eye size={19} />Yazdırmak için aç</a></> : <Link href="/giris" className="btn btn-1"><Download size={19} />Giriş yap, PDF indir</Link>) : <Link href={girisli ? "/panel/uyelik" : "/fiyatlandirma"} className="btn btn-1"><Lock size={18} />Premium ile indir</Link>}<p className="text-sm text-soft">{sayfa} kalıp sayfası ve öğretmen yönergesi. Yazdırırken “gerçek boyut” seçin.</p></div>
  </div>;
}
export function KopyaButonu({ metin, ad = "Mesajı kopyala" }: { metin: string; ad?: string }) {
  const toast = useToast(); return <button type="button" className="btn btn-2 btn-s mt-3" onClick={async () => { try { await navigator.clipboard.writeText(metin); toast("Mesaj kopyalandı."); } catch { toast("Kopyalanamadı. Metni seçip elle kopyalayın.", false); } }}><Copy size={16} />{ad}</button>;
}
export function YayinButonu({ ids, ac, children, className }: { ids: string[]; ac: boolean; children: React.ReactNode; className: string }) {
  const [run, busy] = useAction(); return <button type="button" disabled={busy || !ids.length} className={className} onClick={() => run(() => kitYayini(ids, ac), { ok: ac ? (ids.length > 1 ? `${ids.length} set yayına alındı.` : "Set yayına alındı.") : "Set yayından kaldırıldı." })}>{busy ? "İşleniyor..." : children}</button>;
}
