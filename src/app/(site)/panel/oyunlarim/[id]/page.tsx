import { notFound } from "next/navigation";
import { GameEditor } from "@/components/game-editor";
import { emptyCustom, type CustomKind } from "@/games/custom";
import { customSchema } from "@/games/custom-sema";
import { requireUser } from "@/server/auth";
import { db, must } from "@/server/supabase";
export const metadata = { title: "Oyunumu düzenle" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("/panel/oyunlarim"); const { id } = await params; if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = must(await (await db()).from("user_games").select("id,kind,title,age_group,data").eq("id", id).maybeSingle()) as { id: string; kind: CustomKind; title: string; age_group: string | null; data: unknown } | null; if (!r) notFound();
  const d = customSchema.safeParse(r.data); return <GameEditor row={{ ...r, data: d.success ? d.data : emptyCustom(r.kind) }} />;
}
