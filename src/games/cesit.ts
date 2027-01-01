/** Aynı oyun yeniden açıldığında farklı resim, soru ve düzen gelsin diye tutulan bellek. Kişisel bilgi içermez; yalnızca bu cihazda durur.
 *  Nasıl çalışır: oyun birkaç takım tur üretir, her sıra için en uzun süredir görülmeyen tur seçilir. Turların kolaydan zora sırası bozulmaz. */
import type { Round } from "./engine";
import { ZEMINLER, zemin } from "./varlik";
/** n: kaçıncı oynayış · g: görülen tur veya resim → en son hangi oynayışta görüldü */
export type Bellek = { n: number; g: Record<string, number> };
export const BOS: Bellek = { n: 0, g: {} };
const TEK = new Set(["art", "foto", "kim", "hedef", "shape", "text", "img"]), LISTE = new Set(["nesneler", "opts", "dizi", "calgilar", "ara", "kimler", "yerler", "olaylar", "hayvanlar", "hisler", "tepsi", "renkler", "kartlar"]);
function gez(v: unknown, k: string, al: (x: string) => void) {
  if (typeof v === "string") { if (TEK.has(k)) al(v); return; }
  if (Array.isArray(v)) { for (const x of v) if (typeof x === "string") { if (LISTE.has(k)) al(x); } else gez(x, k, al); return; }
  if (v && typeof v === "object") { const o = v as Record<string, unknown>; if (typeof o.tint === "string") al(`${o.art ?? o.cins ?? ""} ${o.tint}`); for (const [a, b] of Object.entries(o)) gez(b, a, al); }
}
const adlar = (v: unknown, k = "") => { const s = new Set<string>(); gez(v, k, (x) => s.add(x)); return [...s]; };
/** Turun kendisi (tam), içindeki resimler ve doğru yanıtı */
export function izler(r: Round): { tam: string; resim: string[]; yanit: string[] } {
  const resim = adlar(r).sort(), ek = r.t === "sec" ? [r.show, r.opts.length > 6 ? r.ok : 0] : r.t === "kod" ? [r.bas, r.duraklar, r.engel] : r.t === "zil" || r.t === "komut" ? r.dizi : r.t === "topla" ? r.want : r.t === "harita" ? [r.esyalar, r.hedef] : r.t === "kayik" ? [r.dar, r.genis] : r.t === "ebru" ? r.gorev : r.t === "el" ? [r.is, r.bolge] : r.t === "sarki" ? r.sarki : r.t === "parmak" ? [r.is, r.n] : r.t === "yuz" || r.t === "cali" ? r.aranan : r.t === "emir" ? r.dizi : r.t === "acikan" ? r.istek : r.t === "boyaci" ? r.isler : r.t === "bingo" ? r.konu : undefined;
  return { tam: `${r.t}|${r.ask}|${resim.join()}|${ek ? JSON.stringify(ek) : ""}`, resim, yanit: r.t === "sec" ? adlar(r.ok.map((i) => r.opts[i])) : [] };
}
const kisa = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
/** `uret` bir takım tur verir. Dönen turlar daha önce gösterilenlerden olabildiğince farklıdır. */
export function cesitle(uret: () => Round[], b: Bellek = BOS, bagli = false, aday = 16, r = Math.random): { turlar: Round[]; bellek: Bellek } {
  const takim = Array.from({ length: aday }, uret), n = b.n + 1, g = { ...b.g }, bu = new Set<string>(), turlar: Round[] = [];
  const yas = (k: string) => (g[k] ? 1 / (n - g[k]) : 0), ort = (l: string[], f: (x: string) => number) => (l.length ? l.reduce((t, x) => t + f(x), 0) / l.length : 0);
  const puan = (z: ReturnType<typeof izler>) => (bu.has(z.tam) ? 1000 : 0) + 100 * yas(kisa(z.tam)) + 40 * ort(z.resim, yas) + 40 * ort(z.yanit, (x) => yas(`+${x}`)) + 60 * ort(z.resim, (x) => (bu.has(x) ? 1 : 0)) + 60 * ort(z.yanit, (x) => (bu.has(`+${x}`) ? 1 : 0)) + r() * 4;
  if (bagli) turlar.push(...takim.map((l) => ({ l, p: l.reduce((t, x) => t + puan(izler(x)), 0) })).sort((a, b) => a.p - b.p)[0].l);
  else for (let i = 0; i < takim[0].length; i++) {
    let iyi: { p: number; t: Round; z: ReturnType<typeof izler> } | null = null;
    for (const l of takim) { const t = l[i]; if (!t || t.t !== takim[0][i].t) continue; const z = izler(t), p = puan(z); if (!iyi || p < iyi.p) iyi = { p, t, z }; }
    turlar.push(iyi!.t); bu.add(iyi!.z.tam); iyi!.z.resim.forEach((x) => bu.add(x)); iyi!.z.yanit.forEach((x) => bu.add(`+${x}`));
  }
  for (const t of turlar) { const z = izler(t); for (const k of [kisa(z.tam), ...z.resim, ...z.yanit.map((x) => `+${x}`)]) g[k] = n; }
  return { turlar, bellek: { n, g: Object.fromEntries(Object.entries(g).sort((x, y) => y[1] - x[1]).slice(0, 500)) } };
}
/** İlk oynayışta kategorinin kendi sahnesi, sonrakilerde sırayla ötekiler */
export function siradakiZemin(kategori: string | undefined, n: number): string { const kendi = zemin(kategori), l = ZEMINLER.map((z) => `zemin-${z}`), k = Math.max(0, l.indexOf(kendi)); return l[(k + n * 4) % l.length]; }

const YER = "mf-oyun-gecmisi:";
export function bellekOku(ad: string): Bellek { try { const v = JSON.parse(localStorage.getItem(YER + ad) ?? "null") as Bellek | null; return v && Number.isInteger(v.n) && v.g && typeof v.g === "object" ? v : BOS; } catch { return BOS; } }
export function bellekYaz(ad: string, b: Bellek) { try { localStorage.setItem(YER + ad, JSON.stringify(b)); } catch { /* depolama kapalıysa oyun yine çalışır */ } }
