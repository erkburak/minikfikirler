import "server-only";
import { cache } from "react";
import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { db, service } from "./supabase";

export type Settings = {
  site: { ad: string; aciklama: string; iletisim: string; instagram: string; youtube: string; facebook: string; /** Ülke koduyla, yalnızca rakam. Boşsa destek düğmesi görünmez. */ whatsapp: string; logo?: string; favicon?: string };
  seo: { baslik: string; aciklama: string; /** Google Search Console doğrulama kodu */ google: string }; anasayfa: { baslik: string; metin: string }; bakim: { acik: boolean; mesaj: string };
  odeme: { saglayici: string; test: boolean }; ucretsiz_limitler: Record<string, number>;
  vitrin: { ornek_goster: boolean };
  ai_limitler: { kullanici_gunluk: number; kullanici_aylik: number; gorsel_gunluk: number; gorsel_aylik: number; genel_gunluk: number; genel_aylik: number; /** Tahminleri TL göstermek için; ödemeyi etkilemez. */ kur: number };
  eposta: { sunucu: string; port: number; kullanici: string; gonderen: string };
};
const DEF: Settings = {
  site: { ad: "minikfikirler.com", aciklama: "Okul öncesi öğretmenleri için dijital çalışma alanı.", iletisim: "", instagram: "", youtube: "", facebook: "", whatsapp: "905382020127" },
  seo: { baslik: "Okul Öncesi Etkinlikleri, Boyama ve Planlar", aciklama: "Okul öncesi etkinlikleri, boyama ve çalışma sayfaları, günlük plan örnekleri, pano ve akıllı tahta oyunları. 3-6 yaşa uygun, PDF indirip yazdırın.", google: "" },
  anasayfa: { baslik: "Okul öncesi etkinlikleri, planlar ve oyunlar tek yerde", metin: "Boyama ve çalışma sayfalarını PDF indirin, günlük planınızı hazırlayın, sınıf panonuzu tasarlayın ve akıllı tahtada çocuklarla oynayın." },
  bakim: { acik: false, mesaj: "" }, odeme: { saglayici: "", test: true }, ucretsiz_limitler: {},
  vitrin: { ornek_goster: true },
  ai_limitler: { kullanici_gunluk: 10, kullanici_aylik: 100, gorsel_gunluk: 20, gorsel_aylik: 200, genel_gunluk: 500, genel_aylik: 10000, kur: 52 }, eposta: { sunucu: "", port: 587, kullanici: "", gonderen: "" },
};
export const getSettings = cache(async (): Promise<Settings> => {
  // Gizli olmayan ama herkese kapalı ayarlar (ödeme, e-posta) sunucu istemcisiyle okunur.
  const { data, error } = await (service() ?? (await db())).from("system_settings").select("key,value");
  if (error) console.error("[ayarlar]", error.message);
  const out = structuredClone(DEF) as Record<string, object>;
  for (const r of data ?? []) if (r.key in out) out[r.key] = { ...out[r.key], ...(r.value as object) };
  return out as Settings;
});

const key = () => { const k = Buffer.from(process.env.APP_ENCRYPTION_KEY ?? "", "base64"); return k.length === 32 ? k : null; };
export const secretsReady = () => !!key() && !!service();
export function encrypt(text: string) {
  const k = key(); if (!k) throw new Error("APP_ENCRYPTION_KEY tanımlı değil");
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", k, iv), e = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), e]).toString("base64");
}
export function decrypt(b64: string) {
  const k = key(); if (!k) throw new Error("APP_ENCRYPTION_KEY tanımlı değil");
  const b = Buffer.from(b64, "base64"), d = createDecipheriv("aes-256-gcm", k, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
export async function getSecret(name: string): Promise<string | null> {
  const s = service(); if (!s || !key()) return null;
  const { data } = await s.from("secret_settings").select("ciphertext").eq("key", name).maybeSingle();
  return data ? decrypt(data.ciphertext) : null;
}
/** Çağıran, yönetici yetkisini önceden doğrulamalıdır. */
export async function setSecret(name: string, value: string) {
  const s = service(); if (!s) throw new Error("SUPABASE_SECRET_KEY tanımlı değil");
  const { error } = await s.from("secret_settings").upsert({ key: name, ciphertext: encrypt(value), hint: "••••" + value.slice(-4) }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}
export async function secretHints(): Promise<Record<string, string>> {
  const { data } = (await service()?.from("secret_settings").select("key,hint")) ?? { data: [] };
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.hint]));
}
export const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
export async function clientIp() { const h = await headers(); return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "127.0.0.1").trim(); }

const mem = new Map<string, { n: number; t: number }>();
/** true = devam edebilir. Gizli anahtar yoksa süreç içi sayaçla korur. */
export async function rateLimit(k: string, limit: number, seconds: number): Promise<boolean> {
  const s = service();
  if (s) { const { data, error } = await s.rpc("hit_rate_limit", { p_key: k, p_limit: limit, p_seconds: seconds }); if (!error) return data === true; console.error("[hız sınırı]", error.message); }
  const now = Date.now(), e = mem.get(k);
  if (mem.size > 5000) mem.clear();
  if (!e || e.t < now) { mem.set(k, { n: 1, t: now + seconds * 1000 }); return true; }
  return ++e.n <= limit;
}
