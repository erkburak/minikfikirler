export const CHECK_AREAS = { yas: "Yaşa uygunluk", guvenlik: "Güvenlik", pedagoji: "Pedagoji", dil: "Dil ve anlaşılırlık", materyal: "Materyal ve sayfalar", maarif: "Maarif Modeli eşleştirmesi" } as const;
export type AiCheck = { basliklar: { alan: keyof typeof CHECK_AREAS; uygun: boolean; not: string }[]; ozet: string; oneriler: string[]; model: string; at: string };
