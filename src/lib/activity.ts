import type { ActData, ActForm } from "./activity-sema.ts";

/** Yapay Zekâ Etkinlik Stüdyosu: ortak seçenekler ve etkinliğin yapısı. */
export const AGE_KEYS = ["36-48", "48-60", "60-72"] as const;
export const ACT_CATEGORIES: [slug: string, name: string, desc: string][] = [
  ["duyusal-etkinlikler", "Duyusal Etkinlikler", "Dokunma, koklama, tatma, işitme ve görme yoluyla keşfedilen etkinlikler."],
  ["fen-ve-doga", "Fen ve Doğa", "Gözlem, tahmin ve basit denemelerle doğayı tanıma etkinlikleri."],
  ["sanat-ve-yaraticilik", "Sanat ve Yaratıcılık", "Sonuçtan çok sürece odaklanan, açık uçlu sanat etkinlikleri."],
  ["matematik-ve-mantik", "Matematik ve Mantık", "Sayma, karşılaştırma, örüntü ve problem çözme etkinlikleri."],
  ["dil-ve-iletisim", "Dil ve İletişim", "Dinleme, anlatma ve erken okuryazarlık etkinlikleri."],
  ["drama-ve-hayal-gucu", "Drama ve Hayal Gücü", "Canlandırma, rol oynama ve hayal kurma etkinlikleri."],
  ["hareket-ve-koordinasyon", "Hareket ve Koordinasyon", "Denge, ritim ve büyük kas becerilerini destekleyen etkinlikler."],
  ["sosyal-ve-duygusal-gelisim", "Sosyal ve Duygusal Gelişim", "Duyguları tanıma, paylaşma ve birlikte yaşama etkinlikleri."],
  ["stem-ve-kesif", "STEM ve Keşif", "Tasarlama, kurma ve deneme etkinlikleri."],
  ["yazdirilabilir-calismalar", "Yazdırılabilir Çalışmalar", "Yazdırılıp çocuklarla kullanılan materyaller içeren etkinlikler."],
  ["dikkat-ve-hafiza", "Dikkat ve Hafıza", "Odaklanma, hatırlama ve görsel algı etkinlikleri."],
  ["aileyle-birlikte", "Aile Katılımı", "Evde aileyle ya da ailelerin sınıfa katılımıyla yapılan etkinlikler."],
];
export const TOPICS = ["Mevsimler", "Hayvanlar", "Uzay", "Renkler", "Şekiller", "Duygular", "Doğa ve çevre", "Geri dönüşüm", "Sağlıklı yaşam", "Trafik", "Meslekler", "Su ve yaşam"];
export const FORMATS = { sinif: "Sınıfta uygulanabilir etkinlik", pdf: "Yazdırılabilir PDF materyali", ikisi: "İkisi birlikte" } as const;
export const DURATIONS = { "10-15": "10-15 dakika", "20-30": "20-30 dakika", "30-40": "30-40 dakika", esnek: "Esnek süre" } as const;
export const MATERIAL_PREFS = { ev: "Evde kolay bulunan malzemeler", ekonomik: "Ekonomik malzemeler", "geri-donusum": "Geri dönüşüm malzemeleri", ozel: "Özel materyaller", yok: "Malzemesiz etkinlik" } as const;
export const EXTRAS = { bireysel: "Bireysel çalışma", "kucuk-grup": "Küçük grup", "buyuk-grup": "Büyük grup", acik: "Açık hava", sinif: "Sınıf içi", aile: "Aile katılımı" } as const;
export const ACT_STATUS: Record<string, string> = { taslak: "Taslak", "kontrol-gecti": "Otomatik kontrolden geçti", incelemede: "Uzman incelemesinde", duzeltme: "Düzeltme gerekiyor", onaylandi: "Onaylandı", yayinda: "Yayımlandı", reddedildi: "Reddedildi", arsiv: "Arşivlendi" };
export const NO_MAPPING = "Doğrulanmış eşleştirme bulunamadı.";

export const formKey = (f: ActForm) => JSON.stringify([f.yas, f.alan, f.kategori, f.konu.toLocaleLowerCase("tr"), f.format, f.sure, [...f.malzeme].sort(), [...f.ek].sort(), f.not.toLocaleLowerCase("tr")]);

/** Yazdırılabilir materyal türleri. `gorsel`: çizim olmadan kullanılamaz. */
export const SHEET_KINDS = {
  boyama: { ad: "Boyama sayfası", gorsel: true, min: 1, max: 1 }, eslestirme: { ad: "Eşleştirme", gorsel: true, min: 3, max: 5 }, "kes-yapistir": { ad: "Kes-yapıştır", gorsel: true, min: 4, max: 8 }, kart: { ad: "Kart seti", gorsel: true, min: 2, max: 12 },
  gozlem: { ad: "Gözlem sayfası", gorsel: false, min: 2, max: 5 }, deney: { ad: "Deney çalışma sayfası", gorsel: false, min: 0, max: 0 }, sayi: { ad: "Sayma çalışması", gorsel: true, min: 3, max: 5 }, sirala: { ad: "Hikâye sıralama", gorsel: true, min: 3, max: 6 }, ciz: { ad: "Çizim sayfası", gorsel: false, min: 0, max: 0 },
} as const;
export type SheetKind = keyof typeof SHEET_KINDS;
export const VISUAL_PATH = /^g\/[0-9a-f-]{36}\/[0-9a-z-]+\.(png|jpg)$/;
export const emptyData = (): ActData => ({ description: "", duration: 20, group_type: "", environment: "Sınıf içi", tags: [], materials: [], learning_objectives: [], preparation: "", implementation_steps: [{ title: "", description: "", minutes: 5 }], teacher_guidance: "", assessment_questions: [], observation: [], adaptations: { simplification: "", enrichment: "", individual_support: "" }, family_participation: "", safety_notes: [], printable_materials: [], source_references: [], originality_note: "", seo: { title: "", description: "" }, cover: { subject: "", color: "#E3F1E3" }, images: {}, maarif: { version: null, outcomes: [], items: [] } });
export const imageKey = (t: string) => t.trim().toLocaleLowerCase("tr").replace(/\s+/g, " ").slice(0, 160);
/** Yazdırılacak sayfaların ihtiyaç duyduğu çizimler, yinelenmeden */
export function neededImages(d: Pick<ActData, "printable_materials">): string[] {
  const out = new Map<string, string>(), add = (t: string) => { if (t.trim()) out.set(imageKey(t), t.trim()); };
  for (const p of d.printable_materials) { const k = SHEET_KINDS[p.type]; if (p.type === "boyama") add(p.image); else if (k.gorsel) for (const i of p.items) { add(i.image); if (p.type === "eslestirme") add(i.pair_image); } }
  return [...out.values()];
}
export const missingImages = (d: Pick<ActData, "printable_materials" | "images">) => neededImages(d).filter((t) => !d.images[imageKey(t)]);

/** Eksik çizimleri üretim gruplarına ayırır: tam sayfa boyama tek, küçük çizimler maliyeti düşürmek için dörderli. */
export function drawGroups(d: Pick<ActData, "printable_materials" | "images">, skip: string[] = []): string[][] {
  const big = new Set(d.printable_materials.filter((p) => p.type === "boyama").map((p) => imageKey(p.image))), left = missingImages(d).filter((t) => !skip.includes(imageKey(t))), small = left.filter((t) => !big.has(imageKey(t))), out = left.filter((t) => big.has(imageKey(t))).map((t) => [t]);
  for (let i = 0; i < small.length; i += 4) out.push(small.slice(i, i + 4)); return out;
}

export const visualUrl = (p: string) => (p.startsWith("g/") ? `/api/gorsel/${p}` : undefined);
