import { notFound } from "next/navigation";
import { PlanEditor } from "@/components/plan-editor";
import { addDays } from "@/lib/utils";
import type { PlanRow } from "@/lib/plans";
import { db, must } from "@/server/supabase";
import { temaOzetleri } from "@/server/tema";
export const metadata = { title: "Planım" };
/** Haftalık planda günlerin, aylık planda haftaların ayrı hazırlanmış planları. Tarih ekranda değişebildiği için iki yandan pay bırakılır. */
async function bagliPlanlar(p: PlanRow): Promise<Record<string, string>> {
  const alt = p.type === "haftalik" ? "gunluk" : p.type === "aylik" ? "haftalik" : null; if (!alt) return {};
  const l = must(await (await db()).from("plans").select("id,plan_date").eq("type", alt).gte("plan_date", addDays(p.plan_date, -40)).lte("plan_date", addDays(p.plan_date, 75)).order("updated_at").limit(300)) as { id: string; plan_date: string }[]; return Object.fromEntries(l.map((x) => [x.plan_date, x.id]));
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = must(await (await db()).from("plans").select("*").eq("id", id).maybeSingle()) as PlanRow | null; if (!p) notFound();
  const [temalar, bagli] = await Promise.all([temaOzetleri(p.plan_date), bagliPlanlar(p)]); return <PlanEditor key={p.id} plan={p} temalar={temalar} bagli={bagli} />;
}
