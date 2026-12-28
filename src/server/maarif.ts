import "server-only";
import { cache } from "react";
import { ITEM_KINDS, type DumpRow, type Kind } from "@/lib/maarif";
import type { MapData, MapState } from "@/components/maarif-admin";
import { db, must, service } from "./supabase";

export type Version = { id: string; name: string; version: string; source_url: string; document_url: string; document_name: string; document_path: string | null; document_sha256: string | null; publication_date: string | null; accessed_at: string; status: "taslak" | "aktif" | "arsiv"; notes: string; created_at: string };
export type Domain = { id: string; code: string; area: string; name: string; sort: number };
export type Outcome = { id: string; code: string; title: string; description: string; domain_id: string; source_page: number | null; explanation_page: number | null; sort: number; curriculum_version_id: string };
export type Component = { id: string; code: string; title: string; learning_outcome_id: string; age_group_id: string; sort: number };
export type Item = { id: string; kind: Kind; parent_id: string | null; code: string; name: string; category: string; description: string; sort: number };
export type MapSet = { id: string; curriculum_version_id: string; content_id: string | null; theme_id: string | null; game_slug: string | null; status: string; note: string; review_note: string; mapped_by: string | null; mapped_at: string; reviewed_by: string | null; reviewed_at: string | null };
export type Target = { kind: "icerik" | "tema" | "oyun"; ref: string };
const COL = { icerik: "content_id", tema: "theme_id", oyun: "game_slug" } as const;
export const versionLabel = (v: Pick<Version, "name" | "version">) => `${v.name} (${v.version})`;

export const getVersions = cache(async () => must(await (await db()).from("curriculum_versions").select("*").order("created_at", { ascending: false })) as Version[]);
export const activeVersion = cache(async () => (await getVersions()).find((v) => v.status === "aktif") ?? null);
/** Bir sürümün tüm kayıtları; RLS'e tabidir (öğretmen yalnızca doğrulanmışları alır). */
export const getDump = cache(async (id: string) => must(await (await db()).rpc("curriculum_dump", { p_version: id })) as DumpRow[]);

const byAge = async (versionId: string) => new Map((must(await (await db()).from("curriculum_age_groups").select("id,code").eq("curriculum_version_id", versionId)) as { id: string; code: string }[]).map((a) => [a.id, a.code]));
/** Etkin sürümün doğrulanmış alan becerileri ve çıktıları. Yaş seçilirse o yaştaki resmî ifade kullanılır. */
export const getOutcomes = cache(async (versionId: string, yas?: string) => {
  const s = await db(), [d, o, ages] = await Promise.all([s.from("curriculum_domains").select("id,code,area,name,sort").eq("curriculum_version_id", versionId).eq("status", "dogrulandi").order("sort"), s.from("curriculum_learning_outcomes").select("id,code,title,description,domain_id,source_page,explanation_page,sort,curriculum_version_id").eq("curriculum_version_id", versionId).eq("status", "dogrulandi").order("sort"), byAge(versionId)]);
  const domains = must(d) as Domain[], all = (must(o) as Outcome[]).filter((x) => domains.some((y) => y.id === x.domain_id)), ids = all.map((x) => x.id);
  const links = ids.length ? (must(await s.from("curriculum_outcome_ages").select("outcome_id,age_group_id,title").in("outcome_id", ids)) as { outcome_id: string; age_group_id: string; title: string }[]).map((l) => ({ ...l, age: ages.get(l.age_group_id)! })) : [];
  const outcomes = all.flatMap((x) => { const l = links.filter((y) => y.outcome_id === x.id), own = l.find((y) => y.age === yas); return yas && !own ? [] : [{ ...x, title: own?.title ?? x.title, titles: Object.fromEntries(l.map((y) => [y.age, y.title])), ages: l.map((y) => y.age).sort() }]; });
  return { domains: domains.filter((x) => outcomes.some((y) => y.domain_id === x.id)), outcomes };
});
export type OutcomeView = Awaited<ReturnType<typeof getOutcomes>>["outcomes"][number];
export async function getComponents(versionId: string, outcomeIds: string[]): Promise<(Component & { age: string })[]> {
  if (!outcomeIds.length) return [];
  const [r, ages] = await Promise.all([(await db()).from("curriculum_process_components").select("id,code,title,learning_outcome_id,age_group_id,sort").in("learning_outcome_id", outcomeIds).eq("status", "dogrulandi").order("sort"), byAge(versionId)]);
  return (must(r) as Component[]).map((c) => ({ ...c, age: ages.get(c.age_group_id)! }));
}
/** Öğretmen filtreleri için üst düzey öğeler (kavramlar ve ana başlıklar). */
export async function getTopItems(versionId: string, kinds: readonly string[] = ITEM_KINDS): Promise<Item[]> {
  return must(await (await db()).from("curriculum_items").select("id,kind,parent_id,code,name,category,description,sort").eq("curriculum_version_id", versionId).eq("status", "dogrulandi").is("parent_id", null).in("kind", [...kinds]).order("sort")) as Item[];
}

export type Approved = { version: Version; reviewedAt: string | null; outcomes: { id: string; code: string; title: string; domain: string; area: string; components: { code: string; title: string; age: string }[] }[]; items: Item[] };
/** Yalnızca etkin sürümdeki ONAYLI eşleştirme. Eşleştirme yoksa, onaysızsa veya eski sürüme aitse null. */
export const approvedFor = cache(async (kind: Target["kind"], ref: string, yas?: string): Promise<Approved | null> => {
  const version = await activeVersion(); if (!version) return null; const s = await db();
  const set = must(await s.from("content_curriculum_sets").select("id,reviewed_at").eq("curriculum_version_id", version.id).eq(COL[kind], ref).eq("status", "onaylandi").maybeSingle()) as { id: string; reviewed_at: string } | null; if (!set) return null;
  const maps = must(await s.from("content_curriculum_mappings").select("learning_outcome_id,process_component_id,item_id").eq("set_id", set.id)) as Record<string, string | null>[], pick = (k: string) => maps.flatMap((m) => m[k] ?? []);
  const [{ domains, outcomes }, comps, items] = await Promise.all([getOutcomes(version.id), getComponents(version.id, pick("learning_outcome_id")), pick("item_id").length ? s.from("curriculum_items").select("id,kind,parent_id,code,name,category,description,sort").in("id", pick("item_id")).eq("status", "dogrulandi").order("sort") : { data: [], error: null }]), cid = new Set(pick("process_component_id")), oid = new Set(pick("learning_outcome_id"));
  const out = outcomes.filter((o) => oid.has(o.id)).map((o) => { const d = domains.find((x) => x.id === o.domain_id)!; return { id: o.id, code: o.code, title: (yas && o.titles[yas]) || o.title, domain: d.name, area: d.area, components: comps.filter((c) => cid.has(c.id) && c.learning_outcome_id === o.id && (!yas || c.age === yas)).map((c) => ({ code: c.code, title: c.title, age: c.age })) }; });
  const its = must(items) as Item[]; return out.length || its.length ? { version, reviewedAt: set.reviewed_at, outcomes: out, items: its } : null;
});
export async function findTargets(outcomes: string[], domain: string | null, items: string[]): Promise<{ contents: string[]; themes: string[]; games: string[] }> {
  const r = must(await (await db()).rpc("curriculum_targets", { p_outcomes: outcomes, p_domain: domain, p_items: items })) as { content_id: string | null; theme_id: string | null; game_slug: string | null }[];
  return { contents: r.flatMap((x) => x.content_id ?? []), themes: r.flatMap((x) => x.theme_id ?? []), games: r.flatMap((x) => x.game_slug ?? []) };
}
export type PlanRef = { surum: string; ciktilar: string[]; bilesenler: string[] };
/** Planda yalnızca kimlikler durur; resmî metin her zaman veritabanından okunur, böylece değiştirilemez. */
export async function resolvePlanRef(ref: PlanRef | undefined, yas?: string | null) {
  if (!ref?.surum || !ref.ciktilar.length) return null;
  const version = (await getVersions()).find((v) => v.id === ref.surum); if (!version) return null;
  const [{ outcomes }, comps] = await Promise.all([getOutcomes(version.id), getComponents(version.id, ref.ciktilar)]);
  const list = outcomes.filter((o) => ref.ciktilar.includes(o.id)).map((o) => ({ id: o.id, code: o.code, title: (yas && o.titles[yas]) || o.title, components: comps.filter((c) => c.learning_outcome_id === o.id && ref.bilesenler.includes(c.id)).map((c) => ({ id: c.id, code: c.code, title: c.title, age: c.age })) }));
  return list.length ? { version, list } : null;
}

/** Plandaki içerik ve oyunların etkin sürümdeki UZMAN ONAYLI bağlantıları (adres → çıktı ve süreç bileşeni kimlikleri). Yaş seçiliyse yalnızca o yaşta geçerli olanlar. */
export async function planBaglari(slugs: string[], oyunlar: string[], yas?: string): Promise<{ surum: string; bag: Record<string, { ciktilar: string[]; bilesenler: string[] }> } | null> {
  const v = await activeVersion(); if (!v) return null; const s = await db(), bos = { data: [], error: null };
  const icerik = new Map((must(slugs.length ? await s.from("contents").select("id,slug").eq("status", "yayinda").in("slug", slugs) : bos) as { id: string; slug: string }[]).map((c) => [c.id, c.slug])), q = () => s.from("content_curriculum_sets").select("id,content_id,game_slug").eq("curriculum_version_id", v.id).eq("status", "onaylandi");
  const [a, b] = await Promise.all([icerik.size ? q().in("content_id", [...icerik.keys()]) : bos, oyunlar.length ? q().in("game_slug", oyunlar) : bos]), sets = new Map(([...must(a), ...must(b)] as { id: string; content_id: string | null; game_slug: string | null }[]).map((x) => [x.id, x.game_slug ?? icerik.get(x.content_id!)!])); if (!sets.size) return { surum: v.id, bag: {} };
  const maps = must(await s.from("content_curriculum_mappings").select("set_id,learning_outcome_id,process_component_id").in("set_id", [...sets.keys()])) as { set_id: string; learning_outcome_id: string | null; process_component_id: string | null }[], { outcomes } = await getOutcomes(v.id, yas), gecerli = new Set(outcomes.map((o) => o.id)), comps = new Map((await getComponents(v.id, [...new Set(maps.flatMap((m) => m.learning_outcome_id ?? []))].filter((x) => gecerli.has(x)))).filter((c) => !yas || c.age === yas).map((c) => [c.id, c])), bag: Record<string, { ciktilar: string[]; bilesenler: string[] }> = {};
  for (const m of maps) { const x = (bag[sets.get(m.set_id)!] ??= { ciktilar: [], bilesenler: [] }); if (m.learning_outcome_id && gecerli.has(m.learning_outcome_id)) x.ciktilar.push(m.learning_outcome_id); if (m.process_component_id && comps.has(m.process_component_id)) x.bilesenler.push(m.process_component_id); }
  return { surum: v.id, bag };
}

export async function getSets(kind: Target["kind"], ref: string): Promise<MapSet[]> { return must(await (await db()).from("content_curriculum_sets").select("*").eq(COL[kind], ref).order("mapped_at", { ascending: false })) as MapSet[]; }
/** PostgREST'in satır sınırına takılmadan tüm satırları okur. */
export async function allRows<T>(table: string, cols: string, order: string): Promise<T[]> {
  const s = await db(), out: T[] = [];
  for (let i = 0; ; i += 1000) { const r = must(await s.from(table).select(cols).order(order).range(i, i + 999)) as unknown as T[]; out.push(...r); if (r.length < 1000) return out; }
}
/** Yönetim ekranlarında üzerinde çalışılan sürüm: adresteki, yoksa etkin, yoksa en yeni. */
export async function pickVersion(id?: string) { const l = await getVersions(); return { list: l, cur: l.find((v) => v.id === id) ?? l.find((v) => v.status === "aktif") ?? l[0] ?? null }; }
/** Eşleştirme ekranının verisi: seçilebilir kayıtlar + hedefin bu sürümdeki durumu. */
export async function mappingProps(kind: Target["kind"], ref: string, surum?: string) {
  const { cur } = await pickVersion(surum); if (!cur) return null; const [dump, sets] = await Promise.all([getDump(cur.id), getSets(kind, ref)]), s = await db(), rows = dump.filter((r) => r.durum !== "pasif"), set = sets.find((x) => x.curriculum_version_id === cur.id);
  const maps = set ? (must(await s.from("content_curriculum_mappings").select("learning_outcome_id,process_component_id,item_id").eq("set_id", set.id)) as Record<string, string | null>[]) : [], pick = (k: string) => maps.flatMap((m) => m[k] ?? []), names = set ? await peopleNames([set.mapped_by, set.reviewed_by]) : {}, main = rows.filter((r) => r.tur === "ogrenme-ciktisi" && !r.yas);
  const ages = new Map<string, string[]>(); for (const r of rows) if (r.tur === "ogrenme-ciktisi" && r.yas) ages.set(r.kod, [...(ages.get(r.kod) ?? []), r.yas]); const byCode = new Map(main.map((r) => [r.kod, r.id])), who = (id: string | null) => (id ? names[id] ?? "Yönetim ekibi" : "Yönetim ekibi");
  const data: MapData = { version: { id: cur.id, label: versionLabel(cur), status: cur.status }, domains: rows.filter((r) => r.tur === "alan-becerisi").map((r) => ({ code: r.kod, name: r.ad, area: r.alan })), outcomes: main.map((r) => ({ id: r.id, code: r.kod, title: r.ad, domain: r.ust, ages: (ages.get(r.kod) ?? []).sort(), status: r.durum })), components: rows.filter((r) => r.tur === "surec-bileseni").map((r) => ({ id: r.id, code: r.kod, title: r.ad, outcome: byCode.get(r.ust) ?? "", age: r.yas, status: r.durum })), items: rows.filter((r) => (ITEM_KINDS as readonly string[]).includes(r.tur)).map((r) => ({ id: r.id, kind: r.tur, code: r.kod, name: r.ad, up: r.ust, category: r.kategori, status: r.durum })) };
  const state: MapState = set ? { id: set.id, status: set.status, note: set.note, review_note: set.review_note, mapped: who(set.mapped_by), mappedAt: set.mapped_at, reviewed: who(set.reviewed_by), reviewedAt: set.reviewed_at, same: !!set.reviewed_by && set.reviewed_by === set.mapped_by, outcomes: pick("learning_outcome_id"), components: pick("process_component_id"), items: pick("item_id") } : null;
  return { data, state, key: `${cur.id}-${set?.status}-${set?.mapped_at}-${set?.reviewed_at}`, others: sets.filter((x) => x.curriculum_version_id !== cur.id) };
}
/** Yönetim ekibinin adları. Profil RLS'i editöre kapalı olduğundan yalnızca ad, sunucu istemcisiyle okunur. */
export async function peopleNames(ids: (string | null)[]): Promise<Record<string, string>> {
  const l = [...new Set(ids.filter((x): x is string => !!x))]; if (!l.length) return {}; const { data, error } = await (service() ?? (await db())).from("profiles").select("id,full_name").in("id", l); if (error) console.error("[adlar]", error.message);
  return Object.fromEntries((data ?? []).map((p) => [p.id, p.full_name || "Adsız"]));
}
