/** Yönetimdeki "Öğretmen hareketleri" ekranının sözleri ve kuralları. */
export const HAREKET: Record<string, string> = {
  kayit: "Üye oldu", icerik: "Sayfasını açtı", oyun: "Oyunu başlattı", "oyun-bitti": "Oyunu sonuna kadar oynattı", masal: "Masalı açtı", "masal-bitti": "Masalı sonuna kadar izletti", boyama: "Tahtada birlikte boyadı", pdf: "PDF'ini aldı",
  plan: "Plan hazırladı", tasarim: "Tasarım yaptı", evrak: "Evrak hazırladı", hikaye: "Hikâye yazdı", "oyun-yap": "Kendi oyununu hazırladı", "etkinlik-yap": "Etkinlik hazırladı", uyelik: "Premium sayfasına baktı", whatsapp: "Premium için WhatsApp'a geçti",
};
export const TUR_ADI: Record<string, string> = { oyun: "Oyun", masal: "Masal", boyama: "Boyama", pdf: "PDF", icerik: "Sayfa" };
export type Ogretmen = { id: string; ad: string; kayit: string; ziyaret: number; sayfa: number; icerik: number; oyun: number; masal: number; pdf: number; yapma: number; ilgi: boolean | null; son: string | null };
export type Hareket = { user_id: string; at: string; kind: string; title: string; ad?: string };
export type Rapor = { toplam: number; yeni: number; gelen: number; yapan: number; sayilar: Record<string, number>; ogretmenler: Ogretmen[]; akis: Hareket[]; cok: { kind: string; title: string; n: number; kisi: number }[]; ziyaretci: Record<string, number> };
/** Kullanan: oynattı, yazdırdı ya da bir şey hazırladı. Gezen: girdi, baktı, çıktı. Uğramayan: bu sürede hiç girmedi. */
export type Durum = "kullanan" | "gezen" | "ugramayan";
export const DURUM: Record<Durum, [ad: string, ton: "yaprak" | "gunes" | "gray"]> = { kullanan: ["Kullanıyor", "yaprak"], gezen: ["Baktı, ayrıldı", "gunes"], ugramayan: ["Uğramadı", "gray"] };
export const durumu = (o: Pick<Ogretmen, "oyun" | "masal" | "pdf" | "yapma" | "son">, bas: Date): Durum => (o.oyun + o.masal + o.pdf + o.yapma > 0 ? "kullanan" : o.son && new Date(o.son) >= bas ? "gezen" : "ugramayan");
/** "az önce", "12 dk önce", "3 saat önce", "dün", "5 gün önce"; bir aydan eskisi için null */
export function once(t: string, simdi = new Date()): string | null {
  const dk = Math.floor((+simdi - +new Date(t)) / 60000); if (dk < 2) return "az önce"; if (dk < 60) return `${dk} dk önce`; const sa = Math.floor(dk / 60); if (sa < 24) return `${sa} saat önce`; const g = Math.floor(sa / 24); return g === 1 ? "dün" : g <= 30 ? `${g} gün önce` : null;
}
const YOL: [RegExp, string][] = [[/^\/$|^\/panel$/, "Ana sayfa"], [/^\/panel\/planla|^\/planla/, "Planla"], [/^\/panel\/tasarla|^\/tasarla/, "Tasarla"], [/^\/panel\/evraklar|^\/ogretmen-evraklari/, "Evraklar"], [/^\/panel\/uyelik|^\/fiyatlandirma/, "Üyelik"], [/^\/panel\/etkinlik-studyosu/, "Etkinlik Stüdyosu"], [/^\/panel/, "Paneli"], [/^\/oyunlar\/|^\/akilli-tahta/, "Akıllı tahta oyunları"], [/^\/okul-oncesi-ingilizce/, "İngilizce oyunlar"], [/^\/masallar/, "Masallar"], [/^\/boyama/, "Boyama"], [/^\/temalar/, "Temalar"], [/^\/kavram-ve-dikkat/, "Laboratuvar"], [/^\/icerik|^\/etkinlikler|^\/okul-oncesi-etkinlikleri|^\/minik-atolye|^\/planlar/, "Etkinlikler"], [/^\/sinif-panosu|^\/yazdirilabilir/, "Yazdırılabilir materyaller"]];
/** Ziyaretin bittiği bölümün adı */
export const bolum = (yol: string) => YOL.find(([r]) => r.test(yol))?.[1] ?? (yol ? "Diğer sayfalar" : "");
