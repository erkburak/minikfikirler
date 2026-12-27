import type { Metadata } from "next";
import { requireUser } from "@/server/auth";
export const metadata: Metadata = { title: { default: "Çalışma alanım", template: "%s | minikfikirler.com" }, robots: { index: false } };
export default async function Layout({ children }: { children: React.ReactNode }) { await requireUser(); return children; }
