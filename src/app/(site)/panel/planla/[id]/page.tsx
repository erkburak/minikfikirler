import { notFound } from "next/navigation";
import { PlanEditor } from "@/components/plan-editor";
import { db, must } from "@/server/supabase";
import type { PlanRow } from "@/lib/plans";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const p = must(await (await db()).from("plans").select("*").eq("id", id).maybeSingle()) as PlanRow | null; if (!p) notFound(); return <PlanEditor plan={p} />; }
