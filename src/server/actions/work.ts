"use server";
import { z } from "zod";
import { DOCUMENTS, emptyDoc } from "@/content/documents";
import { BOARD_TEMPLATES, CARD_SETS, LABEL_TEMPLATES, SHEET_TEMPLATES } from "@/content/design-templates";
import { emptyPlan, planSchemas, PLAN_NAMES, type PlanType } from "@/lib/plans";
import { customSchema } from "@/games/custom";
import { storySchema } from "@/lib/stories";
import { addDays, mondayOf, today, type Result } from "@/lib/utils";
import { cardsSchema, designSchemas, labelsSchema, type DesignKind } from "@/scene/schema";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import { SIZES, type Scene } from "@/scene/types";
import { activeViewer } from "../auth";
import { getContentById, getDetails } from "../contents";
import { getGame, labPage } from "../games";
import { db, trError } from "../supabase";
import { rateLimit } from "../system";

const NO = { ok: false as const, error: "Oturumunuz kapanmış. Tekrar giriş yapın." }, BAD = { ok: false as const, error: "Bazı bilgiler geçersiz. Kontrol edip tekrar deneyin." };
const tables = z.enum(["plans", "user_designs", "teacher_documents", "user_stories", "user_games"]), uuid = z.uuid(), title = z.string().trim().min(1).max(160);
export type WorkTable = z.infer<typeof tables>;
async function insert(table: WorkTable, row: object): Promise<Result<{ id: string }>> {
  const { data, error } = await (await db()).from(table).insert(row).select("id").single();
  return error ? { ok: false, error: trError(error) } : { ok: true, data };
}
export async function createPlan(type: PlanType, date?: string): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO; if (!(type in planSchemas)) return BAD;
  const d = z.iso.date().safeParse(date).data ?? today(), when = type === "haftalik" ? mondayOf(date ? d : addDays(d, 2)) : type === "aylik" ? d.slice(0, 8) + "01" : d;
  return insert("plans", { type, title: PLAN_NAMES[type], plan_date: when, age_group: v.profile.default_age_group, data: emptyPlan(type) });
}
export async function createDesign(input: { kind: DesignKind; template?: string; size?: "A4" | "A5"; landscape?: boolean; contentId?: string; lab?: { slug: string; yas: string; no: number } }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ kind: z.enum(["calisma-kagidi", "kart", "pano", "etiket"]), template: z.string().max(40).optional(), size: z.enum(["A4", "A5"]).default("A4"), landscape: z.boolean().default(false), contentId: uuid.optional(), lab: z.object({ slug: z.string().max(100), yas: z.string().max(5), no: z.number().int().min(1).max(99) }).optional() }).safeParse(input); if (!p.success) return BAD;
  const { kind, template, size, landscape } = p.data;
  const copy = (g: SheetSpec, base: { title: string; content_id?: string }, name: string, pano = false) => g.g === "kart" ? insert("user_designs", { ...base, kind: "kart", data: cardsSchema.parse({ per: g.per ?? 4, mode: g.mode ?? "renkli", cards: g.cards }) }) : g.g === "etiket" ? insert("user_designs", { ...base, kind: "etiket", data: labelsSchema.parse(g) }) : insert("user_designs", { ...base, kind: pano ? "pano" : "calisma-kagidi", data: { scene: buildSheet(g, name) } });
  if (p.data.lab) { const { slug, yas, no } = p.data.lab, g = await getGame(slug), s = g?.status === "yayinda" ? await labPage(g, yas, no, v.premium) : null; return s ? copy(s.sheet, { title: `${g!.name} (kopyam)`.slice(0, 160) }, g!.name) : { ok: false, error: "Bu sayfa düzenlemeye açılamıyor." }; }
  if (p.data.contentId) {
    const c = await getContentById(p.data.contentId), d = c && (await getDetails(c.id)); if (!d?.sheet) return { ok: false, error: "Bu içerik düzenlemeye açılamıyor." };
    return copy(d.sheet, { title: `${c!.title} (kopyam)`.slice(0, 160), content_id: c!.id }, c!.title, c!.material_type === "pano");
  }
  if (kind === "kart") { const s = CARD_SETS.find((x) => x.id === template) ?? { ad: "Kart setim", cards: [{ art: "yildiz", ad: "Yeni kart" }] }; return insert("user_designs", { kind, title: s.ad, data: { per: 4, mode: "renkli", cards: s.cards } }); }
  if (kind === "etiket") { const t = LABEL_TEMPLATES.find((x) => x.id === template) ?? LABEL_TEMPLATES[0]; return insert("user_designs", { kind, title: t.ad, data: t.data }); }
  let scene: Scene, name = kind === "pano" ? "Yeni pano" : "Yeni çalışma kâğıdı";
  const t = kind === "pano" ? BOARD_TEMPLATES.find((x) => x.id === template) : SHEET_TEMPLATES.find((x) => x.id === template);
  if (t) { scene = buildSheet(t.spec, t.ad, "note" in t ? String(t.note) : ""); name = t.ad; }
  else { const [a, b] = SIZES[size]; scene = { w: landscape ? b : a, h: landscape ? a : b, pages: [{ els: [] }] }; }
  return insert("user_designs", { kind, title: name, data: { scene } });
}
export async function createDocument(template: string): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO; const t = DOCUMENTS.find((d) => d.slug === template); if (!t) return BAD;
  return insert("teacher_documents", { template, title: t.ad, data: emptyDoc(t, v.profile.full_name) });
}
export async function createStory(input?: { title: string; data: unknown; isAi: boolean }): Promise<Result<{ id: string }>> {
  if (!(await activeViewer())) return NO;
  if (!input) return insert("user_stories", { title: "Yeni hikâyem", data: storySchema.parse({}) });
  const t = title.safeParse(input.title), d = storySchema.safeParse(input.data); if (!t.success || !d.success) return BAD;
  return insert("user_stories", { title: t.data, data: d.data, is_ai: input.isAi === true });
}
export async function createPlanFrom(input: { type: "gunluk" | "haftalik"; title: string; data: unknown; age?: string }): Promise<Result<{ id: string }>> {
  if (!(await activeViewer())) return NO; if (input.type !== "gunluk" && input.type !== "haftalik") return BAD;
  const t = title.safeParse(input.title), d = planSchemas[input.type].safeParse(input.data); if (!t.success || !d.success) return BAD;
  return insert("plans", { type: input.type, title: t.data, plan_date: input.type === "haftalik" ? mondayOf(today()) : today(), age_group: z.enum(["36-48", "48-60", "60-72"]).safeParse(input.age).data ?? null, data: d.data });
}
const docData = z.record(z.string().max(30), z.union([z.string().max(6000), z.array(z.array(z.string().max(500)).max(8)).max(60)]));
export async function saveWork(input: { table: WorkTable; id: string; title: string; data: unknown; plan_date?: string; age_group?: string | null }): Promise<Result> {
  if (!(await activeViewer())) return NO;
  const b = z.object({ table: tables, id: uuid, title: z.string().trim().min(1, "Başlık boş olamaz.").max(160, "Başlık çok uzun."), plan_date: z.iso.date("Geçerli bir tarih seçin.").optional(), age_group: z.enum(["36-48", "48-60", "60-72"]).nullish() }).safeParse(input);
  if (!b.success) return { ok: false, error: b.error.issues[0].message };
  const s = await db(), { table, id } = b.data;
  const cols = table === "plans" ? "type" : table === "user_designs" ? "kind" : table === "teacher_documents" ? "template" : "id";
  const { data: row, error: e1 } = await s.from(table).select(cols).eq("id", id).maybeSingle(); if (e1) return { ok: false, error: trError(e1) }; if (!row) return { ok: false, error: "Bu çalışma silinmiş." };
  const r = row as unknown as Record<string, string>, schema = table === "plans" ? planSchemas[r.type as PlanType] : table === "user_designs" ? designSchemas[r.kind as DesignKind] : table === "teacher_documents" ? docData : table === "user_games" ? customSchema : storySchema;
  const d = schema.safeParse(input.data); if (!d.success) { console.error("[kaydet]", table, d.error.issues[0]); return { ok: false, error: d.error.issues[0].code === "too_big" ? "Metin çok uzun. Bir bölümü kısaltın." : BAD.error }; }
  const { error } = await s.from(table).update({ title: b.data.title, data: d.data, ...(table === "plans" ? { plan_date: b.data.plan_date, age_group: b.data.age_group ?? null } : table === "user_games" ? { age_group: b.data.age_group ?? null } : {}) }).eq("id", id);
  return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
export async function duplicateWork(table: WorkTable, id: string): Promise<Result<{ id: string }>> {
  if (!(await activeViewer())) return NO; if (!tables.safeParse(table).success || !uuid.safeParse(id).success) return BAD;
  const { data } = await (await db()).from(table).select("*").eq("id", id).maybeSingle(); if (!data) return { ok: false, error: "Kayıt bulunamadı." };
  const copy = { ...data } as Record<string, unknown>; for (const k of ["id", "user_id", "created_at", "updated_at"]) delete copy[k];
  if (table === "plans") copy.is_favorite = false;
  return insert(table, { ...copy, title: `${data.title} (kopya)`.slice(0, 160) });
}
export async function deleteWork(table: WorkTable, id: string): Promise<Result> {
  if (!(await activeViewer())) return NO; if (!tables.safeParse(table).success || !uuid.safeParse(id).success) return BAD;
  if (table === "user_games") return deleteGame(id);
  const { error } = await (await db()).from(table).delete().eq("id", id); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
/** Oyunla birlikte, başka oyunda (ör. kopyasında) kullanılmayan dosyaları da siler. */
async function deleteGame(id: string): Promise<Result> {
  const s = await db(), all = await s.from("user_games").select("id,data"); if (all.error) return { ok: false, error: trError(all.error) };
  const files = (d: unknown) => JSON.stringify(d).match(/[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{3}/g) ?? [], rest = new Set(all.data.filter((g) => g.id !== id).flatMap((g) => files(g.data))), mine = files(all.data.find((g) => g.id === id)?.data ?? {}).filter((f) => !rest.has(f));
  const { error } = await s.from("user_games").delete().eq("id", id); if (error) return { ok: false, error: trError(error) };
  if (mine.length) { const r = await s.storage.from("oyun-dosyalari").remove([...new Set(mine)]); if (r.error) console.error("[dosya sil]", r.error.message); } return { ok: true, data: undefined };
}
export async function favoritePlan(id: string, on: boolean): Promise<Result> {
  if (!(await activeViewer())) return NO; if (!uuid.safeParse(id).success) return BAD;
  const { error } = await (await db()).from("plans").update({ is_favorite: on === true }).eq("id", id); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
/** Dosya türü uzantıdan değil içerikten anlaşılır. */
function sniff(b: Uint8Array): "png" | "jpg" | null { return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "png" : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "jpg" : null; }
export async function uploadImage(form: FormData): Promise<Result<{ path: string }>> {
  const v = await activeViewer(); if (!v) return NO; const f = form.get("file");
  if (!(f instanceof File) || !f.size) return { ok: false, error: "Bir görsel seçin." }; if (f.size > 3 * 1024 * 1024) return { ok: false, error: "Görsel en fazla 3 MB olabilir." };
  if (!(await rateLimit(`yukle:${v.profile.id}`, 40, 3600))) return { ok: false, error: "Kısa sürede çok fazla görsel yüklediniz. Biraz sonra deneyin." };
  const b = new Uint8Array(await f.arrayBuffer()), ext = sniff(b); if (!ext) return { ok: false, error: "Yalnızca PNG veya JPG yükleyebilirsiniz." };
  const path = `${v.profile.id}/${crypto.randomUUID()}.${ext}`, { error } = await (await db()).storage.from("ogretmen-dosyalari").upload(path, b, { contentType: ext === "png" ? "image/png" : "image/jpeg" });
  return error ? { ok: false, error: trError(error) } : { ok: true, data: { path } };
}
export async function saveProfile(input: { full_name: string; school_name: string; default_age_group: string; show_info_on_pdf: boolean; logo_path?: string | null }): Promise<Result> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ full_name: z.string().trim().min(2, "Adınızı yazın.").max(120), school_name: z.string().trim().max(160), default_age_group: z.enum(["36-48", "48-60", "60-72", ""]), show_info_on_pdf: z.boolean(), logo_path: z.string().startsWith(v.profile.id + "/").max(200).nullish() }).safeParse(input); if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { error } = await (await db()).from("profiles").update({ ...p.data, default_age_group: p.data.default_age_group || null, logo_path: p.data.logo_path ?? null }).eq("id", v.profile.id); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
export async function readNotifications(): Promise<Result> { if (!(await activeViewer())) return NO; const { error } = await (await db()).from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined }; }
