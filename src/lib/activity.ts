import { z } from "zod";
import { AREAS } from "./maarif.ts";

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

const key = <T extends object>(o: T) => z.enum(Object.keys(o) as [Extract<keyof T, string>]);
export const formSchema = z.object({
  yas: z.enum(AGE_KEYS, "Yaş grubunu seçin."), alan: z.enum(AREAS as [string], "Öğrenme alanını seçin."), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string], "Etkinlik kategorisini seçin."),
  konu: z.string().trim().min(2, "Bir konu seçin veya yazın.").max(120), format: key(FORMATS), sure: key(DURATIONS), malzeme: z.array(key(MATERIAL_PREFS)).max(5), ek: z.array(key(EXTRAS)).max(6), not: z.string().trim().max(400),
}).refine((f) => !(f.malzeme.includes("yok") && f.malzeme.length > 1), "Malzemesiz etkinlik seçildiğinde başka malzeme tercihi seçilemez.");
export type ActForm = z.infer<typeof formSchema>;
export const formKey = (f: ActForm) => JSON.stringify([f.yas, f.alan, f.kategori, f.konu.toLocaleLowerCase("tr"), f.format, f.sure, [...f.malzeme].sort(), [...f.ek].sort(), f.not.toLocaleLowerCase("tr")]);

/** Yazdırılabilir materyal türleri. `gorsel`: çizim olmadan kullanılamaz. */
export const SHEET_KINDS = {
  boyama: { ad: "Boyama sayfası", gorsel: true, min: 1, max: 1 }, eslestirme: { ad: "Eşleştirme", gorsel: true, min: 3, max: 5 }, "kes-yapistir": { ad: "Kes-yapıştır", gorsel: true, min: 4, max: 8 }, kart: { ad: "Kart seti", gorsel: true, min: 2, max: 12 },
  gozlem: { ad: "Gözlem sayfası", gorsel: false, min: 2, max: 5 }, deney: { ad: "Deney çalışma sayfası", gorsel: false, min: 0, max: 0 }, sayi: { ad: "Sayma çalışması", gorsel: true, min: 3, max: 5 }, sirala: { ad: "Hikâye sıralama", gorsel: true, min: 3, max: 6 }, ciz: { ad: "Çizim sayfası", gorsel: false, min: 0, max: 0 },
} as const;
export type SheetKind = keyof typeof SHEET_KINDS;
const s = (n: number) => z.string().trim().max(n), list = (n: number, max: number) => z.array(s(n)).max(max);
export const itemSchema = z.object({ label: s(60), text: s(200), image: s(120), pair_label: s(60), pair_image: s(120), group: s(40), count: z.number().int().min(0).max(10) });
export const printableSchema = z.object({ type: key(SHEET_KINDS), title: s(90), instruction: s(240), image: s(160), groups: list(40, 3), items: z.array(itemSchema).max(12) });
export type Printable = z.infer<typeof printableSchema>;
export const VISUAL_PATH = /^g\/[0-9a-f-]{36}\/[0-9a-z-]+\.(png|jpg)$/;
export const dataSchema = z.object({
  description: s(600), duration: z.number().int().min(5).max(120), group_type: s(80), environment: s(80), tags: list(40, 12), materials: list(200, 25), learning_objectives: list(300, 8), preparation: s(1500),
  implementation_steps: z.array(z.object({ title: s(120), description: s(1200), minutes: z.number().int().min(0).max(60) })).max(14), teacher_guidance: s(2500), assessment_questions: list(300, 10), observation: list(300, 8),
  adaptations: z.object({ simplification: s(900), enrichment: s(900), individual_support: s(900) }), family_participation: s(1500), safety_notes: list(400, 12), printable_materials: z.array(printableSchema).max(6),
  source_references: list(300, 8), originality_note: s(600), seo: z.object({ title: s(70), description: s(170) }), cover: z.object({ subject: s(160), color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
  /** Çizim konusu → görsel kütüphanesindeki yol */
  images: z.record(s(160), z.string().regex(VISUAL_PATH)),
  /** Öğretmenin Tasarla'dan eklediği hazır sayfalar (sahne) ayrı durur. */
  scene: z.unknown().optional(),
  maarif: z.object({ version: z.uuid().nullable(), outcomes: z.array(z.object({ id: z.uuid(), components: z.array(z.uuid()).max(12), why: s(500) })).max(4), items: z.array(z.uuid()).max(12) }),
});
export type ActData = z.infer<typeof dataSchema>;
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

/** Yapay zekâdan istenen yapı. Resmî metin istenmez; yalnızca verilen kodlardan seçim istenir. Sınırlar sonradan uygulanır. */
const str = z.string(), strs = z.array(z.string());
export const aiSchema = z.object({
  title: str, description: str, duration: z.number(), group_type: str, environment: str, tags: strs, materials: strs, learning_objectives: strs, preparation: str,
  implementation_steps: z.array(z.object({ title: str, description: str, minutes: z.number() })), teacher_guidance: str, assessment_questions: strs, observation: strs,
  adaptations: z.object({ simplification: str, enrichment: str, individual_support: str }), family_participation: str, safety_notes: strs,
  printable_materials: z.array(z.object({ type: z.enum(Object.keys(SHEET_KINDS) as [SheetKind]), title: str, instruction: str, image: str, groups: strs, items: z.array(z.object({ label: str, text: str, image: str, pair_label: str, pair_image: str, group: str, count: z.number() })) })),
  originality_note: str, seo: z.object({ title: str, description: str }), cover_subject: str,
  maarif_mappings: z.array(z.object({ outcome_code: str, process_component_letters: strs, relationship_explanation: str })), program_item_codes: strs,
});
export type AiOut = z.infer<typeof aiSchema>;
export const visualUrl = (p: string) => (p.startsWith("g/") ? `/api/gorsel/${p}` : undefined);
