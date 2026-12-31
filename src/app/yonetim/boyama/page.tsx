import { BoyamaOnay } from "@/components/boyama-client";
import { PageHead } from "@/components/ui";
import { BOYAMA_TURU, boyamaBul } from "@/content/boyama";
import { contentHref } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { boyamaSirala } from "@/server/boyama";
import type { Content } from "@/server/contents";
import { db, must } from "@/server/supabase";

/** Boyama sayfaları resimleriyle incelenir ve yayına alınır; kendiliğinden yayımlanmaz. */
export default async function Page() {
  await requireAdmin(); const l = boyamaSirala((must(await (await db()).from("contents").select("*").eq("material_type", BOYAMA_TURU).order("title").limit(1000)) as Content[]).filter((c) => boyamaBul(c))), bek = l.filter((c) => c.status !== "yayinda").length;
  return <><PageHead title="Boyama sayfaları" desc={l.length ? (bek ? `${bek} sayfa onayınızı bekliyor, ${l.length - bek} sayfa yayında. Siz onaylamadan sitede görünmezler.` : `${l.length} sayfanın hepsi yayında.`) : "Henüz boyama sayfası eklenmemiş."} />
    {l.length > 0 && <BoyamaOnay liste={l.map((c) => { const k = boyamaBul(c)!; return { id: c.id, ad: c.title, ozet: c.summary, kod: k.kod, yas: c.age_groups[0], tur: k.tur, yayinda: c.status === "yayinda", premium: c.is_premium, href: contentHref(c) }; })} />}</>;
}
