"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Brush, Download, Eraser, PaintBucket, RotateCcw, Undo2, X } from "lucide-react";
import { cx } from "@/lib/utils";

/** Kodlu sayfalarda [işaret, renk adı, renk]; ötekilerde boş. Zar noktaları "z3" biçimindedir. */
export type RenkAnahtari = [string, string, string][];
const RENKLER: [string, string][] = [["kırmızı", "#E5484D"], ["turuncu", "#F58B3C"], ["sarı", "#FFD23F"], ["açık yeşil", "#A5D65B"], ["yeşil", "#46A758"], ["turkuaz", "#3FC1C0"], ["açık mavi", "#8CCBF2"], ["mavi", "#3E7BD6"], ["mor", "#8E5BD0"], ["pembe", "#F59AC0"], ["ten rengi", "#F7CFA8"], ["kahverengi", "#9A6238"], ["gri", "#A9A9B5"], ["siyah", "#33313F"]];
/** Renk düğmesinin üstündeki işaret: rakam, zar noktası ya da şekil */
function Isaret({ i }: { i: string }) {
  const zar = i.match(/^z(\d)$/)?.[1], NOKTA: Record<string, [number, number][]> = { 1: [[12, 12]], 2: [[7, 12], [17, 12]], 3: [[7, 16], [17, 16], [12, 7]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [7, 17], [17, 17], [12, 12]] };
  return <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-ink">{/^\d$/.test(i) ? i : <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>{zar ? NOKTA[zar]?.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" />) : i === "ucgen" ? <path d="M12 3L22 21H2Z" /> : i === "kare" ? <path d="M4 4H20V20H4Z" /> : i === "yildiz" ? <path d="M12 2L15 9L22.5 9.5L16.7 14.3L18.6 21.6L12 17.6L5.4 21.6L7.3 14.3L1.5 9.5L9 9Z" /> : <circle cx="12" cy="12" r="9" />}</svg>}</span>;
}
const UZUN = 1600, GERI = 10, FIRCA = 26;
const ISARET_ADI: Record<string, string> = { ucgen: "üçgen", daire: "daire", kare: "kare", yildiz: "yıldız" };
type Arac = "kova" | "firca" | "silgi";
const onluk = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const D = ({ n, on, children, etkin, pasif }: { n: string; on: () => void; children: React.ReactNode; etkin?: boolean; pasif?: boolean }) => <button type="button" aria-label={n} title={n} aria-pressed={etkin} disabled={pasif} onClick={on} className={cx("grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition disabled:opacity-35 lg:h-14 lg:w-14", etkin ? "bg-ink text-white" : "bg-card shadow-paper hover:text-nar")}>{children}</button>;
/**
 * Sınıfça, sırayla boyama. Çizgi üstte resim olarak durur; renkler alttaki tuvale girer.
 * Hiçbir şey sunucuya gönderilmez; kapatınca silinir, istenirse resim bu cihaza indirilir.
 */
export function TahtadaBoya({ id, ad, renkler, firca, kapat }: { id: string; ad: string; renkler: RenkAnahtari; firca?: boolean; kapat: () => void }) {
  const kok = useRef<HTMLDivElement>(null), alan = useRef<HTMLDivElement>(null), tuval = useRef<HTMLCanvasElement>(null), cizgi = useRef<HTMLImageElement | null>(null), duvar = useRef<Uint8Array | null>(null), gecmis = useRef<ImageData[]>([]), son = useRef<[number, number] | null>(null), kapatRef = useRef(kapat);
  const [boyut, setBoyut] = useState<[number, number] | null>(null), [kutu, setKutu] = useState<[number, number]>([0, 0]), [hata, setHata] = useState(false), [renk, setRenk] = useState(renkler[0]?.[2] ?? RENKLER[0][1]), [arac, setArac] = useState<Arac>(firca ? "firca" : "kova"), [adim, setAdim] = useState(0), adres = `/api/boyama/${id}?yalniz`;
  useEffect(() => { kapatRef.current = kapat; }, [kapat]);
  useEffect(() => {
    const d = document, eski = d.body.style.overflow; let bitti = false; d.body.style.overflow = "hidden"; kok.current?.focus(); void kok.current?.requestFullscreen?.().catch(() => {});
    const im = new Image(); im.onerror = () => { if (!bitti) setHata(true); };
    im.onload = () => {
      if (bitti) return; const k = UZUN / Math.max(im.naturalWidth, im.naturalHeight), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), t = d.createElement("canvas"); t.width = w; t.height = h; const x = t.getContext("2d", { willReadFrequently: true }); if (!x) return setHata(true);
      x.drawImage(im, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = p[i * 4 + 3] > 120 && p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] < 300 ? 1 : 0;
      duvar.current = m; cizgi.current = im; gecmis.current = []; setBoyut([w, h]);
    }; im.src = adres;
    const cik = () => { if (!d.fullscreenElement && !bitti) kapatRef.current(); }; d.addEventListener("fullscreenchange", cik);
    return () => { bitti = true; d.removeEventListener("fullscreenchange", cik); d.body.style.overflow = eski; if (d.fullscreenElement) void d.exitFullscreen().catch(() => {}); };
  }, [adres]);
  // Kâğıt, kalan alana en-boy oranı bozulmadan sığar.
  useEffect(() => { const e = alan.current; if (!e || !boyut) return; const o = new ResizeObserver(([r]) => { const k = Math.min(r.contentRect.width / boyut[0], r.contentRect.height / boyut[1]); setKutu([Math.floor(boyut[0] * k), Math.floor(boyut[1] * k)]); }); o.observe(e); return () => o.disconnect(); }, [boyut]);

  const cx2 = () => tuval.current?.getContext("2d", { willReadFrequently: true }) ?? null;
  const sakla = useCallback(() => { const c = tuval.current, x = cx2(); if (!c || !x) return; gecmis.current = [...gecmis.current.slice(1 - GERI), x.getImageData(0, 0, c.width, c.height)]; setAdim(gecmis.current.length); }, []);
  const geriAl = () => { const o = gecmis.current.pop(), x = cx2(); if (o && x) x.putImageData(o, 0, 0); setAdim(gecmis.current.length); };
  const doldur = (sx: number, sy: number) => {
    const c = tuval.current, x = cx2(), m = duvar.current; if (!c || !x || !m) return; const W = c.width, H = c.height; let bas = sy * W + sx;
    // Çizginin üstüne dokunulduysa en yakın boş nokta bulunur.
    if (m[bas]) { let bul = -1; for (let r = 1; r < 26 && bul < 0; r++) for (let a = 0; a < 16 && bul < 0; a++) { const X = Math.round(sx + Math.cos((a * Math.PI) / 8) * r), Y = Math.round(sy + Math.sin((a * Math.PI) / 8) * r); if (X >= 0 && Y >= 0 && X < W && Y < H && !m[Y * W + X]) bul = Y * W + X; } if (bul < 0) return; bas = bul; }
    const g = x.getImageData(0, 0, W, H), p = g.data, [R, G, B] = onluk(renk), o = bas * 4, eski = [p[o], p[o + 1], p[o + 2], p[o + 3]]; if (eski[3] === 255 && eski[0] === R && eski[1] === G && eski[2] === B) return;
    const ayni = (i: number) => { const j = i * 4; return Math.abs(p[j + 3] - eski[3]) < 60 && (eski[3] < 60 || Math.abs(p[j] - eski[0]) + Math.abs(p[j + 1] - eski[1]) + Math.abs(p[j + 2] - eski[2]) < 60); };
    const gor = new Uint8Array(W * H), yigin = [bas]; gor[bas] = 1; const koy = (i: number) => { const j = i * 4; p[j] = R; p[j + 1] = G; p[j + 2] = B; p[j + 3] = 255; }, kenar: number[] = [];
    while (yigin.length) { const i = yigin.pop()!, X = i % W; for (const [k, var_, adimi] of [[i - 1, X > 0, -1], [i + 1, X < W - 1, 1], [i - W, i >= W, -W], [i + W, i < W * (H - 1), W]] as const) { if (!var_ || gor[k]) continue; if (m[k]) { kenar.push(k, k + adimi); continue; } if (!ayni(k)) continue; gor[k] = 1; yigin.push(k); } koy(i); }
    // Boya çizginin altına iki nokta girer; arada beyaz kalmaz.
    for (const k of kenar) if (k >= 0 && k < m.length && m[k]) koy(k);
    x.putImageData(g, 0, 0);
  };
  const yer = (e: React.PointerEvent): [number, number] => { const c = tuval.current!, r = c.getBoundingClientRect(); return [Math.max(0, Math.min(c.width - 1, Math.round(((e.clientX - r.left) / r.width) * c.width))), Math.max(0, Math.min(c.height - 1, Math.round(((e.clientY - r.top) / r.height) * c.height)))]; };
  const surt = (a: [number, number], b: [number, number]) => { const x = cx2(); if (!x) return; x.globalCompositeOperation = arac === "silgi" ? "destination-out" : "source-over"; x.strokeStyle = renk; x.lineWidth = arac === "silgi" ? FIRCA * 2 : FIRCA; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(...a); x.lineTo(b[0] + 0.01, b[1]); x.stroke(); x.globalCompositeOperation = "source-over"; };
  const bas = (e: React.PointerEvent) => { if (!boyut || (e.pointerType === "mouse" && e.button)) return; e.preventDefault(); const n = yer(e); if (arac === "kova") { sakla(); doldur(...n); return; } if (son.current) return; sakla(); e.currentTarget.setPointerCapture(e.pointerId); son.current = n; surt(n, n); };
  const gez = (e: React.PointerEvent) => { if (!son.current) return; const n = yer(e); surt(son.current, n); son.current = n; };
  const temizle = () => { const c = tuval.current, x = cx2(); if (!c || !x) return; sakla(); x.clearRect(0, 0, c.width, c.height); };
  const indir = () => { const c = tuval.current, im = cizgi.current; if (!c || !im) return; const t = document.createElement("canvas"); t.width = c.width; t.height = c.height; const x = t.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, t.width, t.height); x.drawImage(c, 0, 0); x.drawImage(im, 0, 0, t.width, t.height); t.toBlob((b) => { if (!b) return; const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = "boyadigimiz-resim.png"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }, "image/png"); };
  // Kodlu sayfada yalnızca anahtardaki renkler görünür; seçim kolay kalır.
  const palet: [string, string, string][] = renkler.length ? renkler : RENKLER.map(([n, h]) => ["", n, h]);
  return <div ref={kok} role="dialog" aria-modal="true" aria-label={`${ad}: birlikte boyayalım`} tabIndex={-1} onKeyDown={(e) => { if (e.key === "Escape") kapat(); if ((e.ctrlKey || e.metaKey) && e.key === "z") geriAl(); }} className="fixed inset-0 z-50 flex flex-col bg-gunes-l outline-none">
    <div className="flex items-center gap-2 px-3 py-2 sm:px-5"><p className="min-w-0 flex-1"><span className="block truncate text-lg leading-tight font-extrabold sm:text-2xl">{ad}</span><span className="hidden text-soft sm:block">Sırayla gelin: her çocuk bir rengi seçsin, bir yeri boyasın. Kalanını kâğıtta sürdürün.</span></p>
      <D n="Bir yeri doldur" etkin={arac === "kova"} on={() => setArac("kova")}><PaintBucket /></D><D n="Fırça" etkin={arac === "firca"} on={() => setArac("firca")}><Brush /></D><D n="Silgi" etkin={arac === "silgi"} on={() => setArac("silgi")}><Eraser /></D><D n="Geri al" pasif={!adim} on={geriAl}><Undo2 /></D><span className="hidden gap-2 sm:flex"><D n="Baştan başla" on={temizle}><RotateCcw /></D><D n="Resmi indir" on={indir}><Download /></D></span><D n="Kapat" on={kapat}><X /></D></div>
    <div className="flex min-h-0 flex-1 flex-col gap-2 px-3 pb-3 sm:px-5 landscape:flex-row">
      <div ref={alan} className="relative grid min-h-0 min-w-0 flex-1 place-items-center">{hata ? <p role="alert" className="rounded-2xl bg-card p-6 text-lg font-bold">Resim açılamadı. Kapatıp yeniden deneyin.</p> : boyut ? <div className="relative overflow-hidden rounded-lg bg-white shadow-lift" style={{ width: kutu[0], height: kutu[1] }}>
        <canvas ref={tuval} width={boyut[0]} height={boyut[1]} onPointerDown={bas} onPointerMove={gez} onPointerUp={() => { son.current = null; }} onPointerCancel={() => { son.current = null; }} aria-label="Boyama alanı" className="absolute inset-0 h-full w-full cursor-crosshair touch-none" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={adres} alt="" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full select-none" /></div> : <p className="text-lg font-bold text-soft">Resim açılıyor...</p>}</div>
      <div role="radiogroup" aria-label="Renkler" className="grid shrink-0 auto-rows-min grid-cols-8 content-center gap-1.5 landscape:grid-cols-2 landscape:overflow-y-auto landscape:p-1 lg:gap-2">{palet.map(([isaret, n, h]) => <button key={h + isaret} type="button" role="radio" aria-checked={renk === h} aria-label={isaret ? `${ISARET_ADI[isaret] ?? isaret.replace("z", "") + (isaret[0] === "z" ? " nokta" : "")}: ${n}` : n} title={n} onClick={() => { setRenk(h); if (arac === "silgi") setArac(firca ? "firca" : "kova"); }} className={cx("grid aspect-square place-items-center rounded-full border-3 text-lg font-extrabold transition landscape:h-[min(9.6dvh,4.25rem)] landscape:w-[min(9.6dvh,4.25rem)]", renk === h ? "scale-105 border-ink" : "border-white")} style={{ background: h }}>{isaret && <Isaret i={isaret} />}</button>)}</div>
    </div></div>;
}
