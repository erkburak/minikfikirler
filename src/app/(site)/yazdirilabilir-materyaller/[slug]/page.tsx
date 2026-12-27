import { categoryMeta, CategoryPage } from "@/components/category-page";
import type { SP } from "@/components/explore";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
export const generateMetadata = async ({ params }: P) => categoryMeta("yazdirilabilir-materyaller", (await params).slug);
export default async function Page({ params, searchParams }: P) { return <CategoryPage section="yazdirilabilir-materyaller" slug={(await params).slug} sp={searchParams} />; }
