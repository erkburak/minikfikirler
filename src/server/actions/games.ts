"use server";
import { z } from "zod";
import { OYUN_ALANLARI } from "@/content/types";
import { CUSTOM_KINDS, emptyCustom, problems, type CustomKind } from "@/games/custom";
import { catalogSchema } from "@/games/custom-sema";
import { labDataSchema, type LabData } from "@/games/lab-data";
import type { PlanRow } from "@/lib/plans";
import { emptyPlan, readPlan } from "@/lib/plan-sema";
import { AGES, slugify, today, type Result } from "@/lib/utils";
import { ART } from "@/scene/art";
import { activeViewer } from "../auth";
import { everyGame, getGame } from "../games";
import { db, must, trError } from "../supabase";
import { getSettings, rateLimit } from "../system";

const NO = { ok: false as const, error: "Devam etmek için giriş yapın." }, YOK = { ok: false as const, error: "Bu işlem için yetkiniz yok." }, uuid = z.uuid(), kinds = z.enum(Object.keys(CUSTOM_KINDS) as [CustomKind]), ok = { ok: true as const, data: undefined };
const err = (error: string) => ({ ok: false as const, error }), issue = (e: z.ZodError) => err(e.issues[0].message);
const staff = async () => { const v = await activeViewer(); return v?.staff ? v : null; };

export async function toggleGameFavorite(id: string, on: boolean): Promise<Result> {
  if (!(await activeViewer())) return NO; if (!uuid.safeParse(id).success) return err("Geçersiz oyun."); const t = (await db()).from("game_favorites");
  const { error } = on ? await t.upsert({ game_id: id }, { onConflict: "user_id,game_id", ignoreDuplicates: true }) : await t.delete().eq("game_id", id); return error ? err(trError(error)) : ok;
}
export async function addGameToPlan(input: { slug: string; planId: string | null; day?: number; yas?: string }): Promise<Result<{ planId: string }>> {
  const v = await activeViewer(); if (!v) return NO; const p = z.object({ slug: z.string().max(100), planId: uuid.nullable(), day: z.number().int().min(0).max(4).default(0), yas: z.string().max(5).optional() }).safeParse(input); if (!p.success) return err("Geçersiz seçim.");
  try {
    const g = await getGame(p.data.slug); if (!g || g.status !== "yayinda") return err("Oyun bulunamadı."); if (g.is_premium && !v.premium) return err("Bu oyun Premium üyelere açık.");
    const s = await db(), row = p.data.planId ? (must(await s.from("plans").select("id,type,data").eq("id", p.data.planId).maybeSingle()) as PlanRow | null) : null; if (p.data.planId && !row) return err("Plan bulunamadı.");
    const lab = g.module === "laboratuvar", yr = lab && p.data.yas ? g.guide.yaslar?.[p.data.yas] : undefined, line = `${lab ? "Kavram ve dikkat etkinliği" : "Akıllı tahta oyunu"}, ${g.name}: ${g.summary}${yr?.yonerge ? ` Çocuklara yönerge (${AGES[p.data.yas!]}): “${yr.yonerge}”` : ""}`, after = g.guide.fiziksel ? `Ekrandan sonra: ${g.guide.fiziksel}` : "";
    if (row?.type === "haftalik") { const d = readPlan("haftalik", row.data); if (d.gunler[p.data.day].length >= 30) return err("Bir güne en fazla 30 etkinlik eklenebilir."); d.gunler[p.data.day].push({ id: crypto.randomUUID(), text: [line, after].filter(Boolean).join("\n").slice(0, 600), oyun: g.slug }); const { error } = await s.from("plans").update({ data: d }).eq("id", row.id); return error ? err(trError(error)) : { ok: true, data: { planId: row.id } }; }
    if (row && row.type !== "gunluk") return err("Oyun yalnızca günlük veya haftalık plana eklenebilir.");
    const d = row ? readPlan("gunluk", row.data) : emptyPlan("gunluk"), add = (f: "materyaller" | "degerlendirme", t: string) => { d[f] = (d[f] ? d[f] + "\n\n" : "") + t; };
    if (d.etkinlikler.length >= 40) return err("Bir güne en fazla 40 etkinlik eklenebilir."); d.etkinlikler.push({ id: crypto.randomUUID(), oyun: g.slug, text: [line, after].filter(Boolean).join("\n").slice(0, 2000) }); if (g.guide.materyal?.length) add("materyaller", g.guide.materyal.join(", ")); if (g.guide.gozlem?.length) add("degerlendirme", g.guide.gozlem.join("\n")); if (!row) d.konu = g.name;
    if (["materyaller" as const, "degerlendirme" as const].some((f) => d[f].length > 4000)) return err("Planın bu bölümü doldu. Yeni bir plan oluşturmayı deneyin.");
    if (row) { const { error } = await s.from("plans").update({ data: d }).eq("id", row.id); return error ? err(trError(error)) : { ok: true, data: { planId: row.id } }; }
    const { data: n, error } = await s.from("plans").insert({ type: "gunluk", title: g.name, plan_date: today(), age_group: p.data.yas && g.age_groups.includes(p.data.yas) ? p.data.yas : v.profile.default_age_group && g.age_groups.includes(v.profile.default_age_group) ? v.profile.default_age_group : (g.age_groups[0] ?? null), data: d }).select("id").single(); return error ? err(trError(error)) : { ok: true, data: { planId: n.id } };
  } catch (e) { return err(trError(e)); }
}

// ───── Öğretmenin kendi oyunları ─────
export async function createGame(kind: CustomKind): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO; if (!v.premium && !(await getSettings()).ucretsiz_limitler.user_games) return err("Kendi oyununuzu hazırlamak Premium üyelere açık."); if (!kinds.safeParse(kind).success) return err("Oyun türü seçin.");
  const { data, error } = await (await db()).from("user_games").insert({ kind, title: `${CUSTOM_KINDS[kind].ad} oyunum`, age_group: v.profile.default_age_group, data: emptyCustom(kind) }).select("id").single(); return error ? err(trError(error)) : { ok: true, data };
}
/** Dosya türü uzantıdan değil ilk baytlardan anlaşılır. */
function sniff(b: Uint8Array): [ext: string, mime: string] | null {
  const a = (i: number, s: string) => [...s].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (b[0] === 0x89 && a(1, "PNG")) return ["png", "image/png"]; if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
  if (a(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return ["mp3", "audio/mpeg"]; if (a(0, "RIFF") && a(8, "WAVE")) return ["wav", "audio/wav"]; if (a(0, "OggS")) return ["ogg", "audio/ogg"]; if (a(4, "ftypM4A")) return ["m4a", "audio/mp4"]; return null;
}
/** game verilirse yönetimin hazırladığı oyunun, verilmezse öğretmenin kendi klasörüne yükler. */
export async function uploadGameFile(form: FormData): Promise<Result<{ path: string }>> {
  const v = await activeViewer(); if (!v) return NO; const f = form.get("file"), want = form.get("tur"), game = form.get("oyun"); if (!(f instanceof File) || !f.size) return err("Bir dosya seçin."); if (f.size > 3 * 1024 * 1024) return err("Dosya en fazla 3 MB olabilir.");
  if (game && (!v.staff || !uuid.safeParse(game).success)) return YOK; if (!(await rateLimit(`yukle:${v.profile.id}`, 60, 3600))) return err("Kısa sürede çok fazla dosya yüklediniz. Biraz sonra deneyin.");
  const b = new Uint8Array(await f.arrayBuffer()), t = sniff(b); if (!t || t[1].startsWith("audio") !== (want === "ses")) return err(want === "ses" ? "Ses dosyası MP3, WAV, OGG veya M4A olmalı." : "Yalnızca PNG veya JPG yükleyebilirsiniz.");
  const path = `${game ? `yayin/${game}` : v.profile.id}/${crypto.randomUUID()}.${t[0]}`, { error } = await (await db()).storage.from("oyun-dosyalari").upload(path, b, { contentType: t[1] }); return error ? err(trError(error)) : { ok: true, data: { path } };
}

// ───── Yönetim: oyun kataloğu ─────
const lines = z.array(z.string().trim().max(400)).max(12), t = (n: number) => z.string().trim().max(n), color = z.string().regex(/^#[0-9a-fA-F]{6}$/), art = z.string().refine((a) => a in ART, "Çizim seçin."), slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Adres yalnızca küçük harf, rakam ve tire içerebilir.").max(80);
const meta = z.object({ name: t(120).min(2, "Oyunun adını yazın."), summary: t(300), instruction: t(160), category_id: uuid, age_groups: z.array(z.string().refine((a) => a in AGES)).max(3), skill_area: z.enum(OYUN_ALANLARI).nullable(), duration_min: z.number("Süre sayı olmalı.").int().min(1, "Süre 1–120 dakika olmalı.").max(120, "Süre 1–120 dakika olmalı.").nullable(), difficulty: z.enum(["ayarlanir", "kolay", "orta", "zor"]), is_premium: z.boolean(), status: z.enum(["taslak", "yayinda", "arsivlendi"]), art, color, tags: z.array(t(40).min(1)).max(20), sort: z.number().int().min(0).max(9999), prepared_by: t(120), license_note: t(400), guide: z.object({ amac: t(600), materyal: lines, hazirlik: t(1000), adimlar: lines, sorular: lines, gozlem: lines, kolay: t(600), zor: t(600), fiziksel: t(600), gunluk: t(600), yaslar: z.partialRecord(z.enum(["36-48", "48-60", "60-72"]), z.object({ dusunme: t(400), yonerge: t(200), sure: z.number("Süre sayı olmalı.").int().min(1, "Süre 1–60 dakika olmalı.").max(60, "Süre 1–60 dakika olmalı.") })).optional() }) });
export type GameMeta = z.infer<typeof meta>;
/** Süzgeçteki etkinlik türü, panelde hazırlanan etkinlikte etiketten okunur. */
const LAB_ETIKET: Record<CustomKind, string> = { hafiza: "kart oyunu", secme: "bul ve seç", esleme: "eşleştirme", gruplama: "sürükle ve grupla", siralama: "sıralama", oruntu: "bul ve seç", sohbet: "" };
export async function createCatalogGame(input: { name: string; category: string; kind: CustomKind }): Promise<Result<{ id: string }>> {
  const v = await staff(); if (!v) return YOK; const p = z.object({ name: t(120).min(2, "Oyunun adını yazın."), category: uuid, kind: kinds }).safeParse(input); if (!p.success) return issue(p.error); const s = await db(), sl = slugify(p.data.name); if (!sl) return err("Oyunun adını yazın.");
  const cat = must(await s.from("interactive_game_categories").select("module").eq("id", p.data.category).maybeSingle()) as { module: string } | null; if (!cat) return err("Kategori seçin."); const lab = cat.module === "laboratuvar";
  const { data, error } = await s.from("interactive_games").insert({ ...(lab ? { age_groups: Object.keys(AGES), tags: [LAB_ETIKET[p.data.kind]].filter(Boolean) } : {}), slug: sl, name: p.data.name, category_id: p.data.category, engine: "ozel", art: CUSTOM_KINDS[p.data.kind].art, prepared_by: v.profile.full_name, sort: 500 }).select("id").single(); if (error) return err(trError(error));
  const d = await s.from("interactive_game_data").insert({ game_id: data.id, data: lab ? { tur: p.data.kind, yaslar: Object.fromEntries(Object.keys(AGES).map((a) => [a, emptyCustom(p.data.kind)])), sayfalar: {} } : { ...emptyCustom(p.data.kind), tur: p.data.kind } }); return d.error ? err(trError(d.error)) : { ok: true, data };
}
export async function saveCatalogGame(id: string, input: GameMeta, data?: unknown): Promise<Result> {
  if (!(await staff())) return YOK; const p = meta.safeParse(input); if (!uuid.safeParse(id).success) return err("Oyun bulunamadı."); if (!p.success) return issue(p.error); const s = await db(), g = (await everyGame()).find((x) => x.id === id); if (!g) return err("Oyun bulunamadı."); if (g.module === "laboratuvar") return saveLab(id, g.engine, p.data, data);
  const c = g.engine === "ozel" ? catalogSchema.safeParse(data) : null; if (c && !c.success) return err("Oyunun içeriğinde geçersiz bilgi var."); const m = p.data;
  if (m.status === "yayinda") { if (!m.age_groups.length || !m.summary) return err("Yayınlamak için kısa açıklama ve en az bir yaş grubu gerekir."); const bad = c ? problems(c.data!.tur, c.data!) : []; if (bad.length) return err(`Yayınlamadan önce: ${bad[0]}`); }
  if (c) { const old = must(await s.from("interactive_game_data").select("data").eq("game_id", id).maybeSingle()) as { data: { tur?: string } } | null; if (old?.data.tur && old.data.tur !== c.data!.tur) return err("Oyun türü sonradan değiştirilemez."); const r = old ? await s.from("interactive_game_data").update({ data: c.data }).eq("game_id", id) : await s.from("interactive_game_data").insert({ game_id: id, data: c.data }); if (r.error) return err(trError(r.error)); }
  const { error } = await s.from("interactive_games").update(m).eq("id", id); return error ? err(trError(error)) : ok;
}
async function saveLab(id: string, engine: string, m: GameMeta, input: unknown): Promise<Result> {
  const s = await db(), p = labDataSchema.safeParse(input ?? {}); if (!p.success) return err(p.error.issues.some((i) => i.path[0] === "sayfalar") ? "Yazdırılabilir sayfa okunamadı. Yeniden seçin." : "Etkinliğin içeriğinde geçersiz bilgi var."); const d: LabData = p.data;
  if (m.status === "yayinda") {
    if (!m.age_groups.length || !m.summary) return err("Yayınlamak için kısa açıklama ve en az bir yaş grubu gerekir.");
    for (const a of m.age_groups as (keyof LabData["yaslar"])[]) {
      const y = m.guide.yaslar?.[a]; if (!y?.dusunme || !y.yonerge) return err(`Yayınlamadan önce ${AGES[a]} için beklenen düşünmeyi ve çocuğa yönergeyi yazın.`);
      if (engine === "ozel") { const c = d.yaslar[a], bad = c && d.tur ? problems(d.tur, c) : ["İçerik eklenmemiş."]; if (bad.length) return err(`Yayınlamadan önce, ${AGES[a]}: ${bad[0]}`); }
    }
  }
  const old = must(await s.from("interactive_game_data").select("data").eq("game_id", id).maybeSingle()) as { data: { tur?: string } } | null, t2 = s.from("interactive_game_data");
  if (engine === "ozel" && (!d.tur || (old?.data.tur && old.data.tur !== d.tur))) return err("Etkinlik türü sonradan değiştirilemez.");
  const row = engine === "hazir" ? { sayfalar: d.sayfalar, yaslar: {} } : d, empty = engine === "hazir" && !Object.keys(d.sayfalar).length;
  const r = empty ? (old ? await t2.delete().eq("game_id", id) : { error: null }) : old ? await t2.update({ data: row }).eq("game_id", id) : await t2.insert({ game_id: id, data: row }); if (r.error) return err(trError(r.error));
  const { error } = await s.from("interactive_games").update(m).eq("id", id); return error ? err(trError(error)) : ok;
}
export async function deleteCatalogGame(id: string): Promise<Result> {
  const v = await staff(); if (v?.profile.role !== "admin") return err("Oyun silmek için yönetici olmalısınız. Bunun yerine arşivleyebilirsiniz."); if (!uuid.safeParse(id).success) return err("Oyun bulunamadı."); const s = await db(), files = (await s.storage.from("oyun-dosyalari").list(`yayin/${id}`, { limit: 200 })).data ?? [];
  const { data, error } = await s.from("interactive_games").delete().eq("id", id).select("id"); if (error) return err(trError(error)); if (!data.length) return err("Hazır oyunlar silinemez; arşivleyebilirsiniz."); if (files.length) { const r = await s.storage.from("oyun-dosyalari").remove(files.map((f) => `yayin/${id}/${f.name}`)); if (r.error) console.error("[dosya sil]", r.error.message); } return ok;
}
export async function saveGameCategory(id: string | null, input: { name: string; slug: string; description: string; art: string; color: string; related: string; sort: number }, module: "tahta" | "laboratuvar" = "tahta"): Promise<Result> {
  if (!(await staff())) return YOK; const p = z.object({ name: t(80).min(2, "Kategori adını yazın."), slug, description: t(400), art, color, related: z.string().max(400), sort: z.coerce.number().int().min(0).max(999) }).safeParse({ ...input, slug: input.slug || slugify(String(input.name)) }); if (!p.success) return issue(p.error);
  const s = await db(), related = p.data.related.split(/[\s,]+/).filter(Boolean), known = new Set((must(await s.from("content_categories").select("slug")) as { slug: string }[]).map((x) => x.slug)), miss = related.find((r) => !known.has(r)); if (miss) return err(`İçerik kategorisi bulunamadı: ${miss}`);
  const row = { ...p.data, related }, r = id ? await s.from("interactive_game_categories").update(row).eq("id", id).select("id") : await s.from("interactive_game_categories").insert({ ...row, module: module === "laboratuvar" ? "laboratuvar" : "tahta" }).select("id"); return r.error ? err(trError(r.error)) : r.data.length ? ok : err("Kategori bulunamadı.");
}
export async function deleteGameCategory(id: string): Promise<Result> { if (!(await staff())) return YOK; const { error } = await (await db()).from("interactive_game_categories").delete().eq("id", id); return error ? err(/foreign key|RESTRICT/i.test(error.message) ? "Bu kategoride oyunlar var. Önce onları başka kategoriye taşıyın." : trError(error)) : ok; }
