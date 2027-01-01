import { notFound } from "next/navigation";
import { StoryEditor } from "@/components/story";
import { storySchema } from "@/lib/story-sema";
import { db, must } from "@/server/supabase";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound(); const r = must(await (await db()).from("user_stories").select("id,title,data,is_ai").eq("id", id).maybeSingle()) as { id: string; title: string; data: unknown; is_ai: boolean } | null; if (!r) notFound(); return <StoryEditor row={{ ...r, data: storySchema.parse(r.data) }} />; }
