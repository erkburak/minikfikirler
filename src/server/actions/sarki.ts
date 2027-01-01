"use server";
import { z } from "zod";
import { dizelerdenZaman, SARKI_TARZ, sarkiKredi, type SarkiTarz, type SarkiZamani, type SoylenenDize } from "@/games/sarki-zaman";
import { SARKILAR, sarkiBul } from "@/games/sarkilar";
import type { Result } from "@/lib/utils";
import { AiError } from "../ai/providers";
import { hizala, mp3Mu, SARKI_MODEL, sarkiSoylet } from "../ai/sarki";
import { elevenHesap } from "../ai/ses";
import { getViewer } from "../auth";
import { ELLE, KOVA, sesAnahtari } from "../oyun-varlik";
import { db, service } from "../supabase";
import { getSettings } from "../system";

const NO = { ok: false as const, error: "Bu işlem için yönetici yetkisi gerekir." }, err = (error: string) => ({ ok: false as const, error });
const admin = async () => { const v = await getViewer(); return v?.profile.role === "admin" && v.profile.status === "active" ? v : null; };
const adi = z.string().refine((k) => Object.hasOwn(SARKILAR, k), "Şarkı bulunamadı."), ANAHTAR_YOK = "Önce aşağıdan ElevenLabs API anahtarınızı kaydedin.";
/** Düzeltmeler için hesapta bırakılan kredi */
const PAY = 1500, MB3 = 3 * 1024 * 1024;
const hata = (e: unknown) => { const m = e instanceof AiError ? e.message : ""; if (!m) console.error("[şarkı]", (e as Error).message); return /quota|credit|limit|payment|subscription/i.test(m) ? `ElevenLabs isteği hesabınızın hakkı nedeniyle geri çevirdi. ${m}` : m ? `ElevenLabs yanıt vermedi. ${m}` : "Şarkı hazırlanamadı. Yeniden deneyin."; };
async function sakla(k: string, mp3: Buffer, zaman: SarkiZamani, provider: string): Promise<Result<{ uyum: number }>> {
  const s = await db(), path = `sarki/${k}/${crypto.randomUUID()}.mp3`, u = await s.storage.from(KOVA).upload(path, mp3, { contentType: "audio/mpeg" }); if (u.error) { console.error("[şarkı]", u.error.message); return err("Şarkı kaydedilemedi. Yeniden deneyin."); }
  const { error } = await s.from("game_assets").insert({ kind: "sarki", key: k, title: sarkiBul(k).ad, path, duration_ms: zaman.son, provider, model: provider === ELLE ? "" : SARKI_MODEL, zaman }); if (error) { console.error("[şarkı]", error.message); await s.storage.from(KOVA).remove([path]); return err("Şarkı kaydedilemedi. Yeniden deneyin."); }
  return { ok: true, data: { uyum: zaman.uyum } };
}
/** Bir şarkıyı ElevenLabs Müzik'e söyletir. Sonuç, dinlenip onaylanana kadar oyunlarda duyulmaz. */
export async function sarkiUret(x: { k: string; tarz: SarkiTarz }): Promise<Result<{ uyum: number }>> {
  const v = await admin(); if (!v) return NO; const p = z.object({ k: adi, tarz: z.enum(Object.keys(SARKI_TARZ) as [SarkiTarz]) }).safeParse(x); if (!p.success) return err(p.error.issues[0].message);
  const key = await sesAnahtari("elevenlabs"), sv = service(); if (!key) return err(ANAHTAR_YOK); if (!sv) return err("Sunucu anahtarı eksik."); const s = sarkiBul(p.data.k), kredi = sarkiKredi(s), h = await elevenHesap(key), kalan = h && h.sinir - h.kullanilan;
  if (kalan !== null && kalan < kredi + PAY) return err(`ElevenLabs hesabınızda ${Math.max(0, kalan).toLocaleString("tr-TR")} kredi kaldı. Bu şarkı yaklaşık ${kredi.toLocaleString("tr-TR")} kredi istiyor; düzeltmeler için ayrılan paya dokunmadan söyletilemiyor.`);
  const l = (await getSettings()).ai_limitler, { data: no, error } = await sv.rpc("reserve_ai_usage", { p_user: v.profile.id, p_feature: "oyun-ses", p_provider: "elevenlabs", p_model: SARKI_MODEL, p_user_daily: 1_000_000, p_user_monthly: 1_000_000, p_global_daily: l.genel_gunluk, p_global_monthly: l.genel_aylik }); if (error) return err(error.message.includes("AI_GENEL") ? "Sitenin günlük yapay zekâ sınırı doldu." : "Kullanım kaydı açılamadı.");
  const kapat = (usd: number, status: "ok" | "error", not = "") => sv.from("ai_usage_logs").update({ cost_usd: usd, status, error: not.slice(0, 300) || null, prompt_version: "sarki-1" }).eq("id", no);
  try { const r = await sarkiSoylet(key, s, p.data.tarz); await kapat(r.usd, "ok"); return await sakla(p.data.k, r.mp3, r.zaman, "elevenlabs"); } catch (e) { await kapat(0, "error", (e as Error).message); return err(hata(e)); }
}
/** Yöneticinin dinleyerek düzelttiği söz sırasını ve zamanını kaydeder. Ses dosyası değişmez; yayındaki kayıtta bir dakika içinde geçerli olur. */
export async function sarkiZamanKaydet(x: { id: string; dizeler: SoylenenDize[] }): Promise<Result> {
  if (!(await admin())) return NO; const p = z.object({ id: z.uuid(), dizeler: z.array(z.object({ dize: z.number().int().min(0).max(40), anlar: z.array(z.number().min(0).max(600_000)).min(1).max(40) })).min(1).max(40) }).safeParse(x); if (!p.success) return err("Sözlerin zamanı okunamadı.");
  const s = await db(), { data } = await s.from("game_assets").select("key,zaman").eq("id", p.data.id).eq("kind", "sarki").neq("status", "arsiv").maybeSingle(), sarki = data && sarkiBul(data.key); if (!sarki) return err("Kayıt bulunamadı.");
  const zaman = dizelerdenZaman(sarki, data.zaman as SarkiZamani, p.data.dizeler); if (!zaman) return err("Dizeler sırayla ve kaydın içinde başlamalı."); const { error } = await s.from("game_assets").update({ zaman }).eq("id", p.data.id); if (error) { console.error("[şarkı]", error.message); return err("Düzeltme kaydedilemedi. Yeniden deneyin."); } return { ok: true, data: undefined };
}
/** Başka yerde (örneğin Suno'da) hazırlanan kaydı ekler. Sözler şarkınınkiyle aynı olmalıdır; ekrandaki heceler kayda göre hizalanır. Hizalama, sözler başka olsa da bir sonuç verir; uyup uymadığına yönetici dinleyerek karar verir. */
export async function sarkiYukle(f: FormData): Promise<Result<{ uyum: number }>> {
  if (!(await admin())) return NO; const k = adi.safeParse(f.get("k")), d = f.get("dosya"); if (!k.success || !(d instanceof File)) return err("Şarkı dosyasını seçin."); if (d.size > MB3) return err("Dosya en çok 3 MB olabilir."); const b = Buffer.from(await d.arrayBuffer()); if (!mp3Mu(b)) return err("Yalnızca MP3 dosyası eklenebilir.");
  const key = await sesAnahtari("elevenlabs"); if (!key) return err(ANAHTAR_YOK);
  try { return await sakla(k.data, b, await hizala(key, sarkiBul(k.data), b), ELLE); } catch (e) { return err(hata(e)); }
}
