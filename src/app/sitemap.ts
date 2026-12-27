import type { MetadataRoute } from "next";
import { gameHref, LAB_BASE } from "@/games/href";
import { getGameCats, listGames } from "@/server/games";
import { getCategories, getThemes } from "@/server/contents";
import { db, must } from "@/server/supabase";
import { catHref } from "@/components/explore";
import { contentHref, siteUrl } from "@/lib/utils";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, themes, gcats, games, lcats, labs, res] = await Promise.all([getCategories(), getThemes(), getGameCats(), listGames(), getGameCats("laboratuvar"), listGames({}, "laboratuvar"), (await db()).from("contents").select("slug,updated_at,category_id,origin").eq("status", "yayinda").order("published_at", { ascending: false }).limit(5000)]), u = siteUrl(), rows = must(res), used = new Set(rows.flatMap((r) => [r.category_id, cats.find((c) => c.id === r.category_id)?.parent_id]));
  return [...["", "/etkinlikler", "/planlar", "/sinif-panosu", "/yazdirilabilir-materyaller", "/temalar", "/akilli-tahta", LAB_BASE, "/planla", "/tasarla", "/fiyatlandirma", "/maarif-modeli-yaklasimi", "/lisans"].map((p) => ({ url: u + p })), ...cats.filter((c) => c.slug !== c.section && used.has(c.id)).map((c) => ({ url: u + catHref(c) })), ...themes.flatMap((t) => [{ url: `${u}/temalar/${t.slug}` }, { url: `${u}/etkinlikler/${t.slug}` }]), ...gcats.filter((c) => games.some((g) => g.category_id === c.id)).map((c) => ({ url: `${u}/akilli-tahta/${c.slug}` })), ...lcats.filter((c) => labs.some((g) => g.category_id === c.id)).map((c) => ({ url: `${u}${LAB_BASE}/${c.slug}` })), ...[...games, ...labs].map((g) => ({ url: u + gameHref(g), lastModified: g.updated_at })), ...rows.map((c) => ({ url: u + contentHref(c), lastModified: c.updated_at }))];
}
