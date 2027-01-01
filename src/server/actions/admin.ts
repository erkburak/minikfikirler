"use server";
import { z } from "zod";
import { MATERIAL_TYPES, SKILL_AREAS, STATUS, type ContentBody } from "@/content/types";
import { ART } from "@/scene/art";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import { designScene, designSchemas, sceneSchema, type DesignKind } from "@/scene/schema";
import { slugify, type Result } from "@/lib/utils";
import { AiError, fetchModels, PROVIDERS } from "../ai/providers";
import { buildList, type ModelList } from "../ai/catalog";
import { providerKey } from "../ai/run";
import { SECTIONS } from "@/content/taxonomy";
import { TEMA_GRUP } from "@/content/tema-setleri";
import { TEMALAR } from "@/scene/cizimler";
import type { Scene } from "@/scene/types";
import { getViewer } from "../auth";
import { renderMail, sendMail } from "../mail";
import { PAYMENT_PROVIDERS } from "../payments";
import { db, service, trError } from "../supabase";
import { dogrulamaKodu } from "@/lib/seo";
import { secretsReady, setSecret } from "../system";

const NO = { ok: false as const, error: "Bu işlem için yetkiniz yok." }, ok = { ok: true as const, data: undefined };
const err = (m: string) => ({ ok: false as const, error: m }), issue = (e: z.ZodError) => err(`${e.issues[0].path.join(" › ")}${e.issues[0].path.length ? ": " : ""}${e.issues[0].message}`);
// Buradaki rol denetimi ilk kapıdır; RLS ve SECURITY DEFINER fonksiyonları aynı kontrolü veritabanında tekrarlar.
const role = async (admin = false) => { const v = await getViewer(); return v?.staff && (!admin || v.profile.role === "admin") ? v : null; };
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Adres yalnızca küçük harf, rakam ve tire içerebilir.").max(100), uuid = z.uuid(), opt = (n: number) => z.string().trim().max(n).transform((s) => s || null);
const lines = z.array(z.string().max(2000)).max(60);
const bodySchema = z.object({ hedef: lines, materyal: lines, adimlar: lines, sorular: lines, degerlendirme: lines, metin: z.string().max(20000), uyarlama: z.string().max(3000), hazirlik: z.string().max(3000), rehber: z.string().max(4000), gozlem: lines, kolay: z.string().max(2000), zor: z.string().max(2000), bireysel: z.string().max(2000), guvenlik: lines, grup: z.string().max(120), ortam: z.string().max(120), fiziksel: z.string().max(2000), sergi: z.string().max(2000), aile: z.string().max(3000), alanlar: z.array(z.object({ alan: z.string().min(1).max(60), baslik: z.string().max(160), metin: z.string().max(3000) })).max(30) }).partial();
const contentSchema = z.object({ id: uuid.nullable(), title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(160), slug: z.string(), summary: z.string().trim().max(400), category_id: uuid, theme_id: uuid.nullable(), theme_section: opt(40), skill_area: z.enum(SKILL_AREAS).nullable(), material_type: z.enum(Object.keys(MATERIAL_TYPES) as [string]), special_day: opt(100), age_groups: z.array(z.string().max(8)).max(6), tags: z.array(z.string().trim().min(1).max(40)).max(20), duration_min: z.number().int().min(1).max(480).nullable(), is_premium: z.boolean(), is_featured: z.boolean(), is_demo: z.boolean(), has_pdf: z.boolean(), status: z.enum(Object.keys(STATUS) as [string]), art: z.string().refine((a) => a in ART), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), prepared_by: z.string().trim().max(120), reviewed_by: opt(120), license_note: z.string().max(400), seo_title: opt(70), seo_description: opt(170), body: bodySchema, sheet: z.string().max(400000) });
export type ContentInput = z.input<typeof contentSchema>;
const demoPaid = (x: { is_demo: boolean; is_premium: boolean }) => (x.is_demo && x.is_premium ? "Örnek içerik Premium yapılamaz. Önce “Örnek (demo) kayıt” işaretini kaldırın." : null);
function parseSheet(s: string): SheetSpec | null { if (!s.trim()) return null; const j = JSON.parse(s) as SheetSpec; const sc = buildSheet(j, "Deneme"); if (!sc?.pages.length) throw new Error("boş"); sceneSchema.parse(sc); return j; }
/** Tasarla'da hazırlanan bir çalışmayı kütüphane sayfasına çevirir. Yalnızca kişinin kendi tasarımı okunur (RLS). */
export async function sheetFromDesign(id: string): Promise<Result<{ sheet: string; title: string }>> {
  if (!(await role())) return NO; if (!uuid.safeParse(id).success) return err("Geçersiz kayıt.");
  const { data: r } = await (await db()).from("user_designs").select("kind,title,data").eq("id", id).maybeSingle(); if (!r) return err("Tasarım bulunamadı.");
  const p = designSchemas[r.kind as DesignKind].safeParse(r.data); if (!p.success) return err("Bu tasarım okunamadı.");
  const sheet = r.kind === "kart" ? { g: "kart", ...p.data } : r.kind === "etiket" ? { g: "etiket", ...p.data } : { g: "sahne", scene: designScene(r.kind as DesignKind, p.data, r.title) };
  // Yüklenen fotoğraflar kişinin özel alanındadır; öğretmenler açamaz.
  if (sheet.g === "sahne" && (sheet as { scene: Scene }).scene.pages.some((x) => x.els.some((e) => e.t === "image"))) return err("Bu tasarımda yüklediğiniz görseller var. Bunun için tasarımın PDF'ini indirip Dosyalar bölümünden yükleyin.");
  return { ok: true, data: { sheet: JSON.stringify(sheet), title: r.title } };
}
export async function saveContent(input: ContentInput): Promise<Result<{ id: string }>> {
  if (!(await role())) return NO; const p = contentSchema.safeParse(input); if (!p.success) return issue(p.error);
  const { id, body, sheet, art, color, ...c } = p.data, paid = demoPaid(c); if (paid) return err(paid);
  const sl = slug.safeParse(c.slug || slugify(c.title)); if (!sl.success) return issue(sl.error);
  let spec: SheetSpec | null; try { spec = parseSheet(sheet); } catch { return err("Sayfa tanımı (JSON) geçerli değil. Boş bırakabilir veya düzeltebilirsiniz."); }
  if (c.status === "yayinda" && (!c.age_groups.length || !c.summary)) return err("Yayınlamak için kısa açıklama ve en az bir yaş grubu gerekir.");
  const s = await db(), prev = id ? (await s.from("contents").select("reviewed_by,reviewed_at,cover").eq("id", id).maybeSingle()).data : null;
  const row = { ...c, slug: sl.data, cover: { ...(prev?.cover as object | undefined), art, color }, reviewed_at: c.reviewed_by ? (prev?.reviewed_by === c.reviewed_by ? prev.reviewed_at : new Date().toISOString()) : null };
  const r = id ? await s.from("contents").update(row).eq("id", id).select("id").maybeSingle() : await s.from("contents").insert(row).select("id").single(); if (r.error) return err(trError(r.error)); if (!r.data) return err("İçerik bulunamadı.");
  const cid = r.data.id as string, eski = id ? ((await s.from("content_details").select("body").eq("content_id", id).maybeSingle()).data?.body as ContentBody | undefined) : undefined, clean = { ...Object.fromEntries(Object.entries(body).filter(([, v]) => (Array.isArray(v) ? v.length : v))), /* Masal sayfaları bu formda yoktur; olduğu gibi korunur. */ ...(eski?.masal ? { masal: eski.masal } : {}) };
  const d = await s.from("content_details").upsert({ content_id: cid, body: clean, sheet: spec }, { onConflict: "content_id" }); if (d.error) return err(trError(d.error));
  return { ok: true, data: { id: cid } };
}
export async function deleteContent(id: string): Promise<Result> {
  if (!(await role(true))) return err("İçerik silmek için yönetici olmalısınız. Bunun yerine arşivleyebilirsiniz."); if (!uuid.safeParse(id).success) return err("Geçersiz kayıt."); const s = await db();
  const { data: f } = await s.from("content_files").select("path").eq("content_id", id), { error } = await s.from("contents").delete().eq("id", id); if (error) return err(trError(error)); if (f?.length) { const r = await s.storage.from("icerik-dosyalari").remove(f.map((x) => x.path)); if (r.error) console.error("[dosya sil]", r.error.message); } return ok;
}
export async function uploadContentFile(form: FormData): Promise<Result<{ path: string }>> {
  if (!(await role())) return NO; const id = String(form.get("id")), kind = String(form.get("kind")), f = form.get("file"); if (!uuid.safeParse(id).success || !(f instanceof File) || !f.size) return err("Bir dosya seçin.");
  const b = new Uint8Array(await f.arrayBuffer()), s = await db();
  if (kind === "kapak") { const t = b[0] === 0x89 && b[1] === 0x50 ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpeg" : b[0] === 0x52 && b[8] === 0x57 && b[9] === 0x45 ? "webp" : null; if (!t) return err("Kapak PNG, JPG veya WebP olmalı."); if (f.size > 3 * 1024 * 1024) return err("Kapak en fazla 3 MB olabilir."); const path = `${id}/${crypto.randomUUID()}.${t}`, u = await s.storage.from("kapaklar").upload(path, b, { contentType: `image/${t}` }); if (u.error) return err(trError(u.error)); const { error } = await s.from("contents").update({ cover_path: path }).eq("id", id); return error ? err(trError(error)) : { ok: true, data: { path } }; }
  if (kind !== "pdf" && kind !== "pdf-sb") return err("Geçersiz dosya türü."); if (new TextDecoder().decode(b.subarray(0, 5)) !== "%PDF-") return err("Yalnızca PDF yükleyebilirsiniz."); if (f.size > 4 * 1024 * 1024) return err("Buradan en fazla 4 MB PDF yüklenebilir.");
  const path = `${id}/${crypto.randomUUID()}.pdf`, old = await s.from("content_files").select("path").eq("content_id", id).eq("kind", kind).maybeSingle(), u = await s.storage.from("icerik-dosyalari").upload(path, b, { contentType: "application/pdf" }); if (u.error) return err(trError(u.error));
  const { error } = await s.from("content_files").upsert({ content_id: id, kind, path, file_name: f.name.slice(0, 120), size_bytes: f.size }, { onConflict: "content_id,kind" }); if (error) return err(trError(error)); if (old.data) await s.storage.from("icerik-dosyalari").remove([old.data.path]); return { ok: true, data: { path } };
}
export async function removeContentFile(id: string, kind: string): Promise<Result> { if (!(await role())) return NO; if (!uuid.safeParse(id).success) return err("Geçersiz kayıt."); const s = await db(); if (kind === "kapak") { const { error } = await s.from("contents").update({ cover_path: null }).eq("id", id); return error ? err(trError(error)) : ok; } const { data, error } = await s.from("content_files").delete().eq("content_id", id).eq("kind", kind).select("path"); if (error) return err(trError(error)); if (data?.length) await s.storage.from("icerik-dosyalari").remove(data.map((x) => x.path)); return ok; }

const REC = {
  content_categories: z.object({ name: z.string().trim().min(2).max(80), slug, parent_id: z.union([uuid, z.literal("").transform(() => null)]).nullable(), section: z.enum(SECTIONS), description: z.string().max(600), sort: z.coerce.number().int().min(0).max(999) }),
  theme_packages: z.object({ name: z.string().trim().min(2).max(80), slug, summary: z.string().max(300), intro: z.string().max(1500), goals: z.string().max(3000).transform((s) => s.split("\n").map((x) => x.trim()).filter(Boolean)), art: z.string().refine((a) => a in ART), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), stil: z.string().refine((a) => TEMALAR.some((t) => t.k === a), "Hazır sayfaların temasını seçin."), grup: z.enum(Object.keys(TEMA_GRUP) as [string, ...string[]]), etiketler: z.string().max(1000).transform((s) => [...new Set(s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean))].slice(0, 40)), game_slug: z.string().max(60), is_published: z.boolean(), is_demo: z.boolean(), sort: z.coerce.number().int().min(0).max(999) }),
  age_groups: z.object({ id: z.string().regex(/^\d{2}-\d{2}$/, "36-48 biçiminde yazın."), name: z.string().trim().min(2).max(40), sort: z.coerce.number().int().min(0).max(99) }),
  membership_plans: z.object({ name: z.string().trim().min(2).max(80), slug, description: z.string().max(300), price_kurus: z.coerce.number().transform((n) => Math.round(n * 100)).pipe(z.number().int().min(100).max(10_000_000)), interval_months: z.coerce.number().int().min(1).max(24), is_active: z.boolean(), sort: z.coerce.number().int().min(0).max(99) }),
};
export type RecTable = keyof typeof REC;
export async function saveRecord(table: RecTable, id: string | null, input: Record<string, unknown>): Promise<Result> {
  if (!Object.hasOwn(REC, table) || !(await role(table === "membership_plans"))) return NO; const p = REC[table].safeParse(input); if (!p.success) return issue(p.error); const s = await db();
  const row = p.data as Record<string, unknown>, r = id ? await s.from(table).update(row).eq("id", id).select("id") : await s.from(table).insert(row).select("id"); return r.error ? err(trError(r.error)) : r.data.length ? ok : err("Kayıt bulunamadı.");
}
export async function deleteRecord(table: RecTable, id: string): Promise<Result> { if (!Object.hasOwn(REC, table) || table === "membership_plans" || !(await role())) return NO; const { error } = await (await db()).from(table).delete().eq("id", id); return error ? err(trError(error)) : ok; }
export async function replaceTag(a: string, b: string): Promise<Result> { if (!(await role())) return NO; const { error } = await (await db()).rpc("admin_replace_tag", { old_tag: String(a), new_tag: String(b).slice(0, 40) }); return error ? err(trError(error)) : ok; }
export async function setUser(input: { id: string; role: string; status: string }): Promise<Result> { if (!(await role(true))) return NO; const p = z.object({ id: uuid, role: z.enum(["teacher", "editor", "uzman", "admin"]), status: z.enum(["active", "suspended"]) }).safeParse(input); if (!p.success) return issue(p.error); const { error } = await (await db()).rpc("admin_set_user", { target: p.data.id, new_role: p.data.role, new_status: p.data.status }); return error ? err(trError(error)) : ok; }
export async function setMembership(input: { id: string; date: string }): Promise<Result> { if (!(await role(true))) return NO; const p = z.object({ id: uuid, date: z.iso.date("Geçerli bir tarih seçin.") }).safeParse(input); if (!p.success) return issue(p.error); const { error } = await (await db()).rpc("admin_set_membership", { target: p.data.id, ends_at: `${p.data.date}T23:59:59+03:00` }); return error ? err(trError(error)) : ok; }
/** Premium verir: süre sürüyorsa üzerine ekler. Üyeye site içi bildirim düşer. */
export async function giveMembership(input: { id: string; ay: number }): Promise<Result<{ bitis: string }>> { if (!(await role(true))) return NO; const p = z.object({ id: uuid, ay: z.number().int().min(1).max(24) }).safeParse(input); if (!p.success) return issue(p.error); const { data, error } = await (await db()).rpc("admin_extend_membership", { target: p.data.id, p_months: p.data.ay }); return error ? err(trError(error)) : { ok: true, data: { bitis: String(data) } }; }
export async function endMembership(id: string): Promise<Result> { if (!(await role(true)) || !uuid.safeParse(id).success) return NO; const { error } = await (await db()).rpc("admin_set_membership", { target: id, ends_at: new Date().toISOString() }); return error ? err(trError(error)) : ok; }
export async function broadcast(input: { title: string; body: string; link: string }): Promise<Result<{ n: number }>> { if (!(await role(true))) return NO; const p = z.object({ title: z.string().trim().min(3).max(120), body: z.string().max(500), link: z.string().max(200).regex(/^(\/(?!\/).*)?$/, "Bağlantı / ile başlamalı.") }).safeParse(input); if (!p.success) return issue(p.error); const { data, error } = await (await db()).rpc("admin_broadcast", { p_title: p.data.title, p_body: p.data.body, p_link: p.data.link }); return error ? err(trError(error)) : { ok: true, data: { n: Number(data) } }; }

const t = (n: number) => z.string().trim().max(n), lim = z.coerce.number().int().min(0).max(1_000_000), link = z.string().trim().max(200).regex(/^(https:\/\/.+)?$/, "Bağlantı https:// ile başlamalı.");
const SET = { site: z.object({ ad: t(60).min(2), aciklama: t(200), iletisim: z.union([z.literal(""), z.email("Geçerli bir e-posta yazın.")]), instagram: link, youtube: link, facebook: link, whatsapp: z.string().transform((x) => x.replace(/[\s()+-]/g, "").replace(/^0(?=5\d{9}$)/, "90")).pipe(z.string().regex(/^(\d{10,15})?$/, "WhatsApp numarasını ülke koduyla yazın, örneğin 90 5xx xxx xx xx.")), logo: t(200).optional(), favicon: t(200).optional() }), seo: z.object({ baslik: t(60).min(5), aciklama: t(160).min(50, "Açıklama en az 50 karakter olmalı."), google: t(300).transform(dogrulamaKodu).pipe(z.string().regex(/^[\w-]{0,100}$/, "Google doğrulama kodunu kontrol edin.")).default("") }), anasayfa: z.object({ baslik: t(120).min(5), metin: t(300) }), bakim: z.object({ acik: z.boolean(), mesaj: t(300) }), odeme: z.object({ saglayici: z.string().refine((x) => !x || PAYMENT_PROVIDERS.some((p) => p.id === x)), test: z.boolean() }), ucretsiz_limitler: z.object({ plans: lim, user_designs: lim, teacher_documents: lim, user_stories: lim, user_games: lim, activities: lim }), vitrin: z.object({ ornek_goster: z.boolean() }), ai_limitler: z.object({ kullanici_gunluk: lim, kullanici_aylik: lim, gorsel_gunluk: lim, gorsel_aylik: lim, genel_gunluk: lim, genel_aylik: lim, kur: z.coerce.number().min(1, "Dolar kurunu yazın.").max(1000) }), eposta: z.object({ sunucu: t(120).regex(/^([a-z0-9.-]+)?$/i, "Geçerli bir sunucu adı yazın."), port: z.coerce.number().int().refine((n) => [25, 465, 587, 2525].includes(n), "Port 25, 465, 587 veya 2525 olmalı."), kullanici: t(120), gonderen: t(160) }) };
const PUBLIC = ["site", "seo", "anasayfa", "bakim", "ucretsiz_limitler", "vitrin"];
export async function saveSetting(key: keyof typeof SET, value: unknown): Promise<Result> { if (!(await role(true)) || !Object.hasOwn(SET, key)) return NO; const p = SET[key].safeParse(value); if (!p.success) return issue(p.error); const { error } = await (await db()).from("system_settings").upsert({ key, value: p.data, is_public: PUBLIC.includes(key) }, { onConflict: "key" }); return error ? err(trError(error)) : ok; }
export async function saveSecret(name: string, value: string): Promise<Result> {
  if (!(await role(true))) return NO; const allowed = ["smtp:sifre", "ses:elevenlabs", ...Object.keys(PROVIDERS).map((p) => `ai:${p}`), ...PAYMENT_PROVIDERS.flatMap((p) => p.secrets.map((s) => `odeme:${p.id}:${s.key}`))]; if (!allowed.includes(name) || typeof value !== "string" || !value.trim() || value.length > 500) return err("Geçersiz anahtar.");
  if (!secretsReady()) return err("Önce sunucuda SUPABASE_SECRET_KEY ve APP_ENCRYPTION_KEY tanımlanmalı."); try { await setSecret(name, value.trim()); return ok; } catch (e) { return err(trError(e)); }
}
export async function uploadBrand(form: FormData): Promise<Result<{ path: string }>> { if (!(await role(true))) return NO; const f = form.get("file"); if (!(f instanceof File) || !f.size || f.size > 1024 * 1024) return err("En fazla 1 MB PNG veya JPG seçin."); const b = new Uint8Array(await f.arrayBuffer()), e = b[0] === 0x89 && b[1] === 0x50 ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpeg" : null; if (!e) return err("Yalnızca PNG veya JPG yükleyebilirsiniz."); const path = `marka/${crypto.randomUUID()}.${e}`, u = await (await db()).storage.from("kapaklar").upload(path, b, { contentType: `image/${e}` }); return u.error ? err(trError(u.error)) : { ok: true, data: { path } }; }
export async function saveAi(input: { provider: string; model: string; is_active: boolean; input_price_usd: string; output_price_usd: string; image_model?: string; image_price_usd?: string }): Promise<Result> {
  if (!(await role(true))) return NO; const p = z.object({ provider: z.enum(["anthropic", "openai", "gemini"]), model: z.string().trim().max(100), is_active: z.boolean(), input_price_usd: z.coerce.number().min(0).max(1000), output_price_usd: z.coerce.number().min(0).max(1000), image_model: z.string().trim().max(100).default(""), image_price_usd: z.coerce.number().min(0).max(100).default(0) }).safeParse(input); if (!p.success) return issue(p.error); if (p.data.is_active && !p.data.model) return err("Etkinleştirmek için bir model seçin."); if (p.data.is_active && !(await providerKey(p.data.provider))) return err("Önce API anahtarını kaydedin.");
  const s = await db(); if (p.data.is_active) { const { error } = await s.from("ai_provider_settings").update({ is_active: false }).neq("provider", p.data.provider); if (error) return err(trError(error)); } const { provider, ...row } = p.data, { error } = await s.from("ai_provider_settings").update(row).eq("provider", provider); return error ? err(trError(error)) : ok;
}
export async function listAiModels(provider: string): Promise<Result<ModelList>> {
  if (!(await role(true)) || !Object.hasOwn(PROVIDERS, provider)) return NO; const key = await providerKey(provider); if (!key) return err("Önce API anahtarını kaydedin.");
  try { const l = buildList(provider, await fetchModels(provider, key)); return l.text.length ? { ok: true, data: l } : err("Bu anahtarla kullanılabilen bir metin modeli bulunamadı."); }
  catch (e) { if (!(e instanceof AiError)) return err(trError(e)); return err(/HTTP 40[013]/.test(e.message) ? `Sağlayıcı bu anahtarı kabul etmedi. Anahtarı kontrol edip yeniden kaydedin. (${e.message})` : `Modeller alınamadı. ${e.message}`); }
}
export async function testAi(provider: string): Promise<Result<string>> {
  const v = await role(true); if (!v || !Object.hasOwn(PROVIDERS, provider)) return NO; const key = await providerKey(provider), { data } = await (await db()).from("ai_provider_settings").select("*").eq("provider", provider).single(); if (!key || !data?.model) return err("Önce API anahtarını ve modeli kaydedin.");
  try { const r = await PROVIDERS[provider].call({ key, model: data.model, system: "Kısa yanıt ver.", prompt: "Yalnızca 'Bağlantı çalışıyor' yaz.", maxTokens: 1000 }); await service()?.from("ai_usage_logs").insert({ user_id: v.profile.id, feature: "baglanti-testi", provider, model: data.model, input_tokens: r.input, output_tokens: r.output, cost_usd: (r.input * data.input_price_usd + r.output * data.output_price_usd) / 1e6, status: "ok" }); return { ok: true, data: r.text.slice(0, 200) || "Yanıt boş geldi." }; } catch (e) { return err(e instanceof AiError ? `Bağlanılamadı. ${e.message}` : trError(e)); }
}
export async function testMail(name: string): Promise<Result> { const v = await role(true); if (!v) return NO; try { renderMail(name, { tarih: new Date().toISOString(), tutar: 9900 }); } catch { return err("Şablon bulunamadı."); } const r = await sendMail(v.profile.email, name, { ad: v.profile.full_name, tarih: new Date().toISOString(), tutar: 9900 }); return r.sent ? ok : err(`Gönderilemedi. ${r.error ?? ""}`); }
