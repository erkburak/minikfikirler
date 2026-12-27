import { notFound, redirect } from "next/navigation";
import { CatalogEdit as Edit } from "@/components/catalog-edit";
import { requireStaff } from "@/server/auth";
import { gameAdmin } from "@/games/href";
import { everyGame, getGameCats, getGameData } from "@/server/games";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff(), { id } = await params, g = (await everyGame()).find((x) => x.id === id); if (!g) notFound(); if (g.module === "laboratuvar") redirect(gameAdmin(g)); const [cats, d] = await Promise.all([getGameCats(), g.engine === "ozel" ? getGameData(id) : null]);
  return <Edit g={g} cats={cats} admin={me.profile.role === "admin"} custom={d ? { kind: d.tur, data: d } : null} />;
}
