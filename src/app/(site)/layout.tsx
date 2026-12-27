import { Shell } from "@/components/shell";
import { ArtSvg } from "@/components/ui";
import { getViewer } from "@/server/auth";
import { getSettings } from "@/server/system";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { bakim } = await getSettings();
  if (bakim.acik && !(await getViewer())?.staff) return <main className="grid min-h-dvh place-items-center p-6 text-center"><div><ArtSvg art="bulut" className="mx-auto h-28 w-28" /><h1 className="text-3xl">Birazdan dönüyoruz</h1><p className="mt-2 text-soft">{bakim.mesaj}</p></div></main>;
  return <Shell>{children}</Shell>;
}
