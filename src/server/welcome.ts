import "server-only";
import { service } from "./supabase";
import { sendMail } from "./mail";

/** Hoş geldin e-postası bir kez gönderilir. */
export async function welcome(userId: string) {
  const s = service(); if (!s) return;
  const { data } = await s.from("profiles").update({ welcomed_at: new Date().toISOString() }).eq("id", userId).is("welcomed_at", null).select("email,full_name");
  if (!data?.[0]) return;
  await s.from("notifications").insert({ user_id: userId, title: "Hoş geldiniz!", body: "İlk planınızı hazırlayarak başlayabilirsiniz.", link: "/panel/planla" });
  await sendMail(data[0].email, "hosgeldin", { ad: data[0].full_name });
}
