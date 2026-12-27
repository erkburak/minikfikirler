import { notFound } from "next/navigation";
import { DocEditor } from "@/components/doc-editor";
import { DOCUMENTS, type DocData } from "@/content/documents";
import { db, must } from "@/server/supabase";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const r = must(await (await db()).from("teacher_documents").select("id,template,title,data").eq("id", id).maybeSingle()) as { id: string; template: string; title: string; data: DocData } | null, t = DOCUMENTS.find((d) => d.slug === r?.template); if (!r || !t) notFound(); return <DocEditor row={r} tpl={t} />; }
