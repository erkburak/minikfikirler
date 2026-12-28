import "server-only";
/** Model listesi her zaman sağlayıcıdan, seçilen anahtarla alınır. Buradaki tablo yalnızca fiyat ve açıklama ekler; listede olmayan model gösterilmez.
 *  Fiyatlar 28.12.2026'da sağlayıcıların resmî fiyat sayfalarından alındı (ABD doları, 1 milyon token; çizimde 1024x1024 görsel başına). */
export const PRICES_AT = "28.12.2026";
export type ModelInfo = { id: string; ad: string; not?: string; oneri?: boolean; input?: number; output?: number; image?: number };
export type ModelList = { text: ModelInfo[]; image: ModelInfo[]; fiyatTarihi: string };
type Row = { not?: string; oneri?: boolean; p?: [number, number]; image?: number; /** Duyurulmuş fiyat değişikliği */ next?: { from: string; p: [number, number] } };
const CATALOG: Record<string, Record<string, Row>> = {
  gemini: {
    "gemini-3.5-flash-lite": { oneri: true, not: "Ekonomik; günlük etkinlik üretimi için iyi bir başlangıç", p: [0.3, 2.5] },
    "gemini-3.1-flash-lite": { not: "Daha ucuz, bir önceki kuşak", p: [0.25, 1.5] },
    "gemini-2.5-flash-lite": { not: "En ucuz, eski kuşak", p: [0.1, 0.4] },
    "gemini-3.8-flash": { not: "Daha nitelikli, daha pahalı", p: [0.75, 3.75], next: { from: "2027-01-01", p: [1.5, 7.5] } },
    "gemini-3.6-flash": { p: [0.75, 3.75], next: { from: "2027-01-01", p: [1.5, 7.5] } },
    "gemini-4-hydrogen": { p: [1.5, 7.5] }, "gemini-helium": { p: [1.5, 7.5] }, "gemini-4-neon": { not: "Pahalı", p: [3, 15] }, "gemini-4-carbon": { not: "Çok pahalı", p: [4, 20] }, "gemini-3-flash-preview": { p: [0.5, 3] },
    "gemini-3.1-flash-lite-image": { oneri: true, not: "Ekonomik çizim", image: 0.0336 }, "gemini-nano-banana-3": { image: 0.0336 }, "gemini-nano-banana-2.1": { image: 0.0336 }, "gemini-3.1-flash-image": { image: 0.067 }, "gemini-3-pro-image": { not: "Pahalı", image: 0.134 }, "gemini-2.5-flash-image": { not: "15 Mart 2027'de kapanıyor", image: 0.039 },
  },
  openai: {
    "gpt-6-luna": { oneri: true, not: "Ekonomik; günlük etkinlik üretimi için iyi bir başlangıç", p: [0.1, 0.5] }, "gpt-5.6-luna": { p: [0.2, 1.2] }, "gpt-5.4-nano": { p: [0.2, 1.25] }, "gpt-4o-mini": { not: "Eski kuşak", p: [0.15, 0.6] }, "gpt-4.1-mini": { not: "Eski kuşak", p: [0.4, 1.6] }, "gpt-5.4-mini": { p: [0.75, 4.5] },
    "gpt-6.1-terra": { not: "Daha nitelikli, daha pahalı", p: [1, 5] }, "gpt-6.2-sol": { not: "Pahalı", p: [2, 10] }, "gpt-6.1-sol": { not: "Pahalı", p: [2, 10] }, "gpt-6-sol": { not: "Pahalı", p: [2, 10] }, "gpt-6.3-astra": { not: "Çok pahalı", p: [8, 40] }, "gpt-6.2-astra": { not: "Çok pahalı", p: [8, 40] },
    // OpenAI çizimde kaliteyi kendisi seçer; maliyet eksik görünmesin diye en yüksek kalitenin fiyatı yazılır.
    "gpt-image-2.5-flare": { oneri: true, not: "En çok bu kadar tutar", image: 0.0527 }, "gpt-image-2.5-sunburst": { not: "En çok bu kadar tutar", image: 0.0527 }, "gpt-image-2.6-flare": { not: "En çok bu kadar tutar", image: 0.0527 }, "gpt-image-2.6-sunburst": { not: "En çok bu kadar tutar", image: 0.0527 }, "gpt-image-2": { not: "En çok bu kadar tutar", image: 0.2107 },
  },
  anthropic: {
    "claude-haiku-5-5": { oneri: true, not: "Ekonomik; günlük etkinlik üretimi için iyi bir başlangıç", p: [0.1, 0.5] }, "claude-haiku-4-5": { p: [1, 5] }, "claude-sonnet-5-6": { not: "Daha nitelikli, daha pahalı", p: [2, 10] }, "claude-sonnet-5-5": { p: [2, 10] }, "claude-opus-5-6": { not: "Pahalı", p: [4, 20] }, "claude-opus-5-5": { not: "Pahalı", p: [4, 20] }, "claude-fable-5-2": { not: "Çok pahalı", p: [8, 40] },
  },
};
const DATED = /-(\d{4}-\d{2}-\d{2}|\d{8})$/, IMAGE = /image|banana/;
// Metin üretmeyen (ses, gömme, robot, arama vb.) modeller etkinlik yazamaz.
const OTHER = /embed|tts|audio|live|realtime|transcribe|whisper|moderation|robotics|computer|imagen|veo|lyria|aqa|search|research|codex|instruct|customtools|translate|dall-e|sora/;
const TEXT: Record<string, RegExp> = { gemini: /^gem/, openai: /^(gpt-|chatgpt-|o\d)/, anthropic: /^claude-/ };
export function buildList(provider: string, found: { id: string; ad?: string }[], now = new Date()): ModelList {
  const ids = new Set(found.map((m) => m.id)), today = now.toISOString().slice(0, 10), text: ModelInfo[] = [], image: ModelInfo[] = [];
  for (const m of found) {
    const base = m.id.replace(DATED, ""); if (base !== m.id && ids.has(base)) continue; // aynı modelin tarihli kopyası
    const c = CATALOG[provider]?.[m.id] ?? CATALOG[provider]?.[base], [input, output] = (c?.next && today >= c.next.from ? c.next.p : c?.p) ?? [], x: ModelInfo = { id: m.id, ad: m.ad || m.id, not: c?.not, oneri: c?.oneri };
    if (OTHER.test(m.id) || !TEXT[provider]?.test(m.id)) continue;
    if (IMAGE.test(m.id)) { if (provider !== "anthropic") image.push({ ...x, image: c?.image }); } else text.push({ ...x, input, output });
  }
  const sort = (l: ModelInfo[]) => l.sort((a, b) => Number(!!b.oneri) - Number(!!a.oneri) || (a.output ?? a.image ?? 1e9) - (b.output ?? b.image ?? 1e9) || a.id.localeCompare(b.id));
  return { text: sort(text), image: sort(image), fiyatTarihi: PRICES_AT };
}
