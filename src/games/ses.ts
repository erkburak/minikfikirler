/** Oyun sesleri (yalnızca tarayıcı): kayıtlı seslendirme, yedek cihaz sesi ve oyun efektleri. */
import { sayfaHisirtisi } from "./sayfa-sesi";
import { calisir, motor as ctx } from "./ses-motoru";
import { calinanAralik, heceler, siradaki, soylenenSarki } from "./sarki-zaman";
import { cizelge, type Sarki } from "./sarkilar";
import { efektUrl, ingilizceMi, parca, sesUrl, yalin } from "./varlik";

const depo = new Map<string, Promise<AudioBuffer | null>>();
/** Dosyayı indirir. Bağlantı koparsa ya da `sure` boyunca hiç veri gelmezse bir kez daha dener (yavaş ama süren indirme bölünmez); olmuyorsa "koptu", dosya yoksa null. */
async function indir(url: string, sure: number): Promise<ArrayBuffer | "koptu" | null> {
  for (let i = 0; i < 2; i++) {
    const d = new AbortController(); let z = setTimeout(() => d.abort(), sure); const geldi = () => { clearTimeout(z); z = setTimeout(() => d.abort(), sure); };
    try { const r = await fetch(url, { signal: d.signal }); geldi(); if (r.ok && r.body) { const o = r.body.getReader(), l: BlobPart[] = []; for (;;) { const { done, value } = await o.read(); if (done) return await new Blob(l).arrayBuffer(); l.push(value); geldi(); } } if (r.status < 500) return null; } catch { /* yeniden denenir */ } finally { clearTimeout(z); } if (!i) await bekle(400);
  } return "koptu";
}
/** Kaydı bir kez indirir. Kayıt yoksa null: çağıran cihaz sesine geçer. İnemeyen kayıt saklanmaz, sonraki istekte yeniden denenir.
 *  Ses motoruna dokunmadan çözülür: sayfa açılırken inen kayıt, motoru dokunuştan önce kurdurmaz. */
export function hazirla(url: string, sure = 25_000): Promise<AudioBuffer | null> {
  const eski = depo.get(url); if (eski) return eski; let koptu = false;
  const p = (async () => { const v = await indir(url, sure); if (v === "koptu") { koptu = true; return null; } try { return v && (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(v)); } catch { return null; } })();
  depo.set(url, p); void p.then((b) => { if (koptu) depo.delete(url); else if (!b) setTimeout(() => depo.delete(url), 60_000); }); return p;
}
export const onYukle = (metinler: string[]) => { for (const m of new Set(metinler.flatMap(parca))) void hazirla(sesUrl(m)); };

/** Ses kapalıyken sayma gibi adımlar yine görsel olarak ilerler. */
let acik = true; const dinleyen = new Set<() => void>();
export const sesAc = (b: boolean) => { acik = b; if (bant) bant.gain.value = b ? BANT : 0; if (su) su.gain.value = b ? SU : 0; if (soylenen) soylenen.muted = !b; if (!b) sus(); for (const f of dinleyen) f(); };
/** Ses açık mı? Yalnızca kulakla oynanan oyunlar, ses kapalıyken bunu ekranda söyler. */
export const sesAcikMi = () => acik, sesDinle = (f: () => void) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; };
export const bekle = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** Süren ve sıradaki sözler bitince döner. */
export const bitince = () => sira.then(() => {});
let nesil = 0, kaynak: AudioBufferSourceNode | null = null, sira: Promise<unknown> = Promise.resolve();
const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
/** İngilizce sözler için en doğal cihaz sesi: önce Amerikan ve İngiliz, sonra öteki aksanlar */
const ingSes = (l: SpeechSynthesisVoice[]) => { const p = (x: SpeechSynthesisVoice) => (/^en[-_]us/i.test(x.lang) ? 4 : /^en[-_]gb/i.test(x.lang) ? 3 : 1) + (/natural|google|aria|jenny|ava|samantha/i.test(x.name) ? 4 : 0); return l.filter((x) => /^en/i.test(x.lang)).sort((a, b) => p(b) - p(a))[0]; };
let enYok = false; const enYaz = (b: boolean) => { if (enYok !== b) { enYok = b; for (const f of dinleyen) f(); } };
/** İngilizce sözün ne kaydı ne de cihazda okuyacak sesi var: söz ekranda yazılı durur, öğretmen okur. */
export const ingSesYok = () => enYok;
function cihaz(m: string, hiz = 0.88): Promise<boolean> {
  const ing = ingilizceMi(m), t = yalin(m); if (!canSpeak()) { if (ing) enYaz(true); return Promise.resolve(false); }
  const l = speechSynthesis.getVoices(), v = ing ? ingSes(l) : l.find((x) => x.lang.toLowerCase().startsWith("tr")); if (ing) { const yok = !v && l.length > 0; enYaz(yok); if (yok) return Promise.resolve(false); } // İngilizce söz Türkçe sesle yanlış okunur; hiç okunmaz
  const u = new SpeechSynthesisUtterance(t); u.lang = ing ? "en-US" : "tr-TR"; if (v) u.voice = v; u.rate = hiz;
  // Dört saniyede hiç başlamayan okuma okunmuş sayılmaz: iPhone, dokunuş görmeyen sesi sessizce yok sayar.
  return new Promise((ok) => { let basladi = false; const ben = nesil, bit = (b: boolean) => { clearTimeout(son); clearTimeout(ilk); ok(b); }, son = setTimeout(() => bit(!!v), Math.max(4200, 1200 + t.length * 110)), ilk = setTimeout(() => { if (!basladi) { if (ben === nesil) speechSynthesis.cancel(); bit(false); } }, 4000); u.onstart = () => { basladi = true; }; u.onend = u.onerror = () => bit(!!v); speechSynthesis.speak(u); });
}
/** Konuşmayı susturur; sıradaki sözler de iptal olur. */
export function sus() { nesil++; sira = Promise.resolve(); if (canSpeak()) speechSynthesis.cancel(); try { kaynak?.stop(); } catch { /* zaten durmuş */ } kaynak = null; }
/** Kaydı çalar. Motor uyanmıyorsa ya da söz ortasında kesilirse beklemeyi bırakır: oyun takılmaz, ekranda "dokunun" notu çıkar. */
async function cal(b: AudioBuffer) {
  const ben = nesil; if (!(await calisir()) || ben !== nesil) return; const c = ctx(); if (!c) return;
  await new Promise<void>((ok) => { const s = c.createBufferSource(), bit = () => { clearTimeout(son); if (kaynak === s) kaynak = null; ok(); }, son = setTimeout(() => { bit(); try { s.stop(); } catch { /* durmuş */ } void calisir(); }, b.duration * 1000 + 1500); s.buffer = b; s.connect(c.destination); s.onended = bit; kaynak = s; s.start(); });
}
/** Bağlantı çok yavaşsa kayıt beklenmez: oyun susup kalmasın diye söz bu kez cihazın sesiyle okunur, kayıt indikçe sonrakiler ondan çalınır. */
const gecikmeden = (p: Promise<(AudioBuffer | null)[]>) => Promise.race([p, bekle(4000).then(() => [null] as (AudioBuffer | null)[])]);
/** Sözleri art arda okur. `sonra`: süren sözü kesmeden sıraya girer. Türkçe okunamadıysa false döner; metin o zaman ekranda gösterilir. */
export function soyle(t: string | string[], o: { sonra?: boolean; /** Kaydı yoksa cihaz sesine geçmeden atlanır */ kayitli?: boolean; adim?: (i: number) => void; efekt?: string; dosya?: string } = {}): Promise<boolean> {
  if (!o.sonra) sus(); if (acik) ctx(); const ben = nesil, once = sira; // motor dokunuşun içinde uyandırılır; aşağıda beklendikten sonra tarayıcı izin vermeyebilir
  const is = (async () => {
    await once; if (ben !== nesil) return true; const l0 = Array.isArray(t) ? t : [t];
    if (!acik) { if (o.adim) for (let i = 0; i < l0.length && ben === nesil; i++) { o.adim(i); await bekle(550); } return true; }
    if (o.dosya) { const b = await hazirla(o.dosya); if (ben !== nesil) return true; if (b) { await cal(b); return true; } }
    if (o.efekt) { const b = await hazirla(efektUrl(o.efekt)); if (ben !== nesil) return true; if (b) await cal(b); }
    let hepsi = true;
    for (const [i, m] of l0.entries()) {
      const p = parca(m), l = await gecikmeden(Promise.all(p.map((x) => hazirla(sesUrl(x))))); if (ben !== nesil) return true; o.adim?.(i);
      if (l.every(Boolean)) for (const b of l) { await cal(b!); if (ben !== nesil) return true; } else if (o.kayitli) { if (o.adim) await bekle(550); } else { hepsi = (await cihaz(m)) && hepsi; if (ben !== nesil) return true; }
    }
    return hepsi;
  })();
  sira = is.catch(() => false); return is;
}

// ───── Masal ─────
/** Masal kaydında bu kadar süre hiç veri gelmezse istek takılmış sayılır ve yenilenir. */
export const MASAL_SURE = 9000;
/** Bu cihazda Türkçe okuyan bir ses var mı? Sesler geç yüklenebilir; değişince haber verilir. */
export const turkceSes = () => canSpeak() && speechSynthesis.getVoices().some((x) => x.lang.toLowerCase().startsWith("tr"));
export const sesListesi = (f: () => void) => { if (!canSpeak()) return () => {}; speechSynthesis.addEventListener?.("voiceschanged", f); return () => speechSynthesis.removeEventListener?.("voiceschanged", f); };
/** Masal sayfasını `bas` cümlesinden başlayarak okur: kayıt varsa onu, yoksa cümle cümle cihazın sesini. `ara`: başlamadan önceki bekleyiş (ms). `sus()` keser.
 *  "sessiz": okuyacak ses bulunamadı, yazıyı öğretmen okur. "uyudu": tarayıcı sesi durdurdu, yeniden başlatmak için dokunmak gerekir. `yukleniyor`: kayıt gecikince haber verir. */
export async function masalOkut(o: { cumle: string[]; bas: number; kayit?: { url: string; isaret: number[] }; ara?: number; adim: (i: number) => void; yukleniyor?: (b: boolean) => void }): Promise<"bitti" | "kesildi" | "sessiz" | "uyudu"> {
  sus(); const ben = nesil; ctx(); await bekle(o.ara ?? 300); if (ben !== nesil) return "kesildi";
  if (o.kayit) {
    const gec = setTimeout(() => { if (ben === nesil) o.yukleniyor?.(true); }, 400), b = await hazirla(o.kayit.url, MASAL_SURE), im = o.kayit.isaret; clearTimeout(gec); if (ben !== nesil) return "kesildi"; o.yukleniyor?.(false);
    for (let yer = o.bas; b; ) {
      const calisti = await calisir(); if (ben !== nesil) return "kesildi"; const c = ctx(); if (!calisti || !c) return "uyudu";
      const s = c.createBufferSource(), ilk = yer, z = Math.min((im[ilk] ?? 0) / 1000, Math.max(0, b.duration - 0.1)), t0 = c.currentTime; let son = -1, saat = t0, durgun = 0, bit: (tam: boolean) => void = () => {}; s.buffer = b; s.connect(c.destination);
      // Ses saati bir buçuk saniye ilerlemezse motor kesilmiştir; ekrandaki söz boşa beklemesin.
      const bak = () => { const a = c.currentTime, t = (a - t0 + z) * 1000 + 60; let i = ilk; while (i + 1 < im.length && im[i + 1] <= t) i++; if (i !== son) o.adim((yer = son = i)); durgun = a === saat && document.visibilityState === "visible" ? durgun + 1 : 0; saat = a; if (durgun > 18) bit(false); };
      const bitti = new Promise<boolean>((ok) => { bit = ok; s.onended = () => ok(true); kaynak = s; s.start(0, z); }); bak(); const sayac = setInterval(bak, 80), tam = await bitti;
      clearInterval(sayac); if (kaynak === s) kaynak = null; if (ben !== nesil) return "kesildi"; if (tam) return "bitti"; try { s.stop(); } catch { /* durmuş */ } // kesildiyse kaldığı cümleden sürer
    }
  }
  let duyuldu = false; for (let i = o.bas; i < o.cumle.length; i++) { o.adim(i); const v = await cihaz(o.cumle[i], 0.84); if (ben !== nesil) return "kesildi"; duyuldu ||= v; if (!v) return turkceSes() ? "uyudu" : "sessiz"; await bekle(160); if (ben !== nesil) return "kesildi"; }
  return duyuldu ? "bitti" : "sessiz";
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
export type Efekt = "dogru" | "yanlis" | "kazan" | "patla" | "cevir" | "koy" | "tik" | "damla" | "perde" | "kanat" | "sicra" | "kopuk" | "alkis";
export function efekt(k: Efekt) {
  if (!acik) return;
  try {
    if (k === "dogru") [659.25, 987.77].forEach((f, i) => nota(f, i * 0.09)); else if (k === "yanlis") [330, 262].forEach((f, i) => nota(f, i * 0.14, 0.09, 0.3));
    else if (k === "kazan") [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => nota(f, i * 0.12, 0.2, 0.6)); else if (k === "patla") { hisirti(0.12, 1400, 0.9); nota(880, 0.02, 0.08, 0.12); }
    else if (k === "cevir") hisirti(0.09, 2600, 0.22); else if (k === "damla") [1, 1.5].forEach((x, i) => { const c = ctx(); if (c) vurus(c, c.destination, 420 * x, 900 * x, c.currentTime + i * 0.11, 0.2, 0.13); }); else if (k === "perde") hisirti(0.7, 700, 0.5); else if (k === "kanat") hisirti(0.16, 480, 0.55); else if (k === "koy") nota(440, 0, 0.14, 0.18);
    else if (k === "sicra") { hisirti(0.34, 900, 0.75); const c = ctx(); if (c) [0.05, 0.17, 0.3].forEach((t, i) => vurus(c, c.destination, 300 + i * 90, 620 + i * 160, c.currentTime + t, 0.18, 0.12)); }
    else if (k === "kopuk") { const c = ctx(); if (c) { const f = 500 + Math.random() * 700; vurus(c, c.destination, f, f * 1.9, c.currentTime, 0.09, 0.07); } }
    else if (k === "alkis") for (let i = 0; i < 46; i++) setTimeout(() => { if (acik) hisirti(0.05, 1100 + Math.random() * 1500, 0.16 + Math.random() * 0.2); }, i * 42 + Math.random() * 60); else nota(1200, 0, 0.04, 0.06);
  } catch { /* ses yoksa oyun sessiz sürer */ }
}
/** Davul vuruşu: kalınlaşan kısa bir ses ve tokmağın tıkırtısı */
export function davulCal(g = 0.7) { if (!acik) return; try { const c = ctx(); if (!c) return; vurus(c, c.destination, 165, 62, c.currentTime, g, 0.3); hisirti(0.04, 1900, 0.35); } catch { /* sessiz */ } }
let yaprak: GainNode | null = null, sonYaprak = -1; const yapraklar: AudioBuffer[] = [];
const yaprakUret = (c: AudioContext) => { const d = sayfaHisirtisi(c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate); b.copyToChannel(d, 0); yapraklar.push(b); };
/** Kitap sayfası çevrilir. Anlatımdan belirgin biçimde kısıktır; art arda çevrilince sesler üst üste binmez.
 *  Dört ayrı ses, sayfa dönüşünü takmasın diye çevirişlerden sonra birer birer üretilir ve sırayla çalınır. */
export function sayfaCevir(g = 0.14) {
  if (!acik) return;
  try {
    const c = ctx(); if (!c) return; yaprak?.gain.setTargetAtTime(0, c.currentTime, 0.02); if (!yapraklar.length) yaprakUret(c); if (yapraklar.length < 4) setTimeout(() => { if (yapraklar.length < 4) yaprakUret(c); }, 1500);
    sonYaprak = (sonYaprak + 1) % yapraklar.length; const s = c.createBufferSource(), a = c.createGain(); s.buffer = yapraklar[sonYaprak]; a.gain.value = g; s.connect(a).connect(c.destination); yaprak = a; s.onended = () => { a.disconnect(); if (yaprak === a) yaprak = null; }; s.start();
  } catch { /* sessiz */ }
}
/** Trampet: perde açılmadan önceki kısa bekleyiş */
export function trampet(ms = 900) { if (!acik) return; for (let t = 0; t < ms; t += 62) setTimeout(() => { if (acik) hisirti(0.07, 1500, 0.1 + (0.32 * t) / ms); }, t); }

// ───── Dans müziği ─────
/** Ezgiler özgündür; beş sesli dizi üzerinde, tarayıcıda üretilir. Sayılar dizinin basamağı, -1 susma: [ezgi, yanıt, akorlar (yarım ses), ana ses] */
const EZGI: [number[], number[], number[], number][] = [
  [[4, -1, 5, 4, 2, -1, 4, -1, 5, 4, 2, 1, 2, -1, -1, -1], [5, -1, 7, 5, 4, 5, 4, 2, 1, 2, 4, 2, 0, -1, -1, -1], [0, 9, 5, 7], 261.63],
  [[0, 2, 4, 2, 5, -1, 4, -1, 2, 4, 5, 7, 5, -1, 4, -1], [7, 7, 5, 4, 5, -1, 2, -1, 4, 4, 2, 1, 0, -1, -1, -1], [0, 5, 0, 7], 293.66],
  [[5, -1, 5, -1, 4, 2, 4, 5, 7, -1, 5, -1, 4, -1, -1, -1], [2, 4, 2, 1, 0, -1, 2, -1, 4, 5, 4, 2, 5, -1, -1, -1], [0, 7, 9, 5], 246.94],
  [[2, 2, 4, 5, 4, -1, 2, -1, 1, 1, 2, 4, 2, -1, 0, -1], [5, 7, 8, 7, 5, -1, 4, -1, 5, 4, 2, 4, 0, -1, -1, -1], [0, 5, 9, 7], 277.18],
  [[4, 5, 7, -1, 4, 5, 7, -1, 8, 7, 5, 4, 5, -1, -1, -1], [2, 4, 5, -1, 2, 4, 5, -1, 4, 2, 1, 2, 0, -1, -1, -1], [0, 9, 5, 7], 261.63],
];
const BANT = 0.5, DIZI = [0, 2, 4, 7, 9]; let bant: GainNode | null = null;
function vurus(c: AudioContext, cikis: AudioNode, f: number, f2: number, t: number, g: number, uz: number, tur: OscillatorType = "sine") { const o = c.createOscillator(), a = c.createGain(); o.type = tur; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + uz * 0.6); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + uz); o.connect(a).connect(cikis); o.start(t); o.stop(t + uz + 0.03); }
/** Dans müziğini başlatır; dönen işlev anında susturur. tempo: dakikadaki vuruş */
export function muzik(tempo: number, no: number): () => void {
  let c: AudioContext | null = null; try { c = ctx(); } catch { /* sessiz */ } if (!c) return () => {}; const a = c, b = a.createGain(); b.gain.value = acik ? BANT : 0; b.connect(a.destination); bant = b;
  const [ezgi, yanit, akor, ana] = EZGI[no % EZGI.length], yarim = 30 / tempo, hz = (n: number) => ana * 2 ** (n / 12), gurultu = a.createBuffer(1, Math.ceil(a.sampleRate * 0.12), a.sampleRate); { const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const cirt = (t: number, f: number, g: number) => { const s = a.createBufferSource(), q = a.createBiquadFilter(), v = a.createGain(); s.buffer = gurultu; q.type = "bandpass"; q.frequency.value = f; v.gain.value = g; s.connect(q).connect(v).connect(b); s.start(t); };
  let i = 0, t = a.currentTime + 0.06;
  const cal = () => { while (t < a.currentTime + 0.28) { // Her adım yarım vuruştur; dört ölçülük bölümler ezgi, ezgi, yanıt, ezgi diye döner.
    const cumle = Math.floor(i / 16) % 4, n = (cumle === 2 ? yanit : ezgi)[i % 16], k = akor[Math.floor(i / 8) % 4], v = i % 8;
    if (n >= 0) { const f = hz(12 * Math.floor(n / 5) + DIZI[n % 5] + 12); vurus(a, b, f, f, t, 0.3, 0.34, "triangle"); vurus(a, b, f * 4, f * 4, t, 0.05, 0.12); }
    if (v % 2 === 0) { const f = hz(k - 12 + (v % 4 ? 7 : 0)); vurus(a, b, f, f, t, 0.34, 0.26, "triangle"); } else for (const x of [0, 4, 7]) { const f = hz(k + (k === 9 && x === 4 ? 3 : x)); vurus(a, b, f, f, t, 0.055, 0.14, "triangle"); }
    if (v % 4 === 0) vurus(a, b, 150, 50, t, 0.55, 0.2); if (v % 4 === 2) cirt(t, 1900, 0.5); cirt(t, 6500, v % 2 ? 0.22 : 0.1); i++; t += yarim;
  } };
  cal(); const z = setInterval(cal, 70);
  return () => { clearInterval(z); if (bant === b) bant = null; b.gain.cancelScheduledValues(a.currentTime); b.gain.setTargetAtTime(0, a.currentTime, 0.012); setTimeout(() => b.disconnect(), 250); };
}

// ───── Şarkı ─────
/** Kaydın başındaki sessizlik: sözcük tam vuruşunda duyulsun diye atlanır. */
const baslangic = (b: AudioBuffer) => { const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > 0.03) return Math.max(0, i / b.sampleRate - 0.015); return 0; };
/** Şarkının ezgisini ve eşliğini çalar. Sözleri sınıf söyler; kaydı olan sayılar vuruşunda duyulur. Dört vuruş giriş vardır. `bas`: başlanacak dize. Dönen işlev susturur.
 *  Zaman ses saatinden okunur; ses çalışmıyorsa ekrandaki sözler yine tempoyla ilerler. */
export function sarkiCal(s: Sarki, o: { tempo: number; bas?: number; an: (dize: number, hece: number) => void; giris?: (kalan: number) => void; bitti: () => void }): () => void {
  let c: AudioContext | null = null; try { c = ctx(); } catch { /* sessiz */ } const a = c, z = cizelge(s, o.tempo, o.bas), t0 = a ? a.currentTime + 0.12 : 0, p0 = performance.now(), b = a?.createGain();
  const simdi = () => { const p = (performance.now() - p0) / 1000 - 0.12, x = a ? a.currentTime - t0 : -1; return a && (x > -0.1 || p < 0.8) ? x : p; };
  if (a && b) { b.gain.value = acik ? BANT : 0; b.connect(a.destination); bant = b; }
  const uzun = (f: number, t: number, sure: number, g: number, tur: OscillatorType) => { if (!a || !b) return; const w = a.createOscillator(), v = a.createGain(); w.type = tur; w.frequency.value = f; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(g, t + 0.035); v.gain.setValueAtTime(g, t + Math.max(0.04, sure * 0.72)); v.gain.linearRampToValueAtTime(0.0001, t + sure * 0.97); w.connect(v).connect(b); w.start(t); w.stop(t + sure + 0.02); };
  const kayit = new Map<string, AudioBuffer>(); for (const x of new Set(z.anlar.flatMap((q) => q.soz ?? []))) void hazirla(sesUrl(x)).then((k) => { if (k) kayit.set(x, k); });
  const gurultu = a?.createBuffer(1, Math.ceil(a.sampleRate * 0.1), a.sampleRate); if (gurultu) { const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
  const cirt = (t: number, g: number) => { if (!a || !b || !gurultu) return; const q = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain(); q.buffer = gurultu; f.type = "highpass"; f.frequency.value = 5200; v.gain.value = g; q.connect(f).connect(v).connect(b); q.start(t); };
  let n = 0, k = 0, v = 0, son = -1, sonGiris = 5, bitik = false; const GIRIS = 4;
  const adim = () => {
    const t = simdi(), ileri = t + 0.3;
    if (a && b && a.state === "running") {
      for (; n < z.anlar.length && z.anlar[n].t < ileri; n++) { const q = z.anlar[n], x = t0 + q.t, r = q.soz && kayit.get(q.soz); if (x < a.currentTime) continue; uzun(q.hz, x, q.sure, r ? 0.13 : 0.2, "triangle"); uzun(q.hz * 2, x, q.sure, r ? 0.03 : 0.05, "sine"); vurus(a, b, q.hz * 2, q.hz * 2, x, r ? 0.1 : 0.17, 0.3);
        if (r) { const w = a.createBufferSource(), g = a.createGain(), uz = Math.min(r.duration, z.v * 1.5); w.buffer = r; g.gain.setValueAtTime(1.9, x); g.gain.setValueAtTime(1.9, x + uz * 0.8); g.gain.linearRampToValueAtTime(0.0001, x + uz); w.connect(g).connect(b); w.start(x, baslangic(r), uz); } }
      for (; k < z.akorlar.length && z.akorlar[k].t < ileri; k++) { const q = z.akorlar[k], bas = s.ana * 2 ** ((q.kok > 6 ? q.kok - 24 : q.kok - 12) / 12); for (let u = 0; u * z.v < q.sure - 0.01; u++) { const x = t0 + q.t + u * z.v; if (x < a.currentTime) continue; if (u % 2 === 0) vurus(a, b, bas, bas, x, 0.3, 0.42, "triangle"); else vurus(a, b, bas * 1.5, bas * 1.5, x, 0.2, 0.34, "triangle"); for (const m of [0, 4, 7]) { const f = s.ana * 2 ** ((q.kok + m - (q.kok > 6 ? 12 : 0)) / 12); vurus(a, b, f, f, x + z.v / 2, 0.045, 0.2, "triangle"); } } }
      for (; v < z.vuruslar.length && z.vuruslar[v] < ileri; v++) { const x = t0 + z.vuruslar[v]; if (x < a.currentTime) continue; if (v < GIRIS) vurus(a, b, v ? 980 : 1320, v ? 980 : 1320, x, 0.4, 0.09); else { if (v % 2 === 0) vurus(a, b, 130, 52, x, 0.4, 0.17); cirt(x, v % 2 ? 0.2 : 0.09); cirt(x + z.v / 2, 0.07); } }
    }
    const g = Math.max(0, GIRIS - Math.floor(Math.max(0, t) / z.v)); if (g !== sonGiris) { sonGiris = g; o.giris?.(g); }
    let i = son; while (i + 1 < z.anlar.length && z.anlar[i + 1].t <= t + 0.03) i++; if (i !== son) { son = i; o.an(z.anlar[i].dize, z.anlar[i].hece); }
    if (t > z.son + 0.35 && !bitik) { bitik = true; clearInterval(saat); o.bitti(); }
  };
  const saat = setInterval(adim, 40); adim();
  return () => { clearInterval(saat); bitik = true; if (!a || !b) return; if (bant === b) bant = null; b.gain.cancelScheduledValues(a.currentTime); b.gain.setTargetAtTime(0, a.currentTime, 0.02); setTimeout(() => b.disconnect(), 300); };
}
/** Şarkının söylenmiş kaydı: ses dosyası, her hecenin anı (ms) ve şarkıcı sözleri yineledi ya da atladıysa dizelerin sırası */
export type SarkiKaydi = { url: string; anlar: number[]; son: number; sira?: number[] };
const kayitlar = new Map<string, Promise<SarkiKaydi | null>>(); let soylenen: HTMLAudioElement | null = null, oge: HTMLAudioElement | null = null;
/** Yayındaki kaydı bir kez indirir; kayıt yoksa ya da eksikse null döner, şarkı o zaman yalnızca ezgisiyle çalar.
 *  Dosya bütün olarak indirilir: Safari, parça parça istenemeyen sesi adresinden çalmaz. */
export function sarkiKaydiAl(k: string, s: Sarki): Promise<SarkiKaydi | null> {
  const eski = kayitlar.get(k); if (eski) return eski; const adres = `/api/oyun-varlik/sarki/${k}`;
  const p = (async () => { try { const z = await fetch(`${adres}?zaman`); if (!z.ok) return null; const { id, anlar, son, sira } = (await z.json()) as { id: string; anlar: number[]; son: number; sira?: number[] }; if (sira?.some((i) => !s.dizeler[i]) || anlar?.length !== heceler(soylenenSarki(s, sira)).length) return null; const r = await fetch(`${adres}?v=${id}`); return r.ok ? { url: URL.createObjectURL(await r.blob()), anlar, son, sira } : null; } catch { return null; } })();
  kayitlar.set(k, p); void p.then((x) => { if (!x) setTimeout(() => kayitlar.delete(k), 60_000); }); return p;
}
let hizi = 1;
/** Söylenen kaydın hızı; çalarken de değişir, ses incelip kalınlaşmaz. */
export const kayitHizi = (h: number) => { hizi = h; if (soylenen) soylenen.playbackRate = h; };
/** Arama ya da kilit ekranı kaydı durdurduysa sayfaya dönünce ve ilk dokunuşta kaldığı yerden sürer. */
if (typeof window !== "undefined") { const surdur = () => { if (document.visibilityState === "visible" && soylenen?.paused) void soylenen.play().catch(() => {}); }; window.addEventListener("click", surdur, { capture: true, passive: true }); document.addEventListener("visibilitychange", surdur); }
/** iPhone ses ögesini ancak dokunuşta bir kez çalınca sonra da çaldırır. Kaydı henüz inmemiş şarkıda dokunuşun içinde çağrılır: öge duyulmayan kısacık bir sesle açılır. */
export const kayitAc = () => { if (soylenen) return; const a = (oge ??= new Audio()); a.src = URL.createObjectURL(new Blob([Uint8Array.from(atob("UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA=="), (x) => x.charCodeAt(0))], { type: "audio/wav" })); void a.play().catch(() => {}); };
let susan: (() => void) | null = null; // çalan kaydı bitirir: ses ögesi tek olduğu için yenisi başlarken eskisi kapanır
/** Çalan kaydın neresinde olunduğu (ms); çalmıyorsa null */
export const kayitAni = () => (soylenen && !soylenen.paused ? soylenen.currentTime * 1000 : null);
/** Söylenmiş kaydı çalar; `s` şarkının kayıtta söylendiği hâlidir (soylenenSarki). `giris`: söze kalan vuruş. `olmadi`: tarayıcı sesi başlatmadı. Dönen işlev susturur. */
export function kayitCal(s: Sarki, k: SarkiKaydi, o: { bas?: number; an: (dize: number, hece: number) => void; giris?: (kalan: number) => void; bitti: () => void; olmadi?: () => void }): () => void {
  susan?.(); const H = heceler(s), ilk = Math.max(0, H.findIndex((h) => h.dize === (o.bas ?? 0))), a = (oge ??= new Audio()), vurus = 60_000 / (s.tempo * 0.9), { bas: ac, bit: kapa } = calinanAralik(k, vurus), nereden = ilk ? Math.max(0, k.anlar[ilk] - 400) : ac; let son = ilk - 1, sonGiris = 0, bitik = false;
  a.src = k.url; // Hep aynı ses ögesi kullanılır: iPhone, dokunuşla bir kez çalınan ögenin sonra da çalmasına izin verir.
  a.defaultPlaybackRate = a.playbackRate = hizi; a.preservesPitch = true; a.muted = !acik; const atla = () => { if (a.currentTime * 1000 < nereden - 300) a.currentTime = nereden / 1000; }; if (nereden) atla(); a.onloadedmetadata = atla; soylenen = a;
  // Ortadan başlayan ve müziği sürerken biten kayıt yumuşakça açılıp kısılır (iPhone ses düzeyini değiştirmeye izin vermez, orada doğrudan başlar).
  const duzey = (ms: number) => { a.volume = Math.max(0, Math.min(1, nereden ? (ms - nereden) / 300 : 1, kapa < k.son ? (kapa - ms) / 1500 : 1)); }; duzey(nereden);
  const birak = () => { bitik = true; clearInterval(saat); a.pause(); a.onloadedmetadata = null; if (soylenen === a) soylenen = null; }, bit = () => { if (!bitik) { birak(); o.bitti(); } }; susan = bit;
  const saat = setInterval(() => { const ms = a.currentTime * 1000, g = a.paused || ilk ? 0 : Math.ceil((k.anlar[0] - ms) / vurus), kalan = g > 0 && g <= 4 ? g : 0; if (kalan !== sonGiris) { sonGiris = kalan; o.giris?.(kalan); } const i = siradaki(k.anlar, ms + 40); if (i > son && H[i]) { son = i; o.an(H[i].dize, H[i].hece); } if (!a.paused) duzey(ms); if (ms > (kapa < k.son ? kapa : k.son + 400)) bit(); }, 40);
  a.onended = bit; a.onerror = () => { if (!bitik) { birak(); (o.olmadi ?? o.bitti)(); } }; a.play().catch(() => { if (!bitik) { birak(); (o.olmadi ?? o.bitti)(); } }); return birak;
}
export const zilCal = (i: number) => { if (!acik) return; try { nota(ZIL_NOTA[i % ZIL_NOTA.length], 0, 0.3, 1.1); } catch { /* sessiz */ } };

// ───── Orkestra ─────
/** Altı çalgı aynı on altı adımlık özgün ezgiyi birlikte çalar; her biri ayrı açılıp kısılır, hızı ve gücü şef belirler. Sayılar beş sesli dizinin basamağıdır, -1 susma. */
export type OrkestraCalgi = "davul" | "zil" | "marakas" | "flut" | "baglama" | "ksilofon";
const PARTI: { flut: number[]; baglama: number[]; ksilofon: number[] }[] = [
  { flut: [4, -1, -1, 5, 7, -1, 5, -1, 4, -1, 2, -1, 4, -1, -1, -1, 2, -1, -1, 4, 5, -1, 4, -1, 2, -1, 1, -1, 0, -1, -1, -1], baglama: [0, 0, 2, 0, 3, 0, 2, 0, 0, 0, 2, 0, 1, 1, 3, 1], ksilofon: [5, 7, 9, 7, 5, 7, 9, 7, 6, 7, 9, 7, 5, 7, 6, 7] },
  { flut: [2, -1, 4, -1, 5, -1, -1, -1, 7, -1, 5, -1, 4, -1, -1, -1, 5, -1, 4, -1, 2, -1, -1, -1, 1, -1, 2, -1, 0, -1, -1, -1], baglama: [0, 2, 0, 3, 0, 2, 0, 3, 1, 3, 1, 4, 0, 2, 0, 2], ksilofon: [9, 7, 5, 7, 9, 7, 5, 7, 8, 7, 6, 7, 9, 7, 5, 5] },
];
export type Orkestra = { /** Yalnızca verilen çalgılar duyulur */ calan: (l: OrkestraCalgi[]) => void; tempo: (vurus: number) => void; /** 0-1 */ guc: (g: number) => void; /** Söz söylenirken müzik geri çekilir */ kis: (b: boolean) => void; birak: () => void };
/** Kısa vuruşlu çalgılar uzun sesli flütün altında kaybolmasın diye ölçülerek dengelendi. */
const DENGE: Record<OrkestraCalgi, number> = { davul: 1, zil: 2.1, marakas: 1, flut: 0.62, baglama: 0.85, ksilofon: 1.7 };
export function orkestra(ilk: OrkestraCalgi[], tempo = 116, no = 0): Orkestra {
  let c: AudioContext | null = null; try { c = ctx(); } catch { /* sessiz */ } if (!c) return { calan() {}, tempo() {}, guc() {}, kis() {}, birak() {} };
  const a = c, ana = a.createGain(), sef = a.createGain(), arka = a.createGain(), P = PARTI[no % PARTI.length], hz = (n: number, k = 1) => 293.66 * k * 2 ** ((12 * Math.floor(n / 5) + DIZI[n % 5]) / 12); ana.gain.value = acik ? BANT : 0; bant = ana; const sinir = a.createDynamicsCompressor(); sinir.threshold.value = -9; sinir.ratio.value = 14; sinir.knee.value = 6; sinir.attack.value = 0.002; sinir.release.value = 0.12; arka.connect(sef).connect(ana).connect(sinir).connect(a.destination);
  const kol = Object.fromEntries((["davul", "zil", "marakas", "flut", "baglama", "ksilofon"] as OrkestraCalgi[]).map((k) => { const g = a.createGain(); g.gain.value = ilk.includes(k) ? DENGE[k] : 0; g.connect(arka); return [k, g]; })) as Record<OrkestraCalgi, GainNode>;
  const gurultu = a.createBuffer(1, Math.ceil(a.sampleRate * 0.1), a.sampleRate); { const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; }
  /** Bağlamanın mızrap sesi: telin titreşimi gecikme döngüsüyle hesaplanır (Karplus-Strong). */
  const tel = new Map<number, AudioBuffer>(), telSesi = (f: number) => { const e = tel.get(f); if (e) return e; const n = Math.round(a.sampleRate / f), u = Math.ceil(a.sampleRate * 0.75), b = a.createBuffer(1, u, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = n; i < u; i++) d[i] = 0.4975 * (d[i - n] + d[Math.max(0, i - n - 1)]); for (let i = 0; i < u; i++) d[i] *= 1 - i / u; tel.set(f, b); return b; };
  const parca = (b: AudioBuffer, k: OrkestraCalgi, t: number, g: number, f?: number) => { const s = a.createBufferSource(), v = a.createGain(); s.buffer = b; v.gain.value = g; if (f) { const q = a.createBiquadFilter(); q.type = "highpass"; q.frequency.value = f; s.connect(q).connect(v); } else s.connect(v); v.connect(kol[k]); s.start(t); };
  const ufle = (f: number, t: number, uz: number) => { const o = a.createOscillator(), o2 = a.createOscillator(), v = a.createGain(), v2 = a.createGain(), tit = a.createOscillator(), tg = a.createGain(); o.frequency.value = f; o2.frequency.value = f * 2; v2.gain.value = 0.18; tit.frequency.value = 5.2; tg.gain.value = f * 0.007; tit.connect(tg); tg.connect(o.frequency); v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.34, t + 0.06); v.gain.setValueAtTime(0.3, t + uz * 0.7); v.gain.linearRampToValueAtTime(0.0001, t + uz); o.connect(v); o2.connect(v2).connect(v); v.connect(kol.flut); for (const x of [o, o2, tit]) { x.start(t); x.stop(t + uz + 0.03); } };
  let i = 0, t = a.currentTime + 0.08, yarim = 30 / tempo;
  const cal = () => { while (t < a.currentTime + 0.28) {
    const v = i % 16, m = i % 32, u = v % 8;
    if (u === 0 || u === 4 || v === 14) { vurus(a, kol.davul, u === 0 ? 150 : 185, u === 0 ? 52 : 82, t, v === 14 ? 0.45 : 0.85, 0.26); parca(gurultu, "davul", t, 0.14); }
    if (u === 2 || u === 6) for (const [k, g] of [[1, 0.2], [2.76, 0.12], [5.4, 0.06]]) vurus(a, kol.zil, 1318.5 * k, 1318.5 * k, t, g, 0.75);
    parca(gurultu, "marakas", t, u % 2 ? 0.3 : 0.62, 4200);
    if (P.flut[m] >= 0) { let uz = 1; while (P.flut[(m + uz) % 32] < 0 && uz < 4) uz++; ufle(hz(P.flut[m] + 5), t, yarim * uz * 0.94); }
    parca(telSesi(hz(P.baglama[v], 0.5)), "baglama", t, u % 2 ? 0.34 : 0.62); if (v === 0 || v === 8) parca(telSesi(hz(0, 0.25)), "baglama", t, 0.5);
    { const f = hz(P.ksilofon[v], 2); vurus(a, kol.ksilofon, f, f, t, 0.34, 0.3); vurus(a, kol.ksilofon, f * 3.93, f * 3.93, t, 0.09, 0.09); }
    i++; t += yarim;
  } };
  cal(); const z = setInterval(cal, 70), yumusat = (g: GainNode, v: number, s = 0.05) => g.gain.setTargetAtTime(v, a.currentTime, s);
  return { calan: (l) => { for (const k of Object.keys(kol) as OrkestraCalgi[]) yumusat(kol[k], l.includes(k) ? DENGE[k] : 0, 0.03); }, tempo: (x) => { yarim = 30 / x; }, guc: (g) => yumusat(sef, g, 0.12), kis: (b) => yumusat(arka, b ? 0.22 : 1, 0.1), birak: () => { clearInterval(z); if (bant === ana) bant = null; ana.gain.cancelScheduledValues(a.currentTime); ana.gain.setTargetAtTime(0, a.currentTime, 0.03); setTimeout(() => { ana.disconnect(); sinir.disconnect(); }, 400); } };
}

const SU = 0.13; let su: GainNode | null = null;
/** Akan musluk sesi; dönen işlev musluğu kapatır. */
export function suSesi(): () => void {
  let c: AudioContext | null = null; try { c = ctx(); } catch { /* sessiz */ } if (!c) return () => {}; const a = c, b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0), s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); let y = 0; for (let i = 0; i < d.length; i++) { y = 0.72 * y + 0.28 * (Math.random() * 2 - 1); d[i] = y * (0.8 + 0.2 * Math.sin(i / 900)); }
  s.buffer = b; s.loop = true; q.type = "bandpass"; q.frequency.value = 1500; q.Q.value = 0.35; g.gain.value = acik ? SU : 0; su = g; s.connect(q).connect(g).connect(a.destination); s.start(); return () => { if (su === g) su = null; g.gain.setTargetAtTime(0, a.currentTime, 0.08); setTimeout(() => { try { s.stop(); } catch { /* durmuş */ } g.disconnect(); }, 500); };
}
