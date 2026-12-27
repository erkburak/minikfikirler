import "server-only";
export type AiReply = { text: string; input: number; output: number };
export type AiCall = { key: string; model: string; system: string; prompt: string; maxTokens: number; timeout?: number; /** Verilirse yanıtın bu JSON şemasına uyması istenir. */ schema?: Record<string, unknown> };
export type AiProvider = { ad: string; call: (a: AiCall) => Promise<AiReply> };
export class AiError extends Error { constructor(m: string, readonly retry = false) { super(m); } }
async function once(url: string, headers: Record<string, string>, body: object, timeout: number) {
  let r: Response;
  try { r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(timeout), cache: "no-store" }); }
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
/** Yeni sağlayıcı eklemek için bu nesneye bir kayıt eklemek ve ai_provider_settings kısıtını genişletmek yeterlidir. */
export const PROVIDERS: Record<string, AiProvider> = {
  openai: { ad: "OpenAI", call: async ({ key, model, system, prompt, maxTokens, timeout, schema }) => { const j = await post(`${openaiUrl()}/chat/completions`, { authorization: `Bearer ${key}` }, { model, max_completion_tokens: maxTokens, messages: [{ role: "system", content: system }, { role: "user", content: prompt }], ...(schema ? { response_format: { type: "json_schema", json_schema: { name: "yanit", strict: true, schema } } } : {}) }, timeout), c = j.choices?.[0]; if (c?.message?.refusal) throw new AiError("Sağlayıcı bu isteği yanıtlamadı"); if (c?.finish_reason === "length") throw new AiError("Yanıt yarıda kesildi"); return { text: c?.message?.content ?? "", input: j.usage?.prompt_tokens ?? 0, output: j.usage?.completion_tokens ?? 0 }; } },
  anthropic: { ad: "Claude (Anthropic)", call: async ({ key, model, system, prompt, maxTokens, timeout }) => { const j = await post("https://api.anthropic.com/v1/messages", { "x-api-key": key, "anthropic-version": "2023-06-01" }, { model, max_tokens: maxTokens, system, messages: [{ role: "user", content: prompt }] }, timeout); return { text: (j.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join(""), input: j.usage?.input_tokens ?? 0, output: j.usage?.output_tokens ?? 0 }; } },
  gemini: { ad: "Gemini (Google)", call: async ({ key, model, system, prompt, maxTokens, timeout, schema }) => { const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { "x-goog-api-key": key }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens, ...(schema ? { responseMimeType: "application/json" } : {}) } }, timeout); return { text: (j.candidates?.[0]?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join(""), input: j.usageMetadata?.promptTokenCount ?? 0, output: (j.usageMetadata?.candidatesTokenCount ?? 0) + (j.usageMetadata?.thoughtsTokenCount ?? 0) }; } },
};
/** OpenAI görsel üretimi. Görsel, base64 olarak döner; dışarıdaki bir adrese bağlanılmaz. */
export async function openaiImage(a: { key: string; model: string; prompt: string }): Promise<Uint8Array> {
  const j = await post(`${openaiUrl()}/images/generations`, { authorization: `Bearer ${a.key}` }, { model: a.model, prompt: a.prompt, size: "1024x1024", n: 1 }, 110_000), b = j.data?.[0]?.b64_json;
  if (typeof b !== "string") throw new AiError("Görsel yanıtı okunamadı"); return new Uint8Array(Buffer.from(b, "base64"));
}
