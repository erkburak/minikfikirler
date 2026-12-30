import { Shell } from "@/components/shell";
import { Minik } from "@/components/minik";
import { getViewer } from "@/server/auth";
import { getSettings } from "@/server/system";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { bakim } = await getSettings();
  if (bakim.acik && !(await getViewer())?.staff) return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><Minik d="uyku" hemen className="mx-auto mb-4 h-44" /><h1 className="text-3xl">Birazdan dönüyoruz</h1><p className="mt-2 text-soft">{bakim.mesaj}</p></div></main>;
  return <Shell>{children}</Shell>;
}
