import { MaarifTabs } from "@/components/maarif-admin";
export default function Layout({ children }: { children: React.ReactNode }) { return <><p className="mb-1 text-sm font-extrabold text-nar">Maarif Modeli Yönetimi</p><MaarifTabs />{children}</>; }
