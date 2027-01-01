"use client";
/** İngilizce hareket oyunlarının çizimleri: eklemleri olan çocuk figürü ve parmakları tek tek kalkan eller. İkisi de kodla çizilir; her duruş için ayrı resim gerekmez. */
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/lib/utils";

type XY = [number, number];
/** l, r: ellerin yeri · c: çömelme · y: yerden yükselme · a: ayaklar · yon: 1 önden, -1 arkadan · egim: başın eğimi · alt: dirsek aşağıda */
export type Poz = { l: XY; r: XY; c?: number; y?: number; a?: [XY, XY]; yon?: number; egim?: number; goz?: "kapali"; agiz?: "acik"; /** Yüze giden kolun dirseği aşağıda kalır */ alt?: boolean };
const SOL: XY = [48, 196], SAG: XY = [152, 196], AYAK: [XY, XY] = [[82, 274], [118, 274]];
/** Her hareket bir ya da birkaç duruşun döngüsüdür. ms: bir duruştan ötekine geçiş süresi */
export const POZ: Record<string, { k: Poz[]; ms: number }> = {
  dur: { ms: 900, k: [{ l: SOL, r: SAG }, { l: [46, 193], r: [154, 193], c: 3 }] },
  dinle: { ms: 800, k: [{ l: SOL, r: [150, 78], egim: 8 }, { l: SOL, r: [152, 76], egim: 12 }] },
  bas: { ms: 520, k: [{ l: [56, 50], r: [144, 50] }, { l: [62, 40], r: [138, 40] }] },
  burun: { ms: 460, k: [{ l: SOL, r: [106, 86], alt: true }, { l: SOL, r: [122, 98], alt: true }] },
  kulak: { ms: 520, k: [{ l: [56, 76], r: [144, 76] }, { l: [46, 74], r: [154, 74] }] },
  agiz: { ms: 460, k: [{ l: SOL, r: [107, 101], alt: true, agiz: "acik" }, { l: SOL, r: [124, 110], alt: true, agiz: "acik" }] },
  omuz: { ms: 520, k: [{ l: [70, 122], r: [130, 122] }, { l: [62, 112], r: [138, 112] }] },
  diz: { ms: 560, k: [{ l: [62, 240], r: [138, 240], c: 34 }, { l: [58, 224], r: [142, 224], c: 28 }] },
  ayak: { ms: 640, k: [{ l: [78, 256], r: [122, 256], c: 54 }, { l: [70, 238], r: [130, 238], c: 44 }] },
  alkis: { ms: 230, k: [{ l: [93, 150], r: [107, 150], agiz: "acik" }, { l: [60, 148], r: [140, 148], agiz: "acik" }] },
  yukari: { ms: 480, k: [{ l: [44, 34], r: [156, 34], agiz: "acik" }, { l: [30, 46], r: [170, 46], agiz: "acik" }] },
  zipla: { ms: 330, k: [{ l: [36, 172], r: [164, 172], c: 24 }, { l: [28, 62], r: [172, 62], y: 46, agiz: "acik", a: [[72, 262], [128, 262]] }] },
  don: { ms: 420, k: [{ l: [20, 162], r: [180, 162], yon: 1 }, { l: [20, 162], r: [180, 162], yon: -1 }] },
  tep: { ms: 300, k: [{ l: [36, 180], r: [164, 180], a: [[76, 246], AYAK[1]] }, { l: [36, 180], r: [164, 180], a: [AYAK[0], [124, 246]] }] },
  salla: { ms: 320, k: [{ l: SOL, r: [176, 66], agiz: "acik" }, { l: SOL, r: [154, 54], agiz: "acik" }] },
  goz: { ms: 900, k: [{ l: SOL, r: SAG, goz: "kapali" }, { l: [46, 193], r: [154, 193], c: 2, goz: "kapali" }] },
  otur: { ms: 900, k: [{ l: [58, 240], r: [142, 240], c: 56, a: [[72, 278], [128, 278]] }, { l: [58, 238], r: [142, 238], c: 54, a: [[72, 278], [128, 278]] }] },
  kalk: { ms: 700, k: [{ l: [58, 240], r: [142, 240], c: 56, a: [[72, 278], [128, 278]] }, { l: SOL, r: SAG }, { l: SOL, r: SAG }] },
  uc: { ms: 380, k: [{ l: [0, 92], r: [200, 92] }, { l: [2, 156], r: [198, 156], c: 6 }] },
  tekayak: { ms: 900, k: [{ l: [0, 122], r: [200, 122], a: [AYAK[0], [130, 234]] }, { l: [0, 114], r: [200, 130], a: [AYAK[0], [130, 232]], egim: 4 }] },
  uyu: { ms: 1100, k: [{ l: [54, 104], r: [64, 112], alt: true, egim: -16, goz: "kapali" }, { l: [54, 107], r: [64, 115], alt: true, egim: -19, c: 3, goz: "kapali" }] },
};
const vek = (p: Poz) => { const a = p.a ?? AYAK; return [...p.l, ...p.r, p.c ?? 0, p.y ?? 0, ...a[0], ...a[1], p.yon ?? 1, p.egim ?? 0]; };
const azalt = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Duruşlar arasında yumuşak geçiş; hareket azaltma açıksa yalnızca ilk duruş gösterilir. */
function useDurus(poz: string, duran: boolean): [number[], Poz] {
  const h = POZ[poz] ?? POZ.dur, v = useRef(vek(h.k[0])), [s, setS] = useState(() => ({ v: vek(h.k[0]), i: 0 }));
  useEffect(() => {
    if (azalt()) { v.current = vek(h.k[0]); const z = setTimeout(() => setS({ v: v.current, i: 0 }), 0); return () => clearTimeout(z); } if (duran) return;
    let kare = 0, i = 0, onceki = 0, bas = performance.now(), ilk = v.current, ms = Math.min(h.ms, 340);
    const ciz = (n: number) => { kare = requestAnimationFrame(ciz); if (n - onceki < 28) return; onceki = n; const t = Math.min(1, (n - bas) / ms), e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, hedef = vek(h.k[i]); v.current = ilk.map((x, q) => x + (hedef[q] - x) * e); setS({ v: v.current, i }); if (t >= 1) { ilk = v.current; bas = n; i = (i + 1) % h.k.length; ms = h.ms; } };
    kare = requestAnimationFrame(ciz); return () => cancelAnimationFrame(kare);
  }, [h, duran]);
  return [s.v, h.k[Math.min(s.i, h.k.length - 1)]];
}
/** İki parçalı uzvun dirseği ya da dizi: uçlar sabittir, eklem dışa (yan: -1 sol, 1 sağ) ya da `alt` ise aşağı kırılır. */
function eklem([x0, y0]: XY, [x1, y1]: XY, u: number, yan: number, alt = false): XY { const dx = x1 - x0, dy = y1 - y0, h = Math.sqrt(Math.max(0, u * u - (dx * dx + dy * dy) / 4)), k = Math.max(-1, Math.min(1, dy / 24)), [a, b] = alt ? [yan * 0.35, 1] : [yan * (Math.abs(dy) + 10), -yan * k * dx], n = Math.hypot(a, b); return [(x0 + x1) / 2 + (h * a) / n, (y0 + y1) / 2 + (h * b) / n]; }
const K = "#3B3A4A", TEN = "#F7CFA8", TEN2 = "#E9B587";
const GIYSI = [["#F28B36", "#3F7FD0", "#6B4226"], ["#4CA65A", "#8656B0", "#2F2E41"], ["#E5605A", "#3F9FB8", "#8A5A2B"]];
const Uzuv = ({ n, renk, kal }: { n: XY[]; renk: string; kal: number }) => { const d = `M${n.map((p) => p.map((q) => q.toFixed(1)).join(" ")).join("L")}`; return <><path d={d} stroke={K} strokeWidth={kal + 5} /><path d={d} stroke={renk} strokeWidth={kal} /></>; };
/** Eklemli çocuk figürü. `giysi`: renk takımı */
export function Cocuk({ poz, duran = false, giysi = 0, className, etiket }: { poz: string; duran?: boolean; giysi?: number; className?: string; etiket?: string }) {
  const [[lx, ly, rx, ry, c, y, flx, fly, frx, fry, yon, egim], k] = useDurus(poz, duran), [gom, sort, sac] = GIYSI[giysi % GIYSI.length], arka = yon < 0, sk = Math.max(0.12, Math.abs(yon)) * (arka ? -1 : 1);
  const oL: XY = [74, 126 + c], oR: XY = [126, 126 + c], kL: XY = [89, 200 + c], kR: XY = [111, 200 + c], dL = eklem(oL, [lx, ly], 42, -1, k.alt), dR = eklem(oR, [rx, ry], 42, 1, k.alt), zL = eklem(kL, [flx, fly], 38, -1), zR = eklem(kR, [frx, fry], 38, 1), kap = k.goz === "kapali";
  const kol = (o: XY, d: XY, e: XY) => <g><Uzuv n={[o, d, e]} renk={TEN} kal={13} /><Uzuv n={[o, [o[0] + (d[0] - o[0]) * 0.52, o[1] + (d[1] - o[1]) * 0.52]]} renk={gom} kal={19} /><circle cx={e[0]} cy={e[1]} r={10} fill={TEN} stroke={K} strokeWidth={2.6} /></g>;
  return <svg viewBox="-14 -36 228 332" className={className} role={etiket ? "img" : undefined} aria-label={etiket} aria-hidden={etiket ? undefined : true}>
    <ellipse cx={100} cy={284} rx={Math.max(26, 54 - y * 0.5)} ry={8} fill="#2F2E41" opacity={0.14} />
    <g transform={`translate(${100 - 100 * sk} ${-y}) scale(${sk} 1)`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Uzuv n={[kL, zL, [flx, fly]]} renk={TEN} kal={16} /><Uzuv n={[kR, zR, [frx, fry]]} renk={TEN} kal={16} />
      <Uzuv n={[kL, [kL[0] + (zL[0] - kL[0]) * 0.7, kL[1] + (zL[1] - kL[1]) * 0.7]]} renk={sort} kal={24} /><Uzuv n={[kR, [kR[0] + (zR[0] - kR[0]) * 0.7, kR[1] + (zR[1] - kR[1]) * 0.7]]} renk={sort} kal={24} />
      {[[flx, fly, -1], [frx, fry, 1]].map(([x, z, s]) => <path key={s} d={`M${x - 9} ${z + 8}c-1-13 ${s < 0 ? 4 : 6}-17 10-16 7 0 11 5 ${s < 0 ? 9 : 13} 16z`} fill="#fff" stroke={K} strokeWidth={2.6} transform={s < 0 ? `translate(${2 * x} 0) scale(-1 1)` : undefined} />)}
      <path d={`M70 ${122 + c}q30-14 60 0l5 74q-35 12-70 0z`} fill={gom} stroke={K} strokeWidth={2.8} /><path d={`M66 ${190 + c}q34 12 68 0l1 16q-35 12-70 0z`} fill={sort} stroke={K} strokeWidth={2.8} />
      {!arka && <path d={`M100 ${144 + c}l4.4 9 9.8 1.4-7.1 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.1-7 9.8-1.4z`} fill="#fff" opacity={0.92} />}
      {arka && <>{kol(oL, dL, [lx, ly])}{kol(oR, dR, [rx, ry])}</>}
      <g transform={`translate(0 ${c}) rotate(${egim} 100 112)`}>
        {giysi % 3 === 1 && [[-1, 56], [1, 144]].map(([y, x]) => <g key={x}><path d={`M${x} 60q${y * 26} 2 ${y * 20} 40q${y * -4} 12 ${y * -14} 2q${y * -6}-18 ${y * -10}-34z`} fill={sac} stroke={K} strokeWidth={2.8} /><circle cx={x + y * 4} cy={63} r={5.5} fill="#F9CF3A" stroke={K} strokeWidth={2.2} /></g>)}
        <path d="M92 104h16v16q-8 6-16 0z" fill={TEN2} stroke={K} strokeWidth={2.4} />
        <circle cx={58} cy={78} r={9} fill={TEN} stroke={K} strokeWidth={2.6} /><circle cx={142} cy={78} r={9} fill={TEN} stroke={K} strokeWidth={2.6} />
        <path d="M100 26c30 0 44 20 44 46 0 25-19 42-44 42s-44-17-44-42c0-26 14-46 44-46z" fill={arka ? sac : TEN} stroke={K} strokeWidth={2.8} />
        {arka ? <path d="M66 96q34 20 68 0" stroke={K} strokeWidth={2} opacity={0.35} /> : <>
          <path d="M55 72C50 34 74 14 102 15c30 0 48 22 43 57-7-10-12-17-15-26-16 11-42 14-58 8-5 6-11 11-17 18z" fill={sac} stroke={K} strokeWidth={2.8} />
          {kap ? <path d="M76 78q7 6 14 0M110 78q7 6 14 0" stroke={K} strokeWidth={3.2} /> : <><ellipse cx={83} cy={77} rx={4.6} ry={6} fill={K} /><ellipse cx={117} cy={77} rx={4.6} ry={6} fill={K} /><circle cx={84.8} cy={74.6} r={1.7} fill="#fff" /><circle cx={118.8} cy={74.6} r={1.7} fill="#fff" /></>}
          <path d="M97 85q3 3 6 0" stroke="#B9774B" strokeWidth={2.6} /><ellipse cx={72} cy={89} rx={6.5} ry={4} fill="#F2938C" opacity={0.6} /><ellipse cx={128} cy={89} rx={6.5} ry={4} fill="#F2938C" opacity={0.6} />
          {k.agiz === "acik" ? <path d="M88 93q12 3 24 0-2 13-12 13T88 93z" fill="#B23A48" stroke={K} strokeWidth={2.2} /> : <path d="M89 94q11 9 22 0" stroke={K} strokeWidth={3} />}</>}
      </g>
      {!arka && <>{kol(oL, dL, [lx, ly])}{kol(oR, dR, [rx, ry])}</>}
    </g></svg>;
}

// ───── Eller ─────
/** Parmaklar: [soldan yeri, boyu, eğimi, eni]. Sayarken önce işaret parmağı, en son başparmak kalkar. */
const PARMAK: [number, number, number, number][] = [[60, 84, -7, 25], [87, 98, -1, 26], [114, 90, 4, 25], [140, 68, 11, 22]];
/** Bir el: `n` parmağı kalkık. `ters`: ekranın solundaki el */
function El({ n, ters, no, kipir, sec }: { n: number; ters?: boolean; /** Kalkan son parmağın üstündeki sayı */ no?: number; kipir?: boolean; sec?: (i: number) => void }) {
  const kes = useId().replace(/\W/g, ""), kalk = (i: number) => n > i, dugme = (i: number) => (sec ? { role: "button", tabIndex: -1, onClick: () => sec(i), className: "cursor-pointer" } : {}), son = n - 1;
  const yuz = (x: number, y: number) => <g stroke={K} strokeLinecap="round" fill="none"><circle cx={x - 4.6} cy={y} r={1.7} fill={K} stroke="none" /><circle cx={x + 4.6} cy={y} r={1.7} fill={K} stroke="none" /><path d={`M${x - 4.5} ${y + 6}q4.5 4.4 9 0`} strokeWidth={2} /></g>;
  return <g transform={ters ? "translate(200 0) scale(-1 1)" : undefined} strokeLinejoin="round">
    <path d="M66 238h72v44q-36 9-72 0z" fill="#3F9FB8" stroke={K} strokeWidth={3} /><path d="M66 250q36 9 72 0" stroke="#fff" strokeWidth={4} fill="none" opacity={0.7} />
    <g {...dugme(4)}><g transform="rotate(-56 58 206)"><g className="transition-transform duration-300" style={{ transform: kalk(4) ? "none" : "translateY(50px)" }}><g className={cx(kipir && kalk(4) && "surekli motion-safe:animate-[parmak_.5s_ease-in-out_infinite]")} style={{ transformOrigin: "58px 206px", animationDelay: "-.3s" }}><rect x={45} y={128} width={27} height={86} rx={13.5} fill={TEN} stroke={K} strokeWidth={3} />{kalk(4) && yuz(58.5, 144)}</g></g></g></g>
    <clipPath id={kes}><rect x={-20} y={-30} width={240} height={212} /></clipPath>
    <g clipPath={`url(#${kes})`}>{PARMAK.map(([x, b, a, en], i) => <g key={i} {...dugme(i)} transform={`rotate(${a} ${x} 160)`}><g className="transition-transform duration-300" style={{ transform: kalk(i) ? "none" : `translateY(${b - 20}px)` }}><g className={cx(kipir && kalk(i) && "surekli motion-safe:animate-[parmak_.5s_ease-in-out_infinite]")} style={{ transformOrigin: `${x}px 160px`, animationDelay: `${-i * 0.11}s` }}><rect x={x - en / 2} y={150 - b} width={en} height={b + 40} rx={en / 2} fill={TEN} stroke={K} strokeWidth={3} />{kalk(i) && yuz(x, 150 - b + 17)}</g></g></g>)}</g>
    <path d="M46 172q-2-26 20-28 40-6 76 2 14 4 12 24-2 34-14 52-8 18-36 20-32 0-44-22-12-20-14-48z" fill={TEN} stroke={K} strokeWidth={3} /><path d="M46.5 172q-1.6-22 14-27.4 42-8 82 1.4 11 3 11.6 14L142 164q-40-9-84 2z" fill={TEN} />
    {PARMAK.map(([x, , , en], i) => <path key={i} className="transition-opacity duration-200" opacity={kalk(i) ? 0 : 1} d={`M${x - en / 2 + 1} 152v14a${en / 2 - 1} ${en / 2 - 1} 0 0 0 ${en - 2} 0v-14`} fill={TEN2} stroke={K} strokeWidth={2.4} />)}
    <path d="M70 204q22-14 52 0" fill="none" stroke={TEN2} strokeWidth={4} strokeLinecap="round" />
    {no !== undefined && son >= 0 && (() => { const [x, y] = son === 4 ? [-3, 136] : [PARMAK[son][0] + Math.sin((PARMAK[son][2] * Math.PI) / 180) * PARMAK[son][1], 150 - PARMAK[son][1] - 20]; return <g key={no} className="motion-safe:animate-[belir_.35s_cubic-bezier(.3,1.6,.5,1)]" style={{ transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r={17} fill="#E5484D" stroke="#fff" strokeWidth={4} /><text x={x} y={y + 1} transform={ters ? `translate(${2 * x} 0) scale(-1 1)` : undefined} textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={800} fill="#fff">{no}</text></g>; })()}
  </g>;
}
/** `n` parmak kalkık. Beşe kadar tek el, `iki` ise iki el gösterilir. */
export function Eller({ n, iki, sayi, hal, className, sec, etiket }: { n: number; iki?: boolean; sayi?: boolean; hal?: string; className?: string; sec?: (n: number) => void; etiket?: string }) {
  const kipir = hal === "kipir", sar = cx(hal === "salla" && "surekli motion-safe:animate-[elsalla_.7s_ease-in-out_infinite]", hal === "uyu" && "motion-safe:animate-[elyat_1.2s_ease-out_both]");
  const el = (k: number, ters: boolean, bas: number) => <svg viewBox="-24 6 248 286" className={cx("h-full w-auto origin-bottom", sar)} aria-hidden>{<El n={k} ters={ters} kipir={kipir} no={sayi && n > bas && n <= bas + 5 ? n : undefined} sec={sec && ((i) => sec(bas + i + 1))} />}</svg>;
  return <div className={cx("flex items-end justify-center gap-[1vmin]", className)} role="img" aria-label={etiket ?? `${n} parmak`}>{el(Math.min(5, n), !!iki, 0)}{iki && el(Math.max(0, n - 5), false, 5)}</div>;
}
