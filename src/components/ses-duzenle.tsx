"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Mic, Play, Sparkles, Square, Upload } from "lucide-react";
import { cx } from "@/lib/utils";
import * as V from "@/server/actions/varlik";
import type { Varlik } from "@/server/oyun-varlik";
import { ingilizceMi } from "@/games/varlik";
import { sesKipi } from "@/games/ses-motoru";
import { useAction, useToast } from "./client";
import { Badge } from "./ui";

const HZ = 24_000, EN_UZUN = 20, sn = (n: number) => `${n.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} sn`;
/** Dinlenip seçilebilen bir ses. `kayit`: sitede duran kaydın numarası */
type Aday = { id: string; ad: string; not: string; tur: "okuma" | "elle" | "kirpma"; pcm?: Int16Array; kayit?: string; metin?: string; durum?: V.SesHali["status"] };
const TARZLAR = [["normal", "Her zamanki gibi"], ["yavas", "Daha yavaş ve tane tane"], ["neseli", "Daha neşeli"], ["sakin", "Daha sakin"], ["soru", "Merakla, sorar gibi"]] as const;

/** Tarayıcının açabildiği her sesi (mp3, m4a, wav, webm) 24 kHz tek kanala çevirir. */
export async function coz(b: ArrayBuffer): Promise<Int16Array> {
  const a = await new OfflineAudioContext(1, 1, HZ).decodeAudioData(b), n = Math.min(a.length, HZ * 90), o = new Int16Array(n), k = Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i));
  for (let i = 0; i < n; i++) { let t = 0; for (const c of k) t += c[i]; o[i] = Math.max(-1, Math.min(1, t / k.length)) * 32767; } return o;
}
const ac64 = (s: string) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return new Int16Array(b.buffer, 0, b.length >> 1); };
export const b64 = (p: Int16Array) => { const b = new Uint8Array(p.buffer, p.byteOffset, p.byteLength); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

/** Tek ses düğümü: yeni ses başlayınca eskisi susar. */
function useCalar() {
  const ac = useRef<AudioContext | null>(null), k = useRef<AudioBufferSourceNode | null>(null), [calan, set] = useState<string | null>(null);
  const dur = () => { const s = k.current; k.current = null; try { s?.stop(); } catch { /* zaten durmuş */ } set(null); };
  useEffect(() => () => { try { k.current?.stop(); } catch { /* zaten durmuş */ } void ac.current?.close(); ac.current = null; }, []);
  const cal = (id: string, p: Int16Array, bas = 0, son = p.length / HZ) => {
    dur(); const c = (ac.current ??= new AudioContext()); void c.resume(); const b = c.createBuffer(1, Math.max(1, p.length), HZ), d = b.getChannelData(0); for (let i = 0; i < p.length; i++) d[i] = p[i] / 32768;
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => { if (k.current === s) { k.current = null; set(null); } }; k.current = s; set(id); s.start(0, bas, Math.max(0.05, son - bas));
  };
  return { cal, dur, calan };
}

/** Ses dalgası; iki ucundan sürüklenerek kırpılır. */
function Dalga({ pcm, bas, son, kirp }: { pcm: Int16Array; bas: number; son: number; kirp: (bas: number, son: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null), uc = useRef<"bas" | "son" | null>(null), sure = pcm.length / HZ;
  useEffect(() => {
    const c = ref.current, g = c?.getContext("2d"); if (!c || !g) return; const { width: W, height: H } = c, adim = pcm.length / W; let tepe = 2000; for (const x of pcm) tepe = Math.max(tepe, Math.abs(x)); g.clearRect(0, 0, W, H);
    for (let x = 0; x < W; x += 5) { let m = 0; for (let i = Math.floor(x * adim), e = Math.min(pcm.length, Math.floor((x + 5) * adim)); i < e; i += 3) m = Math.max(m, Math.abs(pcm[i])); const h = Math.max(3, (m / tepe) * (H - 14)), t = (x / W) * sure; g.fillStyle = t >= bas && t <= son ? "#C44E28" : "#DCD3C4"; g.fillRect(x, (H - h) / 2, 3, h); }
    g.fillStyle = "#2F2A3B"; for (const t of [bas, son]) g.fillRect(Math.min(W - 6, Math.max(0, (t / sure) * W - 3)), 0, 6, H);
  }, [pcm, bas, son, sure]);
  const git = (e: React.PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(), t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * sure; if (uc.current === "bas") kirp(Math.min(t, son - 0.1), son); else if (uc.current === "son") kirp(bas, Math.max(t, bas + 0.1)); return t; };
  return <div><canvas ref={ref} width={1200} height={180} aria-hidden className="h-24 w-full cursor-ew-resize touch-none rounded-xl bg-paper" onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(), t = ((e.clientX - r.left) / r.width) * sure; uc.current = Math.abs(t - bas) <= Math.abs(t - son) ? "bas" : "son"; e.currentTarget.setPointerCapture(e.pointerId); git(e); }} onPointerMove={(e) => { if (uc.current) git(e); }} onPointerUp={() => { uc.current = null; }} onPointerCancel={() => { uc.current = null; }} />
    <div className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2"><label className="flex items-center gap-2 text-sm font-bold">Baştan kırp<input type="range" className="min-w-0 flex-1 accent-nar" min={0} max={sure} step={0.02} value={bas} onChange={(e) => kirp(Math.min(+e.target.value, son - 0.1), son)} /></label><label className="flex items-center gap-2 text-sm font-bold">Sondan kırp<input type="range" className="min-w-0 flex-1 accent-nar" min={0} max={sure} step={0.02} value={son} onChange={(e) => kirp(bas, Math.max(+e.target.value, bas + 0.1))} /></label></div></div>;
}

type Kayitci = { r: MediaRecorder; akis: MediaStream; sayac: ReturnType<typeof setInterval> };
/** Tek bir oyun sesini düzenleme: yeniden okutma, kendi sesiyle kaydetme, dosya yükleme, kırpma ve eski hâline dönme. */
export function SesDuzenle({ ses, okunan, okumaTl, harfle, acik, bitti }: { /** Tutar TL yerine harfle gösterilir */ harfle: boolean; ses: Varlik; /** Şimdiki okunuş metni */ okunan: string; okumaTl: [number, number]; /** Seslendirme anahtarı var mı */ acik: boolean; bitti: () => void }) {
  const efekt = ses.key.startsWith("efekt-"), ing = ingilizceMi(ses.title), [l, setL] = useState<Aday[] | null>(null), [sec, setSec] = useState(""), [kirpma, setKirpma] = useState<[number, number] | null>(null), [metin, setMetin] = useState(okunan), [tarz, setTarz] = useState<(typeof TARZLAR)[number][0]>("normal"), [kayitta, setKayitta] = useState<number | null>(null), [run, busy] = useAction(), toast = useToast(), { cal, dur, calan } = useCalar(), kayitci = useRef<Kayitci | null>(null), no = useRef(0), ust = useRef<HTMLDivElement>(null);
  const a = l?.find((x) => x.id === sec), sure = (a?.pcm?.length ?? 0) / HZ, [bas, son] = kirpma ?? [0, sure], kirpik = !!kirpma && (bas > 0.03 || son < sure - 0.03), tutar = 3 * (okumaTl[0] + okumaTl[1] * metin.length);
  /** Seçer; sitedeki kayıtsa önce indirir. İstenirse çalar. */
  const goster = async (x: Aday, calsin: boolean) => {
    dur(); setSec(x.id); setKirpma(null); let p = x.pcm;
    if (!p && x.kayit) { try { const r = await fetch(`/api/oyun-varlik/taslak/${x.kayit}`); if (!r.ok) throw new Error(); p = await coz(await r.arrayBuffer()); } catch { toast("Kayıt açılamadı.", false); return; } const q = p; setL((e) => e?.map((y) => (y.id === x.id ? { ...y, pcm: q } : y)) ?? e); }
    if (p && calsin) cal(x.id, p);
  };
  const ekle = (yeni: Aday[], calsin: boolean) => { setL((e) => [...yeni, ...(e ?? [])]); void goster(yeni[0], calsin); ust.current?.parentElement?.scrollTo({ top: 0 }); };
  useEffect(() => {
    let canli = true; void (async () => {
      const r = await V.sesGecmisi(ses.key).catch(() => null); if (!canli) return; const g: Aday[] = (r?.ok ? r.data : [{ id: ses.id, status: ses.status, voice: ses.voice, created_at: ses.created_at }]).map((x) => ({ id: x.id, kayit: x.id, tur: "kirpma", durum: x.status, ad: x.status === "yayinda" ? "Şu an yayında olan" : x.status === "bekliyor" ? "Onay bekleyen okuma" : "Eski kayıt", not: `${new Date(x.created_at).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}, ${x.voice === "elle" ? "sizin eklediğiniz" : `${x.voice} sesi`}` })), ilk = g.find((x) => x.durum === "yayinda") ?? g[0];
      if (ilk?.kayit) { const p = await fetch(`/api/oyun-varlik/taslak/${ilk.kayit}`).then(async (q) => (q.ok ? coz(await q.arrayBuffer()) : undefined)).catch(() => undefined); if (!canli) return; ilk.pcm = p; }
      setL((e) => [...(e ?? []), ...g]); setSec((s) => s || (ilk?.id ?? ""));
    })(); return () => { canli = false; };
  }, [ses]);
  // Pencere kapanınca mikrofon da kapanır
  useEffect(() => () => { const k = kayitci.current; if (k) { clearInterval(k.sayac); k.r.ondataavailable = null; k.r.onstop = null; if (k.r.state !== "inactive") k.r.stop(); k.akis.getTracks().forEach((t) => t.stop()); } }, []);

  const okut = () => run(() => V.sesOkut({ key: ses.key, metin, tarz }), { refresh: false, done: (d) => { const n = ++no.current; ekle(d.map((s, i) => ({ id: `o${n}-${i}`, ad: `Yeni okuma ${i + 1}`, not: `“${metin.trim()}”`, tur: "okuma" as const, pcm: ac64(s), metin: metin.trim() })), true); } });
  const elle = async (b: Blob, ad: string) => { try { const p = await coz(await b.arrayBuffer()); if (p.length < HZ * 0.15) throw new Error(); const n = ++no.current, y: Aday = { id: `e${n}`, ad, not: "Sizin eklediğiniz ses", tur: "elle", pcm: p }; ekle([y], b.size < 2_000_000); if (p.length > HZ * EN_UZUN) { setKirpma([0, EN_UZUN]); toast(`Ses ${EN_UZUN} saniyeden uzun; kullanacağınız bölümü seçin.`); } } catch { toast("Bu ses açılamadı. MP3, M4A ya da WAV dosyası deneyin.", false); } };
  const kaydet = async () => {
    const k = kayitci.current; if (k) { k.r.stop(); return; } dur();
    // Yönetime başka sayfadan geçildiyse tarayıcı ilk sayfanın iznini uygular; yenileyince mikrofon açılır.
    const f = (document as unknown as { featurePolicy?: { allowsFeature: (x: string) => boolean } }).featurePolicy; if (f && !f.allowsFeature("microphone")) { toast("Mikrofon için sayfayı bir kez yenileyin, sonra yeniden deneyin.", false); return; }
    let akis: MediaStream; sesKipi("auto"); try { akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { toast((e as Error).name === "NotFoundError" ? "Bu cihazda mikrofon bulunamadı." : "Mikrofona izin verilmedi. Adres çubuğundaki izinlerden açabilirsiniz.", false); return; }
    const r = new MediaRecorder(akis), parcalar: Blob[] = [], t0 = Date.now(); r.ondataavailable = (e) => { if (e.data.size) parcalar.push(e.data); };
    r.onstop = () => { const x = kayitci.current; if (x) clearInterval(x.sayac); kayitci.current = null; akis.getTracks().forEach((t) => t.stop()); setKayitta(null); void elle(new Blob(parcalar, { type: r.mimeType }), "Kendi kaydınız"); };
    const sayac = setInterval(() => { const s = (Date.now() - t0) / 1000; setKayitta(s); if (s >= EN_UZUN && r.state === "recording") r.stop(); }, 100); kayitci.current = { r, akis, sayac }; setKayitta(0); r.start();
  };
  const son1 = { ok: "Yeni ses yayında. Oyunlarda duyulması 10 dakikayı bulabilir.", done: bitti };
  const yayinla = () => { if (!a?.pcm) return; dur(); if (a.kayit && !kirpik) return run(() => V.varlikYayinla("ses", [a.kayit!]), son1); const p = a.pcm.slice(Math.floor(bas * HZ), Math.ceil(son * HZ)); return run(() => V.sesYayinla({ key: ses.key, pcm: b64(p), tur: a.tur, kimden: a.kayit, metin: a.metin }), son1); };
  // Metinde tek bir sözcük değiştirildiyse o okunuş her yerde kullanılabilir.
  const s1 = okunan.match(/\p{L}+/gu) ?? [], s2 = metin.match(/\p{L}+/gu) ?? [], fark = s1.length === s2.length ? s1.map((x, i) => [x, s2[i]]).filter(([x, y]) => x.toLocaleLowerCase("tr") !== y.toLocaleLowerCase("tr")) : [], sozcuk = !ing && fark.length === 1 && fark[0][0].length > 1 ? fark[0].map((x) => x.toLocaleLowerCase("tr")) : null;

  const satir = (x: Aday) => <li key={x.id} className={cx("flex items-center gap-3 rounded-xl border-2 p-2", x.id === sec ? "border-nar bg-nar-l" : "border-line")}><button type="button" className="btn btn-2 btn-s" aria-label={calan === x.id ? "Durdur" : `Dinle: ${x.ad}`} onClick={() => { if (calan === x.id) dur(); else void goster(x, true); }}>{calan === x.id ? <Square size={15} /> : <Play size={15} />}</button><button type="button" className="min-w-0 flex-1 text-left" aria-pressed={x.id === sec} onClick={() => void goster(x, false)}><span className="block font-bold">{x.ad}</span><span className="block truncate text-sm text-soft">{x.not}</span></button>{x.durum === "yayinda" && <Badge tone="yaprak">Yayında</Badge>}</li>;
  const yeniler = l?.filter((x) => x.durum !== "arsiv") ?? [], eskiler = l?.filter((x) => x.durum === "arsiv") ?? [];
  if (!l) return <p role="status" className="py-8 text-center text-soft">Kayıtlar açılıyor…</p>;
  return <div ref={ust} className="space-y-5">
    <section className="rounded-2xl border border-line p-4" aria-label="Seçili ses"><div className="mb-3 flex flex-wrap items-center gap-3"><button type="button" className="btn btn-1" disabled={!a?.pcm} onClick={() => { if (!a?.pcm) return; if (calan === "secili") dur(); else cal("secili", a.pcm, bas, son); }}>{calan === "secili" ? <Square size={17} /> : <Play size={17} />}{calan === "secili" ? "Durdur" : "Dinle"}</button><div className="min-w-0 flex-1"><p className="font-extrabold">{a?.ad ?? "Kayıt yok"}</p><p className="text-sm text-soft">{sn(son - bas)}{kirpik && `, kırpıldı (tamamı ${sn(sure)})`}</p></div>{kirpik && <button type="button" className="btn btn-3 btn-s" onClick={() => setKirpma(null)}>Kırpmayı geri al</button>}</div>
      {a?.pcm ? <Dalga pcm={a.pcm} bas={bas} son={son} kirp={(x, y) => setKirpma([Math.max(0, x), Math.min(sure, y)])} /> : <p className="py-6 text-center text-soft">{sec ? "Kayıt açılıyor…" : "Aşağıdan yeni bir ses ekleyin."}</p>}</section>

    <section aria-label="Seçenekler"><ul className="grid gap-2 md:grid-cols-2">{yeniler.map(satir)}</ul>{eskiler.length > 0 && <details className="mt-2" open={eskiler.some((x) => x.id === sec)}><summary className="cursor-pointer py-1 font-bold">Eski kayıtlar ({eskiler.length})</summary><ul className="mt-2 grid gap-2 md:grid-cols-2">{eskiler.map(satir)}</ul></details>}</section>

    <section><h3 className="mb-2 text-lg">Yeni ses ekleyin</h3><div className="grid gap-3 md:grid-cols-2">
      {!efekt && <form className="space-y-3 rounded-2xl bg-paper p-4 md:col-span-2" onSubmit={(e) => { e.preventDefault(); okut(); }}><p className="flex items-center gap-2 font-extrabold"><Sparkles size={18} className="text-nar" />Yapay zekâya yeniden okutun</p>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]"><label><span className="label">Nasıl okunsun?</span><input className="input" maxLength={300} required value={metin} onChange={(e) => setMetin(e.target.value)} /></label><label><span className="label">Okuma biçimi</span><select className="input" value={tarz} onChange={(e) => setTarz(e.target.value as typeof tarz)}>{TARZLAR.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}</select></label></div>
        <p className="text-sm text-soft">{ing ? "Bu söz İngilizce okunur. Bir sözcüğü vurgulatmak için noktalama ekleyebilir ya da yazımını değiştirebilirsiniz." : "Yanlış okunan sözcüğü duymak istediğiniz gibi yazın; uzayan harfi iki kez yazabilirsiniz (zürafa yerine züraafa)."} Oyunda görünen yazı değişmez.</p>
        <div className="flex flex-wrap items-center gap-2"><button className="btn btn-1 btn-s" disabled={busy || !acik || !metin.trim()}>{busy ? "Okunuyor…" : metin.length > 120 ? "Yeniden okut" : "3 seçenek okut"}</button><span className="text-sm text-soft">{acik ? harfle ? `yaklaşık ${((metin.length > 120 ? 1 : 3) * metin.length).toLocaleString("tr-TR")} harf` : `yaklaşık ${tutar.toLocaleString("tr-TR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} TL` : "Önce seslendirme anahtarını kaydedin."}</span>{sozcuk && <button type="button" className="btn btn-2 btn-s" disabled={busy} onClick={() => run(() => V.okunusKaydet({ sozcuk: sozcuk[0], okunus: sozcuk[1] }), { ok: `“${sozcuk[0]}” artık her yerde “${sozcuk[1]}” diye okutulacak.` })}><BookOpen size={16} />“{sozcuk[0]}” her yerde böyle okunsun</button>}</div></form>}
      <div className="space-y-3 rounded-2xl bg-paper p-4"><p className="flex items-center gap-2 font-extrabold"><Mic size={18} className="text-nar" />Kendi sesinizle okuyun</p><p className="text-sm text-soft">Bu kayıt sitedeki herkese çalınır. Bir yetişkin okusun; çocukların sesini kaydetmeyin.</p><button type="button" className={cx("btn btn-s", kayitta === null ? "btn-2" : "btn-1")} disabled={busy} onClick={() => void kaydet()}>{kayitta === null ? <><Mic size={16} />Kayda başla</> : <><Square size={16} />Kaydı bitir ({sn(kayitta)})</>}</button></div>
      <div className="space-y-3 rounded-2xl bg-paper p-4"><p className="flex items-center gap-2 font-extrabold"><Upload size={18} className="text-nar" />Ses dosyası yükleyin</p><p className="text-sm text-soft">MP3, M4A ya da WAV; en çok {EN_UZUN} saniyesi kullanılır. Kullanım hakkı sizde olsun.</p><label className={cx("btn btn-2 btn-s cursor-pointer focus-within:outline-2", busy && "pointer-events-none opacity-60")}><Upload size={16} />Dosya seç<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 15_000_000) { toast("Dosya en çok 15 MB olabilir.", false); return; } void elle(f, f.name.slice(0, 60)); }} /></label></div>
    </div></section>

    <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-card px-5 py-3"><p className="mr-auto text-sm text-soft">Eski kayıt silinmez; istediğinizde geri alabilirsiniz.</p><button type="button" className="btn btn-1" disabled={busy || !a?.pcm || kayitta !== null || (a.durum === "yayinda" && !kirpik) || son - bas > EN_UZUN + 0.05} onClick={yayinla}>{busy ? "Bekleyin…" : a?.durum === "yayinda" && kirpik ? "Kırpılmış hâlini yayına al" : "Bu sesi yayına al"}</button></div>
  </div>;
}

/** Okunuş sözlüğü: bir sözcüğün geçtiği bütün sözler yazılan okunuşla seslendirilir. */
export function OkunusSozlugu({ sozluk, say, okut, busy: mesgul }: { sozluk: Record<string, string>; say: (sozcuk: string) => string[]; okut: (keys: string[]) => void; busy: boolean }) {
  const [s, setS] = useState(""), [o, setO] = useState(""), [run, busy] = useAction(), l = Object.entries(sozluk).sort((a, b) => a[0].localeCompare(b[0], "tr"));
  return <details className="rounded-xl bg-paper p-4" open={l.length > 0}><summary className="cursor-pointer font-bold">Okunuş sözlüğü{l.length > 0 && ` (${l.length})`}</summary><p className="mt-2 text-sm text-soft">Bir sözcük hep yanlış okunuyorsa burada okunduğu gibi yazın. Geçtiği bütün sözler bundan sonra böyle seslendirilir; hazır kayıtlar siz yeniden okutana kadar değişmez.</p>
    {l.length > 0 && <ul className="mt-3 divide-y divide-line">{l.map(([k, v]) => { const n = say(k); return <li key={k} className="flex flex-wrap items-center gap-2 py-2"><span className="min-w-0 flex-1"><b>{k}</b> → {v}</span>{n.length > 0 && <button type="button" className="btn btn-2 btn-s" disabled={busy || mesgul} onClick={() => okut(n)}>Geçtiği {n.length} sesi yeniden okut</button>}<button type="button" className="btn btn-3 btn-s" disabled={busy} aria-label={`Sözlükten çıkar: ${k}`} onClick={() => run(() => V.okunusKaydet({ sozcuk: k, okunus: "" }), { ok: "Sözlükten çıkarıldı." })}>Çıkar</button></li>; })}</ul>}
    <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); run(() => V.okunusKaydet({ sozcuk: s, okunus: o }), { ok: "Sözlüğe eklendi.", done: () => { setS(""); setO(""); } }); }}><label className="min-w-36 flex-1"><span className="label">Sözcük</span><input className="input" maxLength={40} required value={s} onChange={(e) => setS(e.target.value)} placeholder="zürafa" /></label><label className="min-w-36 flex-1"><span className="label">Okunuşu</span><input className="input" maxLength={60} required value={o} onChange={(e) => setO(e.target.value)} placeholder="züraafa" /></label><button className="btn btn-1" disabled={busy || !s.trim() || !o.trim()}>Ekle</button></form></details>;
}
