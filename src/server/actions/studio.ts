"use server";
import { z } from "zod";
import { ACT_CATEGORIES, AGE_KEYS, emptyData, missingImages, formKey, imageKey } from "@/lib/activity";
import { dataSchema, formSchema, type ActData, type ActForm } from "@/lib/activity-sema";
import type { Quality } from "@/lib/activity-check";
import { checkNotes } from "@/lib/ai-check";
import { AREAS } from "@/lib/maarif";
import { storySchema } from "@/lib/story-sema";
import { AGES, fold, type Result } from "@/lib/utils";
import { sheetProblems } from "@/scene/activity-sheets";
import { designSchemas, designScene, type DesignKind } from "@/scene/schema";
import { activeProvider, aiReady, imageProvider } from "../ai/run";
import { activeViewer } from "../auth";
import { getCategories } from "../contents";
import { drawSubjects, storeVisual, type Drawn, type Visual } from "../drawing";
import { activeVersion, getComponents, getOutcomes, getTopItems } from "../maarif";
import { scenePaths } from "../pdf-images";
import { carryCheck, getCheck, secondCheck, textKey } from "../second-check";
import { actError, activityBody, activitySheet, activitySpec, contentSlug, evaluate, generateActivity, getActivity, reviseActivity, saveRow, similarTo, type Activity, type Similar } from "../studio";
import { db, must } from "../supabase";
import { getSettings, rateLimit } from "../system";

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
export type { Visual };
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
/** Stüdyodaki kapak çizimini herkese açık kapak alanına kopyalar. */
async function kapakKopyala(cover: string): Promise<string | null> {
  const s = await db(), f = await s.storage.from("gorseller").download(cover); if (!f.data) { console.error("[kapak]", f.error?.message); return null; }
  const tur = cover.endsWith("png") ? "png" : "jpeg", path = `etkinlik/${crypto.randomUUID()}.${tur}`, u = await s.storage.from("kapaklar").upload(path, new Uint8Array(await f.data.arrayBuffer()), { contentType: `image/${tur}` }); if (u.error) { console.error("[kapak]", u.error.message); return null; } return path;
}
/** Kapaksız yayımlanmış etkinliğin sonradan çizilen kapağını siteye koyar. */
export async function publishCover(id: string): Promise<Result<{ slug: string }>> {
  if (!(await reviewer())) return err(NO); const a = await getActivity(id); if (!a?.content_id) return err(GONE); const cover = a.data.images[imageKey(a.data.cover.subject)]; if (!cover) return err("Bu etkinliğin kapağı henüz çizilmemiş.");
  const path = await kapakKopyala(cover); if (!path) return err("Kapak kopyalanamadı. Biraz sonra yeniden deneyin."); const s = await db(), { data, error } = await s.rpc("activity_publish_cover", { p_id: id, p_image: cover, p_path: path });
  if (error) { await s.storage.from("kapaklar").remove([path]); return err(actError(error)); } return { ok: true, data: { slug: String(data) } };
}
const reviewSchema = z.object({ id: uuid, revision: z.number().int(), karar: z.enum(["onaylandi", "duzeltme", "reddedildi"]), pedagoji: z.number().int().min(1).max(5), yas: z.enum(["uygun", "uygun-degil"]), guvenlik: z.enum(["uygun", "uygun-degil"]), mufredat: z.enum(["uygun", "uygun-degil", "eslestirme-yok"]), not: z.string().trim().max(1500), premium: z.boolean(), yayimla: z.boolean() });
export async function reviewActivity(input: z.input<typeof reviewSchema>): Promise<Result<{ slug: string | null }>> {
  const v = await reviewer(); if (!v) return err(NO); const p = reviewSchema.safeParse(input); if (!p.success) return issue(p.error); const x = p.data, a = await getActivity(x.id); if (!a) return err(GONE); const s = await db(), q = await fresh(a); let content: Record<string, unknown> = {};
  if (x.karar === "onaylandi" && a.origin === "ai" && (await aiReady())) {
    const k = await getCheck(a.id, a.revision); if (!k) return err("Önce yapay zekâ ön kontrolünü çalıştırın. Yapay zekâ ile hazırlanan etkinlik iki kontrolden de geçmeden yayımlanmaz.");
    if (k.basliklar.some((b) => !b.uygun) && x.not.length < 10) return err("Ön kontrol sorun bildirdi. Yine de onaylıyorsanız nedenini not alanına yazın.");
  }
  if (x.karar === "onaylandi") {
    const scene = activitySheet(a.data), paths = scene ? scenePaths(scene) : []; if (scene) { const { data } = paths.length ? await s.from("visual_assets").select("path,source_id,attribution,status").in("path", paths) : { data: [] }, have = new Set((data ?? []).map((r) => r.path)), bad = sheetProblems(scene, (t) => have.has(t)); if (bad.length) return err(`Yazdırılabilir sayfada sorun var: ${bad[0]}.`); }
    const cat = (await getCategories()).find((c) => c.slug === a.category); if (!cat) return err("Kategori bulunamadı."); const cover = a.data.images[imageKey(a.data.cover.subject)], cover_path = cover ? await kapakKopyala(cover) : null;
    const { data: who } = await s.from("profiles").select("role").eq("id", a.user_id).maybeSingle(), teacher = !a.staff_made && who?.role === "teacher";
    content = { slug: contentSlug(a.title), summary: a.data.description.slice(0, 400), category_id: cat.id, tags: a.data.tags, duration_min: a.data.duration, is_premium: x.premium, cover: { color: a.data.cover.color }, cover_path, prepared_by: `${teacher ? "Bir minikfikirler öğretmeni" : "minikfikirler ekibi"}${a.origin === "ai" ? ", yapay zekâ desteğiyle" : ""}`, license_note: `Sınıf içi kullanım içindir; çoğaltılıp satılamaz.${a.origin === "ai" ? " Yapay zekâ desteğiyle hazırlandı, uzman tarafından incelendi." : ""}`, seo_title: a.data.seo.title, seo_description: a.data.seo.description, body: activityBody(a.data), sheet: activitySpec(a.data), images: [...paths, ...(cover ? [cover] : [])] };
  }
  const { error } = await s.rpc("activity_review", { p_id: x.id, p_revision: x.revision, p_decision: x.karar, p_pedagogy: x.pedagoji, p_age: x.yas, p_safety: x.guvenlik, p_curriculum: x.mufredat, p_note: x.not, p_quality: q, p_content: content }); if (error) return err(actError(error));
  return x.karar === "onaylandi" && x.yayimla ? publishActivity(x.id, true) : { ok: true, data: { slug: null } };
}
export async function publishActivity(id: string, on: boolean): Promise<Result<{ slug: string | null }>> { if (!(await reviewer())) return err(NO); const { data, error } = await (await db()).rpc("activity_publish", { p_id: id, p_on: !!on }); return error ? err(actError(error)) : { ok: true, data: { slug: on ? String(data) : null } }; }

/** İkinci kontrol: etkinliği yazan çağrıdan ayrı bir okuma. Onay vermez, uzmana rapor sunar. */
export async function runSecondCheck(id: string): Promise<Result> { const v = await reviewer(); if (!v) return err(NO); const a = await getActivity(id); if (!a) return err(GONE); if (!(await rateLimit(`kontrol:${v.profile.id}`, 60, 3600))) return err("Kısa sürede çok sayıda kontrol istediniz. Biraz sonra tekrar deneyin."); const r = await secondCheck(a); return r.ok ? ok : r; }

/** Ön kontrolde bildirilen sorunları yapay zekâya düzelttirir. Sonuç yeniden kontrol edilmeden onaylanmış sayılmaz. */
export async function fixFromCheck(id: string): Promise<Result> {
  const v = await reviewer(); if (!v) return err(NO); const a = await getActivity(id); if (!a) return err(GONE); if (["yayinda", "onaylandi", "arsiv"].includes(a.status)) return err("Onaylanmış etkinlik bu yolla değiştirilemez."); const c = await getCheck(a.id, a.revision); if (!c) return err("Önce ön kontrolü çalıştırın.");
  if (!(await rateLimit(`kontrol:${v.profile.id}`, 60, 3600))) return err("Kısa sürede çok sayıda istek gönderdiniz. Biraz sonra tekrar deneyin."); const r = await reviseActivity(a, checkNotes(c)); return r.ok ? ok : r;
}

// ───────────── Müfredat seçenekleri ─────────────
export type OutcomeOpt = { id: string; code: string; title: string; domain: string; components: { id: string; code: string; title: string }[] };
export async function curriculumOptions(yas: string, alan: string): Promise<Result<{ version: string | null; outcomes: OutcomeOpt[]; items: { id: string; kind: string; code: string; name: string }[] }>> {
  if (!(await activeViewer())) return err(OUT); const v = await activeVersion(); if (!v || !AGES[yas]) return { ok: true, data: { version: null, outcomes: [], items: [] } };
  const { outcomes, domains } = await getOutcomes(v.id, yas), dom = new Map(domains.filter((d) => !alan || d.area === alan).map((d) => [d.id, d.name])), list = outcomes.filter((o) => dom.has(o.domain_id)), [comps, items] = await Promise.all([getComponents(v.id, list.map((o) => o.id)), getTopItems(v.id)]);
  return { ok: true, data: { version: list.length ? v.id : null, outcomes: list.map((o) => ({ id: o.id, code: o.code, title: o.title, domain: dom.get(o.domain_id)!, components: comps.filter((c) => c.learning_outcome_id === o.id && c.age === yas).map((c) => ({ id: c.id, code: c.code, title: c.title })) })), items: items.map((i) => ({ id: i.id, kind: i.kind, code: i.code, name: i.name })) } };
}

// ───────────── Görseller ─────────────
export async function findVisuals(q: string): Promise<Result<Visual[]>> {
  if (!(await activeViewer())) return err(OUT); let r = (await db()).from("visual_assets").select("path,title,status,style").neq("status", "reddedildi"); for (const w of fold(String(q).slice(0, 80)).split(/[^a-z0-9]+/).filter((x) => x.length > 1).slice(0, 4)) r = r.ilike("search_text", `%${w}%`);
  const { data, error } = await r.order("created_at", { ascending: false }).limit(24); return error ? err(actError(error)) : { ok: true, data: data as Visual[] };
}
export async function uploadVisual(form: FormData): Promise<Result<Visual>> {
  const v = await activeViewer(); if (!v) return err(OUT); if (!(await rateLimit(`gorsel:${v.profile.id}`, 60, 3600))) return err("Bir saatte çok sayıda görsel yüklediniz. Biraz sonra tekrar deneyin.");
  const f = form.get("file"), title = String(form.get("title") ?? "").trim(); if (!(f instanceof File) || !f.size || f.size > 5 * 1024 * 1024) return err("En fazla 5 MB PNG veya JPG seçin."); if (!title) return err("Görselin adını yazın."); if (form.get("hak") !== "evet") return err("Kullanım hakkı beyanını işaretleyin.");
  const b = new Uint8Array(await f.arrayBuffer()); if (!((b[0] === 0x89 && b[1] === 0x50) || (b[0] === 0xff && b[1] === 0xd8))) return err("Yalnızca PNG veya JPG yükleyebilirsiniz.");
  const src = String(form.get("source") ?? ""); return storeVisual(v.profile.id, b, { title, source: "Öğretmen yüklemesi", sourceId: v.staff && uuid.safeParse(src).success ? src : undefined, style: form.get("style") === "renkli" ? "renkli" : "cizgi", attribution: v.staff ? String(form.get("attribution") ?? "").slice(0, 300) : "", tags: String(form.get("tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12), approve: v.staff && form.get("onay") === "evet" });
}
/** Tek çizim. Önce kütüphane aranır; yalnızca uygun çizim yoksa yeni üretim yapılır. */
export async function drawVisual(input: { activity: string; subject: string; style: "cizgi" | "renkli"; force?: boolean }): Promise<Result<{ path: string; uyari?: string }>> {
  const v = await activeViewer(); if (!v) return err(OUT); const p = z.object({ activity: uuid, subject: z.string().trim().min(2, "Ne çizileceğini yazın.").max(160), style: z.enum(["cizgi", "renkli"]), force: z.boolean().optional() }).safeParse(input); if (!p.success) return issue(p.error); if (!(await getActivity(p.data.activity))) return err(GONE);
  if (!(await rateLimit(`cizim:${v.profile.id}`, 20, 600))) return err("Kısa sürede çok sayıda çizim istediniz. Birkaç dakika sonra tekrar deneyin.");
  const r = await drawSubjects(v.profile.id, [p.data.subject], { activity: p.data.activity, style: p.data.style, force: p.data.force, keep: true }); return !r.ok ? r : r.data.drawn[0] ? { ok: true, data: { path: r.data.drawn[0].path, uyari: r.data.drawn[0].uyari } } : err(r.data.failed[0]?.why ?? "Çizim hazırlanamadı. Yeniden deneyin.");
}
/** Etkinliğin eksik çizimlerinden bir grup (en çok dört). Sayfa bunu eksik kalmayana kadar sırayla çağırır. */
export async function drawBatch(activity: string, subjects: string[]): Promise<Result<Drawn>> {
  const v = await activeViewer(); if (!v) return err(OUT); const p = z.object({ activity: uuid, subjects: z.array(z.string().trim().min(2).max(160)).min(1).max(4) }).safeParse({ activity, subjects }); if (!p.success) return err("Çizim konularını kontrol edin."); if (!(await getActivity(p.data.activity))) return err(GONE);
  if (!(await rateLimit(`cizim:${v.profile.id}`, 20, 600))) return err("Kısa sürede çok sayıda çizim istediniz. Birkaç dakika sonra kaldığınız yerden devam edin."); return drawSubjects(v.profile.id, p.data.subjects, { activity: p.data.activity });
}
/** Yönetim: etkinlikten bağımsız, ortak kütüphane için çizim. Hepsi onay bekler. */
export async function drawLibrary(subjects: string[], tag: string): Promise<Result<Drawn>> {
  const v = await admin(); if (!v) return err(NO); const p = z.object({ subjects: z.array(z.string().trim().min(2).max(120)).min(1).max(4), tag: z.string().trim().max(40) }).safeParse({ subjects, tag }); if (!p.success) return err("Çizim konularını kontrol edin.");
  return drawSubjects(v.profile.id, p.data.subjects, { activity: null, tags: p.data.tag ? [p.data.tag] : [] });
}
export async function setVisuals(paths: string[], status: "onaylandi" | "reddedildi"): Promise<Result<number>> {
  const v = await activeViewer(); if (!v?.staff) return err(NO); const p = z.object({ paths: z.array(z.string().max(200)).min(1).max(200), status: z.enum(["onaylandi", "reddedildi"]) }).safeParse({ paths, status }); if (!p.success) return err("Önce görsel seçin.");
  const { data, error } = await (await db()).from("visual_assets").update({ status: p.data.status }).in("path", p.data.paths).select("id"); return error ? err(actError(error)) : { ok: true, data: data.length };
}
export async function setVisual(path: string, x: { status?: "onaylandi" | "reddedildi" | "bekliyor"; title?: string; tags?: string; source_id?: string; attribution?: string }): Promise<Result> {
  const v = await activeViewer(); if (!v?.staff) return err(NO); const p = z.object({ status: z.enum(["onaylandi", "reddedildi", "bekliyor"]).optional(), title: z.string().trim().min(1).max(200).optional(), tags: z.string().max(400).transform((t) => t.split(",").map((q) => q.trim()).filter(Boolean).slice(0, 12)).optional(), source_id: uuid.optional(), attribution: z.string().max(300).optional() }).safeParse(x); if (!p.success) return issue(p.error);
  const { data, error } = await (await db()).from("visual_assets").update(p.data).eq("path", path).select("id"); return error ? err(actError(error)) : data.length ? ok : err("Görsel bulunamadı.");
}
const sourceSchema = z.object({ name: z.string().trim().min(2, "Kaynağın adını yazın.").max(200), source_url: z.string().trim().max(300).regex(/^(https?:\/\/.+)?$/, "Adres https:// ile başlamalı."), source_type: z.enum(["ozgun", "lisansli", "acik", "yapay-zeka", "ogretmen"]), license_type: z.string().trim().max(120), commercial_use: z.boolean(), redistribution: z.boolean(), attribution_required: z.boolean(), license_evidence: z.string().trim().max(500), notes: z.string().trim().max(500) });
export async function saveSource(id: string | null, x: z.input<typeof sourceSchema>): Promise<Result> { const v = await activeViewer(); if (!v?.staff) return err(NO); const p = sourceSchema.safeParse(x); if (!p.success) return issue(p.error); const s = await db(), r = id ? await s.from("content_sources").update(p.data).eq("id", id).select("id") : await s.from("content_sources").insert(p.data).select("id"); return r.error ? err(actError(r.error)) : ok; }

// ───────────── Toplu üretim ─────────────
const admin = async () => { const v = await activeViewer(); return v?.profile.role === "admin" ? v : null; };
const FREE = new Date(0).toISOString();
const batchSchema = z.object({ yas: z.array(z.enum(AGE_KEYS)).min(1, "En az bir yaş grubu seçin."), alan: z.array(z.enum(AREAS as [string])).min(1, "En az bir alan seçin."), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string]), konular: z.array(z.string().trim().min(2).max(120)).min(1, "En az bir konu yazın.").max(60), format: z.enum(["sinif", "pdf", "ikisi"]), adet: z.number().int().min(1).max(60, "Bir seferde en çok 60 etkinlik."), ciz: z.boolean(), kapak: z.boolean(), plan: z.array(z.object({ konu: z.string().trim().min(2).max(120), alan: z.enum(AREAS as [string]), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string]), yas: z.enum(AGE_KEYS), not: z.string().trim().max(400) })).min(1).max(60).optional(), butce: z.number().min(1, "Bütçeyi yazın.").max(100_000) });
export type BatchInput = z.input<typeof batchSchema>;
type BatchRow = { params: z.infer<typeof batchSchema>; total: number; done: number; failed: number; status: string; budget_usd: number; task: Task | null };
/** Birlikte işlenen en çok dört etkinlik. Çizimleri ortak dörtlülerde toplandığı için boşa ücret ödenmez. */
type Task = { ids: string[]; asama: "oku" | "duzelt" | "ciz" | "kapak" | "kontrol"; denenen: string[]; son: string[]; /** Okunan metnin özeti: yalnızca çizim eklendiyse kontrol yinelenmez */ okunan?: Record<string, string>; /** Sorun bildirilen etkinlikler ve notları */ sorunlu?: Record<string, string[]>; duzeltildi?: boolean };
export type Estimate = { metin: number; cizim: number; toplam: number; cizimSayisi: number; /** Bütçenin yaklaşık kaç etkinliğe yettiği */ yeter: number; priced: boolean; measured: boolean; model: string; cizimModeli: string | null; kur: number };
const prices = async () => {
  const [p, img, st] = await Promise.all([activeProvider(), imageProvider(), getSettings()]); if (!p) return null; const { data } = await (await db()).from("ai_usage_logs").select("cost_usd").eq("feature", "etkinlik").eq("status", "ok").eq("model", p.model).gt("cost_usd", 0).order("id", { ascending: false }).limit(20), l = (data ?? []).map((x) => Number(x.cost_usd)), i = Number(p.input_price_usd), o = Number(p.output_price_usd);
  return { p, img, kur: st.ai_limitler.kur, measured: l.length >= 3, text: l.length >= 3 ? l.reduce((a, b) => a + b, 0) / l.length : (7000 * i + 6000 * o) / 1e6, check: (4000 * i + 1500 * o) / 1e6 };
};
type Costs = NonNullable<Awaited<ReturnType<typeof prices>>>;
/** Metinlerin yarısının bir kez düzeltilip yeniden okunacağı varsayılır. Etkinlik başına tahmini üretim çağrısı: yaklaşık beş yeni çizim dörtlülere sığar, bir kısmı yeniden denenir; kapaklar da dörderli çizilir. */
const drawCalls = (c: Costs, q: { ciz: boolean; kapak: boolean; format: string }) => c.img ? (q.ciz && q.format !== "sinif" ? 1.6 : 0) + (q.kapak ? 0.3 : 0) : 0;
const finishCost = (c: Costs, q: { ciz: boolean; kapak: boolean; format: string }) => c.check * 1.5 + c.text * 0.5 + drawCalls(c, q) * ((c.img?.price ?? 0) + c.check * 0.6);
export async function estimateBatch(x: { adet: number; format: string; ciz: boolean; kapak: boolean; butce?: number }): Promise<Result<Estimate>> {
  if (!(await admin())) return err(NO); const c = await prices(); if (!c) return err("Önce yapay zekâ sağlayıcısını ayarlayın."); const n = Math.min(60, Math.max(1, Math.round(x.adet) || 1)), calls = drawCalls(c, x), one = c.text + finishCost(c, x), toplam = n * one, cizim = n * calls * (c.img?.price ?? 0);
  return { ok: true, data: { metin: toplam - cizim, cizim, toplam, cizimSayisi: Math.ceil(n * calls), yeter: x.butce ? Math.min(n, Math.floor(x.butce / c.kur / one)) : n, priced: Number(c.p.output_price_usd) > 0 && (!calls || !!c.img?.price), measured: c.measured, model: c.p.model, cizimModeli: c.img?.model ?? null, kur: c.kur } };
}
export async function startBatch(input: BatchInput): Promise<Result<{ id: string }>> {
  if (!(await admin())) return err(NO); const p = batchSchema.safeParse(input); if (!p.success) return issue(p.error); if (p.data.plan) p.data.adet = p.data.plan.length; const e = await estimateBatch(p.data); if (!e.ok) return e; if (!e.data.priced) return err("Birim fiyat girilmeden bütçe korunamaz. Yapay zekâ sayfasından fiyatları tamamlayın.");
  const { data, error } = await (await db()).from("ai_batches").insert({ params: p.data, total: p.data.adet, estimate_usd: e.data.toplam, budget_usd: p.data.butce / e.data.kur }).select("id").single(); return error ? err(actError(error)) : { ok: true, data: { id: data.id } };
}
export type BatchState = { asama?: string; done: number; failed: number; total: number; finished: boolean; spent: number; budget: number; kur: number; stage?: string; error?: string; stopped?: boolean };
const spentOf = async (id: string) => Number(must(await (await db()).rpc("ai_batch_spent", { p_batch: id })) ?? 0);
/** Tek adım yürütür: dört etkinliğin yazımı, ortak çizimleri, kapakları veya ön kontrolleri. Her ücretli adımdan önce bütçeye bakılır; sayfa kapanırsa kaldığı yerden sürer. */
export async function runBatchItem(id: string): Promise<Result<BatchState>> {
  const v = await admin(); if (!v) return err(NO); if (!uuid.safeParse(id).success) return err("Toplu üretim bulunamadı."); const s = await db(), c = await prices(); if (!c) return err("Yapay zekâ sağlayıcısı kapalı."); const now = new Date();
  const { data: got, error: e0 } = await s.from("ai_batches").update({ busy_until: new Date(now.getTime() + 5 * 60_000).toISOString() }).eq("id", id).eq("status", "suruyor").lt("busy_until", now.toISOString()).select("*").maybeSingle(); if (e0) return err(actError(e0));
  if (!got) { const b = must(await s.from("ai_batches").select("*").eq("id", id).maybeSingle()) as BatchRow | null; return !b ? err("Toplu üretim bulunamadı.") : b.status !== "suruyor" ? { ok: true, data: { done: b.done, failed: b.failed, total: b.total, finished: true, spent: await spentOf(id), budget: Number(b.budget_usd), kur: c.kur } } : err("Bu üretimin bir adımı hâlâ sürüyor. Başka sekmede açıksa orayı kullanın; değilse beş dakika sonra devam edin."); }
  const b = got as BatchRow, q = b.params, n = { done: b.done, failed: b.failed }; let task = b.task, stage = "", error: string | undefined, spent = await spentOf(id); const budget = Number(b.budget_usd);
  const end = async (stopped = false): Promise<Result<BatchState>> => { const finished = !stopped && !task && n.done + n.failed >= b.total, { error: e } = await s.from("ai_batches").update({ ...n, task, busy_until: FREE, ...(finished ? { status: "bitti" } : {}) }).eq("id", id).eq("status", "suruyor"); if (e) return err(actError(e)); return { ok: true, data: { ...n, total: b.total, finished, spent, budget, kur: c.kur, stage, error, stopped } }; };
  // Eski sürümde başlatılmış üretimlerde bütçe yoktur.
  const room = () => (budget <= 0 ? Infinity : budget - spent), pause = async (m: string) => { await s.from("ai_batches").update({ ...n, task, busy_until: FREE }).eq("id", id); return err(m); };
  const load = async (ids: string[]) => (await Promise.all(ids.map((x) => getActivity(x)))).filter((a): a is Activity => !!a && ["taslak", "kontrol-gecti", "duzeltme"].includes(a.status));
  const place = async (list: Activity[], got: { subject: string; path: string }[], want: (a: Activity) => string[]) => { const m = new Map(got.map((g) => [imageKey(g.subject), g.path])); for (const a of list) { const add = Object.fromEntries(want(a).flatMap((t) => (m.has(imageKey(t)) ? [[imageKey(t), m.get(imageKey(t))!]] : []))); if (!Object.keys(add).length) continue; a.data.images = { ...a.data.images, ...add }; const w = await saveRow(a.id, { title: a.title, yas: a.age_group, alan: a.skill_area, kategori: a.category, konu: a.topic, data: a.data, form: a.form.yas ? a.form : undefined }); if (!w.ok) error = w.error; } };
  try {
    if (!task) {
      const at = n.done + n.failed, left = b.total - at; if (left <= 0) return await end();
      // Yazılan her etkinliğin çizimi ve kontrolü için de para ayrılır; yarım etkinlik bırakılmaz.
      const k = Math.min(4, left, Math.floor(room() / (c.text + finishCost(c, q)))); if (k < 1) return await end(true);
      const combos = q.plan ?? q.konular.flatMap((konu) => q.alan.flatMap((alan) => q.yas.map((yas) => ({ konu, alan, yas, kategori: q.kategori, not: "" })))), pick = Array.from({ length: k }, (_, i) => combos[(at + i) % combos.length]), { data: old } = await s.from("activities").select("title,age_group,batch_id").order("created_at", { ascending: false }).limit(200);
      const res = await Promise.all(pick.map((x) => generateActivity({ yas: x.yas, alan: x.alan, kategori: x.kategori, konu: x.konu, format: q.format, sure: "esnek", malzeme: ["ev", "ekonomik"], ek: [], not: x.not }, { batch: id, avoid: (old ?? []).filter((o) => o.batch_id === id || o.age_group === x.yas).slice(0, 30).map((o) => o.title as string) }))), ids = res.flatMap((r) => (r.ok ? [r.data.id] : [])), bad = res.find((r) => !r.ok);
      // Hiçbiri yazılamadıysa sorun sağlayıcıdadır; konular harcanmış sayılmaz.
      if (!ids.length && k > 1) return await pause(bad && !bad.ok ? bad.error : "Etkinlik yazılamadı.");
      n.done += ids.length; n.failed += k - ids.length; if (bad && !bad.ok) error = bad.error; if (ids.length) task = { ids, asama: "oku", denenen: [], son: [] }; stage = `${ids.length} etkinlik yazıldı`;
    } else {
      const t: Task = task, list = await load(t.ids); if (!list.length) { task = null; return await end(); }
      if (t.asama === "oku") {
        // Metin çizimden önce okunur; çizim parası düzeltilmiş metne harcanır.
        const again = t.sorunlu ?? {}, todo = t.duzeltildi ? list.filter((a) => again[a.id]) : list, res = await Promise.all(todo.map(async (a) => ({ a, r: room() >= c.check ? await secondCheck(a, id) : null })));
        t.okunan = { ...t.okunan }; const next: Record<string, string[]> = {}; for (const { a, r } of res) { if (!r) continue; if (!r.ok) { error = r.error; continue; } t.okunan[a.id] = textKey(a); const notes = checkNotes(r.data); if (notes.length) next[a.id] = notes; }
        const bad = Object.keys(next).length; t.sorunlu = next; t.asama = bad && !t.duzeltildi ? "duzelt" : "ciz"; stage = bad ? `${bad} metinde düzeltilecek yer bulundu` : "Metinler ön kontrolden geçti";
      } else if (t.asama === "duzelt") {
        // Çizim için ayrılan paraya dokunulmaz; yetmezse metin uyarısıyla birlikte onaya gider.
        const cap = Math.max(0, Math.floor((room() - list.length * drawCalls(c, q) * ((c.img?.price ?? 0) + c.check * 0.6)) / (c.text + c.check))), todo = list.filter((a) => t.sorunlu?.[a.id]).slice(0, cap), res = await Promise.all(todo.map((a) => reviseActivity(a, t.sorunlu![a.id], id))), bad = res.find((r) => !r.ok); if (bad && !bad.ok) error = bad.error;
        t.sorunlu = Object.fromEntries(todo.filter((_, i) => res[i].ok).map((a) => [a.id, t.sorunlu![a.id]])); t.duzeltildi = true; t.asama = Object.keys(t.sorunlu).length ? "oku" : "ciz"; stage = `${Object.keys(t.sorunlu).length} metin düzeltildi`;
      } else if (t.asama === "ciz") {
        const miss = c.img && q.ciz ? [...new Map(list.flatMap((a) => missingImages(a.data)).map((x) => [imageKey(x), x])).values()].filter((x) => !t.son.includes(imageKey(x))) : [], first = miss.filter((x) => !t.denenen.includes(imageKey(x))), again = !first.length, todo = again ? miss : first;
        const big = new Set(list.flatMap((a) => a.data.printable_materials.filter((p) => p.type === "boyama").map((p) => imageKey(p.image)))), small = todo.filter((x) => !big.has(imageKey(x))), groups = [...Array.from({ length: Math.ceil(small.length / 4) }, (_, i) => small.slice(i * 4, i * 4 + 4)), ...todo.filter((x) => big.has(imageKey(x))).map((x) => [x])].slice(0, Math.min(3, c.img ? Math.max(0, Math.floor((room() - c.check * list.length) / (c.img.price + c.check * 0.6))) : 0));
        if (!groups.length) { t.asama = "kapak"; stage = "Çizimler tamam"; }
        else {
          const res = await Promise.all(groups.map((g) => drawSubjects(v.profile.id, g, { activity: null, batch: id, keep: again }))); let any = false; const got: { subject: string; path: string }[] = [];
          for (const [i, r] of res.entries()) { if (!r.ok) { error = r.error; continue; } any = true; got.push(...r.data.drawn); (again ? t.son : t.denenen).push(...groups[i].map(imageKey)); }
          if (got.length) await place(list, got, (a) => missingImages(a.data)); if (!any) return await pause(error ?? "Çizim hazırlanamadı."); stage = `${got.length} çizim yerleştirildi`;
        }
      } else if (t.asama === "kapak") {
        const want = (a: Activity) => (a.data.cover.subject && !a.data.images[imageKey(a.data.cover.subject)] ? [a.data.cover.subject] : []), subjects = c.img && q.kapak && room() >= c.img.price + c.check * (list.length + 1) ? list.flatMap(want) : [];
        if (subjects.length) { const r = await drawSubjects(v.profile.id, subjects, { activity: null, batch: id, style: "renkli" }); if (r.ok) await place(list, r.data.drawn, want); else error = r.error; stage = "Kapaklar çizildi"; } t.asama = "kontrol";
      } else {
        // Eksiksizse uzman sırasına girer; yayımlamak her zaman ayrı bir insan kararıdır.
        const res = await Promise.all(list.map(async (a) => { const r = (await carryCheck(a, t.okunan?.[a.id])) || room() < c.check ? null : await secondCheck(a, id); const quality = await fresh(a); if (!quality.kritik && !quality.eksik) await s.rpc("activity_submit", { p_id: a.id }); return r; })); const bad = res.find((r) => r && !r.ok); if (bad && !bad.ok) error = bad.error; stage = "Ön kontrol bitti, onayınıza hazır"; task = null;
      }
    }
    spent = await spentOf(id); return await end();
  } catch (e) { console.error("[toplu]", (e as Error).message); await s.from("ai_batches").update({ ...n, task, busy_until: FREE }).eq("id", id); return err("Adım tamamlanamadı. Devam et düğmesiyle yeniden deneyebilirsiniz."); }
}
export async function setBatchBudget(id: string, tl: number): Promise<Result> { if (!(await admin())) return err(NO); const p = z.number().min(1).max(100_000).safeParse(tl); if (!p.success || !uuid.safeParse(id).success) return err("Geçerli bir bütçe yazın."); const { error } = await (await db()).from("ai_batches").update({ budget_usd: p.data / (await getSettings()).ai_limitler.kur }).eq("id", id).eq("status", "suruyor"); return error ? err(actError(error)) : ok; }
export async function cancelBatch(id: string): Promise<Result> { if (!(await admin())) return err(NO); const { error } = await (await db()).from("ai_batches").update({ status: "iptal", task: null }).eq("id", id).eq("status", "suruyor"); return error ? err(actError(error)) : ok; }
