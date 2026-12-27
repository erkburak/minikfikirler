import { notFound } from "next/navigation";
import { CatalogEdit } from "@/components/catalog-edit";
import { requireStaff } from "@/server/auth";
import { allGames, getGameCats, getLabData } from "@/server/games";
import { db, must } from "@/server/supabase";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff(), { id } = await params, g = (await allGames("laboratuvar")).find((x) => x.id === id); if (!g) notFound();
  const [cats, d, designs] = await Promise.all([getGameCats("laboratuvar"), getLabData(id), db().then(async (s) => must(await s.from("user_designs").select("id,title,kind").order("updated_at", { ascending: false }).limit(50)) as { id: string; title: string; kind: string }[])]);
  return <CatalogEdit g={g} cats={cats} admin={me.profile.role === "admin"} custom={null} lab={{ data: d ?? { yaslar: {}, sayfalar: {} }, designs, cat: g.cat_slug }} />;
}
