import { providerWithSecrets } from "@/server/payments";
import { sendMail } from "@/server/mail";
import { service } from "@/server/supabase";
export async function POST(req: Request, { params }: { params: Promise<{ saglayici: string }> }) {
  const pr = await providerWithSecrets((await params).saglayici), s = service(); if (!pr || !s) return new Response("yapılandırılmadı", { status: 503 });
  const r = pr.p.verifyWebhook(new URLSearchParams(await req.text()), pr.s); if (!r.valid) { console.warn("[ödeme] geçersiz imza"); return new Response("geçersiz imza", { status: 400 }); }
  const { data: res, error } = await s.rpc("apply_payment", { p_provider: pr.p.id, p_ref: r.ref, p_paid: r.paid, p_amount: Math.trunc(r.amountKurus) || 0, p_reason: r.reason });
  if (error) { console.error("[ödeme]", error.message); return new Response("hata", { status: 500 }); } // sağlayıcı yeniden dener
  if (res === "odendi" || res === "basarisiz") {
    const { data: pay } = await s.from("payments").select("user_id,amount_kurus").eq("provider_ref", r.ref).single(), { data: u } = pay ? await s.from("profiles").select("email,full_name").eq("id", pay.user_id).single() : { data: null };
    if (pay && u) {
      if (res === "odendi") { const { data: sub } = await s.from("subscriptions").select("current_period_end").eq("user_id", pay.user_id).single(); await s.from("notifications").insert({ user_id: pay.user_id, title: "Premium üyeliğiniz başladı", body: "Tüm içerik ve araçlar kullanımınıza açık.", link: "/panel/uyelik" }); await sendMail(u.email, "odeme-basarili", { ad: u.full_name, tutar: pay.amount_kurus }); await sendMail(u.email, "premium-basladi", { ad: u.full_name, tarih: sub?.current_period_end }); }
      else { await s.from("notifications").insert({ user_id: pay.user_id, title: "Ödemeniz tamamlanamadı", body: "Kartınızdan ücret alınmadı. Tekrar deneyebilirsiniz.", link: "/panel/uyelik" }); await sendMail(u.email, "odeme-basarisiz", { ad: u.full_name, neden: r.reason }); }
    }
  } else if (res !== "zaten-islendi") console.error("[ödeme]", r.ref, res);
  return new Response(pr.p.ack);
}
