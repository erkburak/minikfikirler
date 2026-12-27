import { CreateButton, RowActions } from "@/components/work";
import { ArtSvg, Badge, Empty, PageHead } from "@/components/ui";
import { createPlan } from "@/server/actions/work";
import { db, must } from "@/server/supabase";
import { PLAN_NAMES, type PlanRow, type PlanType } from "@/lib/plans";
import { AGES, cx, fmtDate } from "@/lib/utils";
import Link from "next/link";
export const metadata = { title: "Planlarım" };
export default async function Page({ searchParams }: { searchParams: Promise<{ tur?: string }> }) {
  const { tur } = await searchParams; let q = (await db()).from("plans").select("id,type,title,plan_date,age_group,is_favorite,updated_at").order("is_favorite", { ascending: false }).order("plan_date", { ascending: false }).limit(200);
  if (tur === "favori") q = q.eq("is_favorite", true); else if (tur && tur in PLAN_NAMES) q = q.eq("type", tur);
  const plans = must(await q) as PlanRow[];
  return <div className="wrap py-8"><PageHead title="Planla" desc="Boş bir planla başlayın ya da önceki planınızı kopyalayın. Değişiklikleriniz kendiliğinden kaydedilir." />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{([["gunluk", "Alan alan etkinlik ve akış", "gunes"], ["haftalik", "Beş gün, sürükle-bırak", "tren"], ["aylik", "Temalar ve özel günler", "yaprak"], ["merkez", "Sekiz öğrenme merkezi", "top"]] as const).map(([t, d, a]) => <CreateButton key={t} action={createPlan.bind(null, t as PlanType, undefined)} base="/panel/planla" className="flex items-center gap-4 rounded-2xl bg-deniz-l p-4 text-left transition hover:shadow-lift disabled:opacity-60"><ArtSvg art={a} className="h-14 w-14 shrink-0" /><span><span className="block text-lg font-extrabold">Yeni {PLAN_NAMES[t].toLocaleLowerCase("tr")}</span><span className="text-sm">{d}</span></span></CreateButton>)}</div>
    <div className="mb-4 mt-10 flex flex-wrap items-center gap-2"><h2 className="mr-3 text-2xl">Planlarım</h2>{[["", "Tümü"], ["favori", "Favoriler"], ["gunluk", "Günlük"], ["haftalik", "Haftalık"], ["aylik", "Aylık"], ["merkez", "Merkez"]].map(([k, n]) => <Link key={k} href={k ? `?tur=${k}` : "/panel/planla"} scroll={false} aria-current={(tur ?? "") === k ? "page" : undefined} className={cx("rounded-lg px-3 py-1.5 text-sm font-extrabold", (tur ?? "") === k ? "bg-nar text-white" : "border border-line bg-card")}>{n}</Link>)}</div>
    {plans.length ? <ul className="card divide-y divide-line">{plans.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5"><Link href={`/panel/planla/${p.id}`} className="min-w-52 flex-1 font-extrabold hover:text-nar">{p.title}<span className="block text-sm font-normal text-soft">{fmtDate(p.plan_date, p.type === "aylik" ? { month: "long", year: "numeric" } : undefined)}{p.age_group && `, ${AGES[p.age_group]}`}</span></Link><Badge tone="deniz">{PLAN_NAMES[p.type]}</Badge><RowActions table="plans" id={p.id} title={p.title} href={`/panel/planla/${p.id}`} fav={p.is_favorite} /></li>)}</ul> : <Empty art="kitap" title="Burada henüz plan yok" desc="Yukarıdan bir plan türü seçin ya da hazır bir plan örneğini kendi planınıza ekleyin."><Link href="/planlar" className="btn btn-1">Plan örneklerine bak</Link></Empty>}</div>;
}
