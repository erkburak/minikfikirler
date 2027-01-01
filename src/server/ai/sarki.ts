import "server-only";
import type { Sarki } from "@/games/sarkilar";
import { heceAnlari, sarkiMetni, sarkiPlani, type SarkiTarz, type SarkiZamani, type SozAni } from "@/games/sarki-zaman";
import { cokParca } from "@/lib/cok-parca";
import { AiError } from "./providers";
import { ELEVEN, istek } from "./ses";

export const SARKI_MODEL = "music_v2_5";
const KREDI_USD = 0.15; // dakikası, dolar
/** mp3 verisinin başı: ID3 etiketi ya da ses çerçevesi */
export const mp3Mu = (b: Uint8Array) => b.length > 2000 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0));
/** Şarkıyı verilen sözlerle söyletir. Sözcüklerin zamanı gelmezse kayıt ayrıca hizalanır. */
export async function sarkiSoylet(key: string, s: Sarki, tarz: SarkiTarz): Promise<{ mp3: Buffer; zaman: SarkiZamani; usd: number }> {
  const plan = sarkiPlani(s, tarz), sure = plan.chunks.reduce((t, c) => t + c.duration_ms, 0), r = await istek(`${ELEVEN()}/v1/music/detailed?output_format=mp3_44100_128`, { method: "POST", headers: { "content-type": "application/json", "xi-api-key": key }, body: JSON.stringify({ model_id: SARKI_MODEL, composition_plan: plan, with_timestamps: true }) }, 240_000);
  const p = cokParca(Buffer.from(await r.arrayBuffer()), r.headers.get("content-type") ?? ""), ses = p.find((x) => !/json/.test(x.tur))?.veri, j = p.find((x) => /json/.test(x.tur))?.veri; if (!ses || !mp3Mu(ses)) throw new AiError("Şarkı yanıtı okunamadı");
  let l: SozAni[] = []; try { l = ((JSON.parse(j!.toString("utf8")) as { words_timestamps?: { word: string; start_ms: number; end_ms: number }[] | null }).words_timestamps ?? []).map((w) => ({ soz: w.word, bas: w.start_ms, son: w.end_ms })); } catch { /* zaman bilgisi yok */ }
  return { mp3: ses, zaman: l.length ? heceAnlari(s, l, sure) : await hizala(key, s, ses, sure), usd: (sure / 60_000) * KREDI_USD };
}
/** Hazır bir kaydı (örneğin Suno'dan indirilen dosyayı) şarkının sözleriyle hizalar. */
export async function hizala(key: string, s: Sarki, mp3: Buffer, sure = 0): Promise<SarkiZamani> {
  const f = new FormData(); f.set("file", new Blob([new Uint8Array(mp3)], { type: "audio/mpeg" }), "sarki.mp3"); f.set("text", sarkiMetni(s));
  const j = (await (await istek(`${ELEVEN()}/v1/forced-alignment`, { method: "POST", headers: { "xi-api-key": key }, body: f }, 120_000)).json()) as { words?: { text: string; start: number; end: number }[] }, l = (j.words ?? []).map((w) => ({ soz: w.text, bas: w.start * 1000, son: w.end * 1000 }));
  return heceAnlari(s, l, sure || (l.at(-1)?.son ?? 0) + 2500);
}
