import { afterEach, expect, it, vi } from "vitest";
import { fetchModels, IMAGE_PROVIDERS, PROVIDERS } from "@/server/ai/providers";
import { buildList } from "@/server/ai/catalog";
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

const seq = (...l: [number, object][]) => { const f = vi.fn(async (_u: string, _i: RequestInit) => { void _u; void _i; const [status, b] = l.shift()!; return new Response(JSON.stringify(b), { status }); }); vi.stubGlobal("fetch", f); return f; };
const gem = (text: string, finishReason = "STOP") => ({ candidates: [{ finishReason, content: { parts: [{ text: "düşünce", thought: true }, { text }] } }], usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 4, thoughtsTokenCount: 5 } }), arg = { key: "gizli", model: "model-x", system: "s", prompt: "p", maxTokens: 10, schema: { type: "object" } };
it("Gemini'ye JSON şeması verilir; şema reddedilirse metinle yeniden istenir", async () => {
  let f = seq([200, gem("{}")]); expect(await PROVIDERS.gemini.call(arg)).toEqual({ text: "{}", input: 3, output: 9 }); expect(JSON.parse(String(f.mock.calls[0][1].body)).generationConfig.responseFormat.text).toEqual({ mimeType: "APPLICATION_JSON", schema: { type: "object" } });
  f = seq([400, { error: { message: "schema too complex" } }], [200, gem("{}")]); expect((await PROVIDERS.gemini.call(arg)).text).toBe("{}"); expect(String(f.mock.calls[1][1].body)).toContain("JSON şemasına"); f = seq([400, { error: { message: "API key not valid" } }]); await expect(PROVIDERS.gemini.call(arg)).rejects.toThrow("API key"); expect(f).toHaveBeenCalledTimes(1);
});
it("Gemini'nin yarım veya engellenen yanıtı kabul edilmez", async () => { seq([200, gem("{", "MAX_TOKENS")]); await expect(PROVIDERS.gemini.call(arg)).rejects.toThrow("yarıda"); seq([200, { promptFeedback: { blockReason: "SAFETY" } }]); await expect(PROVIDERS.gemini.call(arg)).rejects.toThrow("yanıtlamadı"); });
it("iki sağlayıcıdan da görsel okunur", async () => { const b = Buffer.from([1, 2, 3]).toString("base64"), a = { key: "gizli", model: "m", prompt: "yaprak" }; seq([200, { data: [{ b64_json: b }] }]); expect([...(await IMAGE_PROVIDERS.openai(a))]).toEqual([1, 2, 3]); const f = seq([200, { candidates: [{ finishReason: "STOP", content: { parts: [{ text: "işte" }, { inlineData: { mimeType: "image/jpeg", data: b } }] } }] }]); expect([...(await IMAGE_PROVIDERS.gemini(a))]).toEqual([1, 2, 3]); expect(f.mock.calls[0][0]).not.toContain("gizli"); });

it("modeller üç sağlayıcıdan sayfa sayfa okunur, anahtar adrese konmaz", async () => {
  let f = seq([200, { models: [{ name: "models/gemini-3.5-flash-lite", displayName: "Flash Lite", supportedGenerationMethods: ["generateContent"] }, { name: "models/embedding-1", supportedGenerationMethods: ["embedContent"] }], nextPageToken: "iki" }], [200, { models: [{ name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] }] }]);
  expect((await fetchModels("gemini", "gizli")).map((m) => m.id)).toEqual(["gemini-3.5-flash-lite", "gemini-3.8-flash"]); expect(f.mock.calls[1][0]).toContain("pageToken=iki"); expect(f.mock.calls[0][1].method).toBeUndefined(); for (const c of f.mock.calls) expect(c[0]).not.toContain("gizli");
  f = seq([200, { data: [{ id: "claude-a" }], has_more: true, last_id: "claude-a" }], [200, { data: [{ id: "claude-b" }], has_more: false }]); expect(await fetchModels("anthropic", "gizli")).toHaveLength(2); expect(f.mock.calls[1][0]).toContain("after_id=claude-a");
  seq([200, { data: [{ id: "gpt-6-luna" }] }]); expect(await fetchModels("openai", "gizli")).toEqual([{ id: "gpt-6-luna" }]); seq([400, { error: { message: "API key not valid" } }]); await expect(fetchModels("gemini", "x")).rejects.toThrow("API key");
});
it("listede yalnızca anahtarla gelen modeller olur; önerilen başta, fiyatı bilinmeyen fiyatsız durur", () => {
  const ids = ["gemini-3.8-flash", "gemini-yeni", "gemini-3.5-flash-lite", "gemini-3.5-flash-lite-20260101", "gemini-4-live", "gemini-3.1-flash-lite-image"].map((id) => ({ id })), l = buildList("gemini", ids, new Date("2026-12-31T12:00:00Z"));
  expect(l.text.map((m) => m.id)).toEqual(["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-yeni"]); expect(l.text[0].oneri).toBe(true); expect(l.text[2].input).toBeUndefined(); expect(l.image).toMatchObject([{ id: "gemini-3.1-flash-lite-image", image: 0.0336 }]);
  expect(l.text[1].output).toBe(3.75); expect(buildList("gemini", ids, new Date("2027-01-01T00:00:00Z")).text[1].output).toBe(7.5);
});
