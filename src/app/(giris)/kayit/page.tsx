import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-forms";
import { getViewer } from "@/server/auth";
import { googleAcik } from "@/server/google";
import { safeNext } from "@/lib/utils";
export const metadata = { title: "Hesap oluştur" };
export default async function Page({ searchParams }: { searchParams: Promise<{ sonraki?: string; hata?: string }> }) {
  const q = await searchParams, next = safeNext(q.sonraki);
  const [v, google] = await Promise.all([getViewer(), googleAcik()]); if (v) redirect(next);
  return <AuthForm mode="kayit" next={next} google={google} notice={q.hata === "google" ? "Google ile giriş tamamlanmadı. Yeniden deneyebilir ya da e-postanızla devam edebilirsiniz." : q.hata ? "Bağlantı geçersiz veya süresi dolmuş. Lütfen yeniden deneyin." : undefined} />;
}
