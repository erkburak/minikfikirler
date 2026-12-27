import { categoryMeta, CategoryPage } from "@/components/category-page";
import type { SP } from "@/components/explore";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
export const generateMetadata = async ({ params }: P) => categoryMeta("planlar", (await params).slug);
export default async function Page({ params, searchParams }: P) { return <CategoryPage section="planlar" slug={(await params).slug} sp={searchParams} />; }
