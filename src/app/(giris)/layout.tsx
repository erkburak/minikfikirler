import type { Metadata } from "next";
import { Logo } from "@/components/shell";
import { ArtSvg } from "@/components/ui";
export const metadata: Metadata = { robots: { index: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-dvh lg:grid-cols-2"><div className="flex flex-col px-5 py-6 sm:px-10"><Logo /><main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</main></div><aside aria-hidden className="hidden place-items-center bg-gunes-l lg:grid"><div className="grid grid-cols-3 gap-6 p-12">{["gunes", "kitap", "kelebek", "top", "agac", "roket", "elma", "davul", "ev"].map((a) => <ArtSvg key={a} art={a} className="h-28 w-28" />)}</div></aside></div>;
}
