import type { Metadata } from "next";
import { ContentPage, contentMetadata } from "@/components/content-page";
type P = { params: Promise<{ slug: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => contentMetadata((await params).slug);
export default async function Page({ params }: P) { return <ContentPage slug={(await params).slug} studio={false} />; }
