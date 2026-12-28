import type { Alan, Bilgi, Evrak, EvrakVeri } from "./tipler.ts";
import { BOS_BILGI, KUNYE } from "./tipler.ts";
import { REHBERLIK } from "./rehberlik.ts";
import { DERS_AYLARI, YILLAR, egitimYili, kapaliGun, okulHaftalari, yilinAyi } from "../../lib/egitim-yili.ts";
import { AYLAR, ayBilgisi, diniBilinen, gunler } from "../../scene/takvim.ts";
import { addDays, mondayOf } from "../../lib/utils.ts";

/** Etkin müfredattan okunan metinler. Veritabanında yoksa ilgili satırlar boş gelir; sistem kendisi bir şey uydurmaz. */
export type Mufredat = { surum: string; alanlar: [alan: string, ciktilar: string[]][]; bilesenler: [baslik: string, ogeler: string[]][]; degerler: string[] };
export type Kur = { bilgi?: Bilgi; mufredat?: Mufredat | null; bugun: string };
const gun = (s: string) => Number(s.slice(8)), ayAd = (s: string) => AYLAR[Number(s.slice(5, 7)) - 1];
export const tarihYaz = (s: string) => `${gun(s)} ${ayAd(s)} ${s.slice(0, 4)}`;
/** "14–18 Eylül 2026", "28 Eylül – 2 Ekim 2026" */
export const aralik = (a: string, b: string) => (a.slice(0, 7) === b.slice(0, 7) ? `${gun(a)}–${gun(b)} ${ayAd(b)} ${b.slice(0, 4)}` : `${gun(a)} ${ayAd(a)} – ${gun(b)} ${ayAd(b)} ${b.slice(0, 4)}`);
const hafta = (pzt: string) => aralik(pzt, addDays(pzt, 4)), iso = (y: number, a: number, g: number) => `${y}-${String(a).padStart(2, "0")}-${String(g).padStart(2, "0")}`;

function yillikProgram(yil: string): string[][] {
  const t = YILLAR[yil], v = (s?: string) => (s ? tarihYaz(s) : ""), a = (x?: [string, string]) => (x ? aralik(x[0], x[1]) : ""), h2 = t ? okulHaftalari(yil)! : null;
  const isler: [string, [string, string?][]][] = [
    ["Eylül", [["Öğretmenler kurulu ve zümre toplantılarına katılma, tutanakların imzalanması", t ? "Ders yılı başlamadan" : ""], ["Sınıfın ve öğrenme merkezlerinin hazırlanması, ihtiyaç listesinin verilmesi"], ["Uyum haftası programının uygulanması", a(t?.uyum)], ["Derslerin başlaması", v(t?.bas)], ["Acil durum formlarının, sözleşmelerin ve izin belgelerinin toplanması"], ["Sene başı veli toplantısı ve tutanağı"], ["Aile eğitimi ihtiyaç (EK-9) ve aile katılımı tercih (EK-10) formlarının uygulanması"], ["Çocuğu ve aileyi tanıma formlarının toplanması, portfolyoların açılması"], ["Eylül ayı planının hazırlanması ve ay sonunda değerlendirilmesi"]]],
    ["Ekim", [["Sınıf rehberlik planının müdür onayına sunulması, bir örneğinin rehberlik servisine verilmesi", "Ekim ayının ikinci haftasına kadar"], ["Aile katılımı takviminin ailelerle paylaşılması"], ["Cumhuriyet Bayramı çalışmaları", "29 Ekim"], ["Ekim ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Kasım", [["Atatürk Haftası çalışmaları", "10–18 Kasım"], ["Desteğe ihtiyaç duyan çocuklara ilişkin bilgilerin rehberlik servisine iletilmesi", "Kasım ayı içinde"], ["Birinci ara tatil", a(t?.ara1)], ["Öğretmenler Günü", "24 Kasım"], ["Kasım ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Aralık", [["Tutum, Yatırım ve Türk Malları Haftası", "12–18 Aralık"], ["Gözlem kayıtlarının ve portfolyoların gözden geçirilmesi"], ["Bireysel veli görüşmeleri"], ["Aralık ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Ocak", [["Beceri Edinim Raporlarının e-Okul’a işlenmesi ve velilere verilmesi", t ? `${tarihYaz(t.don1Son)} gününe kadar` : "Birinci dönem sonunda"], ["Birinci dönem sınıf rehberlik raporunun müdürlüğe verilmesi"], ["Boy ve kilo ölçümlerinin yenilenmesi"], ["Yarıyıl tatili", a(t?.yariyil)]]],
    ["Şubat", [["İkinci dönemin başlaması", v(t?.don2)], ["İkinci dönem öğretmenler kurulu ve zümre toplantıları", h2 ? hafta(h2[1][0]) : ""], ["İkinci dönem veli toplantısı ve tutanağı"], ["Şubat ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Mart", [["İkinci ara tatil", a(t?.ara2)], ["İstiklâl Marşı’nın Kabulü ve Çanakkale Zaferi çalışmaları", "12 ve 18 Mart"], ["Orman Haftası, fidan dikimi", "21–26 Mart"], ["Okul dışı öğrenme etkinliğinin planlanması"], ["Mart ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Nisan", [["Ulusal Egemenlik ve Çocuk Bayramı çalışmaları", "23 Nisan"], ["Gezi izin belgelerinin toplanması ve gezinin yapılması"], ["Nisan ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Mayıs", [["Anneler Günü ve aile katılımı etkinlikleri"], ["İlkokula hazırlık çalışmaları, ilkokul ziyareti"], ["Yıl sonu sergisinin hazırlanması"], ["Mayıs ayı plan değerlendirmesi ve kontrol çizelgesi"]]],
    ["Haziran", [["Beceri Edinim Raporlarının e-Okul’a işlenmesi ve velilere verilmesi", t ? `${tarihYaz(t.son)} gününe kadar` : "Ders yılı sonunda"], ["Portfolyoların ailelere teslim edilmesi, yıl sonu veli toplantısı"], ["İkinci dönem sınıf rehberlik raporu"], ["Ders yılının sona ermesi", v(t?.son)], ["Yıl sonu öğretmenler kurulu, zümre toplantısı ve kararların izleme-değerlendirme raporu", "Ders yılı bittikten sonra"], ["Evrakların okul müdürlüğüne teslim edilmesi"]]],
  ];
  return isler.flatMap(([ay, l]) => [[`# ${ay}`, "", ""], ...l.map(([i, d]) => [i, d ?? "", ""])]);
}
/** EK-8: ad ve tarih kuralı resmî listeden, sınıf çalışmaları Minik Fikirler önerisi. */
function belirliGunler(yil: string): string[][] {
  const [y1, y2] = yil.split("-").map(Number), icine = (y: number, a: number, g: number) => { const p = mondayOf(iso(y, a, g)); return aralik(p, addDays(p, 6)); }, pazar = (a: number, k: number) => { const { bos } = ayBilgisi(y2, a); return `${1 + ((6 - bos) % 7) + (k - 1) * 7} ${AYLAR[a - 1]} ${y2}`; };
  const son = (() => { const { n } = ayBilgisi(y2, 3); return mondayOf(iso(y2, 3, n)); })(), bayram = (ad: string) => { const g = diniBilinen(y2) ? [1, 2, 3, 4, 5, 6].flatMap((a) => gunler(y2, a, { tatil: true })).find((x) => x.ad === ad) : undefined; return g ? `${g.g}–${g.s ?? g.g} ${AYLAR[g.ay - 1]} ${y2}` : "Her yıl ilgili ayda"; };
  return ([["İlköğretim Haftası", "Eylül ayının üçüncü haftası", "Okulumuzu tanıyoruz turu, sınıf fotoğrafı"], ["Hayvanları Koruma Günü", `4 Ekim ${y1}`, "Sokak hayvanları için su ve mama kabı hazırlama"], ["Cumhuriyet Bayramı", `29 Ekim ${y1}`, "Bayrak çalışması, şiir ve marşlarla kutlama"], ["Kızılay Haftası", `29 Ekim – 4 Kasım ${y1}`, "Yardımlaşma üzerine drama"], ["Atatürk Haftası", `10–18 Kasım ${y1}`, "Atatürk’ün çocukluğu, anma köşesi"], ["Dünya Çocuk Hakları Günü", `20 Kasım ${y1}`, "“Benim hakkım” afişi"], ["Öğretmenler Günü", `24 Kasım ${y1}`, "Okul çalışanlarına teşekkür kartı"], ["İnsan Hakları ve Demokrasi Haftası", icine(y1, 12, 10), "Sınıfta oylama: Bugün hangi oyunu oynayalım?"], ["Tutum, Yatırım ve Türk Malları Haftası", `12–18 Aralık ${y1}`, "Yöresel yiyecekleri tanıma, kumbara yapımı"], ["Yeni Yıl", `31 Aralık ${y1} – 1 Ocak ${y2}`, "Dilek ağacı, takvim yapımı"], ["Enerji Tasarrufu Haftası", "Ocak ayının ikinci haftası", "Işık ve su dedektifleri"], ["Bilim ve Teknoloji Haftası", `8–14 Mart ${y2}`, "Basit deney istasyonları"], ["İstiklâl Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü", `12 Mart ${y2}`, "İstiklâl Marşı’nı saygıyla dinleme"], ["Orman Haftası", `21–26 Mart ${y2}`, "Fidan dikme, ağaç kabuğu baskısı"], ["Dünya Tiyatrolar Günü", `27 Mart ${y2}`, "Kukla ve gölge oyunu"], ["Kütüphaneler Haftası", aralik(son, addDays(son, 6)), "Kütüphane ziyareti, sınıf kitabı"], ["Dünya Kitap Günü", icine(y2, 4, 23), "En sevdiğim kitap paylaşımı"], ["Ulusal Egemenlik ve Çocuk Bayramı", `23 Nisan ${y2}`, "Bayram şenliği, çocuk oyunları"], ["Trafik ve İlk Yardım Haftası", "Mayıs ayının ilk haftası", "Bahçede trafik parkuru"], ["Anneler Günü", pazar(5, 2), "Sevgi kartı ve şarkı"], ["Engelliler Haftası", `10–18 Mayıs ${y2}`, "Duyularla oyunlar, farklılıklar öyküsü"], ["Müzeler Haftası", `18–24 Mayıs ${y2}`, "Sınıf müzesi ya da müze ziyareti"], ["Çevre Koruma Haftası", "Haziran ayının ikinci haftası", "Atıkları ayırma oyunu, bahçe temizliği"], ["Babalar Günü", pazar(6, 3), "Baba-çocuk oyun saati"], ["15 Temmuz Demokrasi ve Millî Birlik Günü", `15 Temmuz ${y2}`, "Birlik ve beraberlik sohbeti"], ["Ramazan Bayramı", bayram("Ramazan Bayramı"), "Bayramlaşma, büyükleri ziyaret canlandırması"], ["Kurban Bayramı", bayram("Kurban Bayramı"), "Paylaşma ve bayram kartı"]] as const).map((r) => [...r, "", ""]);
}
function akis(bas: string): string[][] {
  const [s, d] = (/^\d{2}:\d{2}$/.test(bas) ? bas : "09:00").split(":").map(Number); let z = s * 60 + d; const yaz = (n: number) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}.${String(n % 60).padStart(2, "0")}`;
  return ([[30, "Güne başlama zamanı", "Karşılama, sohbet, takvim ve hava durumu, günün planı"], [60, "Öğrenme merkezlerinde oyun", "Çocukların seçtiği merkezlerde serbest ve yapılandırılmış oyun"], [30, "Toplanma, temizlik, beslenme", "Merkezlerin toplanması, el yıkama, kahvaltı ya da ara öğün"], [60, "Etkinlik zamanı", "Bütünleştirilmiş büyük ve küçük grup etkinlikleri"], [40, "Açık havada öğrenme", "Bahçe oyunları, doğa gözlemi, hareket"], [50, "Etkinlik zamanı", "Hikâye, müzik, drama ya da sanat"], [30, "Günü değerlendirme ve eve gidiş", "Bugün neler yaptık? Hazırlık ve vedalaşma"]] as const).map(([dk, b, n]) => { const r = `${yaz(z)} – ${yaz(z + dk)}`; z += dk; return [r, b, n]; });
}
function uyum(yil: string): string[][] {
  const t = YILLAR[yil], g = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma"];
  return [["Tanışma ve güven duyma", "Aileyle birlikte sınıfı gezme, isim çemberi, serbest oyun, dolap resmi seçme", "Çocuğuyla sınıfta kalabilir, birlikte oynar"], ["Sınıfı ve arkadaşlarını tanıma", "Öğrenme merkezlerini keşfetme, top yuvarlama ile isim oyunu, kısa öykü", "Sınıftan kısa süre ayrılır, söylediği saatte döner"], ["Okulu tanıma", "Okul turu, çalışanlarla tanışma, bahçe oyunları, tuvalet ve el yıkama rutini", "Kapıda kısa ve sakin vedalaşır"], ["Günlük akışa alışma", "Resimli günlük akış çizelgesi, şarkıyla toplanma, birlikte beslenme", "Evde okul oyunu oynar, günü sorar"], ["Gruba ait hissetme", "Sınıf sözleşmesi için ilk konuşma, ortak el baskısı panosu, sevdiğim oyun oylaması", "İlk haftayı öğretmenle kısaca değerlendirir"]].map((r, i) => [t ? `${g[i]}\n${gun(addDays(t.uyum[0], i))} ${ayAd(addDays(t.uyum[0], i))}` : g[i], ...r]);
}
/** 36 kazanım, yılın ders haftalarına sırayla yerleşir. Takvimi bilinmeyen yılda yalnızca hafta numarası yazılır. */
function rehberlik(yil: string): string[][] { const h = okulHaftalari(yil)?.flat(); return REHBERLIK.map(([k, a, yt, et], i) => [`${i + 1}. hafta${h?.[i] ? `\n${hafta(h[i])}` : ""}`, a, yt, k, et, ""]); }
function rehberlikDonem(yil: string, n: 1 | 2): string[][] { const h = okulHaftalari(yil), ilk = h ? h[0].length : 18, l = n === 1 ? REHBERLIK.slice(0, ilk) : REHBERLIK.slice(ilk); return [...new Set(l.map((r) => r[0]))].map((k) => [k, "", "", ""]); }

const URET: Record<string, (k: { yil: string; bilgi: Bilgi; mufredat?: Mufredat | null }) => string[][]> = {
  "yillik-calisma-programi.program": ({ yil }) => yillikProgram(yil), "gunluk-zaman-cizelgesi.akis": ({ bilgi }) => akis(bilgi.saat), "belirli-gunler.gunler": ({ yil }) => belirliGunler(yil), "uyum-haftasi.hafta": ({ yil }) => uyum(yil), "rehberlik-plani.plan": ({ yil }) => rehberlik(yil), "rehberlik-raporu-1.kazanim": ({ yil }) => rehberlikDonem(yil, 1), "rehberlik-raporu-2.kazanim": ({ yil }) => rehberlikDonem(yil, 2),
  "beceri-gozlem.beceri": ({ mufredat: mf }) => (mf?.alanlar ?? []).flatMap(([a, l]) => [[`# ${a}`, "", "", "", ""], ...l.map((s) => [s, "", "", "", ""])]),
  "aylik-plan-kontrol.kontrol": ({ mufredat: mf }) => [...(mf?.alanlar ?? []), ...(mf?.bilesenler ?? [])].flatMap(([a, l]) => [[`# ${a}`, ...Array<string>(10).fill("")], ...l.map((s) => [s, ...Array<string>(10).fill("")])]),
};
/** Sayfada en az bu kadar satır bulunur; sınıf listesi kısaysa kalanlar elle doldurulur. */
const cocukSatir = (adlar: string[], n: number, en: number) => Array.from({ length: Math.max(adlar.length, adlar.length ? 0 : n) }, (_, i) => [adlar[i] ?? "", ...Array<string>(en - 1).fill("")]);
/** İl merkezindeki okulda valilik, ilçede kaymakamlık yazılır. */
export const ustMakam = (il: string, ilce: string) => (il && (!ilce || ilce.toLocaleLowerCase("tr") === "merkez") ? `${il} Valiliği` : ilce ? `${ilce} Kaymakamlığı` : "");
export const mudurluk = (okul: string) => (okul ? (/müdürlüğü$/i.test(okul) ? okul : `${okul} Müdürlüğü`) : "");
export function kunye(b: Bilgi, bugun: string): Record<string, string> { return { ...Object.fromEntries(KUNYE.map(([k, a]) => [k, k === "_yil" ? b.yil || egitimYili(bugun) : b[a]])), _zumre: b.zumre.join("\n") }; }
export const sutunSayisi = (a: Extract<Alan, { tip: "tablo" }>) => (a.ay ? 32 : a.sutun.length);
/** Yeni evrakın içeriği: başlık bilgisi, hazır metinler, bu yılın tarihleri ve sınıf listesi. */
export function kurEvrak(e: Evrak, { bilgi = BOS_BILGI, mufredat, bugun }: Kur): EvrakVeri {
  const v: EvrakVeri = kunye(bilgi, bugun), yil = String(v._yil), ayNo = Number(bugun.slice(5, 7)), ders = DERS_AYLARI.includes(ayNo) ? ayNo : 9;
  for (const a of e.alanlar) {
    if (!("k" in a)) continue;
    if (a.tip === "tablo") { const ur = URET[`${e.slug}.${a.k}`], en = sutunSayisi(a); v[a.k] = ur ? ur({ yil, bilgi, mufredat }) : a.cocuk ? cocukSatir(bilgi.cocuklar, a.satir as number, en) : typeof a.satir === "number" ? Array.from({ length: a.satir }, () => Array<string>(en).fill("")) : (a.satir ?? []).map((r) => [...r]); }
    else if (a.tip === "liste") v[a.k] = a.satir.map((s) => ["", s]);
    else if (a.tip === "gundem") v[a.k] = a.satir.map(([md, g, k]) => ["X", md, g.replaceAll("{yil}", yil), k]);
    else if (a.tip === "kapaklar") v[a.k] = e.slug === "portfolyo" ? [] : ["ogretmen", "cocuk", "plan", "etkinlik", "rehberlik"].map((d) => ["X", d]);
    else if (a.tip === "uzun" && a.kalip && ["veli-toplantisi-cagrisi", "veli-mektubu", "dilekce"].includes(e.slug)) { const i = e.slug === "veli-toplantisi-cagrisi" ? (ayNo >= 8 && ayNo <= 11 ? 0 : ayNo >= 4 && ayNo <= 7 ? 2 : 1) : 0; v[a.k] = a.kalip[i][1]; if (e.slug === "veli-mektubu") v.baslik = a.kalip[i][0]; }
    else v[a.k] = a.tip === "ay" ? yilinAyi(yil, ders) : a.k === "imza" ? bilgi.ogretmen : a.k === "baskan" ? (e.takim === "Öğretmenler kurulu tutanağı" ? bilgi.mudur : "") : a.k === "donem" ? (ayNo >= 2 && ayNo <= 7 ? "2. dönem" : "1. dönem") : a.k === "tarih" && ["gunluk-notlar", "anekdot-kaydi", "tutanak", "dilekce", "veli-mektubu", "veli-gorusme"].includes(e.slug) ? bugun : a.k === "grup" && e.slug === "ogretmen-bilgi-formu" ? [bilgi.sinif, bilgi.cocuklar.length ? `${bilgi.cocuklar.length} çocuk` : ""].filter(Boolean).join(", ") : "";
  }
  if (e.slug === "gezi-dosyasi" && bilgi.ogretmen) { (v.ogretmenler as string[][])[0][0] = bilgi.ogretmen; (v.siniflar as string[][])[0][0] = bilgi.sinif; if (bilgi.cocuklar.length) (v.siniflar as string[][])[0][3] = String(bilgi.cocuklar.length); v.baskan = bilgi.ogretmen; }
  if (e.takim === "Öğretmenler kurulu tutanağı") { const u = v.uyeler as string[][], l = [[bilgi.mudur, "Okul Müdürü"], ...[...new Set([bilgi.ogretmen, ...bilgi.zumre])].map((x) => [x, "Öğretmen"]), [bilgi.rehber, "Rehberlik Öğretmeni"]].filter((x) => x[0]); l.forEach(([ad, g], i) => { u[i] = [ad, g, ""]; }); }
  return v;
}
/** "Güneş Sınıfı" + "sınıfında" → "Güneş sınıfında" */
export const sinifTekrari = (s: string) => s.replace(/ Sınıfı (sınıf)/gi, " $1");
/** {anahtar} yerlerini doldurur; bilgi boşsa elle yazılacak noktalı çizgi bırakır. */
export function yerlestir(metin: string, v: EvrakVeri, bosluk = "……………………………"): string {
  return sinifTekrari(metin.replace(/\{(\w+)\}/g, (_, k: string) => { const s = v[k] ?? v[`_${k}`], d = typeof s === "string" ? s.trim() : ""; return /^\d{4}-\d{2}-\d{2}$/.test(d) ? tarihYaz(d) : /^\d{2}:\d{2}$/.test(d) ? d.replace(":", ".") : d || (k === "tarih" ? "…… / …… / 20……" : k === "saat" ? "…… : ……" : bosluk); }));
}
export { kapaliGun };
