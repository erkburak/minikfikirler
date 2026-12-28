/** Oyun sesleri (yalnızca tarayıcı): kayıtlı seslendirme, yedek cihaz sesi ve oyun efektleri. */
import { efektUrl, parca, sesUrl } from "./varlik";

let ac: AudioContext | null = null;
const ctx = () => { try { ac ??= new AudioContext(); if (ac.state === "suspended") void ac.resume(); return ac; } catch { return null; } };
const depo = new Map<string, Promise<AudioBuffer | null>>();
/** Kaydı bir kez indirir. Kayıt yoksa null: çağıran cihaz sesine geçer. */
export function hazirla(url: string): Promise<AudioBuffer | null> {
  const eski = depo.get(url); if (eski) return eski;
  const p = (async () => { const c = ctx(); if (!c) return null; try { const r = await fetch(url); return r.ok ? await c.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } })();
  depo.set(url, p); void p.then((b) => { if (!b) setTimeout(() => depo.delete(url), 60_000); }); return p;
}
export const onYukle = (metinler: string[]) => { for (const m of new Set(metinler.flatMap(parca))) void hazirla(sesUrl(m)); };

/** Ses kapalıyken sayma gibi adımlar yine görsel olarak ilerler. */
let acik = true;
export const sesAc = (b: boolean) => { acik = b; if (!b) sus(); };
export const bekle = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** Süren ve sıradaki sözler bitince döner. */
export const bitince = () => sira.then(() => {});
let nesil = 0, kaynak: AudioBufferSourceNode | null = null, sira: Promise<unknown> = Promise.resolve();
const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
function cihaz(t: string): Promise<boolean> {
  if (!canSpeak()) return Promise.resolve(false); const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("tr")), u = new SpeechSynthesisUtterance(t); u.lang = "tr-TR"; if (v) u.voice = v; u.rate = 0.88;
  return new Promise((ok) => { const son = setTimeout(() => ok(!!v), 1200 + t.length * 110); u.onend = u.onerror = () => { clearTimeout(son); ok(!!v); }; speechSynthesis.speak(u); });
}
/** Konuşmayı susturur; sıradaki sözler de iptal olur. */
export function sus() { nesil++; sira = Promise.resolve(); if (canSpeak()) speechSynthesis.cancel(); try { kaynak?.stop(); } catch { /* zaten durmuş */ } kaynak = null; }
const cal = (b: AudioBuffer) => new Promise<void>((ok) => { const c = ctx(); if (!c) return ok(); const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => { if (kaynak === s) kaynak = null; ok(); }; kaynak = s; s.start(); });
/** Sözleri art arda okur. `sonra`: süren sözü kesmeden sıraya girer. Türkçe okunamadıysa false döner; metin o zaman ekranda gösterilir. */
export function soyle(t: string | string[], o: { sonra?: boolean; /** Kaydı yoksa cihaz sesine geçmeden atlanır */ kayitli?: boolean; adim?: (i: number) => void; efekt?: string; dosya?: string } = {}): Promise<boolean> {
  if (!o.sonra) sus(); const ben = nesil, once = sira;
  const is = (async () => {
    await once; if (ben !== nesil) return true; const l0 = Array.isArray(t) ? t : [t];
    if (!acik) { if (o.adim) for (let i = 0; i < l0.length && ben === nesil; i++) { o.adim(i); await bekle(550); } return true; }
    if (o.dosya) { const b = await hazirla(o.dosya); if (ben !== nesil) return true; if (b) { await cal(b); return true; } }
    if (o.efekt) { const b = await hazirla(efektUrl(o.efekt)); if (ben !== nesil) return true; if (b) await cal(b); }
    let hepsi = true;
    for (const [i, m] of l0.entries()) {
      const p = parca(m), l = await Promise.all(p.map((x) => hazirla(sesUrl(x)))); if (ben !== nesil) return true; o.adim?.(i);
      if (l.every(Boolean)) for (const b of l) { await cal(b!); if (ben !== nesil) return true; } else if (o.kayitli) { if (o.adim) await bekle(550); } else { hepsi = (await cihaz(m)) && hepsi; if (ben !== nesil) return true; }
    }
    return hepsi;
  })();
  sira = is.catch(() => false); return is;
}

/** Tahta tınısı: kısa vuruş ve hafif üst ses. */
function nota(f: number, t: number, g = 0.22, uz = 0.45, tur: OscillatorType = "sine") {
  const c = ctx(); if (!c) return; const t0 = c.currentTime + t;
  for (const [k, v] of [[1, 1], [2, 0.32], [4, 0.12]]) { const o = c.createOscillator(), a = c.createGain(); o.type = tur; o.frequency.value = f * k; a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g * v, t0 + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t0 + uz / Math.sqrt(k)); o.connect(a).connect(c.destination); o.start(t0); o.stop(t0 + uz + 0.05); }
}
function hisirti(uz: number, f: number, g: number) {
  const c = ctx(); if (!c) return; const b = c.createBuffer(1, Math.ceil(c.sampleRate * uz), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; q.type = "bandpass"; q.frequency.value = f; q.Q.value = 0.8; a.gain.value = g; s.connect(q).connect(a).connect(c.destination); s.start();
}
export const ZIL_NOTA = [523.25, 659.25, 783.99, 1046.5, 392];
export type Efekt = "dogru" | "yanlis" | "kazan" | "patla" | "cevir" | "koy" | "tik";
export function efekt(k: Efekt) {
  if (!acik) return;
  try {
    if (k === "dogru") [659.25, 987.77].forEach((f, i) => nota(f, i * 0.09)); else if (k === "yanlis") [330, 262].forEach((f, i) => nota(f, i * 0.14, 0.09, 0.3));
    else if (k === "kazan") [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => nota(f, i * 0.12, 0.2, 0.6)); else if (k === "patla") { hisirti(0.12, 1400, 0.9); nota(880, 0.02, 0.08, 0.12); }
    else if (k === "cevir") hisirti(0.09, 2600, 0.22); else if (k === "koy") nota(440, 0, 0.14, 0.18); else nota(1200, 0, 0.04, 0.06);
  } catch { /* ses yoksa oyun sessiz sürer */ }
}
export const zilCal = (i: number) => { if (!acik) return; try { nota(ZIL_NOTA[i % ZIL_NOTA.length], 0, 0.3, 1.1); } catch { /* sessiz */ } };
