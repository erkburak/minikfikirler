import { sendMail } from "@/server/mail";
import { service } from "@/server/supabase";
import { safeEqual } from "@/server/system";
/** Günlük: süresi dolanları kapatır, 3 gün kalanlara haber verir, sonuçlanmayan ödemeleri kapatır, bir yıldan eski öğretmen hareketlerini siler. */
export async function GET(req: Request) {
  const k = process.env.CRON_SECRET; if (!k || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${k}`)) return new Response("yetkisiz", { status: 401 });
  const s = service(); if (!s) return new Response("yapılandırılmadı", { status: 503 }); const now = new Date(), out = { bitti: 0, bitiyor: 0 };
  const mail = async (id: string, t: string, title: string, tarih: string) => { const { data: u } = await s.from("profiles").select("email,full_name").eq("id", id).single(); await s.from("notifications").insert({ user_id: id, title, link: "/panel/uyelik" }); if (u) await sendMail(u.email, t, { ad: u.full_name, tarih }); };
  const { data: exp, error } = await s.from("subscriptions").update({ status: "expired" }).neq("status", "expired").lt("current_period_end", now.toISOString()).select("user_id,current_period_end"); if (error) return new Response(error.message, { status: 500 });
  for (const x of exp ?? []) { await mail(x.user_id, "uyelik-bitti", "Premium üyeliğiniz sona erdi", x.current_period_end); out.bitti++; }
  const { data: soon } = await s.from("subscriptions").update({ expiry_notice_sent_at: now.toISOString() }).eq("status", "active").is("expiry_notice_sent_at", null).gt("current_period_end", now.toISOString()).lt("current_period_end", new Date(+now + 3 * 864e5).toISOString()).select("user_id,current_period_end");
  for (const x of soon ?? []) { await mail(x.user_id, "uyelik-bitiyor", "Premium üyeliğiniz yakında sona eriyor", x.current_period_end); out.bitiyor++; }
  await s.from("payments").update({ status: "failed", failure_reason: "Süre doldu" }).eq("status", "pending").lt("created_at", new Date(+now - 2 * 864e5).toISOString());
  const { error: temizlik } = await s.rpc("clean_usage"); if (temizlik) console.error("[hareket temizliği]", temizlik.message);
  return Response.json(out);
}
