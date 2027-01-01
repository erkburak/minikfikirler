"use client";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { ArtSvg } from "@/components/art-svg";
import { ElView } from "@/scene/SceneView";
import { ART } from "@/scene/art";
import { cx } from "@/lib/utils";
import { PLACE, type Dir, type Pic, type Yer } from "./engine";
import { cizimUrl, evet, RENKLER } from "./varlik";

export const gameFile = (p: string) => `/api/oyun-dosya/${p}`;
/** Çizim karesi: resim oranını korur; yerde duran nesneler alta, ötekiler ortaya hizalanır. */
export const Cizim = ({ art, x = 0, y = 0, s = 100, tint, yer }: { art: string; x?: number; y?: number; s?: number; tint?: string; yer?: boolean }) => <image href={cizimUrl(art, { renk: tint && RENKLER.has(tint) ? tint : undefined })} x={x} y={y} width={s} height={s} preserveAspectRatio={yer ? "xMidYMax meet" : "xMidYMid meet"} />;
/** Sahne resmi. Sahne henüz yayında değilse yerine tek çizim görünür. */
// eslint-disable-next-line @next/next/no-img-element
export const Foto = ({ k, yedek, renk, className }: { k: string; yedek?: string; renk?: string; className?: string }) => <img src={cizimUrl(k, { yedek, renk })} alt="" draggable={false} className={cx("object-contain", className)} />;
/** Bulunan nesnenin söylenecek adı; büyüklük, yön veya parça sorularında ad söylenmez. */
export const adi = (p?: Pic) => { const a = p?.art ? ART[p.art] : undefined; return a && p!.label === a.name && !["duygu", "ozel", "vucut"].includes(a.group) && p!.crop === undefined && p!.yari === undefined && !p!.scale && !p!.rot && !p!.flip && !p!.tint ? evet(a.name) : undefined; };
/** Oyun başlamadan indirilecek çizimler */
/** Konum resmindeki eşya: [çizim, soldan uzaklık, boy] */
const yerEsya = ({ base, at }: NonNullable<Pic["yer"]>): [string, number, number] => (base === "masa" ? ["masa", 1, 68] : at.icinde ? ["kutu-acik", 0, 70] : ["kutu-on", 5, 60]);
export const cizimleri = (p: Pic): string[] => [...(p.foto ? [cizimUrl(p.foto, { yedek: p.art })] : p.art ? [cizimUrl(p.art, { golge: p.mode === "golge", renk: p.tint && RENKLER.has(p.tint) ? p.tint : undefined })] : []), ...(p.yer ? [cizimUrl(yerEsya(p.yer)[0], { yedek: p.yer.base })] : []), ...[p.many?.art, ...Object.values(p.yer?.at ?? {}), ...(p.sahne?.items.map((i) => i.art) ?? []), ...(p.yol ? ["tavsan", ...p.yol.cells.map((c) => c.art)] : [])].flatMap((a) => (a ? [cizimUrl(a)] : []))];
const ARROW: Record<Dir, [typeof ArrowUp, number, number]> = { yukari: [ArrowUp, 0, -1], asagi: [ArrowDown, 0, 1], sag: [ArrowRight, 1, 0], sol: [ArrowLeft, -1, 0] };
export function PicView({ p, className, solved }: { p: Pic; className?: string; solved?: boolean }) {
  const st = p.rot || p.flip ? { transform: `${p.flip ? "scaleX(-1)" : ""} ${p.rot ? `rotate(${p.rot}deg)` : ""}` } : undefined;
  // eslint-disable-next-line @next/next/no-img-element
  if (p.img) return <span className={cx("grid place-items-center overflow-hidden rounded-xl [grid-template:100%/100%]", className)}><img src={gameFile(p.img)} alt="" draggable={false} className="h-full w-full object-contain" /></span>;
  if (p.foto) return <Foto k={p.foto} yedek={p.art} className={cx("rounded-[2vmin]", className)} />;
  if (p.bar && p.cins === "kurdele") { const e = 100 * p.bar; return <svg viewBox="0 0 104 14" className={className} aria-hidden><path d={`M2 3h${e - 2}l-5 4 5 4H2z`} fill={p.tint} stroke="#3B3A4A" strokeWidth={0.8} strokeLinejoin="round" /><path d={`M2 7h${e - 8}`} stroke="#fff" strokeWidth={1.4} strokeDasharray="2.4 2.4" opacity={0.75} /></svg>; }
  if (p.bar && p.cins === "solucan") { const e = 100 * p.bar - 6, k = Math.max(2, Math.round(e / 14)), d = `M7 8${Array.from({ length: k }, (_, i) => `q${e / k / 2} ${i % 2 ? 5 : -5} ${e / k} 0`).join("")}`; return <svg viewBox="0 0 104 14" className={className} aria-hidden><path d={d} fill="none" stroke="#3B3A4A" strokeWidth={8} strokeLinecap="round" /><path d={d} fill="none" stroke={p.tint} strokeWidth={6.4} strokeLinecap="round" /><circle cx={7 + e - 1} cy={7} r={0.9} fill="#3B3A4A" /><path d={`M${7 + e - 0.4} 9.2q1.2.6 2-.4`} fill="none" stroke="#3B3A4A" strokeWidth={0.6} strokeLinecap="round" /></svg>; }
  if (p.bar) { const e = 100 * p.bar; return <svg viewBox="0 0 104 14" className={className} aria-hidden><path d={`M2 3h${e - 12}v8H2z`} fill={p.tint} stroke="#3B3A4A" strokeWidth={0.8} /><path d={`M${e - 10} 3l11 4-11 4z`} fill="#F6D9AE" stroke="#3B3A4A" strokeWidth={0.8} strokeLinejoin="round" /><path d={`M${e - 3} 5.6l4 1.4-4 1.4z`} fill="#3B3A4A" /></svg>; }
  if (p.yer) {
    // Masanın altındaki nesne masanın arkasında kalır; kutunun içindekinin ön yüzün altına gelen bölümü görünmez
    const { base, at } = p.yer, l = Object.entries(at) as [Yer, string][], arkada = (k: Yer) => k === "altinda", koy = ([k, a]: [Yer, string]) => { const [x, y] = PLACE[base][k]!; return <Cizim key={k} art={a} x={x} y={y} s={30} yer />; }, [esya, x, s] = yerEsya(p.yer);
    return <svg viewBox="0 0 102 92" className={className} aria-hidden>{l.filter(([k]) => arkada(k)).map(koy)}<image href={cizimUrl(esya, { yedek: base })} x={x} y={88 - s} width={s} height={s} preserveAspectRatio="xMidYMax meet" />{l.filter(([k]) => !arkada(k)).map((e) => (e[0] === "icinde" ? <svg key="icinde" width={102} height={52.6} viewBox="0 0 102 52.6">{koy(e)}</svg> : koy(e)))}</svg>;
  }
  if (p.yol) {
    const { n, start, steps, cells } = p.yol, c = 100 / n, pts = steps.reduce<[number, number][]>((l, d) => { const [x, y] = l.at(-1)!; return [...l, [x + ARROW[d][1], y + ARROW[d][2]]]; }, [start]);
    return <span className="flex flex-col items-center gap-[1.5vmin] landscape:flex-row landscape:gap-[4vmin]"><svg viewBox="-1 -1 102 102" className={className} aria-hidden>{Array.from({ length: n * n }, (_, i) => <rect key={i} x={(i % n) * c + 1} y={Math.floor(i / n) * c + 1} width={c - 2} height={c - 2} rx={4} fill="#fff" stroke="#B9B4C2" strokeWidth={0.8} />)}{solved && <polyline points={pts.map(([x, y]) => `${(x + 0.5) * c},${(y + 0.5) * c}`).join(" ")} fill="none" stroke="#3D7D55" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 5" />}<Cizim art="tavsan" x={start[0] * c + c * 0.15} y={start[1] * c + c * 0.15} s={c * 0.7} />{cells.map((q) => <Cizim key={q.art} art={q.art} x={q.x * c + c * 0.18} y={q.y * c + c * 0.18} s={c * 0.64} />)}</svg><span className="flex gap-[1vmin]">{steps.map((d, i) => { const I = ARROW[d][0]; return <span key={i} className="grid h-[10vmin] w-[10vmin] place-items-center rounded-xl bg-lila text-white"><I className="h-3/4 w-3/4" strokeWidth={3} /></span>; })}</span></span>;
  }
  if (p.sahne) { const q = p.sahne; return <svg viewBox={`-1 -1 ${q.w + 2} ${q.h + 2}`} className={className} aria-hidden>{q.cizgi?.map((c, i) => <path key={`c${i}`} d={c.d} fill={c.fill ?? "none"} stroke={c.stroke} strokeWidth={c.sw} strokeDasharray={c.dash} strokeLinecap="round" strokeLinejoin="round" />)}{q.items.map((i, j) => i.art ? <g key={j} transform={i.flip ? `translate(${2 * i.x + i.s} 0) scale(-1 1)` : undefined}><Cizim art={i.art} x={i.x} y={i.y} s={i.s} tint={i.tint} yer /></g> : i.shape ? <ElView key={j} e={{ id: "s", t: "shape", shape: i.shape, x: i.x, y: i.y, w: i.s, h: i.s, fill: i.fill, stroke: "#3B3A4A", sw: 1.2, r: 1 }} /> : null)}</svg>; }
  if (p.many) { const c = p.many.n > 4 ? Math.ceil(p.many.n / 2) : Math.min(p.many.n, 2); return <span className={cx("grid place-content-center gap-1", className)} style={{ gridTemplateColumns: `repeat(${c}, minmax(0, ${100 / Math.max(c, 3)}%))` }}>{Array.from({ length: p.many.n }, (_, i) => <ArtSvg hemen key={i} art={p.many!.art} className="aspect-square w-full" />)}</span>; }
  if (p.shape) return <svg viewBox="-6 -6 112 112" className={className} aria-hidden><ElView e={{ id: "s", t: "shape", shape: p.shape, x: 0, y: 0, w: 100, h: 100, fill: p.fill, stroke: "#3B3A4A", sw: 3, dash: p.fill ? undefined : 7, r: 4 }} /></svg>;
  if (p.yakin) return <svg viewBox={`${p.yakin[0]} ${p.yakin[1]} ${p.yakin[2]} ${p.yakin[2]}`} className={cx(className, "rounded-full")} aria-hidden><Cizim art={p.art!} /></svg>;
  if (p.yari !== undefined) return <span className={cx("grid place-items-center [grid-template:100%/100%]", className)} style={st}><svg viewBox={`${p.yari * 50} 0 50 100`} className="h-full w-full" aria-hidden><Cizim art={p.art!} /></svg></span>;
  if (p.crop !== undefined || p.hole !== undefined) { const q = p.crop ?? p.hole!, x = (q % 2) * 50, y = Math.floor(q / 2) * 50; return <svg viewBox={p.crop !== undefined ? `${x} ${y} 50 50` : "-3 -3 106 106"} className={cx(className, p.crop !== undefined && "rounded-xl")} aria-hidden><Cizim art={p.art!} />{p.hole !== undefined && !solved && <rect x={x} y={y} width={50} height={50} rx={4} fill="#fff" stroke="#6D5BA6" strokeWidth={1.6} strokeDasharray="4 3" />}</svg>; }
  if (p.art) return <span className={cx("grid place-items-center [grid-template:100%/100%]", className)} style={st}><ArtSvg hemen art={p.art} mode={p.mode} tint={p.tint} className={p.scale ? "" : "h-full w-full"} style={p.scale ? { width: `${p.scale * 100}%`, height: `${p.scale * 100}%` } : undefined} /></span>;
  const t = p.text ?? p.label; return <svg viewBox="0 0 100 100" className={className} aria-hidden><text x={50} y={50} textAnchor="middle" dominantBaseline="central" fontSize={Math.min(64, 150 / Math.max(t.length, 1))} fontWeight={800} fill="#2F2E41">{t}</text></svg>;
}
