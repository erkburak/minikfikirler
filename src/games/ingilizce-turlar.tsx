/* eslint-disable @next/next/no-img-element */
"use client";
/** İngilizce oyunların ekranları. Yönergeyi Minik Türkçe söyler; öğretilen söz İngilizcedir, ekranda hep yazılıdır ve dokununca yeniden okunur. */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Ear, Music, Play, RotateCcw, Volume2 } from "lucide-react";
import { cx } from "@/lib/utils";
import type { Round } from "./engine";
import { Cocuk, Eller } from "./figur";
import { Foto } from "./gorsel";
import * as I from "./ingilizce";
import { belir, okunanDize, sarkiBul, type Bel } from "./sarkilar";
import { soylenenSarki } from "./sarki-zaman";
import { bekle, efekt, ingSesYok, sarkiCal, sesDinle, soyle, kayitAc, kayitCal, kayitHizi, sarkiKaydiAl, type SarkiKaydi } from "./ses";
import { gir, kucuk, buyuk, Next, sonra, tile, yazi, type Ekran, type Fb } from "./turlar";
import { cizimUrl, en } from "./varlik";

type IP<T extends I.IngRound["t"]> = { r: Extract<Round, { t: T }>; fb: Fb; done: () => void; duran: boolean };
const soz = (c: I.Cift) => en(c[0]);
/** Art arda söylenen sözler ve bekleyişler. Oyun duraklatılınca bekler, kesilen sözü baştan alır; ekran kapanınca ya da yeni bir akış başlayınca bırakır. */
function useAkis(duran: boolean) {
  const h = useRef({ duran, ara: 0, no: 0 });
  useEffect(() => { h.current.duran = duran; if (duran) h.current.ara++; }, [duran]);
  useEffect(() => { const x = h.current; return () => { x.no++; }; }, []);
  return useCallback(() => {
    const x = h.current, ben = ++x.no, canli = () => x.no === ben;
    const bek = async (ms: number) => { for (let t = 0; t < ms || x.duran; ) { await bekle(50); if (!canli()) return false; if (!x.duran) t += 50; } return canli(); };
    const de = async (t: string | string[], o: Parameters<typeof soyle>[1] = {}) => { for (;;) { const ara = x.ara; await soyle(t, { sonra: true, ...o }); if (!(await bek(80))) return false; if (x.ara === ara) return true; } };
    return { bek, de, canli };
  }, []);
}
/** Öğretilen söz: dokununca yeniden okunur. Cihazda İngilizce ses yoksa öğretmen okur. */
function Soz({ c, once, className }: { c: I.Cift; /** Sözden önce okunan bölüm: Minik says: */ once?: I.Cift; className?: string }) {
  const yok = useSyncExternalStore(sesDinle, ingSesYok, () => false);
  return <div className="flex flex-col items-center gap-[.8vmin]"><button type="button" key={c[0]} onClick={() => void soyle([...(once ? [soz(once)] : []), soz(c)])} aria-label={`Dinle: ${once ? `${once[0]} ` : ""}${c[0]}`} className={cx("flex max-w-[94vw] items-center gap-[1.8vmin] rounded-[2.6vmin] bg-white px-[max(1rem,3vmin)] py-[1.2vmin] text-left shadow-paper motion-safe:animate-[belir_.35s_cubic-bezier(.3,1.5,.5,1)]", className)}><Volume2 className="h-[max(1.6rem,4.6vmin)] w-[max(1.6rem,4.6vmin)] shrink-0 text-lila" aria-hidden /><span><b lang="en" className="block text-[clamp(1.5rem,5.6vmin,3.8rem)] leading-[1.05]">{once && <span className="text-deniz">{once[0]} </span>}{c[0]}</b><span className="block text-[clamp(1rem,2.5vmin,1.6rem)] leading-tight text-soft">{c[1]}</span></span></button>
    {yok && <p className="rounded-xl bg-gunes-l px-4 py-1 font-bold">Bu cihazda İngilizce ses yok; sözü öğretmenimiz okusun.</p>}</div>;
}
const Noktalar = ({ n, i }: { n: number; i: number }) => <div className="flex gap-[1vmin]" role="img" aria-label={`${Math.min(i + 1, n)} / ${n}`}>{Array.from({ length: n }, (_, j) => <i key={j} className={cx("h-[2.2vmin] w-[2.2vmin] rounded-full border-2 border-white", j < i ? "bg-yaprak" : j === i ? "bg-gunes" : "bg-white/50")} />)}</div>;
const sahne = "rounded-[3.4vmin] bg-white/85 shadow-paper";

// ───── Şarkı ─────
const HIZ = [0.76, 1, 1.24], HIZ_ADI = ["Yavaş", "Normal", "Hızlı"];
function SarkiSahnesi({ ad, b, oynuyor, duran }: { ad: string; b: Bel; oynuyor: boolean; duran: boolean }) {
  if (/^(bes|on|geri)$/.test(ad)) return <Eller n={b.p ?? 0} iki={ad !== "bes"} sayi={!b.poz} hal={duran ? undefined : b.poz} className="h-full" />;
  if (ad === "dokun") return <Cocuk poz={b.poz ?? "dur"} duran={duran} className="mx-auto h-full w-auto" etiket={b.poz && b.poz in I.EMIR ? I.EMIR[b.poz as I.EmirAdi][1] : "Çocuk"} />;
  const cocuk = (g: number) => <Cocuk giysi={g} poz={b.yuz ? "alkis" : b.poz && oynuyor ? b.poz : "dur"} duran={duran} className={cx("h-[92%] w-auto", g === 1 && "-scale-x-100")} />;
  return <div className="mx-auto grid h-full max-w-[96vmin] grid-cols-3 grid-rows-[100%] items-end justify-items-center">{cocuk(0)}<div className="grid h-full w-full place-items-center [grid-template:100%/100%]">{b.yuz && <Foto k={b.yuz} yedek="mutlu" className="h-[82%] w-full object-contain motion-safe:animate-[belir_.4s_cubic-bezier(.3,1.6,.5,1)]" />}</div>{cocuk(1)}</div>;
}
/** Önce sözler dize dize dinlenir ve yinelenir, sonra müzikle söylenir. Söylenen hece boyanır. */
function SarkiOyunu({ r, fb, done, duran }: IP<"sarki">) {
  const asil = sarkiBul(r.sarki), akis = useAkis(duran), [mod, setMod] = useState<"bas" | "dinle" | "cal" | "son">("bas"), [yer, setYer] = useState<[number, number]>([0, -1]), [sira, setSira] = useState(false), [hiz, setHiz] = useState(r.yavas ? 0 : 1), [giris, setGiris] = useState(0), [ogrendi, setOgrendi] = useState(false), kaldigi = useRef(0), geri = useRef(fb);
  useEffect(() => { geri.current = fb; });
  // Yayında söylenmiş kaydı varsa şarkı ondan dinlenir; yoksa ya da dört saniyede inmezse ezgisi çalar, sözleri sınıf söyler.
  const [kayit, setKayit] = useState<SarkiKaydi | null | undefined>(undefined), calan = useRef(false);
  useEffect(() => { calan.current = mod === "cal"; }, [mod]);
  useEffect(() => {
    let canli = true; const p = sarkiKaydiAl(r.sarki, asil); void Promise.race([p, bekle(4000).then(() => null)]).then((k) => { if (canli) setKayit(k); });
    void p.then((k) => { if (canli && k && !calan.current) setKayit(k); }); return () => { canli = false; }; // geç inen kayıt, süren şarkıyı bölmeden sonraki söyleyişte kullanılır
  }, [r.sarki, asil]);
  // Çalarken ekran, şarkıcının söylediği sırayı izler; sözler öğrenilirken şarkının kendi sırası geçerlidir.
  const s = useMemo(() => soylenenSarki(asil, mod === "cal" || mod === "son" ? kayit?.sira : undefined), [asil, mod, kayit]), [di, he] = yer[0] < s.dizeler.length ? yer : ([0, -1] as const), d = s.dizeler[di];
  // Kaydın hızı çalarken değişir; ezgi ise yeni hızda, kaldığı dizeden yeniden başlar.
  const ezgiHizi = kayit ? 1 : HIZ[hiz]; useEffect(() => { kayitHizi(HIZ[hiz]); }, [hiz]);
  useEffect(() => {
    if (mod !== "cal" || duran || kayit === undefined) return; const o = { bas: kaldigi.current, giris: setGiris, an: (i: number, h: number) => { kaldigi.current = i; setYer([i, h]); }, bitti: () => { kaldigi.current = 0; setMod("son"); geri.current(true, { son: true }); } };
    return kayit ? kayitCal(s, kayit, { ...o, olmadi: () => { kaldigi.current = 0; setYer([0, -1]); setKayit(null); } }) : sarkiCal(s, { ...o, tempo: s.tempo * ezgiHizi });
  }, [mod, duran, ezgiHizi, s, kayit]);
  const dinle = async () => {
    const a = akis(), gorulen = new Set<string>(); void soyle("", { kayitli: true }); setMod("dinle"); let ilk = true;
    for (const [i, x] of s.dizeler.entries()) {
      const t = okunanDize(x); if (gorulen.has(t)) continue; gorulen.add(t); setSira(false); setYer([i, -1]);
      const yuru = (async () => { for (let j = 0; j < x.hece.length; j++) { setYer([i, j]); if (!(await a.bek(x.hece.length > 5 ? 270 : 360))) return; } })(); if (!(await a.de(t))) return; await yuru; if (!a.canli()) return;
      setSira(true); if (ilk) { ilk = false; if (!(await a.de(I.TEKRARLA))) return; } if (!(await a.bek(900 + x.hece.length * 330))) return;
    }
    setSira(false); setYer([0, -1]); setMod("bas"); setOgrendi(true);
  };
  const cal = () => { akis(); void soyle("", { kayitli: true }); if (kayit === undefined) kayitAc(); kaldigi.current = 0; setYer([0, -1]); setSira(false); setMod("cal"); }, b = mod === "bas" ? {} : belir(s, di, he), oynuyor = mod === "cal" || mod === "dinle", sozluk = [...new Set(s.dizeler.map((x) => x.en))];
  const hizlar = <div className="flex gap-1 rounded-2xl bg-white/90 p-1" role="group" aria-label="Şarkının hızı">{HIZ_ADI.map((h, i) => <button key={h} type="button" data-g aria-pressed={hiz === i} onClick={() => setHiz(i)} className={cx("min-h-12 rounded-xl px-4 text-[clamp(1rem,2.6vmin,1.6rem)] font-extrabold", hiz === i ? "bg-ink text-white" : "hover:bg-paper")}>{h}</button>)}</div>;
  return <div className="flex flex-col items-center gap-[2vmin]">
    <div className={cx(sahne, "relative h-[44vmin] w-[min(94vw,112vmin)] overflow-hidden p-[1.5vmin] max-sm:portrait:h-[62vw]")}><SarkiSahnesi ad={r.sarki} b={b} oynuyor={oynuyor} duran={duran} />
      <span className="absolute left-[2vmin] top-[1.4vmin] flex items-center gap-2 rounded-xl bg-white/90 px-3 py-1 text-[clamp(.95rem,2.4vmin,1.5rem)] font-extrabold" lang="en"><Music className="h-[1.1em] w-[1.1em] text-nar" aria-hidden />{s.ad}</span>
      {mod === "cal" && giris > 0 && <span key={giris} className="absolute right-[3vmin] top-[2vmin] grid h-[13vmin] w-[13vmin] place-items-center rounded-full bg-nar text-[8vmin] font-extrabold text-white motion-safe:animate-[belir_.25s]" aria-hidden>{giris}</span>}
      {mod === "dinle" && <span role="status" className={cx("absolute right-[2vmin] top-[1.4vmin] flex items-center gap-2 rounded-xl px-4 py-1.5 text-[clamp(1rem,2.8vmin,1.8rem)] font-extrabold text-white", sira ? "bg-yaprak motion-safe:animate-[hopla_.8s]" : "bg-lila")}>{sira ? "Sizde sıra!" : <><Ear className="h-[1.1em] w-[1.1em]" aria-hidden />Dinliyoruz</>}</span>}</div>
    {mod === "bas" || mod === "son" ? <><ul className="flex max-w-[min(94vw,120vmin)] flex-wrap justify-center gap-x-[3vmin] gap-y-1 rounded-[2.4vmin] bg-white/90 px-[3vmin] py-[1.2vmin]" lang="en" aria-label="Şarkının sözleri">{sozluk.map((x) => <li key={x} className="text-[clamp(1.05rem,2.9vmin,1.9rem)] font-extrabold">{x}</li>)}</ul>
        <div className="flex flex-wrap items-center justify-center gap-[1.6vmin]">{mod === "bas" && !ogrendi && <button type="button" data-g onClick={() => void dinle()} className={buyuk}><Ear />Önce sözleri dinleyelim</button>}<button type="button" data-g onClick={cal} className={mod === "bas" && !ogrendi ? kucuk : buyuk}>{mod === "son" ? <RotateCcw /> : <Play fill="currentColor" />}{mod === "son" ? "Bir daha söyleyelim" : "Müzikle söyleyelim"}</button>{hizlar}{mod === "son" && <button type="button" data-g onClick={done} className={buyuk}><Check />Devam edelim</button>}{mod === "bas" && ogrendi && <button type="button" data-g onClick={() => void dinle()} className={kucuk}><Ear />Yeniden dinle</button>}</div></>
      : <><div className="min-h-[21vmin] w-[min(94vw,120vmin)] rounded-[2.6vmin] bg-white/95 px-[2vmin] py-[1.6vmin] shadow-paper max-sm:portrait:min-h-[38vw]"><p lang="en" aria-live="off" className={cx("text-balance font-extrabold leading-[1.15]", d.en.length > 30 ? "text-[clamp(1.5rem,5.4vmin,4rem)]" : "text-[clamp(1.6rem,7vmin,5rem)]")}>{d.hece.map((h, i) => <span key={`${di}-${i}`} className={cx("transition-colors duration-100", i === he ? "text-nar" : i < he ? "text-deniz" : "text-ink")}>{h}</span>)}</p><p className="text-[clamp(1rem,2.6vmin,1.7rem)] text-soft">{d.tr}</p>{mod === "cal" && <p lang="en" className="mt-1 text-[clamp(1rem,2.8vmin,1.8rem)] font-bold text-soft/70">{s.dizeler[di + 1]?.en ?? " "}</p>}</div>
        <div className="flex flex-wrap justify-center gap-[1.6vmin]">{mod === "dinle" ? <button type="button" data-g onClick={cal} className={kucuk}><Music />Müzikle söyleyelim</button> : <>{hizlar}<button type="button" data-g onClick={() => { setMod("bas"); setYer([0, -1]); setOgrendi(true); kaldigi.current = 0; }} className={kucuk}>Durdur</button></>}</div></>}</div>;
}

// ───── Parmaklar ─────
function Parmak({ r, fb, done, duran }: IP<"parmak">) {
  const akis = useAkis(duran), goster = r.is === "goster", c = goster ? I.goster(r.n) : I.KAC_PARMAK, [n, setN] = useState(goster ? 0 : r.n), [say, setSay] = useState(0), [bad, setBad] = useState<number[]>([]), [bitti, setBitti] = useState(false);
  useEffect(() => { void akis().de(soz(c)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const kutla = async () => { setBitti(true); fb(true, { son: true, soz: "", t: `${I.SAYI_EN[r.n - 1]}!` }); const a = akis(); if (!(await a.bek(500))) return; setSay(0); if (!(await a.de(Array.from({ length: r.n }, (_, i) => soz(I.sayiSozu(i + 1))), { adim: (i) => setSay(i + 1) }))) return; if (goster) await a.de(soz(I.AFERIN)); if (await a.bek(700)) done(); };
  const sec = (x: number) => { if (bitti) return; const y = x === n ? x - 1 : x; setN(y); efekt("koy"); if (y) void soyle(soz(I.sayiSozu(y))); };
  const bak = () => { if (n === r.n) return void kutla(); fb(false, { soz: "", t: n < r.n ? "Biraz daha!" : "Fazla oldu!" }); void akis().de(soz(c)); };
  const tap = (x: number) => { if (x === r.n) return void kutla(); setBad([...bad, x]); fb(false, { soz: "", t: `${I.SAYI_EN[x - 1]}? Birlikte sayalım` }); void soyle(soz(I.sayiSozu(x))); };
  return <div className="flex flex-col items-center gap-[2.4vmin]"><Soz c={c} /><div className={cx(sahne, "px-[3vmin] pt-[2vmin]", bitti && "ring-[.8vmin] ring-yaprak")}><Eller n={bitti ? say : n} iki={r.ust === 10} sayi={bitti || goster} hal={bitti && say === r.n ? "kipir" : undefined} sec={goster && !bitti ? sec : undefined} etiket={goster || bitti ? undefined : "Kalkmış parmaklar"} className={cx("max-w-[88vw]", goster ? "h-[48vmin]" : "h-[41vmin]", r.ust === 10 ? "max-sm:portrait:h-[52vw]" : "max-sm:portrait:h-[74vw]")} /></div>
    {goster ? <div className="flex flex-wrap items-center justify-center gap-[2vmin]"><p className={yazi}>{bitti ? `${say || " "}` : n ? `${n} parmak` : "Parmaklara dokunup kaldıralım"}</p>{!bitti && <button type="button" data-g disabled={!n} onClick={bak} className={buyuk}><Check />Bu kadar!</button>}</div>
      : <div className="flex flex-wrap justify-center gap-[2vmin]">{r.opts.map((x, i) => <button key={x} type="button" data-g disabled={bitti || bad.includes(x)} onClick={() => tap(x)} style={gir(i)} className={cx(tile, "min-w-[18vmin] px-[2.4vmin]", bitti && x === r.n ? "scale-105 border-yaprak" : bad.includes(x) ? "border-line opacity-40" : "border-white hover:border-gunes")}><b className="block text-[clamp(2.2rem,9vmin,6rem)] leading-none">{x}</b><span lang="en" className="text-[clamp(1rem,2.8vmin,1.8rem)] font-bold text-soft">{I.SAYI_EN[x - 1]}</span></button>)}</div>}</div>;
}

// ───── Duygular ─────
function Yuz({ r, fb, done, duran }: IP<"yuz">) {
  const akis = useAkis(duran), sec = r.is === "sec", [secili, setSecili] = useState<string | null>(null), [kac, setKac] = useState(0), [i, setI] = useState(0), [bad, setBad] = useState<string[]>([]), [kilit, setKilit] = useState(false), aranan = r.aranan[i], c = sec ? (secili ? I.hisSozu(secili) : I.NASILSIN) : I.hisSozu(aranan ?? r.aranan.at(-1)!);
  useEffect(() => { void akis().de(soz(sec ? I.NASILSIN : I.hisSozu(r.aranan[0]))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (k: string) => {
    if (sec) { const a = akis(); efekt("koy"); setSecili(k); setKac((x) => x + 1); void soyle("", { kayitli: true }); if (!(await a.de(soz(I.hisSozu(k))))) return; if (kac === 0) await a.de(I.HEPIMIZ); return; }
    if (kilit) return; if (k !== aranan) { setBad([...bad, k]); fb(false, { soz: "", t: "Bir daha dinleyelim" }); const a = akis(); if (await a.de(soz(I.hisSozu(k)))) if (await a.bek(500)) await a.de(soz(I.hisSozu(aranan))); return; }
    const j = i + 1, son = j === r.aranan.length; setKilit(true); setBad([]); fb(true, { son, soz: "", t: I.hisSozu(k)[0] }); const a = akis(); if (!(await a.de(soz(I.hisSozu(k))))) return; if (!(await a.bek(700))) return; if (son) return done(); setI(j); setKilit(false); await a.de(soz(I.hisSozu(r.aranan[j])));
  };
  return <div className="flex flex-col items-center gap-[2.6vmin]"><Soz c={c} />
    <div className="flex max-w-[min(94vw,130vmin)] flex-wrap justify-center gap-[2vmin]">{r.hisler.map((k, j) => <button key={k} type="button" data-g disabled={kilit || bad.includes(k)} aria-label={sec ? I.hisSozu(k)[1] : `${j + 1}. yüz`} onClick={() => void tap(k)} style={gir(j)} className={cx(tile, secili === k ? "scale-105 border-yaprak" : bad.includes(k) ? "border-line opacity-40" : "border-white hover:border-gunes")}><Foto k={k} yedek="mutlu" className={cx(r.hisler.length > 4 ? "h-[19vmin] w-[19vmin]" : r.hisler.length === 4 ? "h-[24vmin] w-[24vmin]" : "h-[30vmin] w-[30vmin]", "max-sm:portrait:h-[34vw] max-sm:portrait:w-[34vw]")} />{sec && <span lang="en" className="mt-1 block text-[clamp(1rem,2.8vmin,1.8rem)] font-extrabold">{I.hisSozu(k)[0]}</span>}</button>)}</div>
    {sec ? kac > 0 && <div className="flex flex-wrap items-center justify-center gap-[2vmin]"><p className={yazi}>Sıradaki arkadaşımız da seçsin</p><Next done={() => { fb(true, { son: true }); sonra(done, 1200); }} /></div> : <Noktalar n={r.aranan.length} i={i} />}</div>;
}

// ───── Minik Says ─────
/** Komut söylenir, sınıf yapar; figür hareketi biraz sonra gösterir, çocuklar kendileri denetler. */
function Emir({ r, fb, done, duran }: IP<"emir">) {
  const akis = useAkis(duran), [i, setI] = useState(-1), [asama, setAsama] = useState<"dinle" | "yap" | "goster" | "dur">("dinle"), [lider, setLider] = useState<{ k: I.EmirAdi; n: number } | null>(null), son = r.dizi.length, x = r.dizi[i], emir = (k: I.EmirAdi) => I.EMIR[k] as unknown as I.Cift;
  const basla = async () => {
    const a = akis(); void soyle("", { kayitli: true });
    for (const [j, y] of r.dizi.entries()) {
      setI(j); setAsama(r.hemen ? "goster" : "dinle"); if (!(await a.de([...(r.der && y.dedi ? [soz(I.MINIK_DER)] : []), soz(emir(y.k))]))) return;
      if (r.hemen) { if (!(await a.bek(r.sure))) return; continue; }
      setAsama("yap"); if (!(await a.bek(r.sure * 0.5))) return; if (y.dedi) setAsama("goster"); else { setAsama("dur"); if (!(await a.de(I.DEMEDI))) return; } if (!(await a.bek(r.sure * 0.6))) return;
    }
    setI(son); fb(true, { son: true }); sonra(done, 1600);
  };
  if (r.lider) return <div className="flex flex-col items-center justify-center gap-[2vmin] landscape:flex-row landscape:gap-[4vmin]"><div className="flex flex-col items-center gap-[1.6vmin]"><div className={cx(sahne, "grid h-[52vmin] w-[46vmin] place-items-center p-[1vmin] max-sm:portrait:h-[56vw] max-sm:portrait:w-[56vw]")}><Cocuk poz={lider?.k ?? "dur"} duran={duran} className="h-full w-auto" /></div>{lider ? <Soz c={emir(lider.k)} /> : <p className={yazi}>Bir harekete dokun, sınıf yapsın</p>}</div>
    <div className="flex flex-col items-center gap-[2vmin]"><div className="grid grid-cols-3 gap-[1.4vmin] landscape:grid-cols-2">{r.dizi.map(({ k }, j) => <button key={k} type="button" data-g style={gir(j)} aria-label={emir(k)[1]} onClick={() => { akis(); setLider({ k, n: (lider?.n ?? 0) + 1 }); void soyle(soz(emir(k))); }} className={cx(tile, "flex flex-col items-center !p-[1vmin] landscape:w-[30vmin]", lider?.k === k ? "border-gunes" : "border-white hover:border-gunes")}><Cocuk poz={k} duran className="h-[15vmin] w-auto max-sm:portrait:h-[22vw]" /><span lang="en" className="text-[clamp(.8rem,2.3vmin,1.4rem)] font-extrabold leading-tight">{emir(k)[0]}</span></button>)}</div>{(lider?.n ?? 0) >= 3 && <button type="button" data-g onClick={() => { fb(true, { son: true }); sonra(done, 1400); }} className={buyuk}><Check />Bitirelim</button>}</div></div>;
  if (i < 0) return <div className="flex flex-col items-center gap-[2.4vmin]"><div className={cx(sahne, "flex h-[50vmin] w-[min(92vw,100vmin)] items-end justify-center gap-[2vmin] p-[1.5vmin]")}>{["salla", "dur", "yukari"].map((p, g) => <Cocuk key={p} giysi={g} poz={p} duran={duran} className={cx("w-auto", g === 1 ? "h-full" : "h-[86%]")} />)}</div>{r.kural && <p className={yazi}>“Minik says” demezsem kıpırdamak yok!</p>}<button type="button" data-g onClick={() => void basla()} className={buyuk}><Play fill="currentColor" />Ayağa kalktık, hazırız!</button></div>;
  return <div className="flex flex-col items-center gap-[2vmin]">{x ? <Soz key={i} c={emir(x.k)} once={r.der && x.dedi ? I.MINIK_DER : undefined} /> : <p className={yazi} lang="en">Well done!</p>}
    <div className={cx(sahne, "grid h-[56vmin] w-[min(92vw,84vmin)] grid-rows-[minmax(0,1fr)_auto] justify-items-center gap-[1vmin] overflow-hidden p-[1.4vmin] max-sm:portrait:h-[96vw]", asama === "dur" && x && "ring-[.8vmin] ring-lila")}><Cocuk poz={!x ? "yukari" : asama === "goster" ? x.k : asama === "dur" ? "dur" : "dinle"} duran={duran || asama === "dur"} className="h-full w-auto" />
      {x && <span role="status" className={cx("rounded-xl px-4 py-1 text-[clamp(1.05rem,3vmin,1.9rem)] font-extrabold text-white", asama === "dinle" ? "bg-lila" : asama === "dur" ? "bg-ink" : "bg-yaprak")}>{asama === "dinle" ? "Dinle" : asama === "yap" ? "Şimdi siz!" : asama === "dur" ? "Minik demedi!" : emir(x.k)[1]}</span>}</div><Noktalar n={son} i={i} /></div>;
}

// ───── Saklambaç ─────
const Cali = ({ no }: { no: number }) => <svg viewBox="0 0 120 92" className="h-full w-full overflow-visible" aria-hidden><path d="M8 88Q-4 66 14 56Q10 34 32 32Q40 12 62 18Q84 10 92 32Q114 34 108 56Q124 68 112 88Z" fill={["#5FAF5B", "#4CA65A", "#74B84F", "#3F9A5C", "#67A93F"][no % 5]} stroke="#3B3A4A" strokeWidth={3} strokeLinejoin="round" /><path d="M28 62q8-8 16 0M56 44q8-8 16 0M74 68q8-8 16 0" fill="none" stroke="#2F6B3A" strokeWidth={3} strokeLinecap="round" opacity={0.6} />{[[24, 48], [88, 50], [60, 74]].map(([x, y], i) => <g key={i}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={x + 4 * Math.cos((a * Math.PI) / 180)} cy={y + 4 * Math.sin((a * Math.PI) / 180)} r={3} fill={["#F28FB0", "#F9CF3A", "#fff"][(i + no) % 3]} />)}<circle cx={x} cy={y} r={2.4} fill="#F28B36" /></g>)}</svg>;
/** Doğru çalı açıkken başka çalıya dokunulmaz. */
const DOGRU = 1000;
function Saklambac({ r, fb, done, duran }: IP<"cali">) {
  const n = r.hayvanlar.length, akis = useAkis(duran), [asama, setAsama] = useState<"tanis" | "saklan" | "ara">("tanis"), [bak, setBak] = useState(-1), [yer, setYer] = useState(() => r.hayvanlar.map((_, i) => i)), [i, setI] = useState(0), [acik, setAcik] = useState<number[]>([]), [yanlis, setYanlis] = useState(-1), hazir = asama === "ara" && yanlis < 0, aranan = r.aranan[i];
  useEffect(() => { void (async () => {
    const a = akis(); if (!(await a.de(r.hayvanlar.map((h) => soz(I.hayvanSozu(h))), { adim: setBak }))) return; setBak(-1); if (!(await a.bek(500))) return; efekt("kanat"); setAsama("saklan"); if (!(await a.bek(900))) return;
    for (const [x, y] of r.yerdegis) { setYer((l) => l.map((q) => (q === x ? y : q === y ? x : q))); efekt("cevir"); if (!(await a.bek(1150))) return; }
    setAsama("ara"); await a.de(soz(I.nerede(r.aranan[0])));
  })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (h: number) => {
    if (!hazir || acik.includes(h)) return; const k = r.hayvanlar[h];
    if (k !== aranan) { setYanlis(h); fb(false, { soz: "", t: I.hayvanSozu(k)[0] }); const a = akis(); if (!(await a.de(soz(I.hayvanSozu(k))))) return; if (!(await a.bek(700))) return; setYanlis(-1); await a.de(soz(I.nerede(aranan))); return; }
    const j = i + 1, son = j === r.aranan.length; setAcik([...acik, h]); setYanlis(DOGRU); fb(true, { son, soz: "", t: I.ISTE[0] }); const a = akis(); if (!(await a.de([soz(I.ISTE), soz(I.hayvanSozu(k))]))) return; if (!(await a.bek(son ? 900 : 400))) return; if (son) return done(); setI(j); setYanlis(-1); await a.de(soz(I.nerede(r.aranan[j])));
  };
  const c = asama === "ara" ? I.nerede(aranan) : bak >= 0 ? I.hayvanSozu(r.hayvanlar[bak]) : null;
  return <div className="flex flex-col items-center gap-[2.4vmin]"><div className="flex min-h-[12vmin] items-center">{c ? <Soz c={c} /> : <p className={yazi}>{asama === "saklan" ? "Saklandılar, iyi bakın!" : "Önce tanışalım"}</p>}</div>
    <div className="relative h-[52vmin] w-[min(96vw,150vmin)] overflow-hidden rounded-[3.4vmin] bg-gradient-to-b from-[#CFEAF6] via-[#E7F5E3] to-[#A9D48B] shadow-paper max-sm:portrait:h-[64vw]">
      {r.hayvanlar.map((h, k) => { const gor = asama === "tanis" || acik.includes(k) || yanlis === k, buyuk = bak === k; return <button key={h} type="button" data-g disabled={!hazir || acik.includes(k)} aria-label={gor ? I.hayvanSozu(h)[1] : `${yer[k] + 1}. çalı`} onClick={() => void tap(k)} className="absolute bottom-[4%] h-[92%] transition-[left] duration-1000 ease-in-out focus-visible:outline-4 focus-visible:outline-ink" style={{ width: `${96 / n}%`, left: `${2 + (yer[k] * 96) / n}%`, zIndex: buyuk ? 2 : 1 }}>
        <Foto k={h} className={cx("absolute inset-x-0 bottom-[22%] mx-auto h-[56%] w-[88%] object-bottom transition-transform duration-500", gor ? "-translate-y-[34%]" : r.ipucu ? "-translate-y-[4%]" : "translate-y-[14%] scale-[.72]", !gor && !r.ipucu && "opacity-0 delay-300 [transition-property:transform,opacity]", (buyuk || (gor && asama === "ara")) && "motion-safe:animate-[hopla_.8s]")} /><span className={cx("absolute inset-x-[2%] bottom-0 mx-auto flex h-[48%] items-end", hazir && !acik.includes(k) && "hover:brightness-105")}><Cali no={k} /></span></button>; })}</div>
    {asama === "ara" && <Noktalar n={r.aranan.length} i={i} />}</div>;
}

// ───── Aç hayvanlar ─────
function Acikan({ r, fb, done, duran }: IP<"acikan">) {
  const akis = useAkis(duran), [tabak, setTabak] = useState<string[]>([]), [hal, setHal] = useState<"ister" | "istemez" | "yer">("ister"), adet = (a: string, l = tabak) => l.filter((x) => x === a).length, sozler = r.istek.map(I.istekSozu), [konus, setKonus] = useState<I.Cift | null>(I.ACIKTIM);
  useEffect(() => { void (async () => { const a = akis(); if (!(await a.de(soz(I.ACIKTIM)))) return; setKonus(null); await a.de(sozler.map(soz)); })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tamam = async (once: string[]) => { setHal("yer"); fb(true, { son: true, soz: "", t: I.YUMMY[0] }); const a = akis(); if (once.length && !(await a.de(once))) return; setKonus(I.YUMMY); if (!(await a.de(soz(I.YUMMY)))) return; if (await a.bek(1100)) done(); };
  const itiraz = async (c: I.Cift, geri?: string[]) => { setHal("istemez"); fb(false, { soz: "", t: c[0] }); setKonus(c); const a = akis(); if (!(await a.de(soz(c)))) return; if (geri) setTabak(geri); setHal("ister"); setKonus(null); await a.de(sozler.map(soz)); };
  const koy = (art: string) => {
    if (hal === "yer" || tabak.length >= 10) return; const ist = r.istek.find((x) => x.art === art), l = [...tabak, art], k = adet(art, l);
    if (r.kontrol) { setTabak(l); efekt("koy"); if (ist && k <= ist.n + 2) void soyle(soz(I.sayiSozu(k))); return; }
    if (!ist) { setTabak(l); return void itiraz(I.HAYIR, tabak); } if (k > ist.n) return; setTabak(l); efekt("koy"); const say = soz(I.sayiSozu(k)); if (r.istek.every((x) => adet(x.art, l) === x.n)) void tamam([say]); else void soyle(say);
  };
  const ver = async () => { const fazla = tabak.filter((a) => !r.istek.some((x) => x.art === a)); if (fazla.length) return itiraz(I.HAYIR, tabak.filter((a) => !fazla.includes(a))); if (r.istek.some((x) => adet(x.art) > x.n)) return itiraz(I.COK); if (r.istek.some((x) => adet(x.art) < x.n)) return itiraz(I.DAHA); return tamam([soz(I.BUYUR)]); };
  return <div className="flex flex-col items-center gap-[2vmin]"><div className="flex flex-wrap items-center justify-center gap-x-[3vmin] gap-y-[1.6vmin]">
    <Foto k={r.kim} className={cx("h-[42vmin] w-[42vmin] origin-bottom max-sm:portrait:h-[42vw] max-sm:portrait:w-[42vw]", hal === "yer" ? "surekli motion-safe:animate-[hopla_.8s_ease-in-out_infinite]" : hal === "istemez" ? "motion-safe:animate-[sars_.3s_3]" : "surekli motion-safe:animate-[salin_3.4s_ease-in-out_infinite]")} />
    <div className="flex flex-col items-center gap-[1.6vmin]"><div className={cx("flex flex-col items-center justify-center gap-[1vmin]", r.istek.length > 1 ? "min-h-[24vmin]" : "min-h-[12vmin]")}>{konus ? <Soz c={konus} /> : sozler.map((c, i) => <div key={c[0]} className="flex items-center gap-[1.4vmin]"><Soz c={c} />{!r.kontrol && <span className="flex rounded-2xl bg-white/90 p-[.8vmin]" aria-hidden>{Array.from({ length: r.istek[i].n }, (_, j) => <Foto key={j} k={r.istek[i].art} className={cx("h-[6.4vmin] w-[6.4vmin] transition", j >= adet(r.istek[i].art) && "opacity-35")} />)}</span>}</div>)}</div>
      <div className="relative" role="img" aria-label={tabak.length ? `Tabakta ${r.tepsi.filter((a) => adet(a)).map((a) => `${adet(a)} ${I.YIYECEK[a][2]}`).join(", ")}` : "Boş tabak"}><svg viewBox="0 0 200 92" className="h-[29vmin] w-[63vmin] max-sm:portrait:h-[40vw] max-sm:portrait:w-[86vw]" aria-hidden><ellipse cx={100} cy={52} rx={96} ry={36} fill="#fff" stroke="#3B3A4A" strokeWidth={2.4} /><ellipse cx={100} cy={48} rx={70} ry={23} fill="#EAF3F8" stroke="#9CC4D9" strokeWidth={2} /></svg>
        <div className="absolute inset-x-[14%] bottom-[34%] flex flex-wrap-reverse content-start items-end justify-center">{tabak.map((a, i) => <button key={i} type="button" tabIndex={-1} aria-label={`${I.YIYECEK[a][2]}, geri al`} disabled={!r.kontrol || hal !== "ister"} onClick={() => { efekt("cevir"); setTabak(tabak.filter((_, j) => j !== i)); }} className={cx("motion-safe:animate-[belir_.3s_cubic-bezier(.3,1.6,.5,1)]", hal === "yer" && "scale-0 transition-transform duration-500")} style={{ transitionDelay: `${900 + i * 180}ms` }}><Foto k={a} className={tabak.length > 6 ? "h-[8.4vmin] w-[8.4vmin]" : "h-[11vmin] w-[11vmin]"} /></button>)}</div></div></div></div>
    <div className="flex flex-wrap items-center justify-center gap-[1.6vmin] rounded-[2.6vmin] bg-[#E8C99B] p-[1.4vmin] shadow-paper">{r.tepsi.map((a, i) => <button key={a} type="button" data-g disabled={hal !== "ister"} aria-label={I.YIYECEK[a][2]} onClick={() => koy(a)} style={gir(i)} className={cx(tile, "border-white hover:border-gunes")}><Foto k={a} className="h-[15vmin] w-[15vmin] max-sm:portrait:h-[17vw] max-sm:portrait:w-[17vw]" /></button>)}{r.kontrol && <button type="button" data-g disabled={!tabak.length || hal !== "ister"} onClick={() => void ver()} className={buyuk}><Check /><span lang="en">Here you are!</span></button>}</div></div>;
}

// ───── Boyacı ─────
const Kova = ({ renk }: { renk: string }) => <svg viewBox="0 0 100 100" className="h-[13vmin] w-[13vmin] max-sm:portrait:h-[16vw] max-sm:portrait:w-[16vw]" aria-hidden><path d="M20 40Q50-8 80 40" fill="none" stroke="#7B7990" strokeWidth={4} /><path d="M14 38l8 54q28 8 56 0l8-54z" fill="#E9E7F0" stroke="#3B3A4A" strokeWidth={3} /><ellipse cx={50} cy={38} rx={36} ry={11} fill={renk} stroke="#3B3A4A" strokeWidth={3} /><path d="M22 42q2 22 8 22t6-14q4 26 10 26t6-28q4 14 8 14t6-18z" fill={renk} /></svg>;
function Boyaci({ r, fb, done, duran }: IP<"boyaci">) {
  const akis = useAkis(duran), [boyali, setBoyali] = useState(0), [soru, setSoru] = useState(0), [bad, setBad] = useState<string[]>([]), [kilit, setKilit] = useState(false), n = r.isler.length, sorgu = boyali === n, [sorulan] = useState(() => r.isler.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, r.sor)), sira = sorgu ? sorulan[Math.min(soru, r.sor - 1)] : boyali, is = r.isler[sira], [son, setSon] = useState(false);
  const iste = (i: number) => [soz(I.boyaSozu(r.isler[i].art)), soz(I.renkSozu(r.isler[i].renk))];
  useEffect(() => { void akis().de(iste(0)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = async (k: string) => {
    if (kilit) return; if (k !== is.renk) { setBad([...bad, k]); fb(false, { soz: "", t: I.renkSozu(k)[0] }); const a = akis(); if (!(await a.de(soz(I.renkSozu(k))))) return; if (await a.bek(400)) await a.de(sorgu ? soz(I.NE_RENK) : iste(sira)); return; }
    const bit = sorgu && soru + 1 === r.sor; setKilit(true); setBad([]); efekt("damla"); if (!sorgu) setBoyali(boyali + 1); if (bit) setSon(true); fb(true, { son: bit, soz: "", t: I.renkOldu(k)[0] }); const a = akis(); if (!(await a.de(soz(I.renkOldu(k))))) return; if (!(await a.bek(500))) return; if (bit) return done(); setKilit(false);
    if (sorgu) { setSoru(soru + 1); await a.de(soz(I.NE_RENK)); } else await a.de(boyali + 1 === n ? soz(I.NE_RENK) : iste(boyali + 1));
  };
  return <div className="flex flex-col items-center gap-[2.4vmin]">{sorgu ? <Soz key="ne" c={son ? I.renkOldu(is.renk) : I.NE_RENK} /> : <div className="flex flex-wrap items-center justify-center gap-[1.6vmin]"><Soz c={I.boyaSozu(is.art)} /><Soz c={I.renkSozu(is.renk)} /></div>}
    <div className="flex flex-wrap items-center justify-center gap-[2.4vmin]">{r.isler.map((x, i) => <div key={x.art} className={cx(sahne, "relative bg-white p-[2vmin] transition", i === sira ? "scale-105 ring-[.8vmin] ring-gunes" : "opacity-75")} role="img" aria-label={`${I.BOYANAN[x.art][0]}${i < boyali ? ", boyandı" : ", boyanmadı"}`}><Foto k={x.art} renk={I.RENK_EN[x.renk][0]} className={cx("h-[34vmin] w-[34vmin] transition-[clip-path,opacity] duration-[900ms]", n > 2 && "max-sm:portrait:h-[26vw] max-sm:portrait:w-[26vw]", i < boyali ? "[clip-path:circle(110%_at_50%_50%)]" : "opacity-0 [clip-path:circle(0%_at_50%_50%)]")} /><img src={cizimUrl(x.art, { cizgi: true })} alt="" draggable={false} className={cx("absolute inset-[2vmin] h-[calc(100%-4vmin)] w-[calc(100%-4vmin)] object-contain transition-opacity delay-500 duration-500", i < boyali && "opacity-0")} /></div>)}</div>
    <div className="flex flex-wrap justify-center gap-[1.4vmin]">{r.renkler.map((k, i) => <button key={k} type="button" data-g disabled={kilit || bad.includes(k)} aria-label={`${I.RENK_EN[k][1]} boya`} onClick={() => void tap(k)} style={gir(i)} className={cx(tile, "!p-[1vmin]", bad.includes(k) ? "border-line opacity-40" : "border-white hover:border-gunes")}><Kova renk={I.RENK_EN[k][0]} /></button>)}</div></div>;
}
/** Ekrandan kalkıp sınıfta o renkte bir şey bulunur. */
function RenkAvi({ r, fb, done, duran }: IP<"renkavi">) {
  const akis = useAkis(duran), [i, setI] = useState(0), [kilit, setKilit] = useState(false), k = r.renkler[i];
  useEffect(() => { void akis().de([soz(I.renkBul(r.renkler[0])), I.AVLAN]); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const bulduk = async () => { const son = i + 1 === r.renkler.length; setKilit(true); fb(true, { son, soz: "", t: I.AFERIN[0] }); const a = akis(); if (!(await a.de(soz(I.AFERIN)))) return; if (!(await a.bek(son ? 600 : 300))) return; if (son) return done(); setI(i + 1); setKilit(false); await a.de(soz(I.renkBul(r.renkler[i + 1]))); };
  return <div className="flex flex-col items-center gap-[2.6vmin]"><Soz c={I.renkBul(k)} /><svg key={k} viewBox="0 0 200 170" className="h-[46vmin] w-auto motion-safe:animate-[belir_.5s_cubic-bezier(.3,1.5,.5,1)] max-sm:portrait:h-[62vw]" role="img" aria-label={I.RENK_EN[k][1]}><path d="M98 12c30-12 52 8 58 30 26 2 38 26 30 48 8 26-14 44-36 42-14 26-44 30-62 14-28 12-54-2-56-28C10 108 6 78 24 64 22 36 46 22 66 28 72 16 86 8 98 12z" fill={I.RENK_EN[k][0]} stroke="#3B3A4A" strokeWidth={4} /><path d="M52 58q10-16 30-16" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.7} /><circle cx={172} cy={148} r={11} fill={I.RENK_EN[k][0]} stroke="#3B3A4A" strokeWidth={4} /></svg><button type="button" data-g disabled={kilit} onClick={() => void bulduk()} className={buyuk}><Check />Bulduk, dokunduk!</button><Noktalar n={r.renkler.length} i={i} /></div>;
}

// ───── Bingo ─────
const Kare = ({ konu, x }: { konu: I.Konu; x: string }) => (konu === "renk" ? <span className="block h-full w-full rounded-full border-[.5vmin] border-ink/70" style={{ background: I.RENK_EN[x][0] }} /> : konu === "sayi" ? <b className="text-[8vmin] leading-none">{x}</b> : <Foto k={x} className="h-full w-full" />);
const TAKIM = [["Turuncu takım", "bg-nar", "border-nar"], ["Mavi takım", "bg-deniz", "border-deniz"]] as const;
/** İki takımın kartında aynı resimler farklı yerlerdedir; söz ikisinde de işaretlenince sıradaki söylenir. Bingo'ya birlikte ulaşılır. */
function Bingo({ r, fb, done, duran }: IP<"bingo">) {
  const akis = useAkis(duran), [i, setI] = useState(-1), [isaret, setIsaret] = useState<[string[], string[]]>([[], []]), [sars, setSars] = useState(""), [bitti, setBitti] = useState(false), [kilit, setKilit] = useState(false), x = r.sira[i], c = x ? I.bingoSozu(r.konu, x) : null, dolu = (t: 0 | 1) => isaret[t].length === r.kartlar[t].length;
  const cek = async (j: number, a = akis()) => { setI(j); setKilit(false); await a.de(soz(I.bingoSozu(r.konu, r.sira[j]))); };
  const tap = async (t: 0 | 1, k: string) => {
    if (bitti || kilit || isaret[t].includes(k)) return; if (k !== x) { setSars(`${t}${k}`); setTimeout(() => setSars(""), 400); fb(false, { soz: "", t: I.bingoSozu(r.konu, k)[0] }); const a = akis(); if (await a.de(soz(I.bingoSozu(r.konu, k)))) if (await a.bek(300)) await a.de(soz(c!)); return; }
    const l: [string[], string[]] = t ? [isaret[0], [...isaret[1], k]] : [[...isaret[0], k], isaret[1]], ikisi = l[0].includes(k) && l[1].includes(k), son = l[0].length === r.kartlar[0].length && l[1].length === r.kartlar[1].length; setIsaret(l); if (!ikisi) { efekt("koy"); return; }
    setKilit(true); const a = akis(); if (son) { setBitti(true); fb(true, { son: true, soz: "", t: I.BINGO[0] }); efekt("alkis"); if (!(await a.de(soz(I.BINGO)))) return; if (await a.bek(1700)) done(); return; }
    fb(true, { soz: "", t: I.bingoSozu(r.konu, k)[0] }); if (await a.bek(900)) await cek(i + 1, a);
  };
  const yok = async () => { if (r.kartlar[0].includes(x)) { fb(false, { soz: "", t: "Bir daha bakalım, kartlarda var!" }); void akis().de(soz(c!)); return; } setKilit(true); fb(true, { soz: "", t: I.BIZDE_YOK }); const a = akis(); if (!(await a.de(I.BIZDE_YOK))) return; if (await a.bek(300)) await cek(i + 1, a); };
  const kart = (t: 0 | 1) => <section aria-label={TAKIM[t][0]} className={cx("rounded-[2.6vmin] border-[.7vmin] bg-white p-[1.2vmin] shadow-paper", TAKIM[t][2], dolu(t) && "motion-safe:animate-[hopla_.8s]")}><h3 className={cx("mb-[1vmin] rounded-[1.4vmin] py-[.4vmin] text-[clamp(1rem,2.8vmin,1.8rem)] text-white", TAKIM[t][1])}>{TAKIM[t][0]}</h3><div className="grid gap-[1vmin]" style={{ gridTemplateColumns: `repeat(${r.sutun}, auto)` }}>{r.kartlar[t].map((k, j) => { const v = isaret[t].includes(k); return <button key={k} type="button" data-g disabled={i < 0 || v || bitti || kilit} aria-label={`${TAKIM[t][0]}, ${j + 1}. kare${v ? `: ${I.bingoSozu(r.konu, k)[1]}, işaretli` : ""}`} onClick={() => void tap(t, k)} className={cx("relative grid h-[17vmin] w-[17vmin] place-items-center rounded-[1.8vmin] border-[.4vmin] border-line bg-card p-[1vmin] [grid-template:100%/100%] focus-visible:outline-4 focus-visible:outline-ink", r.sutun === 2 ? "h-[21vmin] w-[21vmin] max-sm:portrait:h-[21vw] max-sm:portrait:w-[21vw]" : "max-sm:portrait:h-[19vw] max-sm:portrait:w-[19vw]", !v && i >= 0 && "hover:border-gunes", sars === `${t}${k}` && "motion-safe:animate-[sars_.3s]")}><span className={cx("grid h-full w-full place-items-center [grid-template:100%/100%]", v && "opacity-45")}><Kare konu={r.konu} x={k} /></span>{v && <Foto k="yildiz" className="absolute inset-[12%] h-[76%] w-[76%] motion-safe:animate-[belir_.35s_cubic-bezier(.3,1.7,.5,1)]" />}</button>; })}</div></section>;
  return <div className="flex flex-col items-center gap-[2vmin]"><div className="flex min-h-[12vmin] flex-wrap items-center justify-center gap-[2vmin]">{bitti ? <Soz c={I.BINGO} /> : c ? <><Soz key={i} c={c} />{r.sira.length > r.kartlar[0].length && <button type="button" data-g disabled={kilit} onClick={() => void yok()} className={kucuk}>İkimizde de yok</button>}</> : <button type="button" data-g onClick={() => { void soyle("", { kayitli: true }); void cek(0); }} className={buyuk}><Play fill="currentColor" />Takımlar hazır!</button>}</div>
    <div className={cx("flex items-start justify-center gap-[4vmin] max-sm:portrait:gap-[2vw]", r.sutun > 2 && "max-sm:portrait:flex-col max-sm:portrait:items-center")}>{kart(0)}{kart(1)}</div></div>;
}

export const INGILIZCE: Partial<Record<string, Ekran>> = { sarki: SarkiOyunu, parmak: Parmak, yuz: Yuz, emir: Emir, cali: Saklambac, acikan: Acikan, boyaci: Boyaci, renkavi: RenkAvi, bingo: Bingo } as unknown as Record<I.IngRound["t"], Ekran>;
