import Link from "@/components/link";
import { notFound } from "next/navigation";
import { MasalMasasi, MasalYayinButonu, type SayfaSesi } from "@/components/masal-admin";
import { Badge, PageHead } from "@/components/ui";
import { STATUS } from "@/content/types";
import { ozet } from "@/games/varlik";
import { AGES, contentHref } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { elevenAnahtari, masalAyari, sayfaOzeti, tumMasallar, type MasalSesi } from "@/server/masal";

export const maxDuration = 120;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(); const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound(); const [[x], ayar, anahtar] = await Promise.all([tumMasallar(id), masalAyari(), elevenAnahtari()]); if (!x) notFound(); const { c, m, sesler } = x;
  // Kayıtlar yeniden eskiye sıralı gelir; her sayfanın en yenisi gösterilir.
  const cevir = (s: MasalSesi | undefined, k: string): SayfaSesi | null => (s && s.status !== "arsiv" ? { id: s.id, durum: s.status, ms: s.duration_ms, isaret: s.marks, eski: s.text_key !== k } : null), kayitlar = m.sayfalar.map((p, i) => { const k = sayfaOzeti(p.metin), l = sesler.filter((s) => s.kind === "anlatim" && s.page === i); return cevir(l.find((s) => s.text_key === k) ?? l[0], k); });
  return <><p className="mb-2"><Link href="/yonetim/masallar" className="font-bold text-nar hover:underline">Bütün masallar</Link></p><PageHead title={c.title} desc={c.summary}>{c.status === "yayinda" ? <MasalYayinButonu ids={[c.id]} ac={false} className="btn btn-2">Yayından kaldır</MasalYayinButonu> : <MasalYayinButonu ids={[c.id]} ac className="btn btn-1">Yayına al</MasalYayinButonu>}</PageHead>
    <div className="mb-5 flex flex-wrap items-center gap-2"><Badge tone={c.status === "yayinda" ? "yaprak" : "gunes"}>{STATUS[c.status]}</Badge><Badge tone={c.is_premium ? "lila" : "gray"}>{c.is_premium ? "Premium" : "Ücretsiz"}</Badge><span className="text-sm font-bold text-soft">{c.age_groups.map((a) => AGES[a]).join(", ")}</span><Link href={contentHref(c)} className="btn btn-2 btn-s">Tam ekran dene</Link><Link href={`/yonetim/icerikler/${c.id}`} className="btn btn-3 btn-s">Rehber, yaş ve Premium ayarı</Link><Link href={`/yonetim/maarif/eslestir/icerik/${c.id}`} className="btn btn-3 btn-s">Maarif eşleştirmesi</Link></div>
    <MasalMasasi key={ozet(JSON.stringify(m))} id={c.id} ad={c.title} masal={m} sesler={kayitlar} fon={cevir(sesler.find((s) => s.kind === "fon"), sesler.find((s) => s.kind === "fon")?.text_key ?? "")} anahtar={!!anahtar} sesSecili={!!ayar.ses} /></>;
}
