import { CatalogList, type AdminSP } from "@/components/catalog-pages";
export default function Page({ searchParams }: { searchParams: AdminSP }) { return <CatalogList mod="laboratuvar" searchParams={searchParams} />; }
