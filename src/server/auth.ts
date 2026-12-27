import "server-only";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { db, must } from "./supabase";

export type Profile = { id: string; email: string; full_name: string; school_name: string; default_age_group: string | null; show_info_on_pdf: boolean; logo_path: string | null; role: "teacher" | "editor" | "uzman" | "admin"; status: string; welcomed_at: string | null };
export type Subscription = { id: string; user_id: string; status: string; source: string; current_period_start: string; current_period_end: string };
export type Viewer = { profile: Profile; sub: Subscription | null; premium: boolean; staff: boolean };

export const getViewer = cache(async (): Promise<Viewer | null> => {
  const s = await db();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return null;
  const [p, sub] = await Promise.all([s.from("profiles").select("*").eq("id", user.id).maybeSingle(), s.from("subscriptions").select("*").eq("user_id", user.id).maybeSingle()]);
  const profile = must(p) as Profile | null;
  if (!profile) return null;
  const staff = profile.role !== "teacher" && profile.status === "active", sb = sub.data as Subscription | null;
  // Yalnızca arayüz içindir; asıl kontrol veritabanındaki is_premium() ile yapılır.
  return { profile, sub: sb, staff, premium: staff || (profile.status === "active" && !!sb && sb.status !== "expired" && new Date(sb.current_period_end) > new Date()) };
});
export async function requireUser(next = "/panel"): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect(`/giris?sonraki=${encodeURIComponent(next)}`);
  if (v.profile.status !== "active") redirect("/hesap-askida");
  return v;
}
export async function requireStaff() { const v = await requireUser("/yonetim"); if (!v.staff) notFound(); return v; }
export async function requireAdmin() { const v = await requireUser("/yonetim"); if (v.profile.role !== "admin") notFound(); return v; }
/** Server Action ve API uçları için: yönlendirmez, null döner. */
export async function activeViewer() { const v = await getViewer(); return v?.profile.status === "active" ? v : null; }
