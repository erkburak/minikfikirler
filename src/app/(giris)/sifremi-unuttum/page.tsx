import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-forms";
import { getViewer } from "@/server/auth";
import { safeNext } from "@/lib/utils";
export const metadata = { title: "Şifremi unuttum" };
export default async function Page({ searchParams }: { searchParams: Promise<{ sonraki?: string; hata?: string }> }) {
  const q = await searchParams, next = safeNext(q.sonraki);
  if (("unuttum" as string) !== "yenile" && (await getViewer())) redirect(next);
  return <AuthForm mode="unuttum" next={next} notice={q.hata ? "Bağlantı geçersiz veya süresi dolmuş. Lütfen yeniden deneyin." : undefined} />;
}
