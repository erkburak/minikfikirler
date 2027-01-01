"use server";
import { z } from "zod";
import { ART } from "@/scene/art";
import { DAILY, DAYS } from "@/lib/plans";
import { planSchemas } from "@/lib/plan-sema";
import { ENDINGS, PAGES } from "@/lib/stories";
import { storySchema } from "@/lib/story-sema";
import { AGES, type Result } from "@/lib/utils";
import { getContentById, getDetails, listContents } from "../contents";
import { activeVersion, approvedFor, findTargets, getComponents, getOutcomes, versionLabel } from "../maarif";
import { parseJson, runAi, veri } from "../ai/run";
import { createPlanFrom, createStory } from "./work";

const age = z.enum(["36-48", "48-60", "60-72"]), BAD = { ok: false as const, error: "Eksik veya geçersiz bilgi var. Kontrol edip tekrar deneyin." };
const ADAPT = { kolay: "daha kolay hâle getir", zor: "daha zor hâle getir", "36-48": "36-48 ay grubuna uyarla", "48-60": "48-60 ay grubuna uyarla", "60-72": "60-72 ay grubuna uyarla", fark: "destek gerektiren, beklenen ve ileri düzey için üç ayrı uygulamayla farklılaştır", az: "sınıfta bulunan en az malzemeyle uygulanabilir hâle getir" } as const;
/** Yapay zekâya yalnızca doğrulanmış resmî kayıtlar ve onaylı içerikler verilir. Kod ve kaynak, yanıta sistem tarafından eklenir. */
type AiRef = { kaynak: string; ciktilar: { code: string; title: string }[] };
async function context(ids: string[], yas: string) {
  const v = await activeVersion(); if (!v || !ids.length) return null; const { outcomes } = await getOutcomes(v.id, yas), list = outcomes.filter((o) => ids.includes(o.id)); if (list.length !== new Set(ids).size) return null;
  const [comps, t] = await Promise.all([getComponents(v.id, ids), findTargets(ids, null, [])]), items = t.contents.length ? (await listContents({ ids: t.contents.slice(0, 150), yas, limit: 8 })).items : [];
  return { ref: { kaynak: versionLabel(v), ciktilar: list.map((o) => ({ code: o.code, title: o.title })) } as AiRef, log: { version: v.id, codes: list.map((o) => o.code) }, plan: { surum: v.id, ciktilar: list.map((o) => o.id), bilesenler: [] as string[] }, text: JSON.stringify({ ogrenmeCiktilari: list.map((o) => ({ ifade: o.title, surecBilesenleri: comps.filter((c) => c.learning_outcome_id === o.id && c.age === yas).map((c) => c.title) })), onayliEtkinlikler: items.map((c) => ({ ad: c.title, ozet: c.summary })) }) };
}
export async function adaptContent(input: { id: string; how: string }): Promise<Result<{ text: string; ref: AiRef | null; ageChanged: boolean }>> {
  const p = z.object({ id: z.uuid(), how: z.enum(Object.keys(ADAPT) as [keyof typeof ADAPT]) }).safeParse(input); if (!p.success) return BAD;
  const c = await getContentById(p.data.id), d = c && (await getDetails(c.id)); if (!d) return { ok: false, error: "Bu içeriği açma yetkiniz yok." };
  const m = await approvedFor("icerik", c!.id), ageChanged = age.safeParse(p.data.how).success && !c!.age_groups.includes(p.data.how);
  const r = await runAi("etkinlik-uyarlama", `Aşağıdaki etkinliği ${ADAPT[p.data.how]}. Sırasıyla Amaç, Malzemeler, Uygulama ve Dikkat başlıklarıyla en fazla 300 sözcük yaz.${m ? " Etkinliğin ilgili olduğu öğrenme çıktılarından uzaklaşma." : ""}\n${veri(JSON.stringify({ baslik: c!.title, ozet: c!.summary, yas: c!.age_groups, sure: c!.duration_min, icerik: d.body, ogrenmeCiktilari: m?.outcomes.map((o) => o.title) }))}`, (t) => t.replace(/[*#`]/g, ""), 6000, m ? { version: m.version.id, codes: m.outcomes.map((o) => o.code) } : undefined);
  return r.ok ? { ok: true, data: { text: r.data, ageChanged, ref: m?.outcomes.length ? { kaynak: versionLabel(m.version), ciktilar: m.outcomes.map((o) => ({ code: o.code, title: o.title })) } : null } } : r;
}
export async function suggestActivities(input: { cikti: string; yas: string; not: string }): Promise<Result<{ text: string; ref: AiRef }>> {
  const p = z.object({ cikti: z.uuid(), yas: age, not: z.string().trim().max(300) }).safeParse(input); if (!p.success) return BAD; const c = await context([p.data.cikti], p.data.yas); if (!c) return { ok: false, error: "Bu öğrenme çıktısı seçilen yaş grubunda doğrulanmış olarak bulunmuyor." };
  const r = await runAi("etkinlik-onerisi", `${AGES[p.data.yas]} grubu için verilen öğrenme çıktısını destekleyen üç kısa etkinlik fikri yaz. Onaylı etkinlik verilmişse fikirlerden birini ona dayandır ve adını an. Her fikirde ad, malzeme, uygulama ve gözlenecek davranış bulunsun; toplam en fazla 300 sözcük. Resmî ifadeyi değiştirme, yeni öğrenme çıktısı ekleme.\n${veri(c.text)}\n${veri(`Öğretmenin notu: ${p.data.not || "yok"}`)}`, (t) => t.replace(/[*#`]/g, ""), 6000, c.log);
  return r.ok ? { ok: true, data: { text: r.data, ref: c.ref } } : r;
}
export async function parentMessage(input: { konu: string; ton: string }): Promise<Result<string>> {
  const p = z.object({ konu: z.string().trim().min(3).max(600), ton: z.enum(["sicak", "resmi", "kisa"]) }).safeParse(input); if (!p.success) return BAD;
  return runAi("veli-mesaji", `Velilere gönderilecek bir bilgilendirme metni yaz. Üslup: ${{ sicak: "sıcak ve samimi", resmi: "resmî ve nazik", kisa: "çok kısa, mesajlaşma uygulamasına uygun" }[p.data.ton]}. "Değerli ailemiz," diye başla. Belirli bir çocuğun adını veya özel bilgisini yazma. Bilmediğin tarih ve saat için boşluk bırak.\n${veri(p.data.konu)}`, (t) => t.replace(/[*#`]/g, ""), 3000);
}
export async function suggestPlan(input: { tema: string; yas: string; tur: string; not: string; cikti?: string }): Promise<Result<{ id: string }>> {
  const p = z.object({ tema: z.string().trim().min(2).max(120), yas: age, tur: z.enum(["gunluk", "haftalik"]), not: z.string().max(500), cikti: z.union([z.uuid(), z.literal("")]).optional() }).safeParse(input); if (!p.success) return BAD;
  const m = p.data.cikti ? await context([p.data.cikti], p.data.yas) : null; if (p.data.cikti && !m) return { ok: false, error: "Bu öğrenme çıktısı seçilen yaş grubunda doğrulanmış olarak bulunmuyor." };
  const { tema, yas, tur } = p.data, shape = tur === "gunluk" ? `{${DAILY.filter(([k]) => k !== "ciktilar").map(([k, n]) => `"${k}": "${n}"`).join(", ")}}` : `{"konu": "haftanın konusu", "gunler": [${DAYS.map((d) => `["${d} etkinliği 1", "${d} etkinliği 2"]`).join(", ")}], "notlar": "kısa öğretmen notu"}`;
  const r = await runAi("plan-yardimcisi", `${AGES[yas]} grubu için ${tur === "gunluk" ? "bir günlük" : "beş günlük (her güne 2-3 etkinlik)"} plan önerisi hazırla.${m ? " Plan, verilen öğrenme çıktısını desteklesin; uygun olduğunda onaylı etkinliklerden yararlan ve adını an." : ""} Yalnızca şu yapıda geçerli JSON döndür, tüm değerler düz metin olsun: ${shape}\n${veri(`Tema: ${tema}. Öğretmenin notu: ${p.data.not || "yok"}`)}${m ? `\n${veri(m.text)}` : ""}`, (t) => {
    const j = parseJson(t) as Record<string, unknown>;
    if (tur === "gunluk") return planSchemas.gunluk.parse({ ...Object.fromEntries(DAILY.map(([k]) => [k, k === "ciktilar" ? "" : Array.isArray(j[k]) ? (j[k] as unknown[]).join("\n") : String(j[k] ?? "")])), ...(m ? { maarif: m.plan } : {}) });
    return planSchemas.haftalik.parse({ ...(m ? { maarif: m.plan } : {}), konu: String(j.konu ?? tema), notlar: String(j.notlar ?? ""), gunler: z.array(z.array(z.string())).length(5).parse(j.gunler).map((g) => g.slice(0, 8).map((text) => ({ id: crypto.randomUUID(), text: text.slice(0, 600) }))) });
  }, 6000, m?.log);
  return r.ok ? createPlanFrom({ type: tur, title: `${tema} (yapay zekâ taslağı)`.slice(0, 160), data: r.data, age: yas }) : r;
}
export async function writeStory(input: { konu: string; yas: string; karakterler: string; uzunluk: string; deger: string; son: string }): Promise<Result<{ id: string }>> {
  const p = z.object({ konu: z.string().trim().min(2, "Konu").max(200), yas: age, karakterler: z.string().max(300), uzunluk: z.enum(["kisa", "orta", "uzun"]), deger: z.string().max(100), son: z.enum(["mutlu", "ogretici", "acik", "komik"]) }).safeParse(input); if (!p.success) return BAD;
  const d = p.data, n = PAGES[d.uzunluk], arts = Object.entries(ART).map(([k, a]) => `${k}=${a.name}`).join(", ");
  const r = await runAi("hikaye", `${AGES[d.yas]} grubu için özgün bir çocuk hikâyesi yaz. ${n} sayfa olsun, her sayfada 2-4 kısa cümle bulunsun. ${ENDINGS[d.son]} ile bitsin. Var olan masal veya çizgi film karakterlerini kullanma. Yalnızca geçerli JSON döndür: {"baslik": "...", "sayfalar": [{"metin": "...", "art": "çizim anahtarı"}]}. art yalnızca şunlardan biri olabilir: ${arts}\n${veri(`Konu: ${d.konu}. Karakterler: ${d.karakterler || "sen seç"}. Hissettirilecek değer: ${d.deger || "yok"}`)}`, (t) => {
    const j = z.object({ baslik: z.string().min(1).max(150), sayfalar: z.array(z.object({ metin: z.string().min(1).max(2500), art: z.string() })).min(2).max(20) }).parse(parseJson(t));
    return { title: j.baslik, data: storySchema.parse({ ...d, sayfalar: j.sayfalar.map((s) => ({ metin: s.metin, art: Object.hasOwn(ART, s.art) ? s.art : "kitap" })) }) };
  });
  return r.ok ? createStory({ ...r.data, isAi: true }) : r;
}
