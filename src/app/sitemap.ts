import type { MetadataRoute } from "next";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { gameHref, LAB_BASE } from "@/games/href";
import { getGameCats, listGames } from "@/server/games";
import { EVRAKLAR } from "@/content/evrak";
import { BOYAMA_LISTELERI, BOYAMA_TURU, boyamaBul, boyamaKarti, boyamaSayfasi } from "@/content/boyama";
import { listedekiler } from "@/server/boyama";
import { MASAL_TURU } from "@/content/masal";
import { KIT_TURU } from "@/content/minik-atolye";
import { PRINTABLE } from "@/content/types";
import { YAS_SAYFA } from "@/content/seo";
import { coverUrl, getCategories, getThemes } from "@/server/contents";
import { db, must } from "@/server/supabase";
import { catHref } from "@/components/explore";
import { contentHref, siteUrl } from "@/lib/utils";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cats, themes, gcats, games, lcats, labs, res] = await Promise.all([getCategories(), getThemes(), getGameCats(), listGames(), getGameCats("laboratuvar"), listGames({}, "laboratuvar"), (await db()).from("contents").select("id,slug,updated_at,category_id,theme_id,origin,cover,cover_path,material_type,is_premium").eq("status", "yayinda").order("published_at", { ascending: false }).limit(5000)]), u = siteUrl(), rows = must(res), enSon = (l: { updated_at: string }[]) => l.map((r) => r.updated_at).sort().at(-1), son = enSon(rows), used = new Set(rows.flatMap((r) => [r.category_id, cats.find((c) => c.id === r.category_id)?.parent_id])), boyamaListe = rows.some((r) => r.material_type === BOYAMA_TURU) ? ["/boyama", ...(await Promise.all(BOYAMA_LISTELERI.map(async (l) => ((await listedekiler(l)).length ? [`/boyama/${l.slug}`] : [])))).flat()] : [];
  const boyamaResmi = (c: { cover: unknown; material_type: string; is_premium: boolean }) => { const k = boyamaBul(c as { cover: object; material_type: string }); return k ? { images: [u + boyamaKarti(k.kod), ...(k.s && !c.is_premium ? [u + boyamaSayfasi(k.kod)] : [])] } : null; };
  return [...["", "/etkinlikler", ...boyamaListe, ...(rows.some((r) => r.material_type === KIT_TURU) ? ["/minik-atolye"] : []), ...(rows.some((r) => r.material_type === MASAL_TURU) ? ["/masallar"] : []), "/planlar", "/sinif-panosu", "/yazdirilabilir-materyaller", "/temalar", "/akilli-tahta", ...(games.some((g) => g.cat_slug === ING_KAT) ? [ING_YOL] : []), LAB_BASE, ...YAS_SAYFA.map((y) => `/etkinlikler/${y.slug}`)].map((p) => ({ url: u + p, lastModified: son })), ...["/planla", "/ogretmen-evraklari", ...EVRAKLAR.map((e) => `/ogretmen-evraklari/${e.slug}`), "/tasarla", "/tasarla/karne-hediye-kutusu", "/fiyatlandirma", "/maarif-modeli-yaklasimi", "/lisans", "/gizlilik", "/kullanim-kosullari"].map((p) => ({ url: u + p })), ...cats.filter((c) => catHref(c).split("/").length > 2 && used.has(c.id)).map((c) => ({ url: u + catHref(c), lastModified: enSon(rows.filter((r) => r.category_id === c.id || cats.find((x) => x.id === r.category_id)?.parent_id === c.id)) })), ...themes.flatMap((t) => { const l = rows.filter((r) => r.theme_id === t.id), lastModified = enSon(l); return l.length ? [{ url: `${u}/temalar/${t.slug}`, lastModified }, { url: `${u}/etkinlikler/${t.slug}`, lastModified }] : []; }), ...gcats.filter((c) => c.slug !== ING_KAT && games.some((g) => g.category_id === c.id)).map((c) => ({ url: `${u}/akilli-tahta/${c.slug}` })), ...lcats.filter((c) => labs.some((g) => g.category_id === c.id)).map((c) => ({ url: `${u}${LAB_BASE}/${c.slug}` })), ...[...games, ...labs].map((g) => ({ url: u + gameHref(g), lastModified: g.updated_at })), ...rows.map((c) => ({ url: u + contentHref(c), lastModified: c.updated_at, ...(c.cover_path ? { images: [coverUrl(c.cover_path)] } : boyamaResmi(c) ?? (PRINTABLE.includes(c.material_type) ? { images: [`${u}/api/onizleme/${c.id}`] } : {})) }))];
}
