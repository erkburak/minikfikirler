"use server";
import sharp from "sharp";
import { z } from "zod";
import { ACT_CATEGORIES, AGE_KEYS, dataSchema, emptyData, formKey, formSchema, imageKey, type ActData, type ActForm } from "@/lib/activity";
import type { Quality } from "@/lib/activity-check";
import { AREAS } from "@/lib/maarif";
import { storySchema } from "@/lib/stories";
import { AGES, fold, type Result } from "@/lib/utils";
import { sheetProblems } from "@/scene/activity-sheets";
import { designSchemas, designScene, type DesignKind } from "@/scene/schema";
import { activeProvider, runImage } from "../ai/run";
import { activeViewer } from "../auth";
import { getCategories } from "../contents";
import { activeVersion, getComponents, getOutcomes, getTopItems } from "../maarif";
import { scenePaths } from "../pdf-images";
import { actError, activityBody, activitySheet, activitySpec, contentSlug, evaluate, generateActivity, getActivity, saveRow, similarTo, type Activity, type Similar } from "../studio";
import { db, must } from "../supabase";
import { rateLimit } from "../system";

const err = (error: string) => ({ ok: false as const, error }), ok = { ok: true as const, data: undefined }, uuid = z.uuid(), OUT = "Oturumunuz kapanmış. Tekrar giriş yapın.", NO = "Bu işlem için yetkiniz yok.", GONE = "Etkinlik bulunamadı.";
const issue = (e: z.ZodError) => err(e.issues[0]?.message ?? "Bilgileri kontrol edin.");
const reviewer = async () => { const v = await activeViewer(); return v && ["admin", "uzman"].includes(v.profile.role) ? v : null; };

// ───────────── Oluşturma ─────────────
export async function createActivity(input: ActForm, force = false): Promise<Result<{ id: string; rejected: string[] } | { similar: Similar[]; same: string | null }>> {
  const v = await activeViewer(); if (!v) return err(OUT); const p = formSchema.safeParse(input); if (!p.success) return issue(p.error);
  if (!force) {
    const s = await db(), { data: old } = await s.from("activities").select("id").eq("user_id", v.profile.id).eq("fingerprint", formKey(p.data).slice(0, 700)).order("created_at", { ascending: false }).limit(1);
    const similar = (await similarTo(p.data.konu, p.data.yas)).filter((x) => x.score >= 0.4); if (old?.length || similar.length) return { ok: true, data: { similar, same: old?.[0]?.id ?? null } };
  }
  if (!(await rateLimit(`etkinlik:${v.profile.id}`, 6, 600))) return err("Kısa sürede çok sayıda etkinlik istediniz. Birkaç dakika sonra tekrar deneyin.");
  const r = await generateActivity(p.data); return r.ok ? { ok: true, data: { id: r.data.id, rejected: r.data.rejected } } : r;
}
export async function createManual(input: { yas: string; alan: string; kategori: string; konu: string }): Promise<Result<{ id: string }>> {
  if (!(await activeViewer())) return err(OUT); const p = z.object({ yas: z.enum(AGE_KEYS, "Yaş grubunu seçin."), alan: z.enum(AREAS as [string], "Öğrenme alanını seçin."), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string], "Kategoriyi seçin."), konu: z.string().trim().max(120) }).safeParse(input); if (!p.success) return issue(p.error);
  return saveRow(null, { ...p.data, title: p.data.konu.length >= 3 ? p.data.konu : "Yeni etkinlik", data: emptyData() });
}
/** Öğretmenin Tasarla'daki tasarımı veya hikâyesi, yayına önerilebilecek bir etkinlik taslağına dönüşür. Asıl çalışma değişmez. */
export async function proposeWork(kind: "tasarim" | "hikaye", id: string): Promise<Result<{ id: string }>> {
  const v = await activeViewer(); if (!v) return err(OUT); if (!uuid.safeParse(id).success) return err("Geçersiz kayıt."); const s = await db(), yas = AGE_KEYS.find((a) => a === v.profile.default_age_group) ?? "48-60", base = { ...emptyData(), implementation_steps: [] };
  if (kind === "tasarim") {
    const { data: r } = await s.from("user_designs").select("kind,title,data").eq("id", id).eq("user_id", v.profile.id).maybeSingle(); if (!r) return err("Tasarım bulunamadı."); const d = designSchemas[r.kind as DesignKind]?.safeParse(r.data); if (!d?.success) return err("Bu tasarım okunamadı.");
    const scene = designScene(r.kind as DesignKind, d.data, r.title); if (scenePaths(scene).some((p) => !p.startsWith("g/"))) return err("Bu tasarımda size özel yüklenmiş fotoğraf var. Yayına önermek için fotoğrafı kaldırıp yerine kütüphaneden çizim ekleyin.");
    return saveRow(null, { title: r.title.length >= 3 ? r.title : "Tasarımım", yas, alan: "", kategori: "yazdirilabilir-calismalar", konu: r.title, data: { ...base, scene } });
  }
  const { data: r } = await s.from("user_stories").select("title,data,is_ai").eq("id", id).eq("user_id", v.profile.id).maybeSingle(); if (!r) return err("Hikâye bulunamadı."); const d = storySchema.safeParse(r.data); if (!d.success) return err("Bu hikâye okunamadı.");
  return saveRow(null, { title: r.title.length >= 3 ? r.title : "Hikâyem", yas, alan: "Türkçe", kategori: "dil-ve-iletisim", konu: r.title, origin: r.is_ai ? "ai" : "elle", data: { ...base, environment: "Sınıf içi", implementation_steps: d.data.sayfalar.slice(0, 14).map((x, i) => ({ title: `${i + 1}. bölüm`, description: x.metin.slice(0, 1200), minutes: 0 })) } });
}

// ───────────── Düzenleme ─────────────
const editSchema = z.object({ title: z.string().trim().min(3, "Başlık en az 3 karakter olmalı.").max(160), yas: z.enum(AGE_KEYS), alan: z.union([z.enum(AREAS as [string]), z.literal("")]), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string]), konu: z.string().max(200), data: dataSchema });
export type EditInput = z.input<typeof editSchema>;
export async function saveActivity(id: string, input: EditInput): Promise<Result<{ quality: Quality }>> {
  if (!(await activeViewer())) return err(OUT); const p = editSchema.safeParse(input); if (!p.success) return err(`Bir alan sınırı aşıyor: ${p.error.issues[0].message}`); const old = await getActivity(id); if (!old) return err(GONE);
  const d = p.data.data; d.scene = old.data.scene; // Hazır sahne istemciden değiştirilemez.
  const paths = [...new Set(Object.values(d.images))]; if (paths.length) { const { data } = await (await db()).from("visual_assets").select("path").in("path", paths), have = new Set((data ?? []).map((x) => x.path)); d.images = Object.fromEntries(Object.entries(d.images).filter(([, x]) => have.has(x))); }
  if (!d.maarif.outcomes.length && !d.maarif.items.length) d.maarif.version = null;
  const r = await saveRow(id, { ...p.data, data: d, form: old.form.yas ? { ...old.form, yas: p.data.yas } : undefined }); return r.ok ? { ok: true, data: { quality: r.data.quality } } : r;
}
export async function removeActivity(id: string): Promise<Result> { if (!(await activeViewer())) return err(OUT); if (!uuid.safeParse(id).success) return err(GONE); const { data, error } = await (await db()).from("activities").delete().eq("id", id).select("id"); return error ? err(actError(error)) : data.length ? ok : err("Yayına alınmış etkinlik silinemez."); }
export async function removeScene(id: string): Promise<Result> { if (!(await activeViewer())) return err(OUT); const a = await getActivity(id); if (!a) return err(GONE); const r = await saveRow(id, { title: a.title, yas: a.age_group, alan: a.skill_area, kategori: a.category, konu: a.topic, data: { ...a.data, scene: undefined }, form: a.form.yas ? a.form : undefined }); return r.ok ? ok : r; }
export async function copyActivity(id: string): Promise<Result<{ id: string }>> { if (!(await activeViewer())) return err(OUT); const a = await getActivity(id); if (!a) return err(GONE); return saveRow(null, { title: `${a.title} (kopya)`.slice(0, 160), yas: a.age_group, alan: a.skill_area, kategori: a.category, konu: a.topic, data: a.data, origin: a.origin }); }
export async function restoreVersion(id: string, n: number): Promise<Result> {
  if (!(await activeViewer())) return err(OUT); const a = await getActivity(id); if (!a) return err(GONE); const { data: r } = await (await db()).from("activity_versions").select("content_snapshot").eq("activity_id", id).eq("version_number", Math.floor(Number(n))).maybeSingle(); if (!r) return err("Bu sürüm bulunamadı.");
  const c = r.content_snapshot as { title: string; age_group: string; skill_area: string; category: string; data: ActData }, d = dataSchema.safeParse(c.data); if (!d.success) return err("Bu sürüm okunamadı."); const s = await saveRow(id, { title: c.title, yas: c.age_group, alan: c.skill_area, kategori: c.category, konu: a.topic, data: d.data, form: a.form.yas ? a.form : undefined }); return s.ok ? ok : s;
}
/** İncelemeye göndermeden önce denetim yeniden yapılır; saklanan puana güvenilmez. */
export async function submitActivity(id: string): Promise<Result> {
  if (!(await activeViewer())) return err(OUT); const a = await getActivity(id); if (!a) return err(GONE); const q = await fresh(a); if (q.kritik) return err("Kritik sorun giderilmeden incelemeye gönderilemez."); if (q.eksik) return err(`Önce eksikleri tamamlayın. ${q.sorunlar.find((x) => x.seviye === "eksik")!.mesaj}`);
  const { error } = await (await db()).rpc("activity_submit", { p_id: id }); return error ? err(actError(error)) : ok;
}
const fresh = (a: Activity) => evaluate({ id: a.id, title: a.title, yas: a.age_group, data: a.data, form: a.form });
export async function withdrawActivity(id: string): Promise<Result> { if (!(await activeViewer())) return err(OUT); const { error } = await (await db()).rpc("activity_withdraw", { p_id: id }); return error ? err(actError(error)) : ok; }

// ───────────── Uzman kararı ve yayın ─────────────
const reviewSchema = z.object({ id: uuid, revision: z.number().int(), karar: z.enum(["onaylandi", "duzeltme", "reddedildi"]), pedagoji: z.number().int().min(1).max(5), yas: z.enum(["uygun", "uygun-degil"]), guvenlik: z.enum(["uygun", "uygun-degil"]), mufredat: z.enum(["uygun", "uygun-degil", "eslestirme-yok"]), not: z.string().trim().max(1500), premium: z.boolean(), yayimla: z.boolean() });
export async function reviewActivity(input: z.input<typeof reviewSchema>): Promise<Result<{ slug: string | null }>> {
  const v = await reviewer(); if (!v) return err(NO); const p = reviewSchema.safeParse(input); if (!p.success) return issue(p.error); const x = p.data, a = await getActivity(x.id); if (!a) return err(GONE); const s = await db(), q = await fresh(a); let content: Record<string, unknown> = {};
  if (x.karar === "onaylandi") {
    const scene = activitySheet(a.data), paths = scene ? scenePaths(scene) : []; if (scene) { const { data } = paths.length ? await s.from("visual_assets").select("path,source_id,attribution,status").in("path", paths) : { data: [] }, have = new Set((data ?? []).map((r) => r.path)), bad = sheetProblems(scene, (t) => have.has(t)); if (bad.length) return err(`Yazdırılabilir sayfada sorun var: ${bad[0]}.`); }
    const cat = (await getCategories()).find((c) => c.slug === a.category); if (!cat) return err("Kategori bulunamadı."); const cover = a.data.images[imageKey(a.data.cover.subject)]; let cover_path: string | null = null;
    if (cover) { const f = await s.storage.from("gorseller").download(cover); if (f.data) { const path = `etkinlik/${crypto.randomUUID()}.${cover.endsWith("png") ? "png" : "jpeg"}`, u = await s.storage.from("kapaklar").upload(path, new Uint8Array(await f.data.arrayBuffer()), { contentType: cover.endsWith("png") ? "image/png" : "image/jpeg" }); if (!u.error) cover_path = path; else console.error("[kapak]", u.error.message); } }
    const { data: who } = await s.from("profiles").select("role").eq("id", a.user_id).maybeSingle(), teacher = !a.staff_made && who?.role === "teacher";
    content = { slug: contentSlug(a.title), summary: a.data.description.slice(0, 400), category_id: cat.id, tags: a.data.tags, duration_min: a.data.duration, is_premium: x.premium, cover: { color: a.data.cover.color }, cover_path, prepared_by: `${teacher ? "Bir minikfikirler öğretmeni" : "minikfikirler ekibi"}${a.origin === "ai" ? ", yapay zekâ desteğiyle" : ""}`, license_note: `Sınıf içi kullanım içindir; çoğaltılıp satılamaz.${a.origin === "ai" ? " Yapay zekâ desteğiyle hazırlandı, uzman tarafından incelendi." : ""}`, seo_title: a.data.seo.title, seo_description: a.data.seo.description, body: activityBody(a.data), sheet: activitySpec(a.data), images: [...paths, ...(cover ? [cover] : [])] };
  }
  const { error } = await s.rpc("activity_review", { p_id: x.id, p_revision: x.revision, p_decision: x.karar, p_pedagogy: x.pedagoji, p_age: x.yas, p_safety: x.guvenlik, p_curriculum: x.mufredat, p_note: x.not, p_quality: q, p_content: content }); if (error) return err(actError(error));
  return x.karar === "onaylandi" && x.yayimla ? publishActivity(x.id, true) : { ok: true, data: { slug: null } };
}
export async function publishActivity(id: string, on: boolean): Promise<Result<{ slug: string | null }>> { if (!(await reviewer())) return err(NO); const { data, error } = await (await db()).rpc("activity_publish", { p_id: id, p_on: !!on }); return error ? err(actError(error)) : { ok: true, data: { slug: on ? String(data) : null } }; }

// ───────────── Müfredat seçenekleri ─────────────
export type OutcomeOpt = { id: string; code: string; title: string; domain: string; components: { id: string; code: string; title: string }[] };
export async function curriculumOptions(yas: string, alan: string): Promise<Result<{ version: string | null; outcomes: OutcomeOpt[]; items: { id: string; kind: string; code: string; name: string }[] }>> {
  if (!(await activeViewer())) return err(OUT); const v = await activeVersion(); if (!v || !AGES[yas]) return { ok: true, data: { version: null, outcomes: [], items: [] } };
  const { outcomes, domains } = await getOutcomes(v.id, yas), dom = new Map(domains.filter((d) => !alan || d.area === alan).map((d) => [d.id, d.name])), list = outcomes.filter((o) => dom.has(o.domain_id)), [comps, items] = await Promise.all([getComponents(v.id, list.map((o) => o.id)), getTopItems(v.id)]);
  return { ok: true, data: { version: list.length ? v.id : null, outcomes: list.map((o) => ({ id: o.id, code: o.code, title: o.title, domain: dom.get(o.domain_id)!, components: comps.filter((c) => c.learning_outcome_id === o.id && c.age === yas).map((c) => ({ id: c.id, code: c.code, title: c.title })) })), items: items.map((i) => ({ id: i.id, kind: i.kind, code: i.code, name: i.name })) } };
}

// ───────────── Görseller ─────────────
export type Visual = { path: string; title: string; status: string; style: string };
export async function findVisuals(q: string): Promise<Result<Visual[]>> {
  if (!(await activeViewer())) return err(OUT); let r = (await db()).from("visual_assets").select("path,title,status,style").neq("status", "reddedildi"); for (const w of fold(String(q).slice(0, 80)).split(/[^a-z0-9]+/).filter((x) => x.length > 1).slice(0, 4)) r = r.ilike("search_text", `%${w}%`);
  const { data, error } = await r.order("created_at", { ascending: false }).limit(24); return error ? err(actError(error)) : { ok: true, data: data as Visual[] };
}
async function storeVisual(uid: string, bytes: Uint8Array, x: { title: string; source: string; sourceId?: string; style: "cizgi" | "renkli"; model?: string; attribution?: string; tags?: string[]; approve?: boolean }): Promise<Result<Visual>> {
  let png: Buffer; try { const i = sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().resize(1200, 1200, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }); png = await (x.style === "cizgi" ? i.greyscale().linear(1.25, -10) : i).png({ palette: true, colours: x.style === "cizgi" ? 32 : 200 }).toBuffer(); } catch { return err("Dosya bir görsel olarak açılamadı."); }
  const s = await db(), path = `g/${uid}/${crypto.randomUUID()}.png`; let src = x.sourceId; if (!src) { const { data } = await s.from("content_sources").select("id").eq("name", x.source).maybeSingle(); src = data?.id; } if (!src) return err("Görsel kaynağı tanımlı değil.");
  const u = await s.storage.from("gorseller").upload(path, png, { contentType: "image/png" }); if (u.error) return err(actError(u.error));
  const row = { path, title: x.title.slice(0, 200), tags: x.tags ?? [], style: x.style, source_id: src, model: x.model ?? "", attribution: x.attribution ?? "", status: x.approve ? "onaylandi" : "bekliyor" }, { error } = await s.from("visual_assets").insert(row); if (error) { await s.storage.from("gorseller").remove([path]); return err(actError(error)); }
  return { ok: true, data: row };
}
export async function uploadVisual(form: FormData): Promise<Result<Visual>> {
  const v = await activeViewer(); if (!v) return err(OUT); if (!(await rateLimit(`gorsel:${v.profile.id}`, 60, 3600))) return err("Bir saatte çok sayıda görsel yüklediniz. Biraz sonra tekrar deneyin.");
  const f = form.get("file"), title = String(form.get("title") ?? "").trim(); if (!(f instanceof File) || !f.size || f.size > 5 * 1024 * 1024) return err("En fazla 5 MB PNG veya JPG seçin."); if (!title) return err("Görselin adını yazın."); if (form.get("hak") !== "evet") return err("Kullanım hakkı beyanını işaretleyin.");
  const b = new Uint8Array(await f.arrayBuffer()); if (!((b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8))) return err("Yalnızca PNG veya JPG yükleyebilirsiniz.");
  const src = String(form.get("source") ?? ""); return storeVisual(v.profile.id, b, { title, source: "Öğretmen yüklemesi", sourceId: v.staff && uuid.safeParse(src).success ? src : undefined, style: form.get("style") === "renkli" ? "renkli" : "cizgi", attribution: v.staff ? String(form.get("attribution") ?? "").slice(0, 300) : "", tags: String(form.get("tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12), approve: v.staff && form.get("onay") === "evet" });
}
const LINE = "Okul öncesi çalışma sayfası için siyah-beyaz çizgi çizim. Beyaz zemin, kalın ve temiz siyah kontur, geniş boyanabilir alanlar, gölge ve gri ton yok, yazı, rakam, logo ve çerçeve yok. Tek konu, ortalanmış, bütünü görünür. Anatomi doğru: kol, bacak, parmak ve göz sayısı gerçekçi. Emoji ya da simge gibi değil, çocuk kitabı illüstrasyonu gibi.";
const COLOR = "Okul öncesi öğretmenlerine yönelik bir etkinliğin kapak çizimi. Yumuşak pastel renkler, sade arka plan, çocuk kitabı illüstrasyonu. Yazı, logo ve belirli bir kişiye benzeyen yüz yok. Anatomi doğru, sahne güvenli.";
/** Önce kütüphane aranır; yalnızca uygun çizim yoksa yeni üretim yapılır. */
export async function drawVisual(input: { activity: string; subject: string; style: "cizgi" | "renkli"; force?: boolean }): Promise<Result<Visual>> {
  const v = await activeViewer(); if (!v) return err(OUT); const p = z.object({ activity: uuid, subject: z.string().trim().min(2, "Ne çizileceğini yazın.").max(160), style: z.enum(["cizgi", "renkli"]), force: z.boolean().optional() }).safeParse(input); if (!p.success) return issue(p.error); if (!(await getActivity(p.data.activity))) return err(GONE);
  if (!p.data.force) { const { data } = await (await db()).from("visual_assets").select("path,title,status,style").eq("search_text", fold(p.data.subject)).eq("style", p.data.style).neq("status", "reddedildi").limit(1); if (data?.[0]) return { ok: true, data: data[0] as Visual }; }
  if (!(await rateLimit(`cizim:${v.profile.id}`, 12, 600))) return err("Kısa sürede çok sayıda çizim istediniz. Birkaç dakika sonra tekrar deneyin.");
  const r = await runImage(`${p.data.style === "cizgi" ? LINE : COLOR}\nKonu: ${p.data.subject}`, p.data.activity); return r.ok ? storeVisual(v.profile.id, r.data.bytes, { title: p.data.subject, source: "Yapay zekâ ile üretilen görseller", style: p.data.style, model: r.data.model }) : r;
}
export async function setVisual(path: string, x: { status?: "onaylandi" | "reddedildi" | "bekliyor"; title?: string; tags?: string; source_id?: string; attribution?: string }): Promise<Result> {
  const v = await activeViewer(); if (!v?.staff) return err(NO); const p = z.object({ status: z.enum(["onaylandi", "reddedildi", "bekliyor"]).optional(), title: z.string().trim().min(1).max(200).optional(), tags: z.string().max(400).transform((t) => t.split(",").map((q) => q.trim()).filter(Boolean).slice(0, 12)).optional(), source_id: uuid.optional(), attribution: z.string().max(300).optional() }).safeParse(x); if (!p.success) return issue(p.error);
  const { data, error } = await (await db()).from("visual_assets").update(p.data).eq("path", path).select("id"); return error ? err(actError(error)) : data.length ? ok : err("Görsel bulunamadı.");
}
const sourceSchema = z.object({ name: z.string().trim().min(2, "Kaynağın adını yazın.").max(200), source_url: z.string().trim().max(300).regex(/^(https?:\/\/.+)?$/, "Adres https:// ile başlamalı."), source_type: z.enum(["ozgun", "lisansli", "acik", "yapay-zeka", "ogretmen"]), license_type: z.string().trim().max(120), commercial_use: z.boolean(), redistribution: z.boolean(), attribution_required: z.boolean(), license_evidence: z.string().trim().max(500), notes: z.string().trim().max(500) });
export async function saveSource(id: string | null, x: z.input<typeof sourceSchema>): Promise<Result> { const v = await activeViewer(); if (!v?.staff) return err(NO); const p = sourceSchema.safeParse(x); if (!p.success) return issue(p.error); const s = await db(), r = id ? await s.from("content_sources").update(p.data).eq("id", id).select("id") : await s.from("content_sources").insert(p.data).select("id"); return r.error ? err(actError(r.error)) : ok; }

// ───────────── Toplu üretim ─────────────
const admin = async () => { const v = await activeViewer(); return v?.profile.role === "admin" ? v : null; };
const batchSchema = z.object({ yas: z.array(z.enum(AGE_KEYS)).min(1, "En az bir yaş grubu seçin."), alan: z.array(z.enum(AREAS as [string])).min(1, "En az bir alan seçin."), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string]), konular: z.array(z.string().trim().min(2).max(120)).min(1, "En az bir konu yazın.").max(30), format: z.enum(["sinif", "pdf", "ikisi"]), adet: z.number().int().min(1).max(30, "Bir seferde en çok 30 taslak.") });
export type BatchInput = z.input<typeof batchSchema>;
export async function estimateBatch(n: number): Promise<Result<{ usd: number; priced: boolean; measured: boolean; model: string }>> {
  if (!(await admin())) return err(NO); const p = await activeProvider(); if (!p) return err("Önce yapay zekâ sağlayıcısını ayarlayın."); const { data } = await (await db()).from("ai_usage_logs").select("input_tokens,output_tokens").eq("feature", "etkinlik").eq("status", "ok").eq("model", p.model).order("id", { ascending: false }).limit(20), l = data ?? [], avg = (k: "input_tokens" | "output_tokens", d: number) => (l.length >= 3 ? l.reduce((a, x) => a + x[k], 0) / l.length : d);
  return { ok: true, data: { usd: (Math.min(30, Math.max(1, n)) * (avg("input_tokens", 7000) * Number(p.input_price_usd) + avg("output_tokens", 6000) * Number(p.output_price_usd))) / 1e6, priced: Number(p.input_price_usd) + Number(p.output_price_usd) > 0, measured: l.length >= 3, model: p.model } };
}
export async function startBatch(input: BatchInput): Promise<Result<{ id: string }>> {
  if (!(await admin())) return err(NO); const p = batchSchema.safeParse(input); if (!p.success) return issue(p.error); const e = await estimateBatch(p.data.adet); if (!e.ok) return e;
  const { data, error } = await (await db()).from("ai_batches").insert({ params: p.data, total: p.data.adet, estimate_usd: e.data.usd }).select("id").single(); return error ? err(actError(error)) : { ok: true, data: { id: data.id } };
}
/** Sıradaki tek taslağı üretir. Sayfa kapanırsa toplu üretim kaldığı yerden sürdürülebilir. */
export async function runBatchItem(id: string): Promise<Result<{ done: number; failed: number; total: number; finished: boolean; title?: string; error?: string }>> {
  if (!(await admin())) return err(NO); const s = await db(), b = must(await s.from("ai_batches").select("*").eq("id", id).maybeSingle()) as { params: z.infer<typeof batchSchema>; total: number; done: number; failed: number; status: string } | null; if (!b) return err("Toplu üretim bulunamadı."); if (b.status !== "suruyor") return { ok: true, data: { done: b.done, failed: b.failed, total: b.total, finished: true } };
  const i = b.done + b.failed, { params: q } = b, combos = q.konular.flatMap((konu) => q.alan.flatMap((alan) => q.yas.map((yas) => ({ konu, alan, yas })))), c = combos[i % combos.length], { data: made } = await s.from("activities").select("title").eq("batch_id", id), { data: other } = await s.from("activities").select("title").eq("category", q.kategori).eq("age_group", c.yas).order("created_at", { ascending: false }).limit(25);
  const r = await generateActivity({ yas: c.yas, alan: c.alan, kategori: q.kategori, konu: c.konu, format: q.format, sure: "esnek", malzeme: ["ev", "ekonomik"], ek: [], not: "" }, { batch: id, avoid: [...new Set([...(made ?? []), ...(other ?? [])].map((x) => x.title as string))] });
  const n = r.ok ? { done: b.done + 1, failed: b.failed } : { done: b.done, failed: b.failed + 1 }, finished = n.done + n.failed >= b.total; const { error } = await s.from("ai_batches").update({ ...n, status: finished ? "bitti" : "suruyor" }).eq("id", id).eq("done", b.done).eq("failed", b.failed); if (error) return err(actError(error));
  return { ok: true, data: { ...n, total: b.total, finished, ...(r.ok ? {} : { error: r.error }) } };
}
export async function cancelBatch(id: string): Promise<Result> { if (!(await admin())) return err(NO); const { error } = await (await db()).from("ai_batches").update({ status: "iptal" }).eq("id", id).eq("status", "suruyor"); return error ? err(actError(error)) : ok; }
