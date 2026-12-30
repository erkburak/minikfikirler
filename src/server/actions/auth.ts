"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "../supabase";
import { clientIp, rateLimit } from "../system";
import { welcome } from "../welcome";
import { safeNext, siteUrl, type Result } from "@/lib/utils";

const email = z.email("Geçerli bir e-posta yazın.").max(200), pass = z.string().min(8, "Şifre en az 8 karakter olmalı.").max(72, "Şifre en fazla 72 karakter olabilir.");
const fail = (error: string) => ({ ok: false as const, error });
const LIMIT = "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar deneyin.";
const msg = (code?: string) => ({ invalid_credentials: "E-posta veya şifre hatalı.", email_not_confirmed: "Önce e-postanıza gönderilen bağlantıyla hesabınızı doğrulayın.", weak_password: "Daha güçlü bir şifre seçin.", over_email_send_rate_limit: "Kısa sürede çok fazla e-posta istendi. Biraz sonra tekrar deneyin.", same_password: "Yeni şifre eskisinden farklı olmalı.", reauthentication_needed: "Güvenliğiniz için çıkış yapıp yeniden giriş yapın, sonra şifrenizi belirleyin." })[code ?? ""] ?? "İşlem tamamlanamadı. Lütfen tekrar deneyin.";

export async function signIn(input: { email: string; password: string; next?: string }): Promise<Result> {
  const p = z.object({ email, password: z.string().min(1).max(200) }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  if (!(await rateLimit(`giris:${await clientIp()}`, 20, 600)) || !(await rateLimit(`giris:${p.data.email.toLowerCase()}`, 10, 600))) return fail(LIMIT);
  const { data, error } = await (await db()).auth.signInWithPassword(p.data);
  if (error) return fail(msg(error.code));
  await welcome(data.user.id);
  redirect(safeNext(input.next));
}
export async function signUp(input: { fullName: string; email: string; password: string; terms: boolean }): Promise<Result<{ confirm: boolean }>> {
  const p = z.object({ fullName: z.string().trim().min(2, "Adınızı yazın.").max(120), email, password: pass, terms: z.literal(true, "Devam etmek için koşulları kabul edin.") }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0].message);
  if (!(await rateLimit(`kayit:${await clientIp()}`, 6, 3600))) return fail(LIMIT);
  const { data, error } = await (await db()).auth.signUp({ email: p.data.email, password: p.data.password, options: { data: { full_name: p.data.fullName }, emailRedirectTo: `${siteUrl()}/auth/callback` } });
  // Hesabın var olup olmadığını açığa çıkarmamak için aynı yanıt verilir.
  if (error && error.code !== "user_already_exists") return fail(msg(error.code));
  if (!data.session) return { ok: true, data: { confirm: true } };
  await welcome(data.user!.id);
  redirect("/panel");
}
/** Google'ın giriş sayfasının adresini verir. Dönüş, isteğin geldiği alan adına yapılır; doğrulama çerezi yalnızca orada okunabilir. */
export async function googleGiris(input: { next?: string }): Promise<Result<{ url: string }>> {
  if (!(await rateLimit(`google:${await clientIp()}`, 30, 600))) return fail(LIMIT);
  let kok = siteUrl(); try { kok = new URL((await headers()).get("origin") ?? kok).origin; } catch { /* tanıtım adresi kullanılır */ }
  const { data, error } = await (await db()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${kok}/auth/callback?kaynak=google&next=${encodeURIComponent(safeNext(input.next))}`, queryParams: { prompt: "select_account" }, skipBrowserRedirect: true } });
  if (error || !data.url) { console.error("[google]", error?.message); return fail("Google girişi şu an açılamadı. E-postanızla giriş yapabilirsiniz."); }
  return { ok: true, data: { url: data.url } };
}
/** Yalnızca bu cihazdan çıkar: akıllı tahtada çıkış yapan öğretmenin telefonundaki oturumu açık kalır. */
export async function signOut() { await (await db()).auth.signOut({ scope: "local" }); redirect("/"); }
export async function requestReset(input: { email: string }): Promise<Result> {
  const p = email.safeParse(input.email); if (!p.success) return fail(p.error.issues[0].message);
  if (!(await rateLimit(`sifre:${await clientIp()}`, 5, 3600))) return fail(LIMIT);
  const { error } = await (await db()).auth.resetPasswordForEmail(p.data, { redirectTo: `${siteUrl()}/auth/callback?next=/sifre-yenile` });
  if (error) { console.error("[şifre sıfırlama]", error.message); if (error.code === "over_email_send_rate_limit") return fail(msg(error.code)); }
  return { ok: true, data: undefined };
}
export async function updatePassword(input: { password: string; current?: string }): Promise<Result> {
  const p = pass.safeParse(input.password); if (!p.success) return fail(p.error.issues[0].message);
  const s = await db(), { data: { user } } = await s.auth.getUser();
  if (!user) return fail("Bağlantının süresi dolmuş. Yeni bir sıfırlama bağlantısı isteyin.");
  if (input.current !== undefined) {
    if (!(await rateLimit(`sifre-degis:${user.id}`, 6, 900))) return fail(LIMIT);
    const c = await s.auth.signInWithPassword({ email: user.email!, password: input.current });
    if (c.error) return fail("Mevcut şifreniz hatalı.");
  }
  const { error } = await s.auth.updateUser({ password: p.data });
  return error ? fail(msg(error.code)) : { ok: true, data: undefined };
}
