/** Masalın kısık arka plan sesi (yalnızca tarayıcı). Hazır kayıt varsa o çalar; yoksa aynı ortam tarayıcıda üretilir. Hep sözsüz ve kısıktır: masalı bastırmamalı. */
import type { Fon } from "@/content/masal";
import { hazirla, MASAL_SURE } from "./ses";
import { calisir, motor, motorDinle } from "./ses-motoru";

/** Öğretmenin seçtiği düzeyler. 1, kayıtların üretildiği düzeydir (masal sesinden belirgin biçimde alçak). */
export const FON_DUZEY = { kapali: 0, kisik: 0.32, orta: 0.7 } as const;
export type FonDuzeyi = keyof typeof FON_DUZEY;
export type FonSesi = { duzey: (d: FonDuzeyi) => void; birak: () => void };

const gurultu = (c: BaseAudioContext, sn: number, kahve = 0) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * sn), c.sampleRate), d = b.getChannelData(0), n = Math.ceil(c.sampleRate * 0.5); let y = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; y = kahve ? kahve * y + (1 - kahve) * r : r; d[i] = y; } /* Başı ile sonu birbirine karışır; döngü duyulmaz. */ for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * k + d[d.length - n + i] * (1 - k); } return { b, son: sn - 0.5 }; };
/** Ortamı `cikis`a bağlar; dönen işlev kaynakları durdurur. Yaklaşık 0,06 RMS düzeyindedir. */
export function ortamKur(c: BaseAudioContext, cikis: AudioNode, fon: Fon, simdi: () => number = () => c.currentTime): { ilerle: (kadar: number) => void; dur: () => void } {
  const kaynaklar: (AudioScheduledSourceNode)[] = [], r = Math.random;
  const zemin = (tur: BiquadFilterType, f: number, q: number, g: number, kahve = 0) => { const { b, son } = gurultu(c, 6, kahve), s = c.createBufferSource(), k = c.createBiquadFilter(), a = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = son; k.type = tur; k.frequency.value = f; k.Q.value = q; a.gain.value = g; s.connect(k).connect(a).connect(cikis); s.start(); kaynaklar.push(s); return { k, a }; };
  const dalga = (p: AudioParam, hz: number, kat: number) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = hz; a.gain.value = kat; o.connect(a).connect(p); o.start(); kaynaklar.push(o); };
  const ton = (t: number, f: number, f2: number, g: number, uz: number, tur: OscillatorType = "sine", giris = 0.02) => { const o = c.createOscillator(), a = c.createGain(); o.type = tur; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + uz * 0.8); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + giris); a.gain.exponentialRampToValueAtTime(0.0001, t + uz); o.connect(a).connect(cikis); o.start(t); o.stop(t + uz + 0.02); };
  let sira = simdi() + 0.4, olay: (t: number) => number = () => 60;
  if (fon === "orman") { const { a } = zemin("lowpass", 900, 0.4, 0.17); dalga(a.gain, 0.09, 0.05); olay = (t) => { const f = 2300 + r() * 1300, n = 2 + Math.floor(r() * 4), g = 0.05 + r() * 0.05; for (let i = 0; i < n; i++) ton(t + i * (0.13 + r() * 0.03), f * (i % 2 ? 1.16 : 1), f * (i % 2 ? 0.96 : 1.24), g, 0.1); return 2.2 + r() * 4; }; }
  else if (fon === "gece") { zemin("lowpass", 420, 0.3, 0.22); olay = (t) => { const f = 4100 + r() * 260; for (let i = 0; i < 4; i++) ton(t + i * 0.055, f, f, 0.05, 0.05, "sine", 0.012); if (r() < 0.05) ton(t + 0.7, 392, 349, 0.1, 0.6, "sine", 0.12); return 0.72 + r() * 0.5; }; }
  else if (fon === "yagmur") { zemin("highpass", 1400, 0.2, 0.05); const { a } = zemin("bandpass", 620, 0.3, 0.13); dalga(a.gain, 0.07, 0.03); olay = (t) => { const f = 900 + r() * 1500; ton(t, f, f * 1.5, 0.035 + r() * 0.05, 0.05, "sine", 0.004); return 0.06 + r() * 0.34; }; }
  else if (fon === "ruzgar") { const { k, a } = zemin("bandpass", 430, 0.7, 0.32); dalga(k.frequency, 0.11, 170); dalga(a.gain, 0.17, 0.14); dalga(a.gain, 0.057, 0.08); }
  else if (fon === "deniz") { const { a } = zemin("lowpass", 640, 0.2, 0.17); dalga(a.gain, 0.12, 0.13); const u = zemin("highpass", 2200, 0.2, 0.014); dalga(u.a.gain, 0.12, 0.012); }
  else { const DIZI = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; let i = 2, n = 0; olay = (t) => { i = Math.max(0, Math.min(5, i + Math.floor(r() * 5) - 2)); const f = DIZI[i]; ton(t, f, f, 0.16, 2.2, "sine", 0.008); ton(t, f * 3, f * 3, 0.025, 0.7, "sine", 0.005); if (n++ % 4 === 0) ton(t, f / 2, f / 2, 0.12, 2.8, "sine", 0.02); return [0.55, 0.55, 1.1][Math.floor(r() * 3)]; }; }
  return { ilerle: (kadar) => { while (sira < kadar) sira += olay(sira); }, dur: () => { for (const k of kaynaklar) try { k.stop(); } catch { /* durmuş */ } } };
}
/** Arka plan sesini başlatır. Dokunmayla çağrılmalıdır; tarayıcı yoksa sesi açtırmaz. Motor sonradan uyanır ya da yenilenirse ses onunla yeniden kurulur. */
export function fonBaslat(fon: Fon, d: FonDuzeyi, url: string | null): FonSesi {
  motor(); let calan: { c: AudioContext; f: FonSesi } | null = null, bitti = false, mesgul = false, x = d;
  const kur = async () => { if (bitti || mesgul) return; mesgul = true; const ok = await calisir(4000), c = motor(); mesgul = false; if (!ok || !c || bitti || calan?.c === c) return; calan?.f.birak(); calan = { c, f: fonKur(c, fon, x, url) }; };
  const birak = motorDinle(() => void kur()); void kur();
  return { duzey: (y) => { x = y; calan?.f.duzey(y); }, birak: () => { bitti = true; birak(); calan?.f.birak(); } };
}
function fonKur(c: AudioContext, fon: Fon, d: FonDuzeyi, url: string | null): FonSesi {
  const ana = c.createGain(); ana.gain.value = 0; ana.connect(c.destination); let bitti = false, dur = () => {}; const kur = (x: FonDuzeyi) => ana.gain.setTargetAtTime(FON_DUZEY[x], c.currentTime, 0.6); kur(d);
  const yedek = () => { const o = ortamKur(c, ana, fon), z = setInterval(() => o.ilerle(c.currentTime + 1.5), 500); o.ilerle(c.currentTime + 1.5); dur = () => { clearInterval(z); o.dur(); }; };
  if (!url) yedek(); else void hazirla(url, MASAL_SURE).then((b) => {
    if (bitti) return; if (!b) return yedek();
    // Kayıt, sonu başına karışarak döner.
    const X = Math.min(2, b.duration / 4), l = new Set<AudioBufferSourceNode>(); let t = c.currentTime + 0.05; const ekle = () => { while (t < c.currentTime + 4) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + b.duration - X); g.gain.linearRampToValueAtTime(0, t + b.duration); s.connect(g).connect(ana); s.start(t); l.add(s); s.onended = () => l.delete(s); t += b.duration - X; } }; ekle(); const z = setInterval(ekle, 1000); dur = () => { clearInterval(z); for (const s of l) s.stop(); };
  });
  return { duzey: kur, birak: () => { bitti = true; ana.gain.cancelScheduledValues(c.currentTime); ana.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => { dur(); ana.disconnect(); }, 1200); } };
}
