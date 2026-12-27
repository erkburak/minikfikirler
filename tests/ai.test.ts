import { afterEach, expect, it, vi } from "vitest";
import { PROVIDERS } from "@/server/ai/providers";
import { parseJson } from "@/server/ai/run";
const call = async (p: string, status: number, body: object) => { const f = vi.fn(async (_url: string, _init: RequestInit) => { void _url; void _init; return new Response(JSON.stringify(body), { status }); }); vi.stubGlobal("fetch", f); const r = PROVIDERS[p].call({ key: "gizli", model: "model-x", system: "s", prompt: "p", maxTokens: 50 }); return { r, f }; };
afterEach(() => vi.unstubAllGlobals());
it("üç sağlayıcının yanıtını ve token sayısını okur, anahtarı adrese koymaz", async () => {
  for (const [p, b] of [["anthropic", { content: [{ type: "text", text: "Merhaba" }], usage: { input_tokens: 5, output_tokens: 7 } }], ["openai", { choices: [{ message: { content: "Merhaba" } }], usage: { prompt_tokens: 5, completion_tokens: 7 } }], ["gemini", { candidates: [{ content: { parts: [{ text: "düşünce", thought: true }, { text: "Merhaba" }] } }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 4, thoughtsTokenCount: 3 } }]] as const) {
    const { r, f } = await call(p, 200, b); expect(await r).toEqual({ text: "Merhaba", input: 5, output: 7 }); expect(f.mock.calls[0][0]).not.toContain("gizli"); expect(String(f.mock.calls[0][1].body)).not.toContain("gizli");
  }
});
it("sağlayıcı hatasını anlaşılır biçimde iletir", async () => { const { r } = await call("anthropic", 401, { error: { message: "invalid key" } }); await expect(r).rejects.toThrow("HTTP 401: invalid key"); });
it("JSON'u çevresindeki metinden ayıklar, JSON yoksa hata verir", () => { expect(parseJson('İşte: {"a": 1} umarım')).toEqual({ a: 1 }); expect(() => parseJson("yok")).toThrow(); });
