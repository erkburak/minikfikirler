import "server-only";
import { cache } from "react";
import type { Guide } from "@/games/catalog";
import { customRounds } from "@/games/custom";
import { catalogSchema } from "@/games/custom-sema";
import { hasLab, labSheet, labTurleri } from "@/games/lab";
import { labDataSchema } from "@/games/lab-data";
import type { Level } from "@/games/engine";
import type { YasRehber } from "@/games/lab-catalog";
import { rng, type SheetSpec } from "@/scene/sheets";
import type { PlayGame } from "@/games/player";
import { fold } from "@/lib/utils";
import { listContents } from "./contents";
import { activeVersion } from "./maarif";
import { db, must } from "./supabase";

export type GameModule = "tahta" | "laboratuvar";
export type GameCategory = { module: GameModule; id: string; slug: string; name: string; description: string; art: string; color: string; related: string[]; sort: number };
export type GameRow = { module: GameModule; cat_slug: string; id: string; slug: string; name: string; summary: string; instruction: string; category_id: string; engine: "hazir" | "ozel"; age_groups: string[]; skill_area: string | null; duration_min: number | null; difficulty: string; is_premium: boolean; status: string; art: string; color: string; tags: string[]; guide: Partial<Guide> & { yaslar?: Partial<Record<string, YasRehber>> }; prepared_by: string; license_note: string; revision: number; sort: number; updated_at: string };
/** Listelerdeki oyun. Öğretmen rehberi yoktur: tek başına kaydın yarısından büyüktür ve yalnızca oyunun kendi sayfasında okunur. */
export type GameItem = Omit<GameRow, "guide">;
const LISTE = "id,slug,name,summary,instruction,category_id,engine,age_groups,skill_area,duration_min,difficulty,is_premium,status,art,color,tags,prepared_by,license_note,revision,sort,updated_at";
/** Laboratuvar etkinlikleri de aynı tabloda durur; bölüm verilmezse akıllı tahta oyunları gelir. */
const everyCat = cache(async () => must(await (await db()).from("interactive_game_categories").select("*").order("sort")) as GameCategory[]);
export const getGameCats = async (mod: GameModule = "tahta") => (await everyCat()).filter((c) => c.module === mod);
const withCat = async <T extends { category_id: string }>(rows: T[]): Promise<(T & Pick<GameRow, "module" | "cat_slug">)[]> => { const cats = await everyCat(); return rows.flatMap((g) => { const c = cats.find((x) => x.id === g.category_id); return c ? [{ ...g, module: c.module, cat_slug: c.slug }] : []; }); };
export const everyGame = cache(async (): Promise<GameItem[]> => withCat(must(await (await db()).from("interactive_games").select(LISTE).order("sort").order("name")) as unknown as GameItem[]));
/** Yönetim taslakları da görür; öğretmene giden listeler listGames'ten geçer. */
export const allGames = async (mod: GameModule = "tahta") => (await everyGame()).filter((g) => g.module === mod);
const tekOyun = async (alan: "slug" | "id", x: string) => (await withCat(must(await (await db()).from("interactive_games").select("*").eq(alan, x)) as GameRow[]))[0] ?? null;
export const getGame = cache(async (slug: string) => (/^[a-z0-9-]{1,100}$/.test(slug) ? tekOyun("slug", slug) : null));
export const getGameById = cache(async (id: string) => (/^[0-9a-f-]{36}$/.test(id) ? tekOyun("id", id) : null));
/** Yetki yoksa RLS satır döndürmez → null. */
export const getGameData = cache(async (id: string) => { const r = must(await (await db()).from("interactive_game_data").select("data").eq("game_id", id).maybeSingle()) as { data: unknown } | null, p = catalogSchema.safeParse(r?.data); return p.success ? p.data : null; });
export const getLabData = cache(async (id: string) => { const r = must(await (await db()).from("interactive_game_data").select("data").eq("game_id", id).maybeSingle()) as { data: unknown } | null, p = labDataSchema.safeParse(r?.data); return p.success ? p.data : null; });
export async function gameFavIds(): Promise<Set<string>> { const s = await db(); if (!(await s.auth.getUser()).data.user) return new Set(); return new Set((must(await s.from("game_favorites").select("game_id")) as { game_id: string }[]).map((r) => r.game_id)); }
/** Etkin sürümde uzman onayı almış oyunlar ve eşleştikleri öğrenme çıktıları. */
export const gameApprovals = cache(async (): Promise<Map<string, string[]>> => {
  const v = await activeVersion(); if (!v) return new Map(); const s = await db(), sets = must(await s.from("content_curriculum_sets").select("id,game_slug").eq("curriculum_version_id", v.id).eq("status", "onaylandi").not("game_slug", "is", null)) as { id: string; game_slug: string }[]; if (!sets.length) return new Map();
  const maps = must(await s.from("content_curriculum_mappings").select("set_id,learning_outcome_id").in("set_id", sets.map((x) => x.id)).not("learning_outcome_id", "is", null)) as { set_id: string; learning_outcome_id: string }[];
  return new Map(sets.map((x) => [x.game_slug, maps.filter((m) => m.set_id === x.id).map((m) => m.learning_outcome_id)]));
});
export type GameFilters = { q?: string; yas?: string; kategori?: string; sure?: string; zorluk?: string; erisim?: string; alan?: string; kavram?: string; cikti?: string; onay?: string; tur?: string };
export async function listGames(f: GameFilters = {}, mod: GameModule = "tahta"): Promise<GameItem[]> {
  const [all, cats, ok] = await Promise.all([allGames(mod), getGameCats(mod), f.cikti || f.onay ? gameApprovals() : null]), w = fold(f.q ?? "").split(/[^a-z0-9]+/).filter((x) => x.length > 1), cat = f.kategori && cats.find((c) => c.slug === f.kategori)?.id, name = (g: GameItem) => cats.find((c) => c.id === g.category_id)?.name ?? "";
  return all.filter((g) => g.status === "yayinda" && (!f.kategori || g.category_id === cat) && (!f.yas || g.age_groups.includes(f.yas)) && (!f.alan || g.skill_area === f.alan) && (!f.zorluk || g.difficulty === "ayarlanir" || g.difficulty === f.zorluk)
    && (!f.erisim || g.is_premium === (f.erisim === "premium")) && (!f.sure || (f.sure === "kisa" ? (g.duration_min ?? 0) <= 8 : (g.duration_min ?? 0) > 8)) && (!f.kavram || g.tags.includes(f.kavram)) && (!f.cikti || !!ok?.get(g.slug)?.includes(f.cikti)) && (!f.tur || turler(g).includes(f.tur)) && (!f.onay || ok!.has(g.slug) === (f.onay === "onayli"))
    && w.every((x) => fold([g.name, g.summary, name(g), g.skill_area, ...g.tags].join(" ")).includes(x)));
}
/** Laboratuvar etkinliğinin çalışma biçimleri. Panelde hazırlananlarda tür etiketlerden gelir. */
export const turler = (g: GameItem) => (g.engine === "hazir" && hasLab(g.slug) ? labTurleri(g.slug) : g.tags);
/** Aynı kategori önce, sonra ortak kavram sayısı. */
export async function similarGames(g: GameItem, n = 4, mod: GameModule = g.module) { const s = (x: GameItem) => (x.category_id === g.category_id ? 3 : 0) + x.tags.filter((t) => g.tags.includes(t)).length; return (await listGames({}, mod)).filter((x) => x.id !== g.id && s(x) > 0).sort((a, b) => s(b) - s(a)).slice(0, n); }
/** Verilen oyunlardan sonra yapılacak ekran dışı etkinlikler */
export async function ekranDisi(sluglar: string[]): Promise<Map<string, string>> { const r = must(await (await db()).from("interactive_games").select("slug,guide").in("slug", sluglar)) as Pick<GameRow, "slug" | "guide">[]; return new Map(r.flatMap((g) => (g.guide.fiziksel ? [[g.slug, g.guide.fiziksel] as const] : []))); }
export async function relatedContents(cat: GameCategory | undefined, yas?: string, limit = 4) { return cat?.related.length ? (await listContents({ kategoriler: cat.related, yas, limit })).items : []; }
/** Oyuncunun oynatacağı hâl. Yetki yoksa null; hazır oyunların turları tarayıcıda üretilir, gizli veri içermez. */
export async function playable(g: GameItem, premium: boolean): Promise<PlayGame | null> {
  if (g.is_premium && !premium) return null; const base = { slug: g.slug, name: g.name, how: g.instruction || g.summary, art: g.art, color: g.color, ages: g.age_groups, cat: g.cat_slug }; if (g.engine === "hazir") return base;
  if (g.module === "laboratuvar") { const d = await getLabData(g.id), kind = d?.tur, l = kind ? Object.entries(d.yaslar).filter(([a]) => g.age_groups.includes(a)) : []; return kind && l.length ? { ...base, ages: l.map(([a]) => a), yaslar: Object.fromEntries(l.map(([a, data]) => [a, { kind, data: data! }])) } : null; }
  const d = await getGameData(g.id); return d ? { ...base, custom: { kind: d.tur, data: d } } : null;
}
/** Hazır etkinliklerin ilk örnek sayfası herkese açıktır; öğretmen malzemeyi görmeden üye olmak zorunda kalmaz. */
export const sayfaAcik = (g: GameItem, no: number, premium: boolean) => !g.is_premium || premium || (g.engine === "hazir" && no === 1);
/** Etkinliğin o yaş için yazdırılabilir sayfası: panelde seçilen sayfa, yoksa etkinliğin kendisinden hazırlanan sayfa. */
export async function labPage(g: GameItem, yas: string, no: number, premium: boolean): Promise<{ sheet: SheetSpec; own: boolean } | null> {
  if (g.module !== "laboratuvar" || !g.age_groups.includes(yas) || !sayfaAcik(g, no, premium)) return null; const a = yas as Level, d = await getLabData(g.id), own = d?.sayfalar[a]; if (own) return { sheet: own, own: true };
  if (g.engine === "hazir") return hasLab(g.slug) ? { sheet: labSheet(g.slug, a, no), own: false } : null;
  const c = d?.yaslar[a]; return d?.tur && c ? { sheet: { g: "turlar", turlar: customRounds(d.tur, c, rng(no)) }, own: false } : null;
}
