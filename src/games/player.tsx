"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { SessizNotu } from "@/components/sessiz-notu";
import { ArtSvg } from "@/components/art-svg";
import { iz } from "@/lib/iz";
import { AGES, cx } from "@/lib/utils";
import { customRounds, type CustomKind } from "./custom";
import type { CustomData } from "./custom-sema";
import { LEVELS, makeRounds, type Level, type Pic, type Round, ZIL_RENK } from "./engine";
import { cizimleri, Foto, gameFile } from "./gorsel";
import { BAGLI, hasLab, labRounds } from "./lab";
import { bellekOku, bellekYaz, cesitle, siradakiZemin } from "./cesit";
import { bekle, efekt, onYukle, sesAc, soyle, sus } from "./ses";
import { motorDinle, sesUyandir, sesUykuda } from "./ses-motoru";
import type { Fb } from "./turlar";
import { canliResimler } from "./canli";
import { canliMi, EKRAN, ekranlariYukle, kesifMi } from "./ekranlar";
import { kesifResimler } from "./kesif";
import { ingMi, ingResimler } from "./ingilizce";
import { BITIS, cizimUrl, minik, OVGU, OVGU_HAREKET, SELAM, TEKRAR, zemin, type Durus } from "./varlik";
export { gameFile, PicView } from "./gorsel";

/** Kutlama parçacıkları: dokunulan yerden saçılır, sonunda yukarıdan yağar. Hareket azaltma açıksa hiç çizilmez. */
type Parcacik = { x: number; y: number; vx: number; vy: number; r: number; d: number; c: string; o: number };
const RENK = ["#F9CF3A", "#E5484D", "#3F7FD0", "#4CA65A", "#F28B36", "#8656B0", "#F28FB0"];
function useKonfeti() {
  const tuval = useRef<HTMLCanvasElement>(null), l = useRef<Parcacik[]>([]), kare = useRef(0);
  const at = useCallback((x: number, y: number, n: number, yagmur = false) => {
    const c = tuval.current; if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const W = innerWidth, H = innerHeight, k = Math.min(W, H) / 1000; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (5 + Math.random() * 12) * k; l.current.push(yagmur ? { x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 2 * k, vy: (2 + Math.random() * 3) * k, r: (7 + Math.random() * 9) * k, d: Math.random() * 6, c: RENK[i % 7], o: 1 } : { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 7 * k, r: (6 + Math.random() * 9) * k, d: Math.random() * 6, c: RENK[i % 7], o: 1 }); }
    if (kare.current) return; const g = c.getContext("2d")!, ciz = () => { g.clearRect(0, 0, c.width, c.height); l.current = l.current.filter((p) => p.o > 0.02 && p.y < c.height + 40); for (const p of l.current) { p.x += p.vx; p.y += p.vy; p.vy += 0.32 * k; p.vx *= 0.985; if (p.vy > 7 * k) p.vy = 7 * k; p.d += 0.12; if (p.y > c.height * 0.72) p.o -= 0.025; g.globalAlpha = Math.max(0, p.o); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.d); g.scale(1, Math.cos(p.d * 1.7) * 0.7 + 0.3); g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.7); g.restore(); } g.globalAlpha = 1; kare.current = l.current.length ? requestAnimationFrame(ciz) : 0; }; kare.current = requestAnimationFrame(ciz);
  }, []);
  useEffect(() => () => cancelAnimationFrame(kare.current), []); return [tuval, at] as const;
}
/** Bir turda söylenecek ve gösterilecek her şey; oyun başlarken indirilir, tur arasında beklenmez. */
const sozleri = (r: Round) => [...(r.snd ? [] : [r.t === "sec" ? r.say : r.ask]), ...(r.t === "sec" && r.why ? [r.why] : []), ...(r.t === "sirala" && r.tell ? r.steps.map((s) => s.label) : []), ...(r.sozler ?? [])];
const resimleri = (r: Round): string[] => { if (canliMi(r)) return canliResimler(r); if (kesifMi(r)) return kesifResimler(r); if (ingMi(r)) return ingResimler(r); const p: Pic[] = r.t === "sec" ? [...(r.show ?? []), ...r.opts] : r.t === "esle" ? [...r.left, ...r.right] : r.t === "hafiza" ? r.cards.map((c) => c.p) : r.t === "grupla" ? [...r.bins.flatMap((b) => b.pic ?? []), ...r.items.map((x) => x.pic)] : r.t === "sirala" ? [...r.steps, ...(r.ek ?? [])] : r.t === "topla" ? r.items.map((x) => x.pic) : r.t === "sohbet" ? [...(r.show ? [r.show] : []), ...r.opts] : r.t === "balon" ? r.balonlar.flatMap((b) => [{ art: "balon", tint: b.renk, label: "" }, ...(b.pic ? [b.pic] : [])]) : []; return [...p.flatMap(cizimleri), ...(r.t === "yapboz" ? [cizimUrl(r.foto, { yedek: r.yedek })] : r.t === "zil" ? ZIL_RENK.slice(0, r.n).map(([, renk]) => cizimUrl("zil", { renk })) : r.t === "iz" ? [cizimUrl(r.kim), cizimUrl(r.hedef)] : r.t === "hafiza" ? [cizimUrl("kart", { yedek: "yildiz" })] : r.t === "topla" ? [cizimUrl("sepet", { yedek: "kutu" })] : [])]; };

export type PlayGame = { slug: string; name: string; how: string; art: string; color: string; ages: string[]; /** Kategori: arka plan sahnesini belirler */ cat?: string; custom?: { kind: CustomKind; data: CustomData }; /** Yönetimin hazırladığı laboratuvar etkinliği: her yaş için ayrı oyun */ yaslar?: Partial<Record<Level, { kind: CustomKind; data: CustomData }>> };
/** Aranıp bulunan bir şey olmayan, bedenle ya da elle yapılan turlar */
const HAREKETLI = new Set(["dans", "komut", "kod", "iz", "zil", "oylama", "ebru", "kukla", "orkestra", "el", "sarki", "parmak", "emir", "yuz", "renkavi"]);
/** Hazır oyunun bir açılışlık turları */
const uret = (slug: string, level: Level) => (hasLab(slug) ? labRounds(slug, level) : makeRounds(slug, level));
/** Başlangıç kartı sayfada durur; oyun, menülerin olmadığı sınıf modunda (tam ekran katmanında) açılır. */
export function GamePlayer({ game, sorular = [], fiziksel = "", auto = false, label = "Tam ekran başlat", yas }: { yas?: Level; game: PlayGame; sorular?: string[]; fiziksel?: string; auto?: boolean; label?: string }) {
  const [level, setLevel] = useState<Level>((yas ?? game.ages[Math.min(1, game.ages.length - 1)] ?? "48-60") as Level), [rounds, setRounds] = useState<Round[] | null>(null), [i, setI] = useState(0), [run, setRun] = useState(0), [sound, setSound] = useState(true), [msg, setMsg] = useState<{ ok: boolean; t: string; n: number } | null>(null), [voice, setVoice] = useState(true), [paused, setPaused] = useState(false), [open, setOpen] = useState(false), [durus, setDurus] = useState<Durus>("selam"), [hazirlik, setHazirlik] = useState(false), [kopuk, setKopuk] = useState(false), ozel = !!(game.custom || game.yaslar), uyku = useSyncExternalStore(motorDinle, sesUykuda, () => false);
  /** Oyun bitince Minik'in sorduğu tek soru: rehberdeki ilk soru. Ötekiler öğretmenin rehberindedir. */
  const soru = sorular[0];
  const dlg = useRef<HTMLDialogElement>(null), box = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined), live = useRef({ on: false, tur: "" }), sayac = useRef(0), kapandi = useRef(false), [tuval, konfeti] = useKonfeti(), [arka, setArka] = useState(() => cizimUrl(zemin(game.cat)));
  useEffect(() => { live.current = { on: open && !paused, tur: `${run}-${i}` }; }, [open, paused, run, i]);
  useEffect(() => { const d = dlg.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); if (!open) return; const o = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden"; for (const k of ["selam", "anlat", "sevin", "dusun"] as const) new Image().src = minik(k); return () => { document.documentElement.style.overflow = o; }; }, [open]);
  useEffect(() => { const t = auto ? setTimeout(() => setOpen(true), 0) : undefined; return () => { clearTimeout(t); clearTimeout(timer.current); sus(); }; }, [auto]);
  // Oyunun ekranları sayfa açılınca arkadan iner; "Başla"ya basılınca beklenmez.
  useEffect(() => { if (!ozel) void ekranlariYukle(uret(game.slug, level)).catch(() => {}); }, [ozel, game.slug, level]);
  const say = useCallback((r: Round, once?: string) => {
    setDurus("anlat"); if (once) void soyle(once, { kayitli: true }); const t = r.t === "sec" ? r.say : r.ask;
    void soyle(t, { sonra: true, ...(r.snd ? { dosya: gameFile(r.snd) } : {}), ...(r.t === "sec" && r.efekt ? { efekt: r.efekt } : {}) }).then((ok) => { setVoice(ok); setDurus((d) => (d === "anlat" ? "selam" : d)); });
  }, []);
  /** İlk turun resimleri inmeden oyun açılmaz (en çok 3 saniye beklenir); ötekiler oynarken iner. */
  const start = async () => {
    if (hazirlik) return; if (sound) sesUyandir(); kapandi.current = false; const c = game.custom ?? game.yaslar?.[level], ad = `${game.slug}:${level}`, once = bellekOku(ad);
    // Yeniden açılan oyun aynı soruları göstermez: en uzun süredir görülmeyenler öne gelir, arka plan da değişir.
    const { turlar: l, bellek } = c ? { turlar: customRounds(c.kind, c.data), bellek: { ...once, n: once.n + 1 } } : cesitle(() => uret(game.slug, level), once, BAGLI.has(game.slug)), yeniArka = cizimUrl(siradakiZemin(game.cat, once.n)); bellekYaz(ad, bellek); sus(); sesAc(sound); setOpen(true); setPaused(false); setHazirlik(true); if (!document.fullscreenElement) setTimeout(() => box.current?.requestFullscreen?.().catch(() => {}), 0);
    const ekran = ekranlariYukle(l).then(() => true, () => false), ilk = new Set(l[0] ? resimleri(l[0]) : []), indir = (u: string) => new Promise<void>((ok) => { const m = new Image(); m.onerror = () => ok(); m.onload = () => void m.decode().catch(() => {}).then(() => ok()); m.src = u; }); if (sound) onYukle([...(run ? [] : [SELAM]), ...l.flatMap(sozleri), ...(l.some((x) => !HAREKETLI.has(x.t)) ? OVGU : OVGU_HAREKET), ...TEKRAR, ...BITIS, ...(soru ? [soru] : [])]); await Promise.race([Promise.all([...ilk, minik("anlat"), yeniArka].map(indir)), bekle(3000)]); setArka(yeniArka);
    const indi = await ekran; setKopuk(!indi); setHazirlik(false); if (kapandi.current || !indi) return; iz("oyun", game.slug); setRounds(l); setI(0); setRun((x) => x + 1); setMsg(null);
    for (const u of new Set(l.flatMap(resimleri))) if (!ilk.has(u)) new Image().src = u;
    if (l[0]) say(l[0], run ? undefined : SELAM);
  };
  const quit = () => { kapandi.current = true; sus(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setOpen(false); setPaused(false); setRounds(null); setDurus("selam"); };
  const pause = (on: boolean) => { sus(); setPaused(on); if (!on && rounds?.[i]) say(rounds[i]); };
  const r = rounds?.[i];
  const fb: Fb = (ok, o = {}) => {
    if (!open) return; const n = ++sayac.current, ovgu = r && HAREKETLI.has(r.t) ? OVGU_HAREKET : OVGU, soz = o.soz ?? (ok ? (o.son ? ovgu[n % ovgu.length] : undefined) : TEKRAR[n % TEKRAR.length]); efekt(ok ? "dogru" : "yanlis"); setDurus(ok ? "sevin" : "dusun");
    if (soz) void soyle(soz, { kayitli: true }); else sus(); const t = o.t ?? (soz || (ok ? ovgu[0] : "Bir daha bakalım")); setMsg({ ok, t, n }); clearTimeout(timer.current); timer.current = setTimeout(() => { setMsg(null); setDurus("selam"); }, t.length > 24 ? 2800 : 1600);
    if (ok) { const b = document.activeElement?.closest("[data-g]")?.getBoundingClientRect(); konfeti(b ? b.left + b.width / 2 : innerWidth / 2, b ? b.top + b.height / 2 : innerHeight / 2, o.son ? 70 : 26); }
  };
  const anahtar = `${run}-${i}`, done = () => {
    if (live.current.tur !== anahtar) return; const n = i + 1; setMsg(null); setI(n); if (!rounds) return;
    if (n === rounds.length) { iz("oyun-bitti", game.slug); setDurus("sevin"); efekt("kazan"); konfeti(0, 0, 220, true); void soyle([BITIS[run % BITIS.length], ...(soru ? [soru] : [])], { kayitli: true, sonra: true }); } else if (live.current.on) say(rounds[n]);
  };
  // Odaktaki düğme ekrandan kalkınca tuşlar boşa gitmesin diye odak oyunda tutulur.
  useEffect(() => { if (open && !box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true }); }, [open, i, paused, rounds]);
  /** Oklar yakındaki seçeneğe geçer, rakamlar sıradaki seçeneği seçer, P duraklatır. */
  const key = (e: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "preventDefault">) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key.toLocaleLowerCase("tr") === "p" && rounds) { e.preventDefault(); return pause(!paused); }
    const l = [...(box.current?.querySelectorAll<HTMLButtonElement>("[data-g]:not(:disabled)") ?? [])]; if (!l.length) return;
    if (/^[1-9]$/.test(e.key)) { const all = [...box.current!.querySelectorAll<HTMLButtonElement>("[data-g]")], b = all[+e.key - 1]; if (b && !b.disabled) { b.focus(); b.click(); } return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault();
    const cur = l.find((b) => b === document.activeElement); if (!cur) return l[0].focus(); const mid = (b: Element) => { const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [cx0, cy0] = mid(cur);
    l.filter((b) => b !== cur).map((b) => { const [x, y] = mid(b), a = (x - cx0) * d[0] + (y - cy0) * d[1], o = Math.abs((x - cx0) * d[1]) + Math.abs((y - cy0) * d[0]); return { b, a, s: a + o * 2 }; }).filter((x) => x.a > 4).sort((x, y) => x.s - y.s)[0]?.b.focus();
  };
  // Basılan düğme tur ortasında ekrandan kalkarsa odak sayfaya düşer; o tuş yine oyuna gider.
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => { if (e.target !== document.body || !dlg.current?.open) return; box.current?.focus({ preventScroll: true }); key(e); }; document.addEventListener("keydown", f); return () => document.removeEventListener("keydown", f); });
  const end = !!rounds && i >= rounds.length, ctl = "grid h-12 w-12 shrink-0 sm:h-14 sm:w-14 place-items-center rounded-2xl bg-white/90 shadow-paper hover:bg-white", View = r && EKRAN[r.t], sahne = { background: `linear-gradient(rgb(255 255 255 / .22), rgb(255 255 255 / .22)), url("${arka}") center / cover no-repeat, ${game.color}` };
  const Minik = ({ d, className }: { d: Durus; className: string }) => <span key={d} className={cx("grid shrink-0 origin-bottom place-items-center [grid-template:100%/100%]", className, d === "sevin" ? "motion-safe:animate-[hopla_.8s]" : d === "anlat" ? "surekli motion-safe:animate-[konus_.7s_ease-in-out_infinite]" : "surekli motion-safe:animate-[salin_3.6s_ease-in-out_infinite]")} aria-hidden><Foto k={`minik-${d}`} yedek="yildiz" className="h-full w-full" /></span>;
  const card = (inside: boolean) => <div key="kart" className={cx("rounded-[3vmin] bg-white/90 text-center shadow-lift", inside ? "p-[4vmin]" : "w-full max-w-xl p-5 sm:w-auto sm:p-8")}><div className="flex items-end justify-center gap-[2vmin]">{Minik({ d: "selam", className: "h-[min(20vmin,9rem)] w-[min(20vmin,9rem)]" })}<ArtSvg hemen art={game.art} className="h-[min(32vmin,14rem)] w-[min(32vmin,14rem)]" /></div><p className="mt-2 text-[clamp(1.5rem,5vmin,3rem)] font-extrabold leading-tight">{inside ? game.name : game.how}</p>
    {!game.custom && <div className="my-5 flex flex-wrap justify-center gap-2" role="group" aria-label="Düzey">{(Object.keys(LEVELS) as Level[]).filter((a) => !yas || game.ages.includes(a)).map((a) => <button key={a} type="button" data-g={inside || undefined} aria-pressed={level === a} onClick={() => setLevel(a)} className={cx("min-h-14 rounded-2xl px-5 py-1.5 leading-tight", level === a ? "bg-ink text-white" : "bg-paper")}><span className="block text-lg font-extrabold">{LEVELS[a]}</span><span className="block text-sm">{game.ages.includes(a) ? AGES[a] : "Kolaylaştırılmış"}</span></button>)}</div>}
    <SessizNotu className="justify-center" />
    {kopuk && <p role="alert" className="mt-4 rounded-2xl bg-nar-l px-4 py-3 font-bold text-nar-d">Oyun yüklenemedi. İnternet bağlantınızı kontrol edip <button type="button" className="underline" onClick={() => location.reload()}>sayfayı yenileyin</button>.</p>}
    <button type="button" data-g={inside || undefined} onClick={() => void start()} disabled={hazirlik} className="btn btn-1 mt-4 min-h-16 max-w-full !rounded-2xl px-6 text-2xl sm:px-10"><Play fill="currentColor" />{hazirlik ? "Hazırlanıyor..." : inside ? "Başla" : label}</button></div>;
  return (
    <>
      <div className="grid min-h-[56dvh] grid-cols-[minmax(0,1fr)] place-items-center rounded-3xl p-4 sm:p-6" style={sahne}>{card(false)}</div>
      <dialog ref={dlg} aria-label={`${game.name}, sınıf modu`} onCancel={(e) => { e.preventDefault(); if (rounds && !end) pause(!paused); else quit(); }} onClose={() => open && !dlg.current?.open && quit()} onKeyDown={key} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-ink">
        {open && <div ref={box} tabIndex={-1} className="outline-none relative flex h-full w-full select-none flex-col overflow-auto p-[2vmin] [@media(max-height:480px)]:py-1.5" style={sahne}>
          <div className="relative z-10 flex flex-wrap items-center gap-x-3 gap-y-[1.5vmin]"><div className="flex min-w-0 flex-1 gap-1 landscape:flex-none" role="img" aria-label={rounds ? `${Math.min(i, rounds.length)} / ${rounds.length} tur tamamlandı` : game.name}>{rounds && <span className="flex flex-wrap gap-1 rounded-2xl bg-white/80 px-2.5 py-2 landscape:max-w-[17rem]">{rounds.map((_, j) => <ArtSvg hemen vektor key={j} art="yildiz" mode={j < i ? "renkli" : "golge"} tint={j < i ? undefined : "#D9D4E4"} className={cx("h-5 w-5", rounds.length > 6 ? "sm:h-6 sm:w-6" : "sm:h-8 sm:w-8", j === i - 1 && "motion-safe:animate-[hopla_.8s]")} />)}</span>}</div>
            {r && !end ? <div className="order-3 flex w-full items-center justify-center gap-[1vmin] landscape:order-none landscape:w-auto landscape:flex-1">{Minik({ d: durus, className: "h-[max(4rem,14vmin)] w-[max(4rem,14vmin)] [@media(max-height:480px)]:!h-14 [@media(max-height:480px)]:!w-14" })}<div className="relative flex items-center gap-3 rounded-[2.6vmin] bg-white px-[max(1rem,2.6vmin)] py-[1.4vmin] shadow-paper before:absolute before:-left-[1.1vmin] before:top-1/2 before:h-[2.6vmin] before:w-[2.6vmin] before:-translate-y-1/2 before:rotate-45 before:bg-white"><h2 className="relative text-balance text-center text-[clamp(1.25rem,4.4vmin,3.4rem)] leading-tight">{r.ask}</h2><button type="button" className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lila-l text-lila sm:h-14 sm:w-14" onClick={() => { sus(); say(r); }} aria-label="Yönergeyi dinle" title="Dinle"><Volume2 /></button></div></div> : <span className="hidden flex-1 landscape:block" />}
            <div className="flex gap-2">{rounds && !end && <button type="button" className={ctl} onClick={() => pause(true)} aria-label="Duraklat" title="Duraklat (P)"><Pause fill="currentColor" /></button>}
            <button type="button" className={ctl} aria-pressed={sound} onClick={() => { sesAc(!sound); setSound(!sound); }} aria-label={sound ? "Sesi kapat" : "Sesi aç"} title={sound ? "Sesi kapat" : "Sesi aç"}>{sound ? <Volume2 /> : <VolumeX />}</button>
            <button type="button" className={ctl} onClick={quit} aria-label="Oyundan çık" title="Oyundan çık"><X /></button></div></div>
          <div className="grid flex-1 place-items-center py-[1.6vmin] text-center [@media(max-height:480px)]:py-0 [@media(max-height:480px)]:[zoom:.78]" inert={paused}>
            {!rounds ? card(true)
              : end ? <div key="son" role="status" className="max-w-4xl rounded-[3vmin] bg-white/90 p-[3.5vmin] shadow-lift"><div className="flex items-end justify-center gap-[3vmin]">{Minik({ d: "sevin", className: "h-[24vmin] w-[24vmin]" })}<Foto k="madalya" yedek="yildiz" className="h-[22vmin] w-[22vmin] motion-safe:animate-[belir_.6s_.2s_backwards]" /><Foto k="balonlar" yedek="balon" className="h-[24vmin] w-[24vmin]" /></div><p className="mt-2 text-[clamp(1.8rem,6vmin,3.6rem)] font-extrabold">Birlikte tamamladık!</p>{soru && <button type="button" data-g onClick={() => void soyle(soru)} title="Dinle" className="mt-3 flex w-full items-center justify-center gap-3 rounded-2xl bg-lila-l px-5 py-3 text-[clamp(1.1rem,3.2vmin,1.8rem)] font-bold"><Volume2 className="h-[1.2em] w-[1.2em] shrink-0 text-lila" aria-hidden />{soru}</button>}{fiziksel && <p className="mt-3 rounded-2xl bg-gunes-l px-5 py-3 text-[clamp(1rem,2.4vmin,1.5rem)]"><b>Şimdi ekrandan uzaklaşalım:</b> {fiziksel}</p>}<div className="mt-5 flex flex-wrap justify-center gap-3"><button type="button" data-g onClick={quit} className="btn btn-1 min-h-16 !rounded-2xl px-10 text-2xl"><Check />Bitir</button><button type="button" data-g onClick={() => void start()} disabled={hazirlik} className="btn btn-2 min-h-16 !rounded-2xl px-8 text-2xl"><RotateCcw />{game.custom || game.yaslar?.[level] ? "Yeniden oyna" : "Yeni sorularla oyna"}</button></div></div>
              : r && View && <div key="tur" className="w-full">{r.t === "sec" && r.hidden && r.say !== r.ask && (!voice || !sound) && <p className="mx-auto mb-3 w-fit rounded-2xl bg-white/90 px-5 py-2 text-lg font-bold">{sound ? "Bu cihazda Türkçe ses yok. " : ""}Öğretmenimiz okusun: “{r.say}”</p>}<View key={anahtar} r={r as never} fb={fb} done={done} duran={paused} /></div>}
          </div>
          <canvas ref={tuval} className="pointer-events-none fixed inset-0 z-30" aria-hidden />
          {uyku && sound && r && !paused && !msg && <button type="button" onClick={() => { sesUyandir(); sus(); say(r); }} className="fixed inset-x-0 bottom-[2.5vmin] z-40 mx-auto flex w-fit items-center gap-2 rounded-2xl bg-ink px-6 py-3 text-[clamp(1.05rem,3vmin,1.8rem)] font-extrabold text-white shadow-lift"><Volume2 aria-hidden />Ses durdu. Açmak için dokunun.</button>}
          <div aria-live="assertive" className="pointer-events-none fixed inset-x-0 bottom-[2.5vmin] z-40 flex justify-center">{msg && !paused && <span key={msg.n} className={cx("rounded-[2.4vmin] px-[4vmin] py-[1.4vmin] text-[clamp(1.4rem,4vmin,2.8rem)] font-extrabold text-white shadow-lift motion-safe:animate-[belir_.3s_cubic-bezier(.3,1.6,.5,1)]", msg.ok ? "bg-yaprak" : "bg-lila")}>{msg.t}</span>}</div>
          {paused && <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4"><div role="group" aria-label="Oyun duraklatıldı" className="w-full max-w-md rounded-3xl bg-card p-8 text-center shadow-lift"><p className="text-3xl font-extrabold">Ara verdik</p><div className="mt-6 grid gap-3"><button type="button" autoFocus onClick={() => pause(false)} className="btn btn-1 min-h-16 text-2xl"><Play fill="currentColor" />Devam et</button><button type="button" onClick={() => void start()} className="btn btn-2 min-h-14 text-xl"><RotateCcw />Yeniden başlat</button><button type="button" onClick={quit} className="btn btn-3 min-h-14 text-xl"><X />Oyundan çık</button></div></div></div>}
        </div>}
      </dialog>
    </>
  );
}
