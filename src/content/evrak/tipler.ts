/** Evrakların yapı taşları. Şablon düz veridir: aynı tanımdan doldurma ekranı da PDF de çıkar. */
export type Sutun = { ad: string; /** Göreli genişlik */ en?: number; /** isaret: dokununca X; kod: dokundukça sıradaki harf; elle: yalnızca kâğıtta doldurulur, sisteme yazılmaz */ tip?: "isaret" | "kod" | "elle"; kod?: [harf: string, anlam: string][] };
export type Alan =
  | { tip: "metin" | "tarih" | "saat" | "ay"; k: string; ad: string; ipucu?: string; /** Satırın tamamını kaplar */ tam?: boolean }
  | { tip: "secim"; k: string; ad: string; secenek: string[]; tam?: boolean }
  /** oneri: dokununca metne eklenen cümleler (ya da sunucudan gelen öneri kümesinin adı). kalip: metnin tamamını kuran hazır yazılar */
  | { tip: "uzun"; k: string; ad: string; ipucu?: string; oneri?: [grup: string, cumleler: string[]][] | "ciktilar" | "degerler"; kalip?: [ad: string, metin: string][]; /** Boşken basılan çizgi sayısı */ cizgi?: number; kopyala?: boolean }
  /** sabit: ilk sütun değişmez; cocuk: ilk sütun sınıf listesinden gelir; tekli: satırda tek işaret; ay: gün sütunlarının geldiği alan; oneri: dokununca eklenen satırlar */
  | { tip: "tablo"; k: string; ad: string; sutun: Sutun[]; sabit?: boolean; cocuk?: boolean; tekli?: boolean; ay?: string; ipucu?: string; oneri?: [grup: string, satirlar: string[]][]; /** Başlangıç satırları: hazır satırlar ya da boş satır sayısı. İlk hücresi "# " ile başlayan satır ara başlıktır */ satir?: number | string[][]; toplam?: string }
  /** Satırlar: [işaret, madde] */
  | { tip: "liste"; k: string; ad: string; ipucu?: string; satir: string[]; isaretli?: boolean }
  /** Toplantı gündemi. Satırlar: [işaret, madde, görüşme, karar] */
  | { tip: "gundem"; k: string; ad: string; satir: [madde: string, gorusme: string, karar: string][] }
  | { tip: "baslik"; ad: string }
  /** Değişmeyen metin. {anahtar} yerine doldurulan bilgi, boşsa noktalı çizgi gelir */
  | { tip: "yazi"; metin: string; ortala?: boolean }
  /** Ailenin elle dolduracağı satırlar; foto: sağda fotoğraf yeri */
  | { tip: "cizgili"; ad: string; satir: string[]; foto?: boolean }
  /** Ailenin işaretleyeceği seçenekler */
  | { tip: "secenekler"; ad: string; madde: string[]; sutun?: string[] }
  | { tip: "imza"; kisi: Imza[] }
  /** Yeni sayfada, kendi başlığıyla başlayan bölüm */
  | { tip: "bolum"; ad: string }
  /** Çocuk başına veli izin belgesi (sayfada iki tane) */
  | { tip: "izinler" }
  | { tip: "kapaklar"; k: string };
export type Imza = "ogretmen" | "mudur" | "olur" | "veli" | "rehber" | "zumre";
export type DosyaKodu = "ogretmen" | "cocuk" | "plan" | "etkinlik" | "rehberlik";
export type Evrak = {
  slug: string; ad: string; /** Aynı evrakın dönemleri tek kartta toplanır */ takim?: string; kisa?: string; dosya: DosyaKodu; ozet: string;
  /** Gerektiği aylar (1–12); boşsa yıl boyunca */ aylar: number[]; zaman: string; /** Kim doldurur, kime gider */ kim: string;
  dayanak?: string; /** Metni resmî formdan alınan evrakta formun yeri */ kaynak?: string;
  /** Basılı başlık; boşsa adı */ baslik?: string; yatay?: boolean; /** Her çocuk için adıyla ayrı kopya basılabilir ("cocuk" alanı) */ coklu?: boolean; /** Aile doldurur */ aile?: boolean; dilekce?: boolean;
  /** Eski sürümden kalan, listede gösterilmeyen şablon */ eski?: boolean; /** Birden çok alanı birlikte dolduran hazır örnekler */ ornekler?: [ad: string, veri: Record<string, string>][]; alanlar: Alan[];
};
export type EvrakVeri = Record<string, string | string[][]>;
/** Bir kez yazılan sınıf bilgisi; her evrakın başına kendiliğinden gelir. */
export type Bilgi = { okul: string; ilce: string; il: string; mudur: string; ogretmen: string; sinif: string; yas: string; yil: string; saat: string; rehber: string; zumre: string[]; cocuklar: string[] };
export const BOS_BILGI: Bilgi = { okul: "", ilce: "", il: "", mudur: "", ogretmen: "", sinif: "", yas: "", yil: "", saat: "09:00", rehber: "", zumre: [], cocuklar: [] };
/** Evrakın içine kopyalanan başlık bilgisi; sonradan sınıf değişse de eski evrak bozulmaz. */
export const KUNYE = [["_okul", "okul", "Okul"], ["_ilce", "ilce", "İlçe"], ["_il", "il", "İl"], ["_sinif", "sinif", "Sınıf"], ["_yas", "yas", "Yaş grubu"], ["_yil", "yil", "Eğitim yılı"], ["_ogretmen", "ogretmen", "Öğretmen"], ["_mudur", "mudur", "Okul müdürü"], ["_rehber", "rehber", "Rehber öğretmen"]] as const;
export const DOSYALAR: Record<DosyaKodu, { ad: string; ozet: string; renk: string; koyu: string }> = {
  ogretmen: { ad: "Öğretmen dosyası", ozet: "Toplantı tutanakları, yıllık çalışma programı, dilekçe ve çizelgeler", renk: "#FDEAE0", koyu: "#B4552D" },
  cocuk: { ad: "Öğrenci dosyası", ozet: "Sınıf listeleri, tanıma ve izin formları, gözlem kayıtları", renk: "#E1F0F7", koyu: "#1F6483" },
  plan: { ad: "Plan dosyası", ozet: "Aylık plan kontrolü ve değerlendirmesi, belirli gün ve haftalar", renk: "#FDF0CF", koyu: "#7A5200" },
  etkinlik: { ad: "Etkinlik ve gezi dosyası", ozet: "Gezi evrakları, aile katılımı, değerler ve etkinlik raporları", renk: "#E3F1E3", koyu: "#2F6B3A" },
  rehberlik: { ad: "Sınıf rehberlik dosyası", ozet: "36 haftalık rehberlik planı, dönem raporları ve yönlendirme", renk: "#ECE7F7", koyu: "#5B4696" },
};
