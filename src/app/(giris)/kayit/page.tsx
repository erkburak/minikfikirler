import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-forms";
import { getViewer } from "@/server/auth";
import { safeNext } from "@/lib/utils";
export const metadata = { title: "Hesap oluştur" };
export default async function Page({ searchParams }: { searchParams: Promise<{ sonraki?: string; hata?: string }> }) {
  const q = await searchParams, next = safeNext(q.sonraki);
  if (("kayit" as string) !== "yenile" && (await getViewer())) redirect(next);
  return <AuthForm mode="kayit" next={next} notice={q.hata ? "Bağlantı geçersiz veya süresi dolmuş. Lütfen yeniden deneyin." : undefined} />;
}
