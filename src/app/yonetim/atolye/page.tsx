/* eslint-disable @next/next/no-img-element */
import Link from "@/components/link";
import { YayinButonu } from "@/components/minik-atolye-client";
import { Badge, PageHead } from "@/components/ui";
import { KIT_TURU, kitBul, kitResmi, kitSayfasi } from "@/content/minik-atolye";
import { STATUS } from "@/content/types";
import { contentHref } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import type { Content } from "@/server/contents";
import { db, must } from "@/server/supabase";

/** Setler resimleriyle incelenir ve yayına alınır; kendiliğinden yayımlanmaz. */
export default async function Page() {
  await requireAdmin(); const l = (must(await (await db()).from("contents").select("*").eq("material_type", KIT_TURU).order("title")) as Content[]).flatMap((c) => { const k = kitBul(c); return k ? [{ c, k }] : []; }), bek = l.filter(({ c }) => c.status !== "yayinda");
  return <><PageHead title="Minik Atölye setleri" desc="Setler siz onaylamadan sitede görünmez. Resimlerine ve PDF'lerine bakın, beğendiğinizi yayına alın.">{bek.length > 1 && <YayinButonu ids={bek.map(({ c }) => c.id)} ac className="btn btn-1">Hepsini yayına al ({bek.length})</YayinButonu>}</PageHead>
    <p className="mb-5 font-bold">{bek.length ? `${bek.length} set onayınızı bekliyor, ${l.length - bek.length} set yayında.` : `${l.length} setin hepsi yayında.`}</p>
    <ul className="space-y-5">{l.map(({ c, k }) => <li key={c.id} className="card grid gap-5 p-4 lg:grid-cols-[20rem_1fr] lg:p-5"><img src={kitResmi(k, "-k")} alt={k.alt} width={640} height={480} loading="lazy" className="w-full rounded-xl" />
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xl">{c.title}</h2><Badge tone={c.status === "yayinda" ? "yaprak" : "gunes"}>{STATUS[c.status]}</Badge><Badge tone={c.is_premium ? "lila" : "gray"}>{c.is_premium ? "Premium" : "Ücretsiz"}</Badge></div><p className="mt-1">{c.summary}</p>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-2">{(["renkli", "boyama", "bos"] as const).flatMap((s) => Array.from({ length: k.sayfa }, (_, i) => <img key={s + i} src={kitSayfasi(k, s, i + 1)} alt="" loading="lazy" width={360} height={509} className="h-32 w-auto shrink-0 rounded border border-line" />))}</div>
        <div className="mt-3 flex flex-wrap gap-2">{c.status === "yayinda" ? <YayinButonu ids={[c.id]} ac={false} className="btn btn-3 btn-s">Yayından kaldır</YayinButonu> : <YayinButonu ids={[c.id]} ac className="btn btn-1 btn-s">Yayına al</YayinButonu>}<Link href={contentHref(c)} className="btn btn-2 btn-s">Sayfasını gör</Link>{[["renkli", "Renkli PDF"], ["boyama", "Boyamalı PDF"], ["bos", "Boş kalıp PDF"]].map(([s, n]) => <a key={s} href={`/api/icerik/${c.id}/pdf?surum=${s}&ac`} target="_blank" rel="noopener" className="btn btn-2 btn-s">{n}</a>)}<Link href={`/yonetim/icerikler/${c.id}`} className="btn btn-3 btn-s">Metnini düzenle</Link></div></div></li>)}</ul></>;
}
