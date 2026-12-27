import { signOut } from "@/server/actions/auth";
import { getSettings } from "@/server/system";
export default async function Page() { const { site } = await getSettings(); return <div><h1 className="text-3xl">Hesabınız askıya alındı</h1><p className="mt-3 text-soft">Bir yanlışlık olduğunu düşünüyorsanız {site.iletisim ? <a className="font-bold text-nar" href={`mailto:${site.iletisim}`}>{site.iletisim}</a> : "destek ekibimiz"} ile iletişime geçin.</p><form action={signOut}><button className="btn btn-2 mt-6">Çıkış yap</button></form></div>; }
