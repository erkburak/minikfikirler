import { categoryMeta, CategoryPage } from "@/components/category-page";
import type { SP } from "@/components/explore";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
export const generateMetadata = async ({ params }: P) => categoryMeta("etkinlikler", (await params).slug);
export default async function Page({ params, searchParams }: P) { return <CategoryPage section="etkinlikler" slug={(await params).slug} sp={searchParams} />; }
