/** Sitenin tek ses motoru (yalnızca tarayıcı).
 *  iPhone ve iPad motoru ancak dokunuşla çalıştırır. Ekran kilitlenince, arama gelince ya da başka uygulamaya geçilince onu durdurur ve çoğu kez geri açmaz; sayfa yenilenene dek hiçbir ses duyulmazdı.
 *  Bu yüzden motor her dokunuşta ve sayfaya dönüşte yoklanır, uyanmayanın yerine aynı dokunuşta yenisi kurulur. */
let ac: AudioContext | null = null, aday: AudioContext | null = null, bozuk = false, uykuda = false;
const dinleyen = new Set<() => void>(), ornek = new WeakMap<AudioContext, { saat: number; an: number }>();
const bekle = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms)), haber = () => { for (const f of dinleyen) f(); };
const uyku = (b: boolean) => { if (uykuda !== b) { uykuda = b; haber(); } };
/** Uyanması istenir; dokunuş dışında tarayıcı bunu geri çevirebilir. */
const iste = (c: AudioContext) => { try { void c.resume().catch(() => {}); } catch { /* bazı sürümler hatayı doğrudan verir */ } };
const kapat = (c: AudioContext) => { try { void c.close().catch(() => {}); } catch { /* kapanmış */ } };

/** iPhone ve iPad sessize alınmışken sayfa sesini kısar. Bunun bir masal ya da oyun sesi olduğu bildirilince müzik uygulamaları gibi yine çalar (Safari 16.4 ve sonrası). Mikrofon bu kipte açılmaz; kayıttan önce "auto" seçilir. */
export const sesKipi = (k: "playback" | "auto") => { try { const s = (navigator as { audioSession?: { type: string } }).audioSession; if (s && s.type !== k) s.type = k; } catch { /* eski tarayıcı */ } };
/** Motor; yoksa kurulur, çalışmıyorsa uyanması istenir. Tarayıcı ses desteklemiyorsa null. */
export function motor(): AudioContext | null { try { sesKipi("playback"); if (!ac || ac.state === "closed") ac = new AudioContext(); if (ac.state !== "running") iste(ac); return ac; } catch { return null; } }
/** Motor ses vermiyor mu? Ekranda "dokunun" notu bununla görünür. */
export const sesUykuda = () => uykuda;
/** Motor uyuyunca, uyanınca ya da yenisiyle değişince haber verir. */
export const motorDinle = (f: () => void) => { dinleyen.add(f); return () => { dinleyen.delete(f); }; };

/** "Çalışıyor" görünen motorun saati de ilerliyor mu? iPhone'da durum doğru görünürken saat donabilir. */
async function yuruyor(c: AudioContext): Promise<boolean> {
  if (c.state !== "running") return false; const e = ornek.get(c), ilk = c.currentTime, yaz = () => { ornek.set(c, { saat: c.currentTime, an: performance.now() }); return true; };
  if (e && ilk > e.saat && performance.now() - e.an < 700) return yaz(); // az önce bakılmıştı; art arda sözler beklemesin
  for (let i = 0; i < 4; i++) { await bekle(30); if (c.state !== "running") return false; if (c.currentTime > ilk) return yaz(); } return false;
}
/** Eskisi uyanmadıysa aynı dokunuşta kurulan yeni motora geçer. */
async function adayaGec(): Promise<boolean> { const y = aday; if (!y || !(await yuruyor(y)) || aday !== y) return false; const eski = ac; ac = y; aday = null; bozuk = false; if (eski) kapat(eski); uyku(false); haber(); return true; }
const adayiBirak = () => { if (aday) kapat(aday); aday = null; };

/** Motor gerçekten ses verene dek bekler; süre dolarsa false döner ve ekrandaki not görünür. */
export async function calisir(ms = uykuda ? 300 : 1500): Promise<boolean> {
  if (!motor()) return false; const t0 = performance.now();
  for (;;) {
    if (ac && (await yuruyor(ac))) { bozuk = false; uyku(false); return true; }
    const gecen = performance.now() - t0; if (gecen > 250 && (await adayaGec())) return true;
    if (gecen > ms) { bozuk = true; uyku(true); return false; } await bekle(50);
  }
}
let yoklama = 0;
/** Dokunuşun içinde, hiçbir şey beklemeden çağrılır. Uyanmayan motorun yedeği de burada kurulur: tarayıcı yenisine ancak dokunuşta izin verir. */
export function sesUyandir() {
  const once = ac?.state as string | undefined, c = motor(); if (!c || !once) return; ornek.delete(c); if (once === "running" && !bozuk) return;
  if (!aday && (bozuk || once === "interrupted")) try { aday = new AudioContext(); iste(aday); } catch { aday = null; }
  const ben = ++yoklama; void calisir(1500).then(() => { if (ben === yoklama) adayiBirak(); });
}

if (typeof window !== "undefined") {
  const uyuyor = () => !!ac && (bozuk || ac.state !== "running"), secenek = { capture: true, passive: true };
  window.addEventListener("touchend", () => { if (ac && uyuyor()) iste(ac); }, secenek); for (const e of ["click", "keydown"]) window.addEventListener(e, () => { if (uyuyor()) sesUyandir(); }, secenek);
  const don = () => { if (document.visibilityState !== "visible" || !ac || ac.state === "running") return; iste(ac); setTimeout(() => { if (ac && ac.state !== "running") iste(ac); }, 350); };
  document.addEventListener("visibilitychange", don); window.addEventListener("pageshow", don);
}
