import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, Compass, FolderOpen, Gamepad2, Home, Palette, Search } from "lucide-react";
import { getViewer } from "@/server/auth";
import { getSettings } from "@/server/system";
import { db } from "@/server/supabase";
import { boyamaVar } from "@/server/boyama";
import { atolyeSetleri, coverUrl } from "@/server/contents";
import { listGames } from "@/server/games";
import { masallar } from "@/server/masal";
import { ING_KAT, ING_YOL } from "@/content/ingilizce";
import { waHref } from "@/lib/utils";
import { IzSayfa } from "./iz-sayfa";
import { NavLinks, Notices, ProfileMenu, WhatsApp, type Notice } from "./nav";

const CLASS = ["/oyunlar", ING_YOL, "/masallar", "/kavram-ve-dikkat", "/sinif-panosu", "/yazdirilabilir-materyaller"];
export async function Logo({ href = "/" }: { href?: string }) {
  const { site } = await getSettings();
  return (
    <Link href={href} className="flex shrink-0 items-center" aria-label={site.ad}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={site.logo ? coverUrl(site.logo) : "/logo.png"} {...(site.logo ? {} : { width: 614, height: 144 })} alt="" className="h-9 w-auto max-w-40 object-contain sm:h-11 sm:max-w-48" />
    </Link>
  );
}
export async function Shell({ children }: { children: ReactNode }) {
  const [v, st, setler, masal, boyama, ing] = await Promise.all([getViewer(), getSettings(), atolyeSetleri(), masallar(), boyamaVar(), listGames({ kategori: ING_KAT })]);
  let unread = 0, notices: Notice[] = [];
  if (v) { const s = await db(), [a, b] = await Promise.all([s.from("notifications").select("id", { count: "exact" }).is("read_at", null).limit(1), s.from("notifications").select("id,title,body,link,read_at,created_at").order("created_at", { ascending: false }).limit(20)]); unread = a.count ?? 0; notices = b.data ?? []; }
  const wa = waHref(st.site.whatsapp);
  const items = [["/etkinlikler", "Keşfet"], ...(boyama ? [["/boyama", "Boyama"]] : []), [v ? "/panel/planla" : "/planla", "Planla"], [v ? "/panel/tasarla" : "/tasarla", "Tasarla"], [v ? "/panel/evraklar" : "/ogretmen-evraklari", "Evraklar"], ["/akilli-tahta", "Sınıfta Kullan", undefined, CLASS], ["/temalar", "Temalar"]] as [string, string, undefined?, string[]?][];
  const soc = [["Instagram", st.site.instagram], ["YouTube", st.site.youtube], ["Facebook", st.site.facebook]].filter(([, u]) => /^https:\/\//.test(u));
  return (
    <>
      <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3">İçeriğe geç</a>
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex h-16 items-center gap-3">
          <Logo href={v ? "/panel" : "/"} />
          {/* Giriş düğmeleri yer kapladığı için dar ekranda ziyaretçiye arama kutusu ve Temalar bağlantısı gösterilmez; ikisine Keşfet ve sayfa altından ulaşılır. */}
          <nav aria-label="Ana menü" className={`ml-3 hidden items-center lg:flex ${v ? "" : "lg:max-xl:[&>a:last-child]:hidden"}`}><NavLinks items={items} /></nav>
          <form action="/etkinlikler" role="search" className={`ml-auto hidden w-full max-w-64 md:block ${v ? "" : "lg:max-xl:hidden"}`}><label className="relative block"><span className="sr-only">Etkinlik ara</span><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-soft" /><input name="q" type="search" placeholder="Etkinlik ara" maxLength={80} className="input !min-h-10 !py-1.5 pl-10" /></label></form>
          <div className={`ml-auto flex items-center gap-1 md:ml-0 ${v ? "" : "lg:max-xl:ml-auto"}`}>
            <Link href="/etkinlikler#ara" className="btn btn-3 md:hidden" aria-label="Ara"><Search size={22} /></Link>
            {v ? (<><Notices items={notices} unread={unread} /><ProfileMenu name={v.profile.full_name || "Öğretmenim"} premium={v.premium} staff={v.staff} destek={wa} /></>)
              : (<><Link href="/giris" className="btn btn-3">Giriş yap</Link><Link href="/kayit" className="btn btn-1 !hidden sm:!inline-flex">Ücretsiz başla</Link></>)}
          </div>
        </div>
      </header>
      <main id="icerik" className="min-h-[70dvh] flex-1">{children}</main>
      <footer className="mt-16 border-t border-line bg-card pb-24 lg:pb-0">
        <div className="wrap grid gap-8 py-10 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div><p className="font-extrabold">{st.site.ad}</p><p className="mt-2 text-soft">{st.site.aciklama}</p></div>
          {[["Merkezler", [["Okul öncesi etkinlikleri", "/etkinlikler"], ...(boyama ? [["Boyama sayfaları", "/boyama"]] : []), ...(setler.length ? [["Minik Atölye: sanat kalıpları", "/minik-atolye"]] : []), ...(masal.length ? [["Okul öncesi masallar", "/masallar"]] : []), ["Uzman onaylı etkinlikler", "/okul-oncesi-etkinlikleri"], ["Eğitim planları", "/planlar"], ["Akıllı Tahta Merkezi", "/akilli-tahta"], ...(ing.length ? [["Okul öncesi İngilizce oyunlar", ING_YOL]] : []), ["Kavram ve Dikkat Laboratuvarı", "/kavram-ve-dikkat"], ["Sınıf Panosu", "/sinif-panosu"], ["Yazdırılabilir Materyaller", "/yazdirilabilir-materyaller"], ["Temalar", "/temalar"], ["Öğretmen evrakları", "/ogretmen-evraklari"]]], ["Çok arananlar", [["3-4 yaş etkinlikleri", "/etkinlikler/3-4-yas"], ["4-5 yaş etkinlikleri", "/etkinlikler/4-5-yas"], ["5-6 yaş etkinlikleri", "/etkinlikler/5-6-yas"], ["Boyama sayfaları", boyama ? "/boyama" : "/etkinlikler/boyama"], ["Çizgi çalışması", "/etkinlikler/cizgi-calismalari"], ["Günlük plan örnekleri", "/planlar/gunluk-egitim-plani"], ["Sanat etkinlikleri", "/etkinlikler/sanat-ve-el-isi"], ["Kavram kartları", "/yazdirilabilir-materyaller/kavram-kartlari"], ["Belirli gün ve haftalar", "/etkinlikler/ozel-gunler"]]], ["Hakkında", [["Üyelik ve fiyat", "/fiyatlandirma"], ["Maarif Modeli yaklaşımımız", "/maarif-modeli-yaklasimi"], ["Lisans koşulları", "/lisans"], ["Kullanım koşulları", "/kullanim-kosullari"], ["Gizlilik", "/gizlilik"]]]].map(([t, ls]) => (
            <nav key={t as string} aria-label={t as string}><p className="font-extrabold">{t as string}</p><ul className="mt-2 space-y-1.5">{(ls as string[][]).map(([n, h]) => <li key={h}><Link href={h} className="text-soft hover:text-nar">{n}</Link></li>)}</ul></nav>))}
          <div className="text-soft"><p>Bağımsız bir eğitim materyali hizmetidir. Millî Eğitim Bakanlığı ile bağlantısı veya Bakanlık onayı yoktur.</p>{wa && <p className="mt-2"><a href={wa} target="_blank" rel="noopener noreferrer" className="font-bold text-ink hover:text-nar">WhatsApp destek</a></p>}{st.site.iletisim && <p className="mt-2"><a href={`mailto:${st.site.iletisim}`} className="hover:text-nar">{st.site.iletisim}</a></p>}{soc.length > 0 && <p className="mt-2 flex gap-3">{soc.map(([n, u]) => <a key={n} href={u} rel="noopener noreferrer" target="_blank" className="hover:text-nar">{n}</a>)}</p>}</div>
        </div>
      </footer>
      <nav aria-label="Alt menü" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <NavLinks mobile items={[[v ? "/panel" : "/", "Ana sayfa", <Home key="i" size={22} />], ["/etkinlikler", "Keşfet", <Compass key="i" size={22} />], [v ? "/panel/planla" : "/planla", "Planla", <CalendarDays key="i" size={22} />], [v ? "/panel/tasarla" : "/tasarla", "Tasarla", <Palette key="i" size={22} />], [v ? "/panel/evraklar" : "/ogretmen-evraklari", "Evraklar", <FolderOpen key="i" size={22} />], ["/akilli-tahta", "Sınıfta", <Gamepad2 key="i" size={22} />, CLASS]]} />
      </nav>
      {wa && <WhatsApp href={wa} />}
      {!v?.staff && <IzSayfa uye={!!v} />}
    </>
  );
}
