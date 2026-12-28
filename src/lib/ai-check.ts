export const CHECK_AREAS = { yas: "Yaşa uygunluk", guvenlik: "Güvenlik", pedagoji: "Pedagoji", dil: "Dil ve anlaşılırlık", materyal: "Materyal ve sayfalar", maarif: "Maarif Modeli eşleştirmesi" } as const;
/** Yayını engelleyen başlıkların düzeltme notları; öneriler yalnızca sorun varken eklenir. */
export const checkNotes = (c: Pick<AiCheck, "basliklar" | "oneriler">): string[] => { const bad = c.basliklar.filter((b) => !b.uygun).map((b) => `${CHECK_AREAS[b.alan]}: ${b.not}`); return bad.length ? [...bad, ...c.oneriler.map((o) => `Öneri: ${o}`)] : []; };
export type AiCheck = { basliklar: { alan: keyof typeof CHECK_AREAS; uygun: boolean; not: string }[]; ozet: string; oneriler: string[]; model: string; at: string };
