"use client";
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ALargeSmall, BookOpen, ChevronLeft, ChevronRight, Drum, Eye, EyeOff, Hand, LoaderCircle, Music, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { cumleler, FONLAR, masalKapagi, OKUMALAR, type Masal, type Okuma, type Sozcuk } from "@/content/masal";
import { fonBaslat, type FonDuzeyi, type FonSesi } from "@/games/masal-fon";
import { bekle, davulCal, hazirla, MASAL_SURE, masalOkut, sayfaCevir, sesAc, sesListesi, sus, turkceSes } from "@/games/ses";
import { sesUyandir } from "@/games/ses-motoru";
import { iz } from "@/lib/iz";
import { cx } from "@/lib/utils";
import type { OynatSes } from "@/server/masal";
import { MasalSahnesi, sahneResimleri } from "./masal-sahne";
import { Minik } from "./minik";
import { SessizNotu } from "./sessiz-notu";

const SIMGE = { dinle: <BookOpen />, konus: <Hand />, anlat: <Eye /> } as const, RENK = { dinle: "bg-deniz-l", konus: "bg-gunes-l", anlat: "bg-yaprak-l" } as const;
const YAZI = ["text-[clamp(1.05rem,2.3vmin,1.7rem)]", "text-[clamp(1.2rem,3.1vmin,2.4rem)]", "text-[clamp(1.4rem,3.9vmin,3.1rem)]"], sesAdresi = (id: string) => `/api/masal-ses/${id}`;
const FON_ADI: Record<FonDuzeyi, string> = { kapali: "kapalı", kisik: "kısık", orta: "biraz daha açık" }, FON_SIRA: Record<FonDuzeyi, FonDuzeyi> = { kisik: "orta", orta: "kapali", kapali: "kisik" };
const IPUCU = ["Burada neler oluyor?", "Sonra ne olmuştu?", "Bu sayfada kim ne söylüyordu?", "O anda kendini nasıl hissetmiş olabilir?", "Siz olsaydınız ne yapardınız?"];
/** Seçim bu cihazda kalır. */
const oku = <T extends string>(k: string, l: readonly T[], y: T): T => { try { const v = localStorage.getItem(k) as T; return l.includes(v) ? v : y; } catch { return y; } }, yaz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* gizli pencere */ } };

type Ayri = { baslik: string; slug: string; masal: Masal; sesler: OynatSes; fiziksel?: string };
/** Masal sayfasındaki üç okuma düğmesi; dokununca tam ekran açılır. */
export function MasalBaslat({ tek, ...p }: Ayri & { /** Üç kart yerine tek büyük düğme */ tek?: boolean }) {
  const [okuma, setOkuma] = useState<Okuma | null>(null);
  const ac = (k: Okuma) => { sesUyandir(); sesAc(true); iz("masal", p.slug); setOkuma(k); };
  return <>{tek ? <button type="button" onClick={() => ac("dinle")} className="btn btn-1 min-h-14 px-7 text-lg"><Play />Masalı aç</button> : <div className="grid gap-3 sm:grid-cols-3">{OKUMALAR.map((o) => <button key={o.k} type="button" onClick={() => ac(o.k)} className={cx("group flex items-center gap-3 rounded-2xl p-4 text-left transition hover:shadow-lift sm:flex-col sm:items-start sm:gap-2", RENK[o.k])}><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-nar">{SIMGE[o.k]}</span><span><span className="block text-lg leading-tight font-extrabold">{o.ad}</span><span className="mt-0.5 block text-sm">{o.not}</span></span></button>)}</div>}
    {okuma && <Okuyucu {...p} okuma={okuma} kapat={() => setOkuma(null)} />}</>;
}

/** Sözcükleri ayırır; anlamı verilen sözcük dokunulabilir olur. */
function Cumle({ m, sozler, ac }: { m: string; sozler: Sozcuk[]; ac: (s: Sozcuk) => void }) {
  return <>{m.split(/(\p{L}+)/u).map((p, i) => { const s = i % 2 ? sozler.find((x) => p.toLocaleLowerCase("tr").startsWith(x.kok)) : undefined; return s ? <button key={i} type="button" className="cursor-help font-extrabold text-nar-d underline decoration-dotted decoration-2 underline-offset-4" onClick={(e) => { e.stopPropagation(); ac(s); }}>{p}</button> : p; })}</>;
}

/** Masalın resimleri. Sayfa değişince eski sayfa kitap yaprağı gibi sola döner; geri gidince önceki sayfa soldan kapanır.
 *  Yapraklar sayfa sırasıyla dizilir: yerleri değişmediği için çizimlerin kıpırtısı baştan başlamaz. */
function Yapraklar({ sayfalar, sayfa, eski, bitti }: { sayfalar: Masal["sayfalar"]; sayfa: number; eski: number | null; bitti: () => void }) {
  const l = [...new Set([sayfa, eski ?? sayfa])].filter((i) => sayfalar[i]).sort((a, b) => a - b), donen = l.length > 1 ? l[0] : -1;
  return <div className="relative aspect-video [container-type:inline-size]">{l.map((i) => <div key={i} inert={i !== sayfa} onAnimationEnd={(e) => { if (e.target === e.currentTarget) bitti(); }} className={cx("absolute inset-0 rounded-2xl sm:rounded-[2rem]", i === donen && (i === sayfa ? "yaprak yaprak-gel" : "yaprak yaprak-git"))}><MasalSahnesi zemin={sayfalar[i].zemin} resim={sayfalar[i].resim} canli gecikme={0.3} alt={i === sayfa ? `${i + 1}. sayfanın resmi` : ""} className="h-full rounded-2xl shadow-lift sm:rounded-[2rem]" /></div>)}</div>;
}

function Okuyucu({ baslik, slug, masal: m, sesler, fiziksel, okuma, kapat }: Ayri & { okuma: Okuma; kapat: () => void }) {
  // sayfa: -1 giriş, 0..n-1 masal, n bitiş
  const n = m.sayfalar.length, [sayfa, setSayfa] = useState(-1), [cumle, setCumle] = useState(-1), [oynar, setOynar] = useState(okuma !== "anlat"), [sesli, setSesli] = useState(true), [sor, setSor] = useState(false), [soz, setSoz] = useState<Sozcuk | null>(null), [yazi, setYazi] = useState(() => +oku("mf-masal-yazi", ["0", "1", "2"], "1")), [fon, setFon] = useState<FonDuzeyi>(() => oku("mf-masal-fon", ["kapali", "kisik", "orta"], "kisik")), [goster, setGoster] = useState(false), [sessiz, setSessiz] = useState(false), [trSes, setTrSes] = useState(true), [eski, setEski] = useState<number | null>(null), /* Tarayıcı sesi durdurdu; yeniden başlaması için dokunmak gerekir. */ [uyku, setUyku] = useState(false), [yukler, setYukler] = useState(false);
  const kok = useRef<HTMLDivElement>(null), kaldigi = useRef(0), fonSes = useRef<FonSesi | null>(null), kapatRef = useRef(kapat), fonRef = useRef(fon), S = m.sayfalar[sayfa] as Masal["sayfalar"][number] | undefined, parcalar = useMemo(() => (S ? cumleler(S.metin) : []), [S]), anlat = okuma === "anlat", kayitli = Object.keys(sesler.sayfa).length > 0;
  useEffect(() => { kapatRef.current = kapat; fonRef.current = fon; });
  // Sayfa sesi arka plan düğmesine bağlıdır: öğretmen onu kapatınca yalnızca masal duyulur.
  const git = useCallback((i: number) => { const y = Math.max(-1, Math.min(n, i)); sus(); kaldigi.current = 0; setCumle(-1); setSor(false); setSoz(null); setGoster(false); if (uyku) { setUyku(false); setOynar(true); } if (y === sayfa) return; if (fonRef.current !== "kapali") sayfaCevir(fonRef.current === "orta" ? 0.21 : 0.14); setEski(sayfa); setSayfa(y); if (y === n) iz("masal-bitti", slug); }, [n, sayfa, slug, uyku]);
  const devam = useCallback(() => { if (okuma === "konus" && S?.soru && !sor) { sus(); setSor(true); setCumle(-1); } else git(sayfa + 1); }, [S, git, okuma, sayfa, sor]);

  // Tam ekran, ekranın kararmaması ve arkadaki sayfanın kaymaması
  useEffect(() => {
    const e = kok.current, d = document, eski = d.body.style.overflow; d.body.style.overflow = "hidden"; e?.focus(); void e?.requestFullscreen?.().catch(() => {}); let kilit: { release: () => Promise<void> } | null = null, bitti = false;
    void (navigator as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").then((k) => { if (bitti) void k.release(); else kilit = k; }).catch(() => {});
    const ses = () => setTrSes(turkceSes()), birak = sesListesi(ses), t = setTimeout(ses, 1200);
    return () => { bitti = true; clearTimeout(t); birak(); sus(); fonSes.current?.birak(); fonSes.current = null; void kilit?.release().catch(() => {}); d.body.style.overflow = eski; if (d.fullscreenElement) d.exitFullscreen().catch(() => {}); };
  }, []);
  useEffect(() => { for (const s of [m.sayfalar[sayfa + 1], m.sayfalar[sayfa + 2]]) if (s) for (const u of sahneResimleri(s)) new Image().src = u; if (!anlat) void (async () => { /* Önce açık sayfanın sesi iner, sonra sıradakinin. */ for (const i of [sayfa, sayfa + 1]) { const k = sesler.sayfa[i]; if (k) await hazirla(sesAdresi(k.id), MASAL_SURE); } })(); }, [anlat, m, sayfa, sesler]);
  useEffect(() => { fonSes.current?.duzey(sayfa >= n ? "kapali" : fon); }, [fon, sayfa, n]);

  // Sayfayı okur; bitince soruya ya da sonraki sayfaya geçer
  useEffect(() => {
    if (!S || !oynar || anlat || sor || !sesli || soz) return; let canli = true; const k = sesler.sayfa[sayfa];
    void (async () => {
      const r = await masalOkut({ cumle: parcalar.map((x) => x.m), bas: kaldigi.current, kayit: k && { url: sesAdresi(k.id), isaret: k.isaret }, /* Önce sayfa çevrilir, sonra anlatım başlar. */ ara: kaldigi.current ? 300 : 650, yukleniyor: setYukler, adim: (i) => { if (canli) { kaldigi.current = i; setCumle(i); } } }); if (!canli || r === "kesildi") return;
      setCumle(-1); if (r === "uyudu") { setUyku(true); setOynar(false); return; } if (r === "sessiz") { setSessiz(true); setOynar(false); return; } kaldigi.current = 0; await bekle(okuma === "konus" && S.soru ? 500 : 1500); if (canli) devam();
    })();
    return () => { canli = false; sus(); setYukler(false); };
  }, [S, anlat, devam, okuma, oynar, parcalar, sayfa, sesler, sesli, sor, soz]);

  const oynat = () => { if (!oynar) sesUyandir(); setUyku(false); setOynar(!oynar); };
  const basla = () => { sesUyandir(); fonSes.current?.birak(); fonSes.current = fonBaslat(m.fon, fon, sesler.fon ? sesAdresi(sesler.fon) : null); git(0); };
  const tus = (e: React.KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); if (sayfa === -1) basla(); else devam(); } else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); git(sayfa - 1); } else if (e.key === " " && e.target === kok.current && S && !anlat) { e.preventDefault(); oynat(); } else if (e.key === "Escape") { if (soz) setSoz(null); else kapatRef.current(); } };
  const D = ({ ad, on, children, etkin }: { ad: string; on: () => void; children: React.ReactNode; etkin?: boolean }) => <button type="button" aria-label={ad} title={ad} aria-pressed={etkin} onClick={on} className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-full transition sm:h-12 sm:w-12", etkin === false ? "bg-line/60 text-soft" : "bg-card text-ink shadow-paper hover:text-nar")}>{children}</button>;
  const okunanVar = !anlat && sesli && !sessiz;
  return <div ref={kok} role="dialog" aria-modal="true" aria-label={baslik} tabIndex={-1} onKeyDown={tus} className="fixed inset-0 z-50 flex flex-col bg-paper outline-none">
    <div className="flex items-center gap-2 px-3 py-2 sm:px-5 sm:py-3"><p className="min-w-0 flex-1 truncate text-base font-extrabold sm:text-xl">{baslik}<span className="ml-2 hidden font-bold text-soft sm:inline">{OKUMALAR.find((o) => o.k === okuma)!.ad}</span></p>
      {!anlat && D({ ad: `Yazı boyu (${["küçük", "orta", "büyük"][yazi]})`, on: () => { const y = (yazi + 1) % 3; setYazi(y); yaz("mf-masal-yazi", String(y)); }, children: <ALargeSmall /> })}
      {!anlat && D({ ad: sesli ? "Okuyan sesi kapat, ben okuyacağım" : "Okuyan sesi aç", etkin: sesli, on: () => { setSesli(!sesli); setSessiz(false); setOynar(true); setCumle(-1); }, children: sesli ? <Volume2 /> : <VolumeX /> })}
      {D({ ad: `Arka plan sesi: ${FONLAR[m.fon]} (${FON_ADI[fon]})`, etkin: fon !== "kapali", on: () => { const y = FON_SIRA[fon]; setFon(y); yaz("mf-masal-fon", y); }, children: <span className="relative"><Music className={fon === "kisik" ? "opacity-60" : ""} />{fon === "kapali" && <span className="absolute inset-0 m-auto h-0.5 w-7 -rotate-45 bg-soft" />}</span> })}
      {D({ ad: "Masalı kapat", on: kapat, children: <X /> })}</div>

    {sayfa === -1 && <div className="grid min-h-0 flex-1 items-center gap-5 overflow-y-auto px-4 pb-6 sm:px-10 landscape:grid-cols-[1.25fr_1fr] lg:gap-10"><img src={masalKapagi(slug)} alt={`${baslik} masalının kapağı`} className="mx-auto max-h-[46dvh] w-auto max-w-full rounded-3xl shadow-lift landscape:max-h-[74dvh]" />
      <div className="mx-auto w-full max-w-xl 2xl:max-w-2xl"><div className="flex items-end gap-3"><Minik d={anlat ? "goster" : "dusun"} hemen className="h-20 sm:h-28 [@media(max-height:500px)]:h-12" /><h2 className="pb-1 text-2xl sm:text-4xl [@media(max-height:500px)]:text-xl">{anlat ? "Bu kez masalcı sizsiniz" : "Önce kapağa bakalım"}</h2></div>
        {anlat ? <p className="mt-4 text-lg sm:text-2xl [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:text-base">Yazı ve ses gizli. Her resimde bir çocuk masalı sürdürsün; takılırsanız ipucu sorusu altta.</p> : <ul className="mt-4 space-y-3 [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:space-y-2">{m.once.map((x) => <li key={x} className="rounded-2xl bg-gunes-l px-4 py-3 text-lg leading-snug font-bold sm:text-2xl 2xl:px-6 2xl:py-4 2xl:text-3xl [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:text-base">{x}</li>)}</ul>}
        {!anlat && <SessizNotu className="mt-4 [@media(max-height:500px)]:mt-2" />}
        <button type="button" onClick={basla} className="btn btn-1 mt-6 min-h-16 w-full px-8 text-xl sm:w-auto sm:text-2xl [@media(max-height:500px)]:mt-3 [@media(max-height:500px)]:min-h-12 [@media(max-height:500px)]:text-lg"><Play />{anlat ? "Anlatmaya başlayalım" : "Masalı başlat"}</button>
        {!anlat && !kayitli && <p className="mt-3 text-sm text-soft">{trSes ? "Masalı bu cihazın Türkçe sesi okur. İsterseniz sesi kapatıp siz okuyun." : "Bu cihazda Türkçe okuyan bir ses bulunamadı. Yazı ekranda; masalı siz okuyabilirsiniz."}</p>}</div></div>}

    {S && <div className={cx("grid min-h-0 flex-1 gap-3 px-3 sm:px-5 landscape:gap-6", anlat && !goster ? "place-items-center" : "content-start landscape:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] landscape:content-stretch landscape:items-center")}>
      <div className={cx("mx-auto w-full", anlat && !goster ? "max-w-[calc((100dvh-10rem)*16/9)]" : "max-w-[calc(48dvh*16/9)] landscape:max-w-[calc((100dvh-9.5rem)*16/9)]")}><Yapraklar sayfalar={m.sayfalar} sayfa={sayfa} eski={eski} bitti={() => setEski(null)} /></div>
      {(!anlat || goster) && <div key={sayfa} className="yazi-gel min-h-0 overflow-y-auto landscape:max-h-full"><div className={cx("space-y-[.7em] py-2 leading-relaxed font-bold", YAZI[yazi])} aria-live="off">
        {[...new Set(parcalar.map((x) => x.satir))].map((satir) => <p key={satir}>{parcalar.map((x, i) => x.satir === satir && <span key={i} className={cx("rounded-lg box-decoration-clone transition-colors duration-300", x.koro ? "my-1 inline-block bg-gunes-l px-3 py-1.5 text-nar-d" : "", cumle === i && (x.koro ? "outline-3 outline-gunes" : "bg-deniz-l"))}>{x.koro && <span className="mr-2 inline-flex items-center gap-1 align-middle text-[.6em] font-extrabold text-soft"><Hand size="1.2em" />Hep birlikte</span>}<Cumle m={x.m} sozler={m.sozcukler} ac={setSoz} />{" "}</span>)}</p>)}</div></div>}</div>}

    {sayfa === n && <Bitis m={m} anlat={anlat} fiziksel={fiziksel} bastan={() => { setOynar(!anlat); git(-1); }} kapat={kapat} />}

    {S && <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
      <button type="button" onClick={() => git(sayfa - 1)} aria-label="Önceki sayfa" className="btn btn-2 min-h-14 px-4 sm:px-6"><ChevronLeft size={28} /></button>
      {okunanVar && <button type="button" onClick={oynat} className={cx("btn min-h-14 px-4 sm:px-6", uyku ? "btn-1" : "btn-2")} aria-label={oynar ? "Duraklat" : "Okumayı sürdür"}>{!oynar ? <Play size={26} /> : yukler ? <LoaderCircle size={26} className="animate-spin" /> : <Pause size={26} />}</button>}
      <div className="min-w-0 flex-1 text-center">{anlat ? <div className="flex items-center justify-center gap-3"><p className="text-base font-extrabold sm:text-2xl">{IPUCU[sayfa % IPUCU.length]}</p><button type="button" className="btn btn-3 btn-s" onClick={() => setGoster(!goster)}>{goster ? <EyeOff size={17} /> : <Eye size={17} />}<span className="hidden sm:inline">{goster ? "Yazıyı gizle" : "Yazıya bak"}</span></button></div>
        : sessiz ? <p role="status" className="text-sm font-bold sm:text-base">Bu cihazda Türkçe ses yok; masalı siz okuyun.</p> : uyku ? <p role="status" className="text-sm font-bold sm:text-lg">Ses durdu. Sürdürmek için oynat düğmesine dokunun.</p> : <><div className="mx-auto flex max-w-md justify-center gap-1.5" aria-hidden>{m.sayfalar.map((_, i) => <span key={i} className={cx("h-2.5 flex-1 rounded-full", i <= sayfa ? "bg-nar" : "bg-line")} />)}</div><p className="mt-1 text-xs font-bold text-soft sm:text-sm" role={yukler ? "status" : undefined}>{yukler ? "Ses yükleniyor…" : `${sayfa + 1} / ${n}`}</p></>}</div>
      <button type="button" onClick={devam} aria-label="Sonraki sayfa" className="btn btn-1 min-h-14 px-5 sm:px-8"><ChevronRight size={28} /></button></div>}

    {sor && S?.soru && <div className="absolute inset-0 z-10 grid place-items-center bg-ink/45 p-4"><div role="dialog" aria-label="Birlikte düşünelim" className="flex max-h-full w-full max-w-3xl flex-col items-center gap-4 overflow-y-auto rounded-[2rem] bg-card p-6 text-center shadow-lift sm:flex-row sm:p-10 sm:text-left"><Minik d="dusun" hemen className="h-32 sm:h-52" /><div><p className="font-extrabold text-soft sm:text-xl">Birlikte düşünelim</p><p className="mt-1 text-2xl leading-snug font-extrabold sm:text-4xl">{S.soru}</p><button type="button" autoFocus onClick={() => git(sayfa + 1)} className="btn btn-1 mt-6 min-h-14 px-8 text-lg">Masala devam</button></div></div></div>}
    {soz && <div className="absolute inset-0 z-10 grid place-items-center bg-ink/45 p-4" onClick={() => setSoz(null)}><div role="dialog" aria-label={`${soz.s} ne demek?`} className="w-full max-w-xl rounded-[2rem] bg-card p-6 text-center shadow-lift sm:p-10" onClick={(e) => e.stopPropagation()}><p className="text-3xl font-extrabold text-nar-d first-letter:uppercase sm:text-5xl">{soz.s}</p><p className="mt-3 text-xl font-bold sm:text-3xl">{soz.a}</p><button type="button" autoFocus onClick={() => setSoz(null)} className="btn btn-1 mt-6 min-h-14 px-8 text-lg">Masala dön</button></div></div>}
  </div>;
}

/** Masaldan sonra: konuşma, heceleme ve ekrandan uzaklaşma */
function Bitis({ m, anlat, fiziksel, bastan, kapat }: { m: Masal; anlat: boolean; fiziksel?: string; bastan: () => void; kapat: () => void }) {
  const [vuran, setVuran] = useState<[number, number]>([-1, -1]), mesgul = useRef(false);
  const hecele = async (i: number) => { if (mesgul.current) return; mesgul.current = true; for (let h = 0; h < m.hece[i].split("-").length; h++) { setVuran([i, h]); davulCal(0.6); await bekle(620); } setVuran([-1, -1]); mesgul.current = false; };
  return <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 sm:px-10"><div className="mx-auto max-w-5xl 2xl:max-w-7xl"><div className="flex items-end gap-4"><Minik d="alkis" hemen className="h-24 sm:h-36" /><h2 className="pb-2 text-3xl sm:text-5xl">{anlat ? "Ne güzel anlattınız!" : "Masal burada bitti."}</h2></div>
    <div className="mt-5 grid gap-4 lg:grid-cols-2"><section className="rounded-3xl bg-gunes-l p-5 sm:p-6"><h3 className="text-xl sm:text-2xl">Konuşalım</h3><ul className="mt-3 space-y-2.5 text-lg font-bold sm:text-xl 2xl:text-3xl">{m.sonra.map((x) => <li key={x} className="rounded-2xl bg-card px-4 py-3">{x}</li>)}</ul></section>
      <div className="space-y-4"><section className="rounded-3xl bg-deniz-l p-5 sm:p-6"><h3 className="flex items-center gap-2 text-xl sm:text-2xl"><Drum />Alkışla heceleyelim</h3><div className="mt-3 flex flex-wrap gap-2.5">{m.hece.map((x, i) => <button key={x} type="button" onClick={() => hecele(i)} className="flex min-h-14 items-center gap-1 rounded-2xl bg-card px-4 text-xl font-extrabold hover:shadow-lift sm:text-2xl 2xl:min-h-18 2xl:text-4xl" aria-label={`${x.replaceAll("-", "")} sözcüğünü hecele`}>{x.split("-").map((h, j) => <span key={j} className={cx("rounded-lg px-1 transition", vuran[0] === i && vuran[1] === j && "scale-125 bg-gunes")}>{h}</span>)}</button>)}</div></section>
        {fiziksel && <section className="rounded-3xl bg-yaprak-l p-5 sm:p-6"><h3 className="text-xl sm:text-2xl">Şimdi ekrandan uzaklaşalım</h3><p className="mt-2 text-lg 2xl:text-2xl">{fiziksel}</p></section>}</div></div>
    <div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" onClick={bastan} className="btn btn-2 min-h-14 px-6 text-lg"><RotateCcw />Baştan</button><button type="button" onClick={kapat} className="btn btn-1 min-h-14 px-8 text-lg">Masalı kapat</button></div></div></div>;
}
