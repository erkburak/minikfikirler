"use server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { analyze, diffRows, ITEM_KINDS, KINDS, parseFile, toCsv, type Kind, type Report } from "@/lib/maarif";
import { getGame } from "../games";
import type { Result } from "@/lib/utils";
import { activeViewer, getViewer } from "../auth";
import { listContents } from "../contents";
import { activeVersion, findTargets, getComponents, getDump, getOutcomes, getVersions, resolvePlanRef, versionLabel } from "../maarif";
import { parseCurriculumPdf } from "../curriculum-pdf";
import { db, trError } from "../supabase";

const NO = { ok: false as const, error: "Bu işlem için yetkiniz yok." }, ok = { ok: true as const, data: undefined }, uuid = z.uuid();
const err = (error: string) => ({ ok: false as const, error }), issue = (e: z.ZodError) => err(e.issues[0].message);
// İlk kapı burası; aynı kural RLS ve veritabanı fonksiyonlarında tekrar denetlenir.
const staff = async (roles: string[]) => { const v = await getViewer(); return v?.staff && roles.includes(v.profile.role) ? v : null; };
const admin = () => staff(["admin"]), anyStaff = () => staff(["admin", "editor", "uzman"]);
const MSG: [RegExp, string][] = [
  [/DOGRULANMIS_CIKTI_YOK/, "Sürümü etkinleştirmeden önce en az bir öğrenme çıktısını doğrulayın."], [/SURUM_SILINEMEZ/, "Yayımlanmış sürümün kayıtları silinmez. Kaydı pasife alabilirsiniz."], [/SURUM_ARSIV/, "Arşivdeki sürüm değiştirilemez."],
  [/SURUM_AKTIF_DEGIL/, "Yalnızca etkin program sürümündeki eşleştirmeler onaylanabilir."], [/KAYIT_DOGRULANMAMIS/, "Bu eşleştirmede doğrulanmamış müfredat kaydı var. Önce Veri doğrulama bölümünden doğrulayın."], [/INCELEMEDE_DEGIL/, "Onaylamadan önce eşleştirme incelemeye gönderilmeli."],
  [/NOT_GEREKLI/, "Revizyon istemek için ne değişmesi gerektiğini yazın."], [/ZATEN_VAR/, "Bu içeriğin yeni sürümde zaten bir eşleştirmesi var."], [/SURUM_UYUSMUYOR/, "Seçilen kayıtlar aynı program sürümüne ait değil veya pasife alınmış. Sayfayı yenileyin."],
  [/AKTARIM_KAPALI/, "Bu aktarım daha önce uygulanmış veya iptal edilmiş."], [/HEDEF_YOK/, "Kayıt bulunamadı."], [/foreign key|violates/i, "Bu kayda bağlı eşleştirme veya alt kayıt var. Silmek yerine pasife alın."],
];
const tr = (e: { message: string }) => { const s = e.message.match(/SATIR \d+: .*/); if (s) return s[0].replace("SATIR", "Satır"); return /duplicate/.test(e.message) ? "Aynı kod bu sürümde zaten var." : MSG.find(([r]) => r.test(e.message))?.[1] ?? trError(e); };
const rpc = async (name: string, args: object): Promise<Result<number>> => { const { data, error } = await (await db()).rpc(name, args); return error ? err(tr(error)) : { ok: true, data: Number(data) || 0 }; };

const date = z.union([z.iso.date("Geçerli bir tarih seçin."), z.literal("").transform(() => null)]), https = z.string().trim().max(500).regex(/^https:\/\//, "Adres https:// ile başlamalı.");
const verSchema = z.object({ name: z.string().trim().min(3, "Program adını yazın.").max(200), version: z.string().trim().min(1, "Sürümü yazın.").max(40), source_url: https, document_url: z.union([z.literal(""), https]), document_name: z.string().trim().min(3, "Belge adını yazın.").max(300), publication_date: date, accessed_at: z.iso.date("Erişim tarihini seçin."), notes: z.string().trim().max(2000) });
export type VersionInput = { name: string; version: string; source_url: string; document_url: string; document_name: string; publication_date: string; accessed_at: string; notes: string };
export async function saveVersion(id: string | null, input: VersionInput): Promise<Result<{ id: string }>> {
  if (!(await admin())) return NO; const p = verSchema.safeParse(input); if (!p.success) return issue(p.error); const t = (await db()).from("curriculum_versions");
  const { data, error } = id ? await t.update(p.data).eq("id", id).select("id").single() : await t.insert(p.data).select("id").single(); return error ? err(tr(error)) : { ok: true, data };
}
export async function setVersionStatus(id: string, status: "aktif" | "arsiv"): Promise<Result<number>> { if (!(await admin())) return NO; return rpc("curriculum_set_version_status", { p_version: id, p_status: status }); }
export async function deleteVersion(id: string): Promise<Result> { if (!(await admin())) return NO; const s = await db(), { data, error } = await s.from("curriculum_versions").delete().eq("id", id).select("id"); return error ? err(tr(error)) : data.length ? ok : err("Kayıt bulunamadı."); }
/** Kaynak belge tarayıcıdan doğrudan özel depoya gider; sunucu isteği sınırına takılmaz. */
export async function documentUpload(id: string): Promise<Result<{ url: string; path: string }>> {
  if (!(await admin())) return NO; if (!uuid.safeParse(id).success) return err("Kayıt bulunamadı.");
  const path = `${id}/${crypto.randomUUID()}.pdf`, { data, error } = await (await db()).storage.from("mufredat").createSignedUploadUrl(path); return error ? err(tr(error)) : { ok: true, data: { url: data.signedUrl, path } };
}
export async function documentUploaded(id: string, path: string): Promise<Result<{ same: boolean | null }>> {
  if (!(await admin())) return NO; if (!uuid.safeParse(id).success || !path.startsWith(id + "/")) return err("Geçersiz dosya."); const s = await db(), { data, error } = await s.storage.from("mufredat").download(path); if (error || !data) return err("Dosya yüklenemedi. Tekrar deneyin.");
  const b = new Uint8Array(await data.arrayBuffer()); if (new TextDecoder().decode(b.subarray(0, 5)) !== "%PDF-") return err("Yalnızca PDF yükleyebilirsiniz.");
  const sha = createHash("sha256").update(b).digest("hex"), v = (await getVersions()).find((x) => x.id === id); if (!v) return err("Sürüm bulunamadı."); const same = v.document_sha256 ? v.document_sha256 === sha : null;
  if (same === false) return err("Bu dosya, verilerin aktarıldığı belgeyle aynı değil. Farklı bir belge için yeni program sürümü ekleyin.");
  const r = await s.from("curriculum_versions").update({ document_path: path, document_sha256: sha }).eq("id", id); return r.error ? err(tr(r.error)) : { ok: true, data: { same } };
}
export async function openDocument(id: string): Promise<Result<string>> { if (!(await anyStaff())) return NO; const v = (await getVersions()).find((x) => x.id === id); if (!v?.document_path) return err("Belge yüklenmemiş."); const { data, error } = await (await db()).storage.from("mufredat").createSignedUrl(v.document_path, 120); return error ? err(tr(error)) : { ok: true, data: data.signedUrl }; }

const page = z.union([z.literal("").transform(() => null), z.null(), z.coerce.number().int().min(1, "Sayfa numarası geçersiz.").max(5000)]);
const recSchema = z.object({ version: uuid, tur: z.enum(Object.keys(KINDS) as [Kind]), kod: z.string().trim().max(40), ad: z.string().trim().min(1, "Resmî ifadeyi yazın.").max(1000), ust: z.string().trim().max(40), yas: z.string().trim().max(8), alan: z.string().trim().max(60), kategori: z.string().trim().max(100), aciklama: z.string().trim().max(4000), sayfa: page });
export type RecordInput = z.input<typeof recSchema>;
/** Tek kayıt ekleme de toplu aktarımla aynı denetimden geçer. */
export async function saveCurriculumRecord(id: string | null, input: RecordInput): Promise<Result> {
  if (!(await admin())) return NO; const p = recSchema.safeParse(input); if (!p.success) return issue(p.error); const { version, ...r } = p.data, s = await db();
  const v = (await getVersions()).find((x) => x.id === version); if (!v) return err("Sürüm bulunamadı."); if (v.status === "arsiv") return err("Arşivdeki sürüm değiştirilemez.");
  const dump = await getDump(version), cur = id ? dump.find((x) => x.id === id && x.tur === r.tur && x.yas === r.yas) : null; if (id && !cur) return err("Kayıt bulunamadı.");
  const { report, rows } = analyze([r], dump.filter((x) => x !== cur)); if (report.hatalar.length) return err(report.hatalar[0].neden); if (!report.yeni) return err("Aynı kod bu sürümde zaten var.");
  const x = rows[0], base = { description: x.aciklama, source_page: x.sayfa };
  if (!cur) { const { data, error } = await s.from("curriculum_imports").insert({ curriculum_version_id: version, file_name: "Elle eklenen kayıt", rows, report }).select("id").single(); if (error) return err(tr(error)); const a = await rpc("curriculum_apply_import", { p_import: data.id }); return a.ok ? ok : a; }
  const up = dump.find((y) => y.kod === x.ust && y.tur === (x.tur === "ogrenme-ciktisi" ? "alan-becerisi" : x.tur) && !y.yas);
  let q;
  if (x.tur === "yas-grubu") q = s.from("curriculum_age_groups").update({ name: x.ad }).eq("id", id!);
  else if (x.tur === "alan-becerisi") q = s.from("curriculum_domains").update({ ...base, code: x.kod, name: x.ad, area: x.alan }).eq("id", id!);
  else if (x.tur === "surec-bileseni") q = s.from("curriculum_process_components").update({ ...base, code: x.kod, title: x.ad }).eq("id", id!);
  else if (x.tur === "ogrenme-ciktisi" && x.yas) { q = s.from("curriculum_outcome_ages").update({ title: x.ad, source_page: x.sayfa }).eq("id", id!); }
  else if (x.tur === "ogrenme-ciktisi") q = s.from("curriculum_learning_outcomes").update({ ...base, code: x.kod, title: x.ad, domain_id: up!.id }).eq("id", id!);
  else q = s.from("curriculum_items").update({ ...base, code: x.kod, name: x.ad, category: x.kategori, parent_id: up?.id ?? null }).eq("id", id!);
  const { error } = await q; return error ? err(tr(error)) : ok;
}
const TABLE: Record<string, string> = { "yas-grubu": "curriculum_age_groups", "alan-becerisi": "curriculum_domains", "ogrenme-ciktisi": "curriculum_learning_outcomes", "surec-bileseni": "curriculum_process_components" };
export async function deleteCurriculumRecord(tur: string, id: string): Promise<Result> { if (!(await admin()) || !Object.hasOwn(KINDS, tur)) return NO; const { data, error } = await (await db()).from(TABLE[tur] ?? "curriculum_items").delete().eq("id", id).select("id"); return error ? err(tr(error)) : data.length ? ok : err("Kayıt bulunamadı."); }
export async function verifyRecords(list: { tur: string; id: string; yas?: string }[], status: "dogrulandi" | "bekliyor" | "pasif"): Promise<Result<number>> {
  if (!(await admin())) return NO; const p = z.array(z.object({ tur: z.enum(Object.keys(KINDS) as [Kind]), id: uuid, yas: z.string().optional() })).min(1).max(5000).safeParse(list); if (!p.success) return err("Doğrulanacak kayıt yok.");
  const groups = new Map<string, string[]>(); let n = 0;
  for (const x of p.data) { if (x.tur === "yas-grubu") continue; const k = (ITEM_KINDS as readonly string[]).includes(x.tur) ? "oge" : x.tur === "ogrenme-ciktisi" && x.yas ? "cikti-yas" : x.tur; groups.set(k, [...(groups.get(k) ?? []), x.id]); }
  for (const [k, ids] of groups) { const r = await rpc("curriculum_verify", { p_kind: k, p_ids: ids, p_status: status }); if (!r.ok) return r; n += r.data; }
  return { ok: true, data: n };
}

/** Resmî PDF'i kaynağından yeniden okur ve sitedeki kayıtlarla harfi harfine karşılaştırır. Hiçbir kaydı değiştirmez. */
async function officialDiff(version: string) {
  const v = uuid.safeParse(version).success ? (await getVersions()).find((x) => x.id === version) : null; if (!v) return err("Sürüm bulunamadı."); let bytes: Uint8Array;
  try {
    if (v.document_path) { const f = await (await db()).storage.from("mufredat").download(v.document_path); if (!f.data) return err("Belge açılamadı."); bytes = new Uint8Array(await f.data.arrayBuffer()); }
    else { const u = new URL(v.document_url); if (u.protocol !== "https:" || u.hostname !== "tymm.meb.gov.tr") return err("Karşılaştırma yalnızca tymm.meb.gov.tr adresindeki belgeyle veya yüklenmiş PDF ile yapılır."); const r = await fetch(u, { signal: AbortSignal.timeout(60_000), redirect: "error", cache: "no-store" }); if (!r.ok) return err(`MEB sitesi belgeyi vermedi (${r.status}). Biraz sonra yeniden deneyin.`); bytes = new Uint8Array(await r.arrayBuffer()); }
  } catch { return err("Resmî belge indirilemedi. PDF'i Program sürümleri bölümünden yükleyip yeniden deneyin."); }
  let p; try { p = await parseCurriculumPdf(bytes); } catch (e) { console.error("[mufredat karsilastir]", (e as Error).message); return err("PDF okunamadı."); } if (p.satirlar.length < 100) return err("Belgedeki tablolar tanınmadı; kayıtları sayfa sayfa doğrulayın.");
  const dump = (await getDump(v.id)).filter((r) => r.durum !== "pasif"); return { ok: true as const, data: { v, dump, okunan: p.satirlar.length, farklar: diffRows(p.satirlar, dump), uyarilar: p.uyarilar } };
}
export type PdfCompare = { okunan: number; kayit: number; farklar: string[]; farkSayisi: number; uyarilar: string[]; ornek: { ad: string; ust: string; sayfa: number | null }[] };
export async function compareWithOfficial(version: string): Promise<Result<PdfCompare>> {
  if (!(await admin())) return NO; const r = await officialDiff(version); if (!r.ok) return r; const { dump, farklar, okunan, uyarilar } = r.data, pool = dump.filter((x) => x.sayfa && x.ad.length > 20 && x.tur !== "yas-grubu"), ornek = Array.from({ length: Math.min(6, pool.length) }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]).map((x) => ({ ad: x.ad, ust: [KINDS[x.tur], x.tur === "surec-bileseni" ? `${x.ust} ${x.kod})` : x.kod, x.yas].filter(Boolean).join(", "), sayfa: x.sayfa }));
  return { ok: true, data: { okunan, kayit: dump.length, farklar: farklar.slice(0, 100), farkSayisi: farklar.length, uyarilar, ornek } };
}
/** Karşılaştırma sunucuda yeniden yapılır; tek fark bile varsa toplu doğrulama reddedilir. */
export async function approveOfficial(version: string): Promise<Result<number>> {
  if (!(await admin())) return NO; const r = await officialDiff(version); if (!r.ok) return r; if (r.data.farklar.length) return err(`Belgeyle ${r.data.farklar.length} fark var. Önce farkları giderin.`);
  const list = r.data.dump.filter((x) => x.durum === "bekliyor" && x.tur !== "yas-grubu").map((x) => ({ tur: x.tur, id: x.id, yas: x.yas })); let n = 0; if (list.length) { const k = await verifyRecords(list, "dogrulandi"); if (!k.ok) return k; n = k.data; }
  if (r.data.v.status !== "aktif") { const a = await setVersionStatus(version, "aktif"); if (!a.ok) return a; } return { ok: true, data: n };
}

/** Dosyayı denetler ve ön izleme olarak saklar. Müfredat tablolarına dokunmaz. */
export async function previewImport(input: { version: string; name: string; text: string }): Promise<Result<{ id: string; report: Report }>> {
  if (!(await admin())) return NO; const p = z.object({ version: uuid, name: z.string().max(200), text: z.string().min(2, "Dosya boş.").max(3_800_000, "Dosya en fazla 3,8 MB olabilir.") }).safeParse(input); if (!p.success) return issue(p.error);
  const v = (await getVersions()).find((x) => x.id === p.data.version); if (!v) return err("Sürüm bulunamadı."); if (v.status === "arsiv") return err("Arşivdeki sürüme veri aktarılamaz. Yeni bir sürüm ekleyin.");
  let raw; try { raw = parseFile(p.data.text); } catch (e) { return err((e as Error).message); } if (!raw.length) return err("Dosyada satır yok."); if (raw.length > 10000) return err("Bir seferde en fazla 10.000 satır aktarılabilir.");
  const { rows, report } = analyze(raw, await getDump(v.id)), { data, error } = await (await db()).from("curriculum_imports").insert({ curriculum_version_id: v.id, file_name: p.data.name, rows, report }).select("id").single(); return error ? err(tr(error)) : { ok: true, data: { id: data.id, report } };
}
/** Yüklü resmî PDF'i okur. Sonuç CSV ile aynı ön izlemeye düşer; okunamayan satırlar tahmin edilmez, uyarı olarak listelenir. */
export async function previewPdf(version: string): Promise<Result<{ id: string; report: Report; uyarilar: string[] }>> {
  if (!(await admin())) return NO; const v = uuid.safeParse(version).success ? (await getVersions()).find((x) => x.id === version) : null; if (!v) return err("Sürüm bulunamadı."); if (v.status === "arsiv") return err("Arşivdeki sürüme veri aktarılamaz. Yeni bir sürüm ekleyin."); if (!v.document_path) return err("Bu sürüme henüz PDF yüklenmemiş. Program sürümleri bölümünden yükleyin.");
  const s = await db(), f = await s.storage.from("mufredat").download(v.document_path); if (f.error || !f.data) return err("Belge açılamadı. Yeniden yüklemeyi deneyin.");
  let p; try { p = await parseCurriculumPdf(new Uint8Array(await f.data.arrayBuffer())); } catch (e) { console.error("[mufredat pdf]", (e as Error).message); return err("PDF okunamadı. Dosya bozuk veya taranmış olabilir; CSV veya JSON ile aktarabilirsiniz."); }
  if (!p.satirlar.length) return err(p.uyarilar[0] ?? "PDF'te tanınan tablo bulunamadı.");
  const { rows, report } = analyze(p.satirlar as unknown as Record<string, unknown>[], await getDump(v.id)), { data, error } = await s.from("curriculum_imports").insert({ curriculum_version_id: v.id, file_name: `${v.document_name.slice(0, 160)} (PDF)`, rows, report }).select("id").single(); return error ? err(tr(error)) : { ok: true, data: { id: data.id, report, uyarilar: p.uyarilar } };
}
export async function applyImport(id: string): Promise<Result<number>> { if (!(await admin())) return NO; return rpc("curriculum_apply_import", { p_import: id }); }
export async function cancelImport(id: string): Promise<Result<number>> { if (!(await admin())) return NO; return rpc("curriculum_cancel_import", { p_import: id }); }
export async function exportCsv(version: string): Promise<Result<string>> { if (!(await anyStaff())) return NO; return { ok: true, data: toCsv(await getDump(version)) }; }

export type MappingInput = { kind: "icerik" | "tema" | "oyun"; ref: string; version: string; outcomes: string[]; components: string[]; items: string[]; note: string; submit: boolean };
export async function saveMapping(input: MappingInput): Promise<Result> {
  if (!(await anyStaff())) return NO; const ids = z.array(uuid).max(300, "Çok fazla öğe seçildi."), p = z.object({ kind: z.enum(["icerik", "tema", "oyun"]), ref: z.string().min(1).max(100), version: uuid, outcomes: ids, components: ids, items: ids, note: z.string().trim().max(1000), submit: z.boolean() }).safeParse(input); if (!p.success) return issue(p.error); const d = p.data;
  if (d.kind === "oyun" ? !(await getGame(d.ref)) : !uuid.safeParse(d.ref).success) return err("Kayıt bulunamadı."); if (d.submit && !d.outcomes.length && !d.components.length && !d.items.length) return err("İncelemeye göndermeden önce en az bir öğe seçin.");
  const { error } = await (await db()).rpc("curriculum_save_mapping", { p_kind: d.kind, p_ref: d.ref, p_version: d.version, p_outcomes: d.outcomes, p_components: d.components, p_items: d.items, p_note: d.note, p_submit: d.submit }); return error ? err(tr(error)) : ok;
}
export async function reviewMapping(set: string, decision: "onaylandi" | "revizyon", note: string): Promise<Result<number>> { if (!(await staff(["admin", "uzman"]))) return NO; return rpc("curriculum_review", { p_set: set, p_decision: decision, p_note: String(note).slice(0, 1000) }); }
/** Okunup seçilen eşleştirmeleri tek tek onaylar; her biri aynı veritabanı kuralından geçer ve inceleyenin adıyla kaydedilir. */
export async function reviewMany(sets: string[]): Promise<Result<string>> {
  if (!(await staff(["admin", "uzman"]))) return NO; const p = z.array(uuid).min(1, "Önce eşleştirme seçin.").max(60, "Bir seferde en çok 60 eşleştirme onaylanır.").safeParse(sets); if (!p.success) return issue(p.error); let n = 0, first = "";
  for (const id of new Set(p.data)) { const r = await rpc("curriculum_review", { p_set: id, p_decision: "onaylandi", p_note: "" }); if (r.ok) n++; else first ||= r.error; }
  return n ? { ok: true, data: `${n} eşleştirme onaylandı.${first ? ` Kalanlar onaylanamadı: ${first}` : ""}` } : err(first);
}
export async function carryMappings(sets: string[]): Promise<Result<string>> {
  if (!(await anyStaff())) return NO; const a = await activeVersion(); if (!a) return err("Etkin program sürümü yok."); let n = 0, miss = 0, first = "";
  for (const id of sets.slice(0, 200)) { const r = await rpc("curriculum_carry", { p_set: id, p_version: a.id }); if (r.ok) { n++; miss += r.data; } else first ||= r.error; }
  return n ? { ok: true, data: `${n} eşleştirme yeniden inceleme için taşındı.${miss ? ` ${miss} öğenin yeni sürümde karşılığı yok.` : ""}` } : err(first || "Taşınacak eşleştirme yok.");
}

// ───── Öğretmen: plan hazırlarken ─────
export async function planOutcomes(yas: string) {
  if (!(await activeViewer())) return NO; const v = await activeVersion(); if (!v) return { ok: true as const, data: null };
  try { const { domains, outcomes } = await getOutcomes(v.id, /^\d\d-\d\d$/.test(yas) ? yas : undefined), comps = (await getComponents(v.id, outcomes.map((o) => o.id))).filter((c) => !yas || c.age === yas); return { ok: true as const, data: { version: v.id, label: versionLabel(v), domains, outcomes: outcomes.map((o) => ({ id: o.id, code: o.code, title: o.title, domain: o.domain_id })), components: comps.map((c) => ({ id: c.id, code: c.code, title: c.title, outcome: c.learning_outcome_id, age: c.age })) } }; } catch (e) { return err(trError(e)); }
}
export type PlanOutcomes = NonNullable<Extract<Awaited<ReturnType<typeof planOutcomes>>, { ok: true }>["data"]>;
/** Plandaki seçimin resmî metni ve o çıktılar için ONAYLI içerikler. */
export async function planMaarif(ref: { surum: string; ciktilar: string[]; bilesenler: string[] }, yas: string) {
  if (!(await activeViewer())) return NO; const ids = z.array(uuid).max(40), p = z.object({ surum: uuid, ciktilar: ids, bilesenler: z.array(uuid).max(300) }).safeParse(ref); if (!p.success) return err("Geçersiz seçim.");
  try { const r = await resolvePlanRef(p.data, yas), a = await activeVersion(), t = a?.id === p.data.surum && p.data.ciktilar.length ? (await findTargets(p.data.ciktilar, null, [])).contents.slice(0, 150) : [], items = t.length ? (await listContents({ ids: t, limit: 12, yas: yas || undefined })).items : [];
    return { ok: true as const, data: { label: r ? versionLabel(r.version) : "", old: !!r && r.version.status !== "aktif", list: r?.list ?? [], suggestions: items.map((c) => ({ id: c.id, slug: c.slug, title: c.title, summary: c.summary, is_premium: c.is_premium })) } }; } catch (e) { return err(trError(e)); }
}
export type PlanMaarif = Extract<Awaited<ReturnType<typeof planMaarif>>, { ok: true }>["data"];
