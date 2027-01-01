/** Stüdyo formunun, etkinlik verisinin ve yapay zekâ yanıtının denetimi. Zod yalnızca burada yüklenir; ekranların kullandığı sabitler activity.ts içindedir. */
import { z } from "zod";
import { ACT_CATEGORIES, AGE_KEYS, DURATIONS, EXTRAS, FORMATS, MATERIAL_PREFS, SHEET_KINDS, VISUAL_PATH, type SheetKind } from "./activity.ts";
import { AREAS } from "./maarif.ts";

const key = <T extends object>(o: T) => z.enum(Object.keys(o) as [Extract<keyof T, string>]);
export const formSchema = z.object({
  yas: z.enum(AGE_KEYS, "Yaş grubunu seçin."), alan: z.enum(AREAS as [string], "Öğrenme alanını seçin."), kategori: z.enum(ACT_CATEGORIES.map((c) => c[0]) as [string], "Etkinlik kategorisini seçin."),
  konu: z.string().trim().min(2, "Bir konu seçin veya yazın.").max(120), format: key(FORMATS), sure: key(DURATIONS), malzeme: z.array(key(MATERIAL_PREFS)).max(5), ek: z.array(key(EXTRAS)).max(6), not: z.string().trim().max(400),
}).refine((f) => !(f.malzeme.includes("yok") && f.malzeme.length > 1), "Malzemesiz etkinlik seçildiğinde başka malzeme tercihi seçilemez.");
export type ActForm = z.infer<typeof formSchema>;
const s = (n: number) => z.string().trim().max(n), list = (n: number, max: number) => z.array(s(n)).max(max);
export const itemSchema = z.object({ label: s(60), text: s(200), image: s(120), pair_label: s(60), pair_image: s(120), group: s(40), count: z.number().int().min(0).max(10) });
export const printableSchema = z.object({ type: key(SHEET_KINDS), title: s(90), instruction: s(240), image: s(160), groups: list(40, 3), items: z.array(itemSchema).max(12) });
export type Printable = z.infer<typeof printableSchema>;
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
