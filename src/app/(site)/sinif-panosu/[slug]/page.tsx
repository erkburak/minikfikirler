import { categoryMeta, CategoryPage } from "@/components/category-page";
import type { SP } from "@/components/explore";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
export const generateMetadata = async ({ params }: P) => categoryMeta("sinif-panosu", (await params).slug);
export default async function Page({ params, searchParams }: P) { return <CategoryPage section="sinif-panosu" slug={(await params).slug} sp={searchParams} />; }
