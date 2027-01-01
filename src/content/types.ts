import type { Masal } from "./masal";
/** Bir içeriğin yetkiye bağlı gövdesi (content_details.body). Alanların tümü isteğe bağlıdır. */
export type ContentBody = {
  hedef?: string[]; materyal?: string[]; adimlar?: string[]; metin?: string; sorular?: string[];
  hazirlik?: string; rehber?: string; gozlem?: string[]; kolay?: string; zor?: string; bireysel?: string; guvenlik?: string[]; grup?: string; ortam?: string;
  uyarlama?: string; degerlendirme?: string[]; aile?: string;
  /** Materyali destekleyen, masadan uzakta yapılan etkinlik */
  fiziksel?: string;
  /** Çocukların çalışmalarını sınıfta gösterme önerisi */
  sergi?: string;
  alanlar?: { alan: string; baslik: string; metin: string }[];
  /** Masalın sayfaları, soruları ve sözcükleri; yalnızca Masallar bölümünden düzenlenir. */
  masal?: Masal;
};
export const SKILL_AREAS = ["Türkçe", "Matematik", "Fen", "Sosyal", "Hareket ve Sağlık", "Sanat", "Müzik"] as const;
/** Oyunların konusu: programın yedi alanı ve programda yer almayan İngilizce */
export const OYUN_ALANLARI = [...SKILL_AREAS, "İngilizce"] as const;
export const MATERIAL_TYPES: Record<string, string> = {
  "tema-paketi": "Tema paketi", "calisma-kagidi": "Çalışma kâğıdı", "kart-seti": "Kart seti", pano: "Pano materyali", etiket: "Sınıf etiketi", sanat: "Sanat etkinliği",
  masal: "Masal", boyama: "Boyama sayfası", hikaye: "Hikâye", drama: "Drama", "parmak-oyunu": "Parmak oyunu", tekerleme: "Tekerleme", bilmece: "Bilmece", oyun: "Oyun", plan: "Eğitim planı", "el-isi": "Kalıplı sanat etkinliği", aile: "Aile katılımı", etkinlik: "Etkinlik",
};
/** Sayfası yazdırılan materyal türleri */
export const PRINTABLE = ["calisma-kagidi", "kart-seti", "pano", "etiket"];
export const STATUS: Record<string, string> = { taslak: "Taslak", incelemede: "İncelemede", "uzman-kontrolunde": "Uzman kontrolünde", "yayina-hazir": "Yayına hazır", yayinda: "Yayında", arsivlendi: "Arşivlendi" };
