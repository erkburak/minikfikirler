import { PasswordForm, ProfileForm } from "@/components/profile";
import { PageHead } from "@/components/ui";
import { requireUser } from "@/server/auth";
import { db } from "@/server/supabase";
export const metadata = { title: "Profilim" };
export default async function Page() { const v = await requireUser(), { data: { user } } = await (await db()).auth.getUser(), yol = (user?.app_metadata?.providers ?? []) as string[]; return <div className="wrap max-w-5xl py-8"><PageHead title="Profilim" /><div className="grid items-start gap-6 lg:grid-cols-2"><ProfileForm p={v.profile} /><PasswordForm sifresiz={yol.includes("google") && !yol.includes("email")} /></div></div>; }
