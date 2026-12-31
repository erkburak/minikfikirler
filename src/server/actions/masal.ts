"use server";
import { z } from "zod";
import { FON_HARF, MASAL_TURU, MUZIK_HARF, type Masal } from "@/content/masal";
import type { ContentBody } from "@/content/types";
import type { Result } from "@/lib/utils";
import { AiError } from "../ai/providers";
import { duzelt, elevenHesap, fonUret, MASAL_TARZ, masalOku, mp3, SESLENDIRME, type MasalTarz, type Ses } from "../ai/ses";
import { getViewer } from "../auth";
import { eksikSayfalar, elevenAnahtari, fonOzeti, masalAyari, masalKullanimi, MASAL_KOVA, sayfaMetni, sayfaOzeti, tumMasallar } from "../masal";
import { db, service, trError } from "../supabase";
import { getSettings } from "../system";

const NO = { ok: false as const, error: "Bu işlem için yönetici yetkisi gerekir." }, err = (error: string) => ({ ok: false as const, error }), ok = { ok: true as const, data: undefined }, ANAHTAR = "Önce ElevenLabs API anahtarını kaydedin. Anahtar girilmeden hiçbir ses üretilmez.";
const admin = async () => { const v = await getViewer(); return v?.profile.role === "admin" && v.profile.status === "active" ? v : null; };
const hata = (e: unknown) => { const m = e instanceof AiError ? e.message : ""; if (!m) { console.error("[masal sesi]", (e as Error).message); return "İşlem tamamlanamadı."; } return /quota|billing|credit|insufficient|payment/i.test(m) ? `ElevenLabs isteği bakiye ya da plan nedeniyle geri çevirdi. ${m}` : /401|unauthorized|invalid.*key/i.test(m) ? `ElevenLabs anahtarı kabul etmedi. Anahtarı ve izinlerini kontrol edin. ${m}` : `ElevenLabs yanıt vermedi. ${m}`; };
/** Her istek kullanım kaydına düşer; sitenin genel yapay zekâ sınırı burada da geçerlidir. */
async function kayit(uid: string, model: string) {
  const s = service(); if (!s) throw new AiError("Sunucu anahtarı yok"); const l = (await getSettings()).ai_limitler, { data, error } = await s.rpc("reserve_ai_usage", { p_user: uid, p_feature: "masal-ses", p_provider: "elevenlabs", p_model: model, p_user_daily: 1_000_000, p_user_monthly: 1_000_000, p_global_daily: l.genel_gunluk, p_global_monthly: l.genel_aylik });
  if (error) throw new AiError(error.message.includes("AI_GENEL") ? "Sitenin günlük yapay zekâ sınırı doldu." : "Kullanım kaydı açılamadı."); return (usd: number, not = "") => s.from("ai_usage_logs").update({ cost_usd: usd, status: not ? "error" : "ok", error: not.slice(0, 300) || null, prompt_version: "masal-ses-1" }).eq("id", data);
}

// ───── Metin ─────
const metin = (n: number) => z.string().trim().max(n), satirlar = z.array(metin(300)).max(8).transform((l) => l.filter(Boolean));
const duzenSema = z.object({ sayfalar: z.array(z.object({ metin: metin(1600).min(5, "Sayfa metni boş olamaz."), soru: metin(300) })).min(2).max(24), once: satirlar, sonra: satirlar, sozcukler: z.array(z.object({ s: metin(40).min(2), a: metin(200).min(3, "Sözcüğün anlamını yazın.") })).max(6), fonTarif: metin(440).min(10, "Arka plan sesinin tarifini yazın.") });
export type MasalDuzeni = z.input<typeof duzenSema>;
/** Masalın metnini kaydeder; resimler değişmez. Metni değişen sayfanın eski sesi kullanılmaz olur. */
export async function masalKaydet(id: string, x: MasalDuzeni): Promise<Result> {
  if (!(await admin())) return NO; const p = duzenSema.safeParse(x); if (!p.success || !z.uuid().safeParse(id).success) return err(p.success ? "Geçersiz kayıt." : p.error.issues[0].message); const d = p.data;
  const tek = d.sayfalar.findIndex((s) => (s.metin.match(/\*/g)?.length ?? 0) % 2); if (tek >= 0) return err(`${tek + 1}. sayfada birlikte söylenen sözün başında ve sonunda birer yıldız (*) olmalı.`);
  const s = await db(), { data } = await s.from("content_details").select("body").eq("content_id", id).maybeSingle(), b = data?.body as ContentBody | undefined, m = b?.masal; if (!m) return err("Masal bulunamadı."); if (m.sayfalar.length !== d.sayfalar.length) return err("Sayfa sayısı değişmiş. Sayfayı yenileyip yeniden deneyin.");
  const yeni: Masal = { ...m, fonTarif: d.fonTarif, once: d.once, sonra: d.sonra, sozcukler: d.sozcukler.map((q) => ({ ...q, kok: m.sozcukler.find((e) => e.s === q.s)?.kok ?? q.s.toLocaleLowerCase("tr").replace(/m[ae]k$/, "") })), sayfalar: m.sayfalar.map((e, i) => { const { soru, ...r } = { ...e, metin: d.sayfalar[i].metin.replace(/\r/g, ""), soru: d.sayfalar[i].soru }; return soru ? { ...r, soru } : r; }) };
  const { error } = await s.from("content_details").update({ body: { ...b, masal: yeni } }).eq("content_id", id); return error ? err(trError(error)) : ok;
}

// ───── Ses ayarı ─────
const ayarSema = z.object({ model: z.enum(SESLENDIRME.elevenlabs.modeller.map((m) => m.id) as [string]), ses: z.string().regex(/^[A-Za-z0-9_-]{2,60}$/, "Masalı okuyacak sesi seçin."), tarz: z.enum(Object.keys(MASAL_TARZ) as [MasalTarz]), sinir: z.number().int().min(1000, "Sınır en az 1.000 harf olmalı.").max(5_000_000) });
export async function masalAyariKaydet(x: z.input<typeof ayarSema>): Promise<Result> { if (!(await admin())) return NO; const p = ayarSema.safeParse(x); if (!p.success) return err(p.error.issues[0].message); const { error } = await (await db()).from("system_settings").upsert({ key: "masal_ses", value: p.data, is_public: false }, { onConflict: "key" }); return error ? err(trError(error)) : ok; }
export type MasalSesBilgisi = { sesler: Ses[]; hesap: Awaited<ReturnType<typeof elevenHesap>> };
/** Hesaptaki sesler ve kalan harf. Harf harcamaz. */
export async function masalSesBilgisi(): Promise<Result<MasalSesBilgisi>> { if (!(await admin())) return NO; const key = await elevenAnahtari(); if (!key) return err(ANAHTAR); try { const [sesler, hesap] = await Promise.all([SESLENDIRME.elevenlabs.sesler(key), elevenHesap(key)]); return { ok: true, data: { sesler, hesap } }; } catch (e) { return err(hata(e)); } }
const DENEME = ["Bir varmış, bir yokmuş.", "Ormanın birinde yumuşacık bir ayıcık yaşarmış."];
/** Seçilen sesle iki cümle okutur (yaklaşık 70 harf). */
export async function masalSesDene(x: { model: string; ses: string; tarz: MasalTarz }): Promise<Result<string>> {
  const v = await admin(); if (!v) return NO; const p = ayarSema.omit({ sinir: true }).safeParse(x); if (!p.success) return err(p.error.issues[0].message); const key = await elevenAnahtari(); if (!key) return err(ANAHTAR);
  try { const kapat = await kayit(v.profile.id, p.data.model); try { const r = await masalOku({ key, ...p.data, cumle: DENEME }); await kapat(r.usd); return { ok: true, data: `data:audio/mpeg;base64,${mp3(r.pcm).bytes.toString("base64")}` }; } catch (e) { await kapat(0, (e as Error).message); throw e; } } catch (e) { return err(hata(e)); }
}

// ───── Üretim ─────
export type MasalAdim = { /** Bu adımda hazırlanan sayfa; kalmadıysa null */ sayfa: number | null; kalan: number; harf: number; dur?: string };
const uretSema = z.object({ id: z.uuid(), atla: z.array(z.number().int().min(0).max(60)).max(60), /** Yalnızca bu sayfa, sesi olsa da yeniden */ yalniz: z.number().int().min(0).max(60).optional() });
async function sakla(k: { id: string; kind: "anlatim" | "fon"; page: number; anahtar: string; pcm: Int16Array; isaret: number[]; harf: number; usd: number; model: string; ses: string }): Promise<string | null> {
  const s = await db(), m = mp3(k.pcm), path = `${k.id}/${k.kind}/${crypto.randomUUID()}.mp3`, u = await s.storage.from(MASAL_KOVA).upload(path, m.bytes, { contentType: "audio/mpeg" }); if (u.error) return trError(u.error);
  const { error } = await s.from("tale_audio").insert({ content_id: k.id, kind: k.kind, page: k.page, text_key: k.anahtar, path, duration_ms: m.ms, marks: k.isaret, chars: k.harf, cost_usd: k.usd, provider: "elevenlabs", model: k.model, voice: k.ses }); if (!error) return null; await s.storage.from(MASAL_KOVA).remove([path]); return trError(error);
}
/** Masalın sıradaki bir sayfasını okutur. Yalnızca yöneticinin onayıyla başlayan döngüden çağrılır; 30 günlük harf sınırını aşmaz. */
export async function masalSeslendir(x: z.input<typeof uretSema>): Promise<Result<MasalAdim>> {
  const v = await admin(); if (!v) return NO; const p = uretSema.safeParse(x); if (!p.success) return err("Geçersiz istek."); const key = await elevenAnahtari(); if (!key) return err(ANAHTAR);
  const [[t], ayar, kul] = await Promise.all([tumMasallar(p.data.id), masalAyari(), masalKullanimi()]); if (!t) return err("Masal bulunamadı."); if (!ayar.ses) return err("Önce masalı okuyacak sesi seçip ayarı kaydedin.");
  const sira = p.data.yalniz !== undefined ? (t.m.sayfalar[p.data.yalniz] ? [p.data.yalniz] : []) : eksikSayfalar(t).filter((i) => !p.data.atla.includes(i)); if (!sira.length) return { ok: true, data: { sayfa: null, kalan: 0, harf: 0 } };
  const i = sira[0], cumle = sayfaMetni(t.m.sayfalar[i].metin), harf = cumle.join(" ").length; if (kul.harf + harf > ayar.sinir) return { ok: true, data: { sayfa: null, kalan: sira.length, harf: 0, dur: `30 günlük ${ayar.sinir.toLocaleString("tr-TR")} harf sınırınıza gelindi. İsterseniz ayarlardan yükseltin.` } };
  const komsu = (n: number) => (t.m.sayfalar[n] ? sayfaMetni(t.m.sayfalar[n].metin).join(" ") : undefined);
  try {
    const kapat = await kayit(v.profile.id, ayar.model);
    try { const r = await masalOku({ key, model: ayar.model, ses: ayar.ses, tarz: ayar.tarz, cumle, onceki: komsu(i - 1), sonraki: komsu(i + 1) }), h = await sakla({ id: t.c.id, kind: "anlatim", page: i, anahtar: sayfaOzeti(t.m.sayfalar[i].metin), pcm: r.pcm, isaret: r.isaret, harf, usd: r.usd, model: ayar.model, ses: ayar.ses }); await kapat(r.usd, h ?? ""); if (h) return err(h); } catch (e) { await kapat(0, (e as Error).message); throw e; }
  } catch (e) { return err(hata(e)); }
  return { ok: true, data: { sayfa: i, kalan: sira.length - 1, harf } };
}
/** Masalın kısık arka plan sesini üretir. */
export async function masalFonu(id: string, tur: "ortam" | "muzik"): Promise<Result> {
  const v = await admin(); if (!v) return NO; if (!z.uuid().safeParse(id).success || !["ortam", "muzik"].includes(tur)) return err("Geçersiz istek."); const key = await elevenAnahtari(); if (!key) return err(ANAHTAR); const [[t], ayar, kul] = await Promise.all([tumMasallar(id), masalAyari(), masalKullanimi()]), harf = tur === "ortam" ? FON_HARF : MUZIK_HARF; if (!t) return err("Masal bulunamadı."); if (kul.harf + harf > ayar.sinir) return err(`30 günlük ${ayar.sinir.toLocaleString("tr-TR")} harf sınırınıza gelindi. İsterseniz ayarlardan yükseltin.`);
  try { const kapat = await kayit(v.profile.id, tur === "ortam" ? "sound-generation" : "music"); try { const r = await fonUret(key, tur, t.m.fonTarif), h = await sakla({ id, kind: "fon", page: 0, anahtar: fonOzeti(t.m), pcm: r.pcm, isaret: [], harf, usd: r.usd, model: tur, ses: "" }); await kapat(r.usd, h ?? ""); return h ? err(h) : ok; } catch (e) { await kapat(0, (e as Error).message); throw e; } } catch (e) { return err(hata(e)); }
}
/** Yöneticinin kendi sesiyle ya da başka bir araçla hazırladığı kayıt (24 kHz ham ses, en çok 3 dakika). */
export async function masalSesiYukle(x: { id: string; kind: "anlatim" | "fon"; page: number; pcm: string }): Promise<Result> {
  if (!(await admin())) return NO; const p = z.object({ id: z.uuid(), kind: z.enum(["anlatim", "fon"]), page: z.number().int().min(0).max(60), pcm: z.string().max(4_200_000, "Kayıt en çok 65 saniye olabilir.").regex(/^[A-Za-z0-9+/]+={0,2}$/) }).safeParse(x); if (!p.success) return err(p.error.issues[0].message);
  const [t] = await tumMasallar(p.data.id), sayfa = t?.m.sayfalar[p.data.page]; if (!t || (p.data.kind === "anlatim" && !sayfa)) return err("Sayfa bulunamadı."); const b = Buffer.from(p.data.pcm, "base64"), ham = new Int16Array(b.length >> 1); for (let i = 0; i < ham.length; i++) ham[i] = b.readInt16LE(i * 2); const pcm = p.data.kind === "anlatim" ? duzelt(ham) : ham; if (pcm.length < 12_000) return err("Kayıtta ses duyulmuyor.");
  const cumle = sayfa && p.data.kind === "anlatim" ? sayfaMetni(sayfa.metin) : [], say = cumle.reduce((n, c) => n + c.length + 6, 0) || 1; let top = 0; const isaret = cumle.map((c) => { const y = Math.round((top / say) * (pcm.length / 24)); top += c.length + 6; return y; });
  const h = await sakla({ id: t.c.id, kind: p.data.kind, page: p.data.kind === "fon" ? 0 : p.data.page, anahtar: p.data.kind === "fon" ? fonOzeti(t.m) : sayfaOzeti(sayfa!.metin), pcm, isaret, harf: 0, usd: 0, model: "", ses: "elle" }); return h ? err(h) : ok;
}
export async function masalSesiYayinla(id: string): Promise<Result<number>> { if (!(await admin())) return NO; if (!z.uuid().safeParse(id).success) return err("Geçersiz kayıt."); const { data, error } = await (await db()).rpc("tale_audio_publish", { p_content: id }); return error ? err(trError(error)) : { ok: true, data: Number(data) }; }
/** Kaydı kullanımdan kaldırır; o sayfayı yeniden cihazın sesi okur. Dosya silinmez. */
export async function masalSesiKaldir(sesId: string): Promise<Result> { if (!(await admin())) return NO; if (!z.uuid().safeParse(sesId).success) return err("Geçersiz kayıt."); const { error } = await (await db()).from("tale_audio").update({ status: "arsiv" }).eq("id", sesId); return error ? err(trError(error)) : ok; }
/** Masalları yayına alır ya da kaldırır; hiçbir masal kendiliğinden yayımlanmaz. Yayına alınan masalın bekleyen kayıtları da onunla birlikte yayına girer. */
export async function masalYayini(ids: string[], ac: boolean): Promise<Result<{ n: number; ses: number }>> {
  if (!(await admin())) return NO; const p = z.object({ ids: z.array(z.uuid()).min(1).max(100), ac: z.boolean() }).safeParse({ ids, ac }); if (!p.success) return err("Geçersiz istek.");
  const s = await db(); let ses = 0; if (ac) for (const id of p.data.ids) { const { data, error } = await s.rpc("tale_audio_publish", { p_content: id }); if (error) return err(trError(error)); ses += Number(data); }
  const { data, error } = await s.from("contents").update({ status: ac ? "yayinda" : "yayina-hazir" }).in("id", p.data.ids).eq("material_type", MASAL_TURU).neq("status", ac ? "yayinda" : "yayina-hazir").select("id"); return error ? err(trError(error)) : { ok: true, data: { n: data.length, ses } };
}
