"use server";
import { z } from "zod";
import { DOCUMENTS, emptyDoc } from "@/content/documents";
import { BOARD_TEMPLATES, CARD_SETS, LABEL_TEMPLATES, SHEET_TEMPLATES } from "@/content/design-templates";
import { emptyPlan, planSchemas, PLAN_NAMES, type PlanType } from "@/lib/plans";
import { customSchema } from "@/games/custom";
import { storySchema } from "@/lib/stories";
import { addDays, mondayOf, today, type Result } from "@/lib/utils";
import { premiumCizimler, resimli, TEMALAR, UCRETSIZ_CIZIM } from "@/scene/cizimler";
import { BICIMLER, kur, type Istek } from "@/scene/duzen";
import { designScene, designSchemas, takvimIstekSema, type DesignKind } from "@/scene/schema";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import { kurTakvim, TAKVIM_SABLON } from "@/scene/takvim-sablon";
import { temaSahnesi, temaSayfasi } from "@/scene/tema-seti";
import type { Scene, TakvimIstek } from "@/scene/types";
import { activeViewer } from "../auth";
import { getContentById, getDetails, getThemes } from "../contents";
import { getGame, labPage } from "../games";
import { cizimKatalogu } from "../oyun-varlik";
import { db, trError } from "../supabase";
import { rateLimit } from "../system";

const NO = { ok: false as const, error: "Oturumunuz kapanmış. Tekrar giriş yapın." }, BAD = { ok: false as const, error: "Bazı bilgiler geçersiz. Kontrol edip tekrar deneyin." }, PREMIUM_CIZIM = { ok: false as const, error: "Bu tasarımda Premium üyelere açık çizimler var. Onları ücretsiz çizimlerle değiştirin veya üyeliğinizi yükseltin." };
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
const istekSema = z.object({ bicim: z.enum(BICIMLER.map((b) => b.k) as [string]), tema: z.enum(TEMALAR.map((t) => t.k) as [string]), baslik: z.string().trim().max(120), alt: z.string().trim().max(300), liste: z.array(z.string().trim().min(1).max(60)).max(120), no: z.number().int().min(0).max(40), tohum: z.number().int().min(0).max(1e6) });
/** Yeni tasarım: hızlı kurucudan (istek), boş sayfadan (bos), hazır şablondan, kütüphane içeriğinden ya da laboratuvar sayfasından. Her durumda serbestçe düzenlenen sayfalar oluşur. */
export async function createDesign(input: { kind: DesignKind; template?: string; bos?: { w: number; h: number }; istek?: Omit<Istek, "acik" | "ad">; takvim?: TakvimIstek; contentId?: string; lab?: { slug: string; yas: string; no: number }; tema?: { slug: string; sayfa: string } }): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ kind: z.enum(["calisma-kagidi", "kart", "pano", "etiket", "serbest"]), template: z.string().max(40).optional(), bos: z.object({ w: z.number().int().min(200).max(1200), h: z.number().int().min(200).max(1200) }).optional(), istek: istekSema.optional(), takvim: takvimIstekSema.optional(), contentId: uuid.optional(), lab: z.object({ slug: z.string().max(100), yas: z.string().max(5), no: z.number().int().min(1).max(99) }).optional(), tema: z.object({ slug: z.string().max(100), sayfa: z.string().max(20) }).optional() }).safeParse(input); if (!p.success) return BAD;
  const { kind, template, bos, istek } = p.data, acik = v.premium ? () => true : (k: string) => UCRETSIZ_CIZIM.has(k), ekle = (scene: Scene, title: string, o: { kind?: DesignKind; content_id?: string } = {}) => insert("user_designs", { kind: "serbest", title: title.slice(0, 160), ...o, data: { scene: resimli(scene, acik) } });
  if (istek) { const ad = new Map((await cizimKatalogu()).map((c) => [c.key, c.ad])), sahne = kur({ ...istek, acik: v.premium ? undefined : acik, ad: (k) => ad.get(k) ?? "" }); if (!v.premium && premiumCizimler(sahne).length) return PREMIUM_CIZIM; return ekle(sahne, istek.baslik || sahne.bicim || "Tasarımım"); }
  if (p.data.takvim) {
    const q = p.data.takvim, t = TAKVIM_SABLON.find((x) => x.k === q.sablon); if (!t || q.fotolar.some((f) => [f.p, f.k].some((y) => y && !y.startsWith(v.profile.id + "/")))) return BAD;
    if (t.premium && !v.premium) return { ok: false, error: "Bu takvim şablonu Premium üyelere açık. Ücretsiz şablonlardan birini seçin veya üyeliğinizi yükseltin." };
    const ad = new Map((await cizimKatalogu()).map((c) => [c.key, c.ad])), sahne = kurTakvim(q, { acik: v.premium ? undefined : acik, ad: (k) => ad.get(k) ?? "" }); if (!v.premium && premiumCizimler(sahne).length) return PREMIUM_CIZIM;
    return ekle(sahne, `${q.baslik ? q.baslik + " " : ""}${q.yil} Takvimi`);
  }
  if (bos) return ekle({ ...bos, pages: [{ els: [] }] }, "Yeni tasarım");
  if (p.data.lab) { const { slug, yas, no } = p.data.lab, g = await getGame(slug), s = g?.status === "yayinda" ? await labPage(g, yas, no, v.premium) : null; return s ? ekle(buildSheet(s.sheet, g!.name), `${g!.name} (kopyam)`) : { ok: false, error: "Bu sayfa düzenlemeye açılamıyor." }; }
  if (p.data.tema) {
    if (!v.premium) return { ok: false, error: "Tema sayfalarını stüdyoda düzenlemek Premium üyelere açık." };
    const t = (await getThemes()).find((x) => x.slug === p.data.tema!.slug && x.is_published), s = temaSayfasi(p.data.tema.sayfa); if (!t || !s) return { ok: false, error: "Bu sayfa düzenlemeye açılamıyor." };
    const ad = new Map((await cizimKatalogu()).map((c) => [c.key, c.ad])); return ekle(temaSahnesi(t, s, (k) => ad.get(k) ?? ""), `${t.name}: ${s.ad}`);
  }
  if (p.data.contentId) {
    const c = await getContentById(p.data.contentId), d = c && (await getDetails(c.id)); if (!d?.sheet) return { ok: false, error: "Bu içerik düzenlemeye açılamıyor." };
    return ekle(buildSheet(d.sheet, c!.title), `${c!.title} (kopyam)`, { content_id: c!.id });
  }
  const t = kind === "kart" ? CARD_SETS.find((x) => x.id === template) : kind === "etiket" ? LABEL_TEMPLATES.find((x) => x.id === template) : (kind === "pano" ? BOARD_TEMPLATES : SHEET_TEMPLATES).find((x) => x.id === template); if (!t) return BAD;
  return ekle("cards" in t ? buildSheet({ g: "kart", per: 4, mode: "renkli", cards: t.cards } as SheetSpec, t.ad) : "data" in t ? designScene("etiket", t.data, t.ad) : buildSheet(t.spec, t.ad, "note" in t ? String(t.note) : ""), t.ad);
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
  const v = await activeViewer(); if (!v) return NO;
  const b = z.object({ table: tables, id: uuid, title: z.string().trim().min(1, "Başlık boş olamaz.").max(160, "Başlık çok uzun."), plan_date: z.iso.date("Geçerli bir tarih seçin.").optional(), age_group: z.enum(["36-48", "48-60", "60-72"]).nullish() }).safeParse(input);
  if (!b.success) return { ok: false, error: b.error.issues[0].message };
  const s = await db(), { table, id } = b.data;
  const cols = table === "plans" ? "type" : table === "user_designs" ? "kind,data" : table === "teacher_documents" ? "template" : "id";
  const { data: row, error: e1 } = await s.from(table).select(cols).eq("id", id).maybeSingle(); if (e1) return { ok: false, error: trError(e1) }; if (!row) return { ok: false, error: "Bu çalışma silinmiş." };
  const r = row as unknown as Record<string, string>, schema = table === "plans" ? planSchemas[r.type as PlanType] : table === "user_designs" ? designSchemas.serbest : table === "teacher_documents" ? docData : table === "user_games" ? customSchema : storySchema;
  const d = schema.safeParse(input.data); if (!d.success) { console.error("[kaydet]", table, d.error.issues[0]); return { ok: false, error: d.error.issues[0].code === "too_big" ? "Metin çok uzun. Bir bölümü kısaltın." : BAD.error }; }
  // Ücretsiz üye tasarımına yeni Premium çizim ekleyemez; üyeliği sürerken eklenmiş olanlar kalır.
  if (table === "user_designs" && !v.premium) { const eski = (row as unknown as { data: { scene?: Scene } }).data.scene, var1 = new Set(eski ? premiumCizimler(eski) : []); if (premiumCizimler((d.data as { scene: Scene }).scene).some((k) => !var1.has(k))) return PREMIUM_CIZIM; }
  const { error } = await s.from(table).update({ title: b.data.title, data: d.data, ...(table === "user_designs" ? { kind: "serbest" } : {}), ...(table === "plans" ? { plan_date: b.data.plan_date, age_group: b.data.age_group ?? null } : table === "user_games" ? { age_group: b.data.age_group ?? null } : {}) }).eq("id", id);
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
  if (!(await rateLimit(`yukle:${v.profile.id}`, 160, 3600))) return { ok: false, error: "Kısa sürede çok fazla görsel yüklediniz. Biraz sonra deneyin." };
  const b = new Uint8Array(await f.arrayBuffer()), ext = sniff(b); if (!ext) return { ok: false, error: "Yalnızca PNG veya JPG yükleyebilirsiniz." };
  const path = `${v.profile.id}/${crypto.randomUUID()}.${ext}`, { error } = await (await db()).storage.from("ogretmen-dosyalari").upload(path, b, { contentType: ext === "png" ? "image/png" : "image/jpeg" });
  return error ? { ok: false, error: trError(error) } : { ok: true, data: { path } };
}
/** Yüklenen fotoğrafı siler. Bir çalışmada duruyorsa önce hangisinde olduğunu söyler; zorla ile yine silinir. */
export async function deleteImage(path: string, zorla = false): Promise<Result<{ kullanan: string[] }>> {
  const v = await activeViewer(); if (!v) return NO; if (typeof path !== "string" || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(png|jpg)$/.test(path) || !path.startsWith(v.profile.id + "/")) return BAD;
  const s = await db(); if (v.profile.logo_path === path) return { ok: false, error: "Bu görsel profilinizde okul logosu olarak duruyor. Önce logoyu değiştirin." };
  if (!zorla) { const { data, error } = await s.from("user_designs").select("title,data"); if (error) return { ok: false, error: trError(error) }; const l = data.filter((d) => JSON.stringify(d.data).includes(path)).map((d) => d.title as string); if (l.length) return { ok: true, data: { kullanan: l } }; }
  const { error } = await s.storage.from("ogretmen-dosyalari").remove([path]); return error ? { ok: false, error: trError(error) } : { ok: true, data: { kullanan: [] } };
}
export async function saveProfile(input: { full_name: string; school_name: string; default_age_group: string; show_info_on_pdf: boolean; logo_path?: string | null }): Promise<Result> {
  const v = await activeViewer(); if (!v) return NO;
  const p = z.object({ full_name: z.string().trim().min(2, "Adınızı yazın.").max(120), school_name: z.string().trim().max(160), default_age_group: z.enum(["36-48", "48-60", "60-72", ""]), show_info_on_pdf: z.boolean(), logo_path: z.string().startsWith(v.profile.id + "/").max(200).nullish() }).safeParse(input); if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { error } = await (await db()).from("profiles").update({ ...p.data, default_age_group: p.data.default_age_group || null, logo_path: p.data.logo_path ?? null }).eq("id", v.profile.id); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined };
}
export async function readNotifications(): Promise<Result> { if (!(await activeViewer())) return NO; const { error } = await (await db()).from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null); return error ? { ok: false, error: trError(error) } : { ok: true, data: undefined }; }
