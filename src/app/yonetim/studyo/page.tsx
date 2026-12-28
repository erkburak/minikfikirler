import Link from "next/link";
import { StudioForm } from "@/components/studio";
import { BatchPanel, type Batch } from "@/components/studio-admin";
import { ActivityList, type Row } from "@/components/studio-list";
import { PageHead } from "@/components/ui";
import { ACT_STATUS } from "@/lib/activity";
import { planKey } from "@/lib/plan-topics";
import { cx } from "@/lib/utils";
import { aiReady } from "@/server/ai/run";
import { requireStaff } from "@/server/auth";
import { LIST_COLS } from "@/server/studio";
import { getSettings } from "@/server/system";
import { db, must } from "@/server/supabase";
export const maxDuration = 300;
type Stats = { durum: Record<string, number>; pdf: number; uretim_ay: number; maliyet_ay: number | null };
export default async function Page({ searchParams }: { searchParams: Promise<{ durum?: string; bolum?: string; q?: string }> }) {
  const v = await requireStaff(), sp = await searchParams, admin = v.profile.role === "admin", tab = sp.bolum === "yeni" || (sp.bolum === "toplu" && admin) ? sp.bolum : "liste", st = sp.durum && sp.durum in ACT_STATUS ? sp.durum : "", s = await db();
  let q = s.from("activities").select(LIST_COLS); if (st) q = q.eq("status", st); if (sp.q) q = q.ilike("title", `%${sp.q.slice(0, 80).replace(/[%_]/g, "")}%`);
  const [stats, rows, ready, set, batches, made] = await Promise.all([s.rpc("activity_stats").then((r) => must(r) as Stats), q.order("updated_at", { ascending: false }).limit(100).then((r) => must(r) as unknown as Row[]), aiReady(), getSettings(), admin ? s.from("ai_batches").select("id,total,done,failed,budget_usd").eq("status", "suruyor").order("created_at", { ascending: false }).limit(5).then((r) => must(r)) : [], tab === "toplu" ? s.from("activities").select("topic,age_group").not("batch_id", "is", null).neq("status", "reddedildi").limit(1000).then((r) => (must(r) as { topic: string; age_group: string }[]).map((x) => planKey(x.topic, x.age_group))) : []]), n = (k: string) => stats.durum[k] ?? 0, total = Object.values(stats.durum).reduce((a, b) => a + b, 0);
  const tiles: [string, string | number, string?][] = [["Toplam etkinlik", total, ""], ["Taslak", n("taslak") + n("kontrol-gecti") + n("duzeltme"), "taslak"], ["Uzman incelemesinde", n("incelemede"), "incelemede"], ["Onaylanan", n("onaylandi"), "onaylandi"], ["Yayımlanan", n("yayinda"), "yayinda"], ["Reddedilen", n("reddedildi"), "reddedildi"], ["PDF materyalli", stats.pdf], ["Bu ay yapay zekâ ile", stats.uretim_ay], ...(stats.maliyet_ay === null ? [] : [["Bu ay maliyet", `$${Number(stats.maliyet_ay).toFixed(2)}`] as [string, string]])];
  return <><PageHead title="İçerik Stüdyosu" desc="Etkinlikler burada hazırlanır, uzman onayından geçer ve sitede yayımlanır.">{!ready && admin && <Link href="/yonetim/ai" className="btn btn-2">Yapay zekâ anahtarını ekle</Link>}</PageHead>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{tiles.map(([l, x, k]) => <div key={l} className="card p-4"><dt className="text-sm font-bold text-soft">{l}</dt><dd className="text-2xl font-extrabold">{k !== undefined ? <Link href={k ? `?durum=${k}` : "?"} className="hover:text-nar">{x}</Link> : x}</dd></div>)}</dl>
    <p className="mt-2 text-sm text-soft">Öğretmenlerin onaya göndermediği özel taslaklar sayılara girer ama açılamaz.</p>
    <nav className="my-6 flex flex-wrap gap-2" aria-label="Stüdyo bölümleri">{[["liste", "Etkinlikler"], ["yeni", "Yeni etkinlik"], ...(admin ? [["toplu", "Toplu üretim"]] : [])].map(([k, l]) => <Link key={k} href={`?bolum=${k}`} aria-current={tab === k ? "page" : undefined} className={cx("rounded-lg border px-3.5 py-2 font-extrabold", tab === k ? "border-nar bg-nar text-white" : "border-line bg-card")}>{l}</Link>)}<Link href="/yonetim/gorseller" className="rounded-lg border border-line bg-card px-3.5 py-2 font-extrabold">Görsel kütüphanesi</Link></nav>
    {tab === "yeni" ? <StudioForm ready={ready} premium base="/yonetim/studyo" /> : tab === "toplu" ? (ready ? <BatchPanel open={batches as Batch[]} kur={set.ai_limitler.kur} made={made} /> : <p className="card p-6">Toplu üretim için önce <Link className="font-extrabold text-nar underline" href="/yonetim/ai">yapay zekâ sağlayıcısını</Link> ayarlayın.</p>)
      : <><form className="mb-4 flex flex-wrap gap-2"><input type="search" name="q" defaultValue={sp.q} placeholder="Başlıkta ara" aria-label="Başlıkta ara" className="input !w-64" /><select name="durum" defaultValue={st} aria-label="Durum" className="input !w-auto"><option value="">Tüm durumlar</option>{Object.entries(ACT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><button className="btn btn-2">Süz</button></form>{rows.length ? <ActivityList rows={rows} base="/yonetim/studyo" score /> : <p className="card p-6 text-soft">Bu süzgeçte etkinlik yok.</p>}</>}</>;
}
