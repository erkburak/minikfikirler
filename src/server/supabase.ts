import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Kullanıcının oturumuyla çalışır; bütün sorgular RLS'e tabidir. */
export const db = cache(async (): Promise<SupabaseClient> => {
  const jar = await cookies();
  return createServerClient(url, key, { cookies: {
    getAll: () => jar.getAll(),
    setAll: (list) => { try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* Server Component içinde yazılamaz; proxy yeniler */ } },
  } });
});
let pub: SupabaseClient | null = null;
/** Oturumsuz okuma: herkese açık kayıtlar için. Çerez okumadığından yanıtlar ara bellekte tutulabilir. */
export const anon = (): SupabaseClient => (pub ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
let svc: SupabaseClient | null = null;
/** RLS'i aşar. Yalnızca webhook, şifreli ayar, AI sayacı ve cron için. */
export function service(): SupabaseClient | null {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) return null;
  return (svc ??= createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }));
}
/** Hataları sessizce yutmaz. */
export function must<T>(r: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
}
export function trError(e: unknown): string {
  const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
  const h = e && typeof e === "object" && "hint" in e ? String((e as { hint: unknown }).hint ?? "") : "";
  if (m.includes("UCRETSIZ_LIMIT")) return h === "0" ? "Bu özellik Premium üyelere açık." : `Ücretsiz üyelikte en fazla ${h || "birkaç"} kayıt oluşturabilirsiniz. Eski kayıtlardan birini silebilir veya Premium'a geçebilirsiniz.`;
  if (m.includes("OYUN_BOLUMU_DEGISMEZ")) return "Akıllı tahta oyunları ile laboratuvar etkinlikleri birbirine taşınamaz.";
  if (m.includes("KENDI_YETKINIZI")) return "Kendi yönetici yetkinizi kaldıramazsınız.";
  if (/YETKISIZ|row-level|permission denied/.test(m)) return "Bu işlem için yetkiniz yok.";
  if (/duplicate key/.test(m)) return "Bu kayıt zaten var. Farklı bir ad veya adres deneyin.";
  if (/foreign key|violates RESTRICT/i.test(m)) return "Bu kayda bağlı içerikler var. Önce onları taşıyın.";
  console.error("[hata]", m);
  return "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
}
