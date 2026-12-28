/** Tema haftasının beş günü: her gün temanın bir yönü, ona uygun hazır sayfalar ve bir oyunla işlenir. */
export type HaftaGunu = { gun: string; ad: string; ne: string; /** Tema paketindeki alanlar */ alan: string[]; /** Resimli etkinliklerin öğrenme alanları */ beceri: string[]; sayfa: string[]; /** Temanın kaçıncı oyunu */ oyun?: number; renk: string };
export const HAFTA: HaftaGunu[] = [
  { gun: "Pazartesi", ad: "Merak edelim", ne: "Sohbet, kartlar ve ilk sorular", alan: ["Türkçe"], beceri: ["Türkçe"], sayfa: ["kartlar", "mektup"], renk: "#FDEAE0" },
  { gun: "Salı", ad: "Sayalım, karşılaştıralım", ne: "Matematik ve dikkat", alan: ["Matematik"], beceri: ["Matematik"], sayfa: ["sayma", "bul-say"], oyun: 0, renk: "#FFF3CF" },
  { gun: "Çarşamba", ad: "Deneyelim, keşfedelim", ne: "Gözlem ve küçük deneyler", alan: ["Fen"], beceri: ["Fen"], sayfa: ["golge", "labirent"], oyun: 1, renk: "#E1F3FB" },
  { gun: "Perşembe", ad: "Üretelim", ne: "Sanat, müzik ve sınıf süsü", alan: ["Sanat", "Müzik"], beceri: ["Sanat", "Müzik"], sayfa: ["boyama", "flama"], renk: "#E8F4DF" },
  { gun: "Cuma", ad: "Canlandıralım, paylaşalım", ne: "Drama, hareket ve haftanın kutlaması", alan: ["Hareket", "Drama", "Değerlendirme"], beceri: ["Sosyal", "Hareket ve Sağlık", "Drama"], sayfa: ["hafiza", "belge"], oyun: 2, renk: "#EFEAFA" },
];
/** Resimli etkinlikler alanına göre günlere dağılır; bir günde en çok `enCok` etkinlik önerilir. */
export function gunEtkinlikleri<T extends { skill_area: string | null }>(l: T[], enCok = 2): T[][] {
  const o: T[][] = HAFTA.map(() => []), kalan: T[] = [];
  for (const x of l) { const i = HAFTA.findIndex((g) => g.beceri.includes(x.skill_area ?? "")); if (i >= 0 && o[i].length < enCok) o[i].push(x); else kalan.push(x); }
  for (const x of kalan) { const i = o.map((g, j) => [g.length, j]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1]; if (o[i].length < enCok) o[i].push(x); }
  return o;
}
