"use server";
import { z } from "zod";
import type { Result } from "@/lib/utils";
import { activeViewer } from "../auth";
import { providerWithSecrets } from "../payments";
import { db, service } from "../supabase";
import { clientIp, getSettings, rateLimit } from "../system";
export async function startCheckout(input: { planId: string; name: string; phone: string; address: string; accept: boolean }): Promise<Result<{ url: string }>> {
  const v = await activeViewer(); if (!v) return { ok: false, error: "Oturumunuz kapanmış. Tekrar giriş yapın." };
  const p = z.object({ planId: z.uuid(), name: z.string().trim().min(3, "Ad soyad yazın.").max(60), phone: z.string().trim().regex(/^0?5\d{9}$/, "Telefonu 05XXXXXXXXX biçiminde yazın."), address: z.string().trim().min(10, "Fatura adresini yazın.").max(300), accept: z.literal(true, "Devam etmek için koşulları kabul edin.") }).safeParse(input); if (!p.success) return { ok: false, error: p.error.issues[0].message };
  if (!(await rateLimit(`odeme:${v.profile.id}`, 8, 3600))) return { ok: false, error: "Çok fazla ödeme denemesi yapıldı. Biraz sonra tekrar deneyin." };
  const { odeme } = await getSettings(), pr = await providerWithSecrets(odeme.saglayici), s = service(); if (!pr || !s) return { ok: false, error: "Ödeme sistemi henüz açılmadı. Kısa süre sonra tekrar deneyin." };
  const { data: plan } = await (await db()).from("membership_plans").select("*").eq("id", p.data.planId).eq("is_active", true).maybeSingle(); if (!plan) return { ok: false, error: "Bu paket artık satışta değil." };
  const orderId = "MF" + crypto.randomUUID().replace(/-/g, ""), { error } = await s.from("payments").insert({ user_id: v.profile.id, membership_plan_id: plan.id, provider: pr.p.id, provider_ref: orderId, amount_kurus: plan.price_kurus });
  if (error) { console.error("[ödeme]", error.message); return { ok: false, error: "Ödeme başlatılamadı. Tekrar deneyin." }; }
  try { const r = await pr.p.createCheckout({ orderId, amountKurus: plan.price_kurus, planName: plan.name, email: v.profile.email, name: p.data.name, phone: p.data.phone, address: p.data.address, ip: await clientIp(), test: odeme.test }, pr.s); return { ok: true, data: { url: r.iframeUrl } }; }
  catch (e) { console.error("[ödeme]", (e as Error).message); await s.from("payments").update({ status: "failed", failure_reason: "Ödeme sayfası açılamadı" }).eq("provider_ref", orderId); return { ok: false, error: "Ödeme sayfası açılamadı. Kartınızdan ücret alınmadı." }; }
}
