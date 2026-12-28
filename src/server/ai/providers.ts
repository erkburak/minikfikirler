import "server-only";
export type AiReply = { text: string; input: number; output: number };
export type AiCall = { key: string; model: string; system: string; prompt: string; maxTokens: number; timeout?: number; /** Verilirse yanıtın bu JSON şemasına uyması istenir. */ schema?: Record<string, unknown>; /** Modelin bakacağı PNG görseller */ images?: Uint8Array[] };
const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
export type AiProvider = { ad: string; call: (a: AiCall) => Promise<AiReply> };
export class AiError extends Error { constructor(m: string, readonly retry = false) { super(m); } }
async function once(url: string, headers: Record<string, string>, body: object | null, timeout: number) {
  let r: Response;
  try { r = await fetch(url, { ...(body ? { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) } : { headers }), signal: AbortSignal.timeout(timeout), cache: "no-store" }); }
  catch (e) { const late = (e as Error).name === "TimeoutError"; throw new AiError(late ? "Yanıt süresi aşıldı" : "Sağlayıcıya ulaşılamadı", !late); }
  const j = await r.json().catch(() => ({}));
  // Kota bitmesi de 429 döner ama tekrar denemek işe yaramaz.
  if (!r.ok) throw new AiError(`HTTP ${r.status}: ${String(j?.error?.message ?? "bilinmeyen hata").slice(0, 200)}`, (r.status === 429 && j?.error?.code !== "insufficient_quota") || r.status >= 500);
  return j;
}
/** Geçici hatalarda (yoğunluk, sunucu hatası, bağlantı) artan aralıkla en çok iki kez yeniden dener. */
async function post(url: string, headers: Record<string, string>, body: object, timeout = 55_000) {
  for (let i = 0; ; i++) try { return await once(url, headers, body, timeout); } catch (e) { if (!(e instanceof AiError) || !e.retry || i >= 2) throw e; await new Promise((ok) => setTimeout(ok, 800 * 3 ** i)); }
}
const openaiUrl = () => (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
export const geminiKok = () => (process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
const geminiUrl = (model: string) => `${geminiKok()}/models/${encodeURIComponent(model)}:generateContent`;
type GeminiPart = { text?: string; thought?: boolean; inlineData?: { data?: string } };
function geminiParts(j: { promptFeedback?: { blockReason?: string }; candidates?: { finishReason?: string; content?: { parts?: GeminiPart[] } }[] }): GeminiPart[] {
  const c = j.candidates?.[0]; if (c?.finishReason === "MAX_TOKENS") throw new AiError("Yanıt yarıda kesildi");
  if (j.promptFeedback?.blockReason || (c?.finishReason && c.finishReason !== "STOP" && !c.content?.parts?.length)) throw new AiError("Sağlayıcı bu isteği yanıtlamadı"); return c?.content?.parts ?? [];
}
/** Yeni sağlayıcı eklemek için bu nesneye bir kayıt eklemek ve ai_provider_settings kısıtını genişletmek yeterlidir. */
export const PROVIDERS: Record<string, AiProvider> = {
  openai: { ad: "OpenAI", call: async ({ key, model, system, prompt, maxTokens, timeout, schema, images }) => { const j = await post(`${openaiUrl()}/chat/completions`, { authorization: `Bearer ${key}` }, { model, max_completion_tokens: maxTokens, messages: [{ role: "system", content: system }, { role: "user", content: images?.length ? [{ type: "text", text: prompt }, ...images.map((u) => ({ type: "image_url", image_url: { url: `data:image/png;base64,${b64(u)}` } }))] : prompt }], ...(schema ? { response_format: { type: "json_schema", json_schema: { name: "yanit", strict: true, schema } } } : {}) }, timeout), c = j.choices?.[0]; if (c?.message?.refusal) throw new AiError("Sağlayıcı bu isteği yanıtlamadı"); if (c?.finish_reason === "length") throw new AiError("Yanıt yarıda kesildi"); return { text: c?.message?.content ?? "", input: j.usage?.prompt_tokens ?? 0, output: j.usage?.completion_tokens ?? 0 }; } },
  anthropic: { ad: "Claude (Anthropic)", call: async ({ key, model, system, prompt, maxTokens, timeout, images }) => { const j = await post("https://api.anthropic.com/v1/messages", { "x-api-key": key, "anthropic-version": "2023-06-01" }, { model, max_tokens: maxTokens, system, messages: [{ role: "user", content: images?.length ? [...images.map((u) => ({ type: "image", source: { type: "base64", media_type: "image/png", data: b64(u) } })), { type: "text", text: prompt }] : prompt }] }, timeout); return { text: (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join(""), input: j.usage?.input_tokens ?? 0, output: j.usage?.output_tokens ?? 0 }; } },
  gemini: { ad: "Gemini (Google)", call: async ({ key, model, system, prompt, maxTokens, timeout, schema, images }) => {
    const ask = (text: string, format: object) => post(geminiUrl(model), { "x-goog-api-key": key }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [...(images ?? []).map((u) => ({ inlineData: { mimeType: "image/png", data: b64(u) } })), { text }] }], generationConfig: { maxOutputTokens: maxTokens, ...format } }, timeout);
    let j;
    try { j = await ask(prompt, schema ? { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } } } : {}); }
    // Gemini büyük şemaları 400 ile geri çevirebilir; o zaman şema metin olarak verilir. Yanıt her durumda uygulamada yeniden doğrulanır.
    catch (e) { if (!schema || !(e instanceof AiError) || !e.message.startsWith("HTTP 400") || /api key/i.test(e.message)) throw e; j = await ask(`${prompt}\n\nYanıtın yalnızca şu JSON şemasına uyan tek bir JSON nesnesi olsun:\n${JSON.stringify(schema)}`, { responseMimeType: "application/json" }); }
    return { text: geminiParts(j).filter((p) => !p.thought).map((p) => p.text ?? "").join(""), input: j.usageMetadata?.promptTokenCount ?? 0, output: (j.usageMetadata?.candidatesTokenCount ?? 0) + (j.usageMetadata?.thoughtsTokenCount ?? 0) };
  } },
};
export type Oran = "1:1" | "3:2" | "16:9";
type ImageCall = (a: { key: string; model: string; prompt: string; oran?: Oran; /** Karakteri tutarlı çizmek için örnek PNG (yalnızca Gemini) */ ornek?: Uint8Array }) => Promise<Uint8Array>;
const bytes = (b: unknown) => { if (typeof b !== "string" || !b) throw new AiError("Görsel yanıtı okunamadı"); return new Uint8Array(Buffer.from(b, "base64")); };
/** Görseller base64 olarak döner; dışarıdaki bir adrese bağlanılmaz. */
export const IMAGE_PROVIDERS: Record<string, ImageCall> = {
  openai: async (a) => {
    const j = await post(`${openaiUrl()}/images/generations`, { authorization: `Bearer ${a.key}` }, { model: a.model, prompt: a.prompt, size: a.oran && a.oran !== "1:1" ? "1536x1024" : "1024x1024", n: 1 }, 110_000); return bytes(j.data?.[0]?.b64_json);
  },
  gemini: async (a) => {
    const j = await post(geminiUrl(a.model), { "x-goog-api-key": a.key }, { contents: [{ role: "user", parts: [...(a.ornek ? [{ inlineData: { mimeType: "image/png", data: b64(a.ornek) } }] : []), { text: a.prompt }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio: a.oran ?? "1:1" } } }, 110_000); return bytes(geminiParts(j).find((p) => !p.thought && p.inlineData?.data)?.inlineData?.data);
  },
};
type Found = { id: string; ad?: string };
/** Anahtarın erişebildiği modeller. Listeleme ücretsizdir, token harcamaz. */
export async function fetchModels(provider: string, key: string): Promise<Found[]> {
  const out: Found[] = []; let next = "";
  for (let i = 0; i < 5; i++) {
    if (provider === "gemini") {
      const j = await once(`${geminiKok()}/models?pageSize=1000${next && `&pageToken=${encodeURIComponent(next)}`}`, { "x-goog-api-key": key }, null, 15_000);
      for (const m of (j.models ?? []) as { name: string; displayName?: string; supportedGenerationMethods?: string[] }[]) if (m.supportedGenerationMethods?.includes("generateContent")) out.push({ id: m.name.replace(/^models\//, ""), ad: m.displayName });
      next = j.nextPageToken ?? "";
    } else if (provider === "anthropic") {
      const j = await once(`https://api.anthropic.com/v1/models?limit=1000${next && `&after_id=${encodeURIComponent(next)}`}`, { "x-api-key": key, "anthropic-version": "2023-06-01" }, null, 15_000);
      for (const m of (j.data ?? []) as { id: string; display_name?: string }[]) out.push({ id: m.id, ad: m.display_name }); next = j.has_more ? j.last_id : "";
    } else {
      const j = await once(`${openaiUrl()}/models${next && `?after=${encodeURIComponent(next)}`}`, { authorization: `Bearer ${key}` }, null, 15_000);
      for (const m of (j.data ?? []) as { id: string }[]) out.push({ id: m.id }); next = j.has_more ? j.last_id : "";
    }
    if (!next) break;
  }
  return out;
}
