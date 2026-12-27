import { notFound, permanentRedirect } from "next/navigation";
import { catHref } from "@/components/explore";
import { getCategories } from "@/server/contents";
/** Eski /materyaller adresleri kategorinin yeni yerine gider. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params, c = (await getCategories()).find((x) => x.slug === slug); if (!c) notFound(); permanentRedirect(catHref(c)); }
