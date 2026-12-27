import { notFound } from "next/navigation";
import { CanvasEditor, CardsEditor, LabelsEditor } from "@/components/designer";
import { db, must } from "@/server/supabase";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const r = must(await (await db()).from("user_designs").select("id,kind,title,data").eq("id", id).maybeSingle()) as { id: string; kind: string; title: string; data: unknown } | null; if (!r) notFound(); return r.kind === "kart" ? <CardsEditor row={r} /> : r.kind === "etiket" ? <LabelsEditor row={r} /> : <CanvasEditor row={r} />; }
