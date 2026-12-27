import { permanentRedirect } from "next/navigation";
import { AGES } from "@/lib/utils";
/** Eski adres: oyunlar Akıllı Tahta Merkezi'ne taşındı. */
export default async function Page({ searchParams }: { searchParams: Promise<{ yas?: string }> }) { const { yas } = await searchParams; permanentRedirect(`/akilli-tahta${yas && yas in AGES ? `?yas=${yas}` : ""}`); }
