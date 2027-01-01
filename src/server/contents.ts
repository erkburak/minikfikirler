import "server-only";
import { cache } from "react";
import { db, must } from "./supabase";
import { fold } from "@/lib/utils";
import { BOYAMA_TURU } from "@/content/boyama";
import { ING_KAT } from "@/content/ingilizce";
import { MASAL_TURU } from "@/content/masal";
import { ayaGore, KIT_TURU, kitBul } from "@/content/minik-atolye";
import { PRINTABLE, type ContentBody } from "@/content/types";
import type { Section } from "@/content/taxonomy";
import { activeVersion } from "./maarif";
import type { SheetSpec } from "@/scene/sheets";

export type Card = { id: string; slug: string; title: string; summary: string; category_id: string; theme_id: string | null; theme_section: string | null; skill_area: string | null; material_type: string; special_day: string | null; age_groups: string[]; tags: string[]; duration_min: number | null; is_premium: boolean; is_featured: boolean; is_demo: boolean; has_pdf: boolean; cover: { art?: string; color?: string }; cover_path: string | null; origin?: string; published_at: string | null };
export type Content = Card & { status: string; prepared_by: string; reviewed_by: string | null; reviewed_at: string | null; license_note: string; seo_title: string | null; seo_description: string | null; updated_at: string; ai_assisted?: boolean };
export type Category = { id: string; parent_id: string | null; slug: string; name: string; section: Section; description: string; sort: number };
export type Theme = { id: string; slug: string; name: string; summary: string; intro: string; goals: string[]; art: string; color: string; game_slug: string | null; is_published: boolean; is_demo: boolean; sort: number; /** Hazır sayfaların çizim ve renk teması */ stil: string | null; /** Bu etiketleri taşıyan içerikler de temada listelenir. */ etiketler: string[]; grup: string | null };
const COLS = "id,slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,special_day,age_groups,tags,duration_min,is_premium,is_featured,is_demo,has_pdf,cover,cover_path,origin,published_at";

export const getCategories = cache(async () => must(await (await db()).from("content_categories").select("*").order("sort")) as Category[]);
export const getThemes = cache(async () => must(await (await db()).from("theme_packages").select("*").order("sort")) as Theme[]);

/** Etiketler elle ya da yapay zekâyla yazılabildiği için ilk harfi büyük ve küçük biçimleri birlikte aranır; süzgeci bozacak işaretler atılır. */
export const temaEtiketleri = (t?: Pick<Theme, "etiketler">) => [...new Set((t?.etiketler ?? []).map((x) => x.replace(/[{}(),"\\.:]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean).flatMap((x) => [x, x.charAt(0).toLocaleLowerCase("tr") + x.slice(1), x.split(" ").map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1)).join(" ")]))];
/** Her temada kaç içerik, kaç resimli etkinlik var? (liste sayfası için) */
export const temaSayilari = cache(async (): Promise<Map<string, { icerik: number; resimli: number }>> => {
  const [l, themes] = await Promise.all([(await db()).from("contents").select("theme_id,tags,origin").eq("status", "yayinda").neq("material_type", "tema-paketi").limit(3000).then((r) => must(r) as { theme_id: string | null; tags: string[]; origin: string }[]), getThemes()]);
  return new Map(themes.map((t) => { const e = new Set(temaEtiketleri(t)), x = l.filter((c) => c.theme_id === t.id || c.tags.some((g) => e.has(g))); return [t.id, { icerik: x.length, resimli: x.filter((c) => c.origin === "studyo").length }]; }));
});
export type Filters = { turler?: string[]; onay?: string; cikti?: string; kavram?: string; q?: string; yas?: string; alan?: string; tema?: string; tur?: string; sure?: string; gun?: string; erisim?: string; kategori?: string; kategoriler?: string[]; sirala?: string; sayfa?: number; featured?: boolean; gercek?: boolean; haricTur?: string[]; ids?: string[]; themeId?: string; limit?: number; notId?: string };
const NONE = ["00000000-0000-0000-0000-000000000000"];
/** Uzman onaylı içerikler → bağlı öğrenme çıktıları (yalnızca etkin program sürümü) */
export const contentApprovals = cache(async (): Promise<Map<string, string[]>> => {
  const v = await activeVersion(); if (!v) return new Map(); const s = await db(), rows = must(await s.from("content_curriculum_sets").select("id,content_id").eq("curriculum_version_id", v.id).eq("status", "onaylandi").not("content_id", "is", null)) as { id: string; content_id: string }[]; if (!rows.length) return new Map();
  const maps = must(await s.from("content_curriculum_mappings").select("set_id,learning_outcome_id").in("set_id", rows.map((x) => x.id)).not("learning_outcome_id", "is", null)) as { set_id: string; learning_outcome_id: string }[];
  return new Map(rows.map((x) => [x.content_id, maps.filter((m) => m.set_id === x.id).map((m) => m.learning_outcome_id)]));
});
/** Eşleştirmenin aşaması: onaylanmamışsa öğretmene yalnızca “taslak” olduğu söylenir, içeriği gösterilmez. */
export const mappingState = cache(async (kind: "icerik" | "oyun", ref: string) => must(await (await db()).rpc("mapping_state", { p_kind: kind, p_ref: ref })) as string | null);
/** Yayındaki yazdırılabilir materyallerin kavram etiketleri, çok kullanılandan aza */
export const printableTags = cache(async () => { const n = new Map<string, number>(); for (const r of must(await (await db()).from("contents").select("tags").eq("status", "yayinda").in("material_type", PRINTABLE).limit(2000)) as { tags: string[] }[]) for (const t of r.tags) n.set(t, (n.get(t) ?? 0) + 1); const slugs = new Set((await getCategories()).map((c) => c.slug)); return [...n].filter(([t]) => !slugs.has(t)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr")).slice(0, 80).map(([t]) => t).sort((a, b) => a.localeCompare(b, "tr")); });
export async function listContents(f: Filters): Promise<{ items: Card[]; total: number }> {
  let q = (await db()).from("contents").select(COLS, { count: "exact" }).eq("status", "yayinda");
  for (const w of fold(f.q ?? "").split(/[^a-z0-9]+/).filter((x) => x.length > 1).slice(0, 6)) q = q.ilike("search_text", `%${w}%`);
  if (f.yas) q = q.contains("age_groups", [f.yas]);
  if (f.alan) q = q.eq("skill_area", f.alan);
  if (f.tur) q = q.eq("material_type", f.tur);
  if (f.turler) q = q.in("material_type", f.turler);
  if (f.kavram) q = q.contains("tags", [f.kavram]);
  if (f.onay || f.cikti) { const ok = await contentApprovals(), ids = [...ok].filter(([, o]) => !f.cikti || o.includes(f.cikti)).map(([id]) => id); q = f.onay === "onaysiz" ? (ids.length ? q.not("id", "in", `(${ids.join(",")})`) : q) : q.in("id", ids.length ? ids : NONE); }
  if (f.gun) q = q.eq("special_day", f.gun);
  if (f.erisim) q = q.eq("is_premium", f.erisim === "premium");
  if (f.sure === "15") q = q.lte("duration_min", 15);
  if (f.sure === "30") q = q.gt("duration_min", 15).lte("duration_min", 30);
  if (f.sure === "60") q = q.gt("duration_min", 30);
  if (f.featured) q = q.eq("is_featured", true);
  if (f.gercek) q = q.eq("is_demo", false);
  if (f.haricTur) q = q.not("material_type", "in", `(${f.haricTur.join(",")})`);
  if (f.notId) q = q.neq("id", f.notId);
  if (f.ids) q = q.in("id", f.ids.length ? f.ids : ["00000000-0000-0000-0000-000000000000"]);
  const themeId = f.themeId ?? (f.tema ? (await getThemes()).find((t) => t.slug === f.tema)?.id ?? "00000000-0000-0000-0000-000000000000" : null);
  if (themeId) { const e = temaEtiketleri((await getThemes()).find((t) => t.id === themeId)); q = e.length ? q.or(`theme_id.eq.${themeId},tags.ov.{${e.join(",")}}`) : q.eq("theme_id", themeId); }
  if (f.kategori) {
    const cats = await getCategories(), c = cats.find((x) => x.slug === f.kategori);
    q = q.in("category_id", c ? [c.id, ...cats.filter((x) => x.parent_id === c.id).map((x) => x.id)] : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (f.kategoriler) { const ids = (await getCategories()).filter((c, _, l) => f.kategoriler!.includes(c.slug) || f.kategoriler!.includes(l.find((p) => p.id === c.parent_id)?.slug ?? "")).map((c) => c.id); q = q.in("category_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]); }
  const lim = f.limit ?? 24, from = ((f.sayfa ?? 1) - 1) * lim;
  q = f.sirala === "ad" ? q.order("title") : q.order("is_demo").order("published_at", { ascending: false });
  const { data, error, count } = await q.range(from, from + lim - 1);
  if (error) throw new Error(error.message);
  return { items: data as unknown as Card[], total: count ?? 0 };
}
/** Yayında içeriği olan bölümler; olmayanın bağlantısı menüde ve sayfa altında gösterilmez. Her sayfada sorulduğu için listeler değil, yalnızca birer kayıt istenir. */
export const dolular = cache(async () => {
  const s = await db(), var_ = async (q: PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>) => { const { data, error } = await q; if (error) console.error("[menü]", error.message); return !!data?.length; }, icerik = (tur: string) => var_(s.from("contents").select("id").eq("status", "yayinda").eq("material_type", tur).limit(1));
  const [boyama, atolye, masal, ingilizce] = await Promise.all([icerik(BOYAMA_TURU), icerik(KIT_TURU), icerik(MASAL_TURU), s.from("interactive_game_categories").select("id").eq("slug", ING_KAT).limit(1).then(({ data }) => (data?.length ? var_(s.from("interactive_games").select("id").eq("status", "yayinda").eq("category_id", data[0].id).limit(1)) : false))]);
  return { boyama, atolye, masal, ingilizce };
});
/** Her kategoride (alt kategorileriyle birlikte) yazdırılabilir materyal sayısı ve en yenisi. Kategori başına ayrı sorgu atılmaz. */
export const materyalOrnekleri = cache(async (): Promise<Map<string, { n: number; c: Card }>> => {
  const s = await db(), [cats, l] = await Promise.all([getCategories(), s.from("contents").select("id,category_id").eq("status", "yayinda").in("material_type", PRINTABLE).order("is_demo").order("published_at", { ascending: false }).limit(3000).then((r) => must(r) as { id: string; category_id: string }[])]);
  const ilk = new Map(cats.flatMap((c) => { const k = new Set([c.id, ...cats.filter((x) => x.parent_id === c.id).map((x) => x.id)]), b = l.filter((x) => k.has(x.category_id)); return b.length ? [[c.id, { n: b.length, id: b[0].id }] as const] : []; }));
  const kart = new Map((must(await s.from("contents").select(COLS).in("id", [...new Set([...ilk.values()].map((x) => x.id)), NONE[0]])) as unknown as Card[]).map((c) => [c.id, c]));
  return new Map([...ilk].flatMap(([k, x]) => { const c = kart.get(x.id); return c ? [[k, { n: x.n, c }] as const] : []; }));
});
const kitler = cache(async () => { const { data, error } = await (await db()).from("contents").select(COLS).eq("status", "yayinda").eq("material_type", KIT_TURU).order("published_at", { ascending: false }).limit(60); if (error) throw new Error(error.message); return (data as unknown as Card[]).filter((c) => kitBul(c)); });
/** Yayındaki Minik Atölye setleri; ay verilirse o aya uyanlar önce gelir. */
export const atolyeSetleri = async (ay?: number) => { const l = await kitler(); return ay ? ayaGore(l, ay) : l; };
export const getContent = cache(async (slug: string) => must(await (await db()).from("contents").select("*").eq("slug", slug).maybeSingle()) as Content | null);
export const getContentById = cache(async (id: string) => must(await (await db()).from("contents").select("*").eq("id", id).maybeSingle()) as Content | null);
/** Yetki yoksa RLS satırı döndürmez → null. */
export const getDetails = cache(async (id: string) => must(await (await db()).from("content_details").select("body,sheet").eq("content_id", id).maybeSingle()) as { body: ContentBody; sheet: SheetSpec | null } | null);
export async function favoriteIds(): Promise<Set<string>> {
  const s = await db(); if (!(await s.auth.getUser()).data.user) return new Set();
  return new Set((must(await s.from("favorites").select("content_id")) as { content_id: string }[]).map((r) => r.content_id));
}
export const coverUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/kapaklar/${path}`;
