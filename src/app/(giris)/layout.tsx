import type { Metadata } from "next";
import { Logo } from "@/components/shell";
import { Balon, Minik, mevsimlik } from "@/components/minik";
import { ArtSvg } from "@/components/art-svg";
import { today } from "@/lib/utils";
export const metadata: Metadata = { robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-dvh lg:grid-cols-2"><div className="flex flex-col px-5 py-6 sm:px-10"><Logo /><main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</main></div><aside aria-hidden className="hidden place-items-center bg-gunes-l lg:grid"><div className="flex flex-col items-center p-12"><Balon asagi className="mb-6 max-w-sm text-center text-2xl font-extrabold">Merhaba öğretmenim! Yarını birlikte hazırlayalım mı?</Balon><Minik d={mevsimlik(+today().slice(5, 7))} hemen className="h-[min(24rem,48vh)]" /><div className="mt-2 flex gap-5">{["kitap", "kelebek", "top", "agac", "davul"].map((a) => <ArtSvg key={a} art={a} className="h-16 w-16" />)}</div></div></aside></div>;
}
