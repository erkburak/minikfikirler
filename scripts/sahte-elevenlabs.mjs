// YALNIZCA TEST: ElevenLabs'in masal seslendirmede kullanılan uç noktalarını yerelde taklit eder; ses yerine kısa bipler döner.
// Kullanım: node scripts/sahte-elevenlabs.mjs · site: ELEVENLABS_BASE_URL=http://127.0.0.1:54402 · geçerli anahtar: sahte-anahtar
import http from "node:http";
const PORT = Number(process.env.SAHTE_PORT ?? 54402), HZ = 24000, d = { harf: 1200, sinir: Number(process.env.SAHTE_SINIR ?? 75000), okuma: 0, fon: 0, muzik: 0, son: null };
/** Her harf 60 ms; harfin başladığı an hizalama olarak verilir. Başta 0,3 sn sessizlik vardır. */
function konus(t) { const h = [...t], bas = 0.3, l = new Int16Array(Math.ceil((bas + h.length * 0.06 + 0.3) * HZ)); h.forEach((c, i) => { if (/\s/.test(c)) return; const z = Math.round((bas + i * 0.06) * HZ), f = 180 + (c.charCodeAt(0) * 7) % 160; for (let k = 0; k < 0.05 * HZ; k++) l[z + k] = Math.sin((k / HZ) * f * 6.283) * 7000 * Math.min(1, k / 200, (0.05 * HZ - k) / 200); }); return { pcm: Buffer.from(l.buffer), h, z: h.map((_, i) => bas + i * 0.06) }; }
/** Gerçek hizmet gibi iki kanallı: sol ve sağ örnekler art arda gelir. */
const ugultu = (sn) => { const l = new Int16Array(sn * HZ * 2), y = [0, 0]; for (let i = 0; i < l.length; i++) { y[i % 2] = 0.97 * y[i % 2] + 0.03 * (Math.random() * 2 - 1); l[i] = y[i % 2] * 20000; } return Buffer.from(l.buffer); };
http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => {
  const json = (s, j) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(j)); }, ses = (p) => { r.writeHead(200, { "content-type": "audio/pcm" }); r.end(p); }, u = q.url.split("?")[0]; if (u === "/durum") return json(200, d);
  if (q.headers["xi-api-key"] !== "sahte-anahtar") return json(401, { detail: { status: "invalid_api_key", message: "Invalid API key" } }); const j = b ? JSON.parse(b) : {};
  if (u === "/v2/voices") return json(200, { voices: [{ voice_id: "masalci1", name: "Masalcı Nine", category: "premade", labels: { language: "tr", description: "sıcak" } }, { voice_id: "masalci2", name: "Dede", category: "professional", labels: {} }], has_more: false });
  if (u === "/v1/user/subscription") return json(200, { tier: "starter", character_count: d.harf, character_limit: d.sinir, next_character_count_reset_unix: 1800000000 });
  const m = u.match(/^\/v1\/text-to-speech\/([^/]+)(\/with-timestamps)?$/);
  if (m) { if (!["masalci1", "masalci2"].includes(m[1])) return json(404, { detail: { status: "voice_not_found", message: "voice not found" } }); if (/v3|v4/.test(j.model_id) && (j.previous_text || j.next_text)) return json(400, { detail: { message: "previous_text is not supported" } }); if (d.harf + j.text.length > d.sinir) return json(401, { detail: { status: "quota_exceeded", message: "quota exceeded" } }); d.harf += j.text.length; d.okuma++; d.son = j; const k = konus(j.text); return m[2] ? json(200, { audio_base64: k.pcm.toString("base64"), alignment: { characters: k.h, character_start_times_seconds: k.z, character_end_times_seconds: k.z.map((x) => x + 0.055) } }) : ses(k.pcm); }
  if (u === "/v1/sound-generation") { d.fon++; d.son = j; return ses(ugultu(j.duration_seconds)); } if (u === "/v1/music") { d.muzik++; d.son = j; return ses(ugultu(j.music_length_ms / 1000)); }
  json(404, { detail: { message: u } });
}); }).listen(PORT, "127.0.0.1", () => console.log("sahte elevenlabs", PORT));
