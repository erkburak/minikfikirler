/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { SecretInput } from "@/components/admin";
import { MasalKayitButonu, MasalSesAyari, MasalYayinButonu } from "@/components/masal-admin";
import { Badge, PageHead } from "@/components/ui";
import { duzMetin, harfSayisi, kelimeSayisi, masalKapagi, TUR_ADI } from "@/content/masal";
import { STATUS } from "@/content/types";
import { AGES, contentHref } from "@/lib/utils";
import { MASAL_TARZ, SESLENDIRME, type MasalTarz } from "@/server/ai/ses";
import { requireAdmin } from "@/server/auth";
import { eksikSayfalar, elevenAnahtari, masalAyari, masalKullanimi, tumMasallar } from "@/server/masal";
import { secretHints } from "@/server/system";

export const maxDuration = 120;
/** Masallar okunur, seslendirilir ve yayına alınır; hiçbiri kendiliğinden yayımlanmaz. */
export default async function Page() {
  await requireAdmin(); const [l, ayar, anahtar, kullanim, ipucu] = await Promise.all([tumMasallar(), masalAyari(), elevenAnahtari(), masalKullanimi(), secretHints()]), bek = l.filter((x) => x.c.status !== "yayinda"), P = SESLENDIRME.elevenlabs;
  const isler = l.map((x) => { const e = eksikSayfalar(x); return { id: x.c.id, ad: x.c.title, eksik: e.length, harf: e.reduce((t, i) => t + duzMetin(x.m.sayfalar[i].metin).length, 0), fon: x.sesler.some((s) => s.kind === "fon" && s.status !== "arsiv"), bekleyen: x.sesler.filter((s) => s.status === "bekliyor").length }; }), top = l.reduce((t, x) => t + harfSayisi(x.m), 0);
  return <><PageHead title="Masallar" desc="Masallar siz onaylamadan sitede görünmez. Okuyun, dinleyin, isterseniz düzeltin; beğendiğinizi yayına alın.">{bek.length > 1 && <MasalYayinButonu ids={bek.map((x) => x.c.id)} ac className="btn btn-1">Hepsini yayına al ({bek.length})</MasalYayinButonu>}</PageHead>
    <section className="card mb-6 space-y-4 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">Masal sesi: ElevenLabs</h2><Badge tone={anahtar ? "yaprak" : "gray"}>{anahtar ? "Anahtar kayıtlı" : "Anahtar yok, cihaz sesi kullanılıyor"}</Badge></div>
      <div className="max-w-xl"><SecretInput name={P.gizli} label="ElevenLabs API anahtarı" hint={ipucu[P.gizli]} /></div>
      <MasalSesAyari key={JSON.stringify(ayar)} ayar={ayar} modeller={P.modeller} tarzlar={(Object.keys(MASAL_TARZ) as MasalTarz[]).map((k) => ({ k, ad: MASAL_TARZ[k].ad, not: MASAL_TARZ[k].not }))} anahtar={!!anahtar} kullanim={kullanim} isler={isler} />
      <p className="text-sm text-soft">{l.length} masalın tamamı {top.toLocaleString("tr-TR")} harf. ElevenLabs harf sayısına göre ücretlendirir.</p></section>
    <p className="mb-5 font-bold">{bek.length ? `${bek.length} masal onayınızı bekliyor, ${l.length - bek.length} masal yayında.` : `${l.length} masalın hepsi yayında.`}</p>
    <ul className="space-y-4">{l.map(({ c, m, sesler }) => { const kayit = m.sayfalar.length - (isler.find((x) => x.id === c.id)?.eksik ?? 0), onay = sesler.filter((s) => s.status === "bekliyor").length; return <li key={c.id} className="card grid gap-4 p-4 md:grid-cols-[17rem_1fr]"><img src={masalKapagi(c.slug, "-k")} alt={`${c.title} masalının kapağı`} width={640} height={360} loading="lazy" className="w-full self-start rounded-xl" />
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xl">{c.title}</h2><Badge tone={c.status === "yayinda" ? "yaprak" : "gunes"}>{STATUS[c.status]}</Badge><Badge tone={c.is_premium ? "lila" : "gray"}>{c.is_premium ? "Premium" : "Ücretsiz"}</Badge><Badge tone="deniz">{TUR_ADI[m.tur]}</Badge></div><p className="mt-1">{c.summary}</p>
        <p className="mt-1 text-sm text-soft">{c.age_groups.map((a) => AGES[a]).join(", ")}, {m.sayfalar.length} sayfa, {kelimeSayisi(m)} sözcük, {harfSayisi(m).toLocaleString("tr-TR")} harf. {kayit ? `${kayit} sayfanın kaydı var${onay ? `; ${onay} ses hazır ama yayında değil` : ""}.` : "Cihaz sesiyle okunuyor."}</p>
        <div className="mt-3 flex flex-wrap gap-2"><Link href={`/yonetim/masallar/${c.id}`} className="btn btn-1 btn-s">Oku, düzenle, seslendir</Link>{c.status === "yayinda" && onay > 0 && <MasalKayitButonu id={c.id} n={onay} />}{c.status === "yayinda" ? <MasalYayinButonu ids={[c.id]} ac={false} className="btn btn-3 btn-s">Yayından kaldır</MasalYayinButonu> : <MasalYayinButonu ids={[c.id]} ac className="btn btn-2 btn-s">Yayına al</MasalYayinButonu>}<Link href={contentHref(c)} className="btn btn-2 btn-s">Tam ekran dene</Link><a href={`/api/icerik/${c.id}/pdf?ac`} target="_blank" rel="noopener" className="btn btn-2 btn-s">Kitap PDF&apos;i</a></div></div></li>; })}</ul></>;
}
