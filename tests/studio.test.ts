import { describe, expect, it } from "vitest";
import { AGE_KEYS, emptyData, imageKey, neededImages, SHEET_KINDS, type SheetKind } from "@/lib/activity";
import { dataSchema, formSchema, type ActData, type Printable } from "@/lib/activity-sema";
import { checkActivity, nextStatus, safetyIssues } from "@/lib/activity-check";
import { AREAS } from "@/lib/maarif";
import { activityScene, sheetProblems } from "@/scene/activity-sheets";
import { AI_JSON_SCHEMA, resolveCodes, toData, type Ctx } from "@/server/studio";
import type { AiOut } from "@/lib/activity-sema";

const PNG = "g/00000000-0000-4000-8000-000000000000/a.png";
const good = (p: Partial<ActData> = {}): ActData => ({ ...emptyData(), description: "Çocuklar bahçede buldukları yaprakları inceler ve özelliklerine göre gruplar.", duration: 25, materials: ["Yapraklar", "Büyüteç"], learning_objectives: ["Yaprakları büyüklüğüne göre sıralar."], preparation: "Bahçeden yaprak toplayın.",
  implementation_steps: ["Yaprakları birlikte inceleyin ve gördüklerini anlatmalarını isteyin.", "Büyüteçle damarlarına baksınlar ve karşılaştırsınlar.", "Yaprakları büyüklüğüne göre yan yana sıralasınlar."].map((description, i) => ({ title: `Adım ${i + 1}`, description, minutes: i === 1 ? 9 : 8 })),
  teacher_guidance: "Çocukların sıralama ölçütünü açıklamasına fırsat verin.", assessment_questions: ["Hangi yaprak sana ilginç geldi?", "Yaprakları nasıl sıraladın?"], observation: ["Sıralarken karşılaştırıyor mu?"], adaptations: { simplification: "Üç yaprak kullanın.", enrichment: "İki ölçütle sıralasınlar.", individual_support: "Yan yana birlikte sıralayın." }, safety_notes: ["Bahçede yetişkin gözetimi sağlayın."], ...p });
const ok = { cikti: 1, bilesenli: 1, gecersiz: 0, program: true };
const run = (d: ActData, yas = "48-60", g = ok) => checkActivity({ title: "Yaprak Dedektifleri", yas, data: d, gecerli: g });

describe("etkinlik kalite denetimi", () => {
  it("eksiksiz etkinlik otomatik kontrolden geçer", () => { const d = good({ maarif: { version: null, items: [], outcomes: [{ id: crypto.randomUUID(), components: [], why: "Çocuklar yaprakları gözlemler ve özelliklerini karşılaştırır." }] } }), q = run(d); expect(q.sorunlar.filter((x) => x.seviye !== "bilgi")).toEqual([]); expect(q.puan).toBe(100); expect(nextStatus(q)).toBe("kontrol-gecti"); });
  it("eksik alan varken geçmez", () => { const q = run(good({ safety_notes: [], assessment_questions: [] })); expect(q.eksik).toBe(2); expect(nextStatus(q)).toBe("taslak"); });
  it("geçersiz müfredat kaydı kritik sorundur", () => { const q = run(good(), "48-60", { cikti: 0, bilesenli: 0, gecersiz: 1, program: true }); expect(q.kritik).toBe(1); expect(q.dagilim.maarif).toBe(0); });
  it("eşleştirme yoksa puan verilmez ve açıkça yazılır", () => { const q = run(good(), "48-60", { cikti: 0, bilesenli: 0, gecersiz: 0, program: true }); expect(q.dagilim.maarif).toBe(0); expect(q.sorunlar.some((x) => x.mesaj === "Doğrulanmış eşleştirme bulunamadı.")).toBe(true); });
  it("Bakanlık onayı izlenimi engellenir", () => expect(run(good({ teacher_guidance: "Bu etkinlik MEB onaylıdır." })).kritik).toBe(1));
});
describe("güvenlik kuralları", () => {
  const crit = (t: string, yas = "60-72") => safetyIssues(good({ implementation_steps: [{ title: "", description: t, minutes: 5 }] }), "Deneme", yas).filter((x) => x.seviye === "kritik").length;
  it.each(["Mumu yakın ve gözlemleyin.", "Çakmakla ipi ısıtın.", "Kaynar suyu bardağa dökün.", "Maket bıçağıyla kesin.", "Kabloyu prize takın.", "Tinerle silin.", "Suyu kaynatın.", "Aleve yaklaştırın."])("engeller: %s", (t) => expect(crit(t)).toBeGreaterThan(0));
  it.each(["Mum boya ile boyasınlar.", "Basit bir yol izleyin.", "Ocak ayını konuşun.", "Ateş böceğini taklit edin.", "Çam ağacının iğne yapraklarını inceleyin.", "Yuvarlak çizsinler.", "Civarda gezinin.", "Buz ve suyu karşılaştırın."])("yanlış alarm vermez: %s", (t) => expect(crit(t)).toBe(0));
  it("küçük parça 36-48 ay için kritik, büyükler için uyarıdır", () => { expect(crit("Boncukları ipe dizsinler.", "36-48")).toBe(1); expect(crit("Boncukları ipe dizsinler.", "60-72")).toBe(0); expect(safetyIssues(good({ materials: ["Boncuk"] }), "x", "60-72").length).toBeGreaterThan(0); });
  it("uyarı cümlesi kritik sayılmaz ama bildirilir", () => { const r = safetyIssues(good({ teacher_guidance: "Mum yakmayın, kesinlikle açık alev kullanmayın." }), "x", "60-72"); expect(r.some((x) => x.seviye === "kritik")).toBe(false); expect(r.some((x) => x.seviye === "uyari")).toBe(true); });
});

const ctx = { version: { id: "00000000-0000-4000-8000-000000000001", name: "Program", version: "2024", source_url: "https://example.org" }, outcomes: [{ id: "00000000-0000-4000-8000-000000000002", code: "FAB.1.", title: "Resmî ifade", domain: "Fen", components: [{ id: "00000000-0000-4000-8000-000000000003", code: "a", title: "Bileşen" }] }], items: [{ id: "00000000-0000-4000-8000-000000000004", kind: "deger", code: "D5", name: "Duyarlılık" }] } as unknown as Ctx;
const ai = (p: Partial<AiOut> = {}): AiOut => ({ title: "Yaprak 🍂 Dedektifleri", description: "Açıklama (FAB.1.a) metni.", duration: 25, group_type: "", environment: "", tags: [], materials: ["Yaprak"], learning_objectives: [], preparation: "", implementation_steps: [], teacher_guidance: "", assessment_questions: [], observation: [], adaptations: { simplification: "", enrichment: "", individual_support: "" }, family_participation: "", safety_notes: [], printable_materials: [], originality_note: "", seo: { title: "", description: "" }, cover_subject: "", maarif_mappings: [], program_item_codes: [], ...p });
describe("müfredat kodları", () => {
  it("yalnızca veritabanındaki kodlar kabul edilir", () => { const r = resolveCodes({ maarif_mappings: [{ outcome_code: "FAB.1", process_component_letters: ["a", "z"], relationship_explanation: "Gözlem yaptırır." }, { outcome_code: "FAB.99.", process_component_letters: [], relationship_explanation: "" }], program_item_codes: ["D5", "D77"] }, ctx); expect(r.maarif.outcomes.map((o) => o.id)).toEqual([ctx.outcomes[0].id]); expect(r.maarif.outcomes[0].components).toHaveLength(1); expect(r.maarif.items).toHaveLength(1); expect(r.bad).toEqual(["FAB.1. z", "FAB.99.", "D77"]); });
  it("program yokken hiçbir kod kabul edilmez", () => expect(resolveCodes({ maarif_mappings: [{ outcome_code: "FAB.1.", process_component_letters: [], relationship_explanation: "" }], program_item_codes: [] }, null).maarif).toEqual({ version: null, outcomes: [], items: [] }));
  it("düz metindeki kod ve emoji temizlenir", () => { const f = formSchema.parse({ yas: "48-60", alan: "Fen", kategori: "fen-ve-doga", konu: "Doğa", format: "sinif", sure: "esnek", malzeme: [], ek: [], not: "" }), r = toData(ai(), f, ctx); expect(r.title).toBe("Yaprak Dedektifleri"); expect(r.data.description).not.toMatch(/FAB/); expect(dataSchema.safeParse(r.data).success).toBe(true); });
});
it("OpenAI katı şema kuralına uyar: her nesnede tüm alanlar zorunlu ve ek alan kapalı", () => { const walk = (n: unknown): void => { if (Array.isArray(n)) return n.forEach(walk); if (n && typeof n === "object") { const o = n as Record<string, unknown>; if (o.type === "object") { expect(o.additionalProperties).toBe(false); expect([...(o.required as string[])].sort()).toEqual(Object.keys(o.properties as object).sort()); } Object.values(o).forEach(walk); } }; walk(AI_JSON_SCHEMA); });
describe("form", () => {
  it("her yaş ve her alan kabul edilir", () => { for (const yas of AGE_KEYS) for (const alan of AREAS) expect(formSchema.safeParse({ yas, alan, kategori: "fen-ve-doga", konu: "Su", format: "ikisi", sure: "20-30", malzeme: ["ev"], ek: [], not: "" }).success).toBe(true); });
  it("malzemesiz seçimi başka malzemeyle birleşmez", () => expect(formSchema.safeParse({ yas: "48-60", alan: "Fen", kategori: "fen-ve-doga", konu: "Su", format: "sinif", sure: "esnek", malzeme: ["yok", "ev"], ek: [], not: "" }).success).toBe(false));
});
describe("yazdırılabilir sayfalar", () => {
  const L = "Çok uzun Türkçe öğe adı ğüşıöç ĞÜŞİÖÇ kelebeklerinkiler", sheet = (type: SheetKind, n: number, long: boolean): Printable => ({ type, title: long ? "Ğıüşöç İçin Çok Uzun Bir Sayfa Başlığı Yazıldığında da Taşmamalı mı Acaba" : "Yaprak", instruction: long ? "Çok uzun yönerge. ".repeat(13).slice(0, 240) : "Eşleştir.", image: "çınar yaprağı", groups: long ? [L.slice(0, 40), "Sağlıksız yiyecekler", "Diğer"] : ["Uçar", "Yüzer"], items: Array.from({ length: n }, (_, i) => ({ label: long ? L : `Öğe ${i}`, text: long ? "Uzun bir soru cümlesi. ".repeat(8).slice(0, 200) : "", image: `çizim ${i}`, pair_label: long ? L : "Eş", pair_image: `eş ${i}`, group: "Uçar", count: i + 1 })) });
  for (const type of Object.keys(SHEET_KINDS) as SheetKind[]) it(`${type}: kısa ve uzun metinle taşmaz`, () => { for (const n of new Set([SHEET_KINDS[type].min, SHEET_KINDS[type].max])) for (const long of [false, true]) { const p = sheet(type, type === "boyama" ? 0 : n, long), images = Object.fromEntries(neededImages({ printable_materials: [p] }).map((k) => [imageKey(k), PNG])), sc = activityScene({ printable_materials: [p], images })!; expect(sheetProblems(sc)).toEqual([]); expect(sc.pages.length).toBeGreaterThan(0); expect(JSON.stringify(sc)).not.toContain("Çizim bekleniyor"); expect(sc.pages.every((x) => x.els.some((e) => e.t === "text" && e.text.includes("minikfikirler.com")))).toBe(true); } });
  it("eksik çizim yayını engeller", () => { const q = run(good({ printable_materials: [sheet("kart", 4, false)] })); expect(q.eksik).toBeGreaterThan(0); });
});
