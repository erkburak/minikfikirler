// YALNIZCA TEST: Gemini'nin çizim ve seslendirme uç noktalarını yerelde taklit eder; çizdiği şeyler yer tutucudur.
import http from "node:http";
import sharp from "sharp";
const PORT = Number(process.env.SAHTE_PORT ?? 54401), HZ = 24000; let n = 0, ses = 0;
const renk = ["#E5484D", "#3F7FD0", "#F9CF3A", "#4CA65A", "#F28B36", "#8656B0"], yuz = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#4a3a2a" stroke-width="8"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.12}" fill="#222"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.2}" r="${r * 0.12}" fill="#222"/><path d="M${x - r * 0.4} ${y + r * 0.25}Q${x} ${y + r * 0.7} ${x + r * 0.4} ${y + r * 0.25}" fill="none" stroke="#222" stroke-width="8"/>`;
function resim(p) {
  n++; if (p.startsWith("A wide")) return [1376, 768, `<rect width="100%" height="100%" fill="#d8ecd0"/><path d="M0 768V560Q344 470 688 560T1376 540V768Z" fill="#a9d08e"/><circle cx="1220" cy="120" r="70" fill="#fbe08a"/>`];
  if (p.startsWith("One square image divided")) return [1024, 1024, `<rect width="100%" height="100%" fill="#fff"/>${[0, 1, 2, 3].map((i) => `<g transform="translate(${(i % 2) * 517} ${(i >> 1) * 517})"><rect width="507" height="507" fill="#bfe0f2"/><rect y="330" width="507" height="177" fill="#9ccf7f"/>${yuz(253, 270, 110, renk[(n + i) % 6])}</g>`).join("")}`];
  const c = p.includes("3x2 grid") ? 3 : 2, W = c === 3 ? 1264 : 1024, H = c === 3 ? 848 : 1024, w = W / c, h = H / 2; return [W, H, `<rect width="100%" height="100%" fill="#FB04F7"/>${Array.from({ length: c * 2 }, (_, i) => yuz((i % c) * w + w / 2, Math.floor(i / c) * h + h / 2, Math.min(w, h) * 0.38, renk[(n + i) % 6])).join("")}`];
}
/** Her sözcük kısa bir bip olur; uzun ara işareti sessizliktir. */
function konus(t) { const l = []; for (const k of t.split(/\s+/)) { if (k === "<long") continue; const bos = k === "pause>", s = bos ? 0.7 : 0.12 + k.length * 0.02, f = 260 + (k.length * 37) % 240; for (let i = 0; i < s * HZ; i++) l.push(bos ? 0 : Math.sin((i / HZ) * f * 6.283) * 6000 * Math.min(1, i / 400, (s * HZ - i) / 400)); for (let i = 0; i < 0.03 * HZ; i++) l.push(0); } return Buffer.from(Int16Array.from(l).buffer); }
http.createServer((q, r) => { let b = ""; q.on("data", (c) => (b += c)); q.on("end", async () => {
  const send = (s, j) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(j)); }; if (q.url === "/durum") return send(200, { cizim: n, ses }); if (!q.headers["x-goog-api-key"]) return send(401, { error: { message: "anahtar" } }); const j = JSON.parse(b || "{}");
  if (q.url === "/interactions") { const p = j.input[0].content[0]; if (++ses % 97 === 5) return send(503, { error: { message: "yoğunluk" } }); return send(200, { id: "x", steps: [{ type: "model_output", content: [{ type: "audio", mime_type: "audio/l16", data: konus(p.text).toString("base64") }] }] }); }
  if (q.url.includes(":generateContent")) { const l = j.contents[0].parts, [W, H, ic] = resim(l.at(-1).text), png = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${ic}</svg>`)).png().toBuffer(); return send(200, { candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: png.toString("base64") } }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 300, candidatesTokenCount: 1120 } }); }
  send(404, { error: { message: q.url } });
}); }).listen(PORT, "127.0.0.1", () => console.log("sahte gemini", PORT));
