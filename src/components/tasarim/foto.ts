import { uploadImage } from "@/server/actions/work";

/** Fotoğraf işleri. Küçültme ve arka plan silme öğretmenin cihazında yapılır; sunucuya yalnızca tasarımda kullanılacak son hâl gider. */
const tuval = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const cizer = (c: HTMLCanvasElement, oku = false) => { const x = c.getContext("2d", { willReadFrequently: oku })!; x.imageSmoothingQuality = "high"; return x; };
const blobla = (c: HTMLCanvasElement, tur: string, q?: number) => new Promise<Blob>((a, x) => c.toBlob((b) => (b ? a(b) : x(new Error("blob"))), tur, q));
const SINIR = 2.9 * 1024 * 1024;
export type Hazir = { blob: Blob; w: number; h: number; /** Ekranda göstermek için küçük kopyanın adresi */ mini: string };
async function mini(c: HTMLCanvasElement, png: boolean) { const k = Math.min(1, 720 / Math.max(c.width, c.height)), m = tuval(c.width * k, c.height * k); cizer(m).drawImage(c, 0, 0, m.width, m.height); return URL.createObjectURL(await blobla(m, png ? "image/png" : "image/jpeg", 0.85)); }
async function paketle(c: HTMLCanvasElement, png: boolean): Promise<Hazir> {
  let t = c, b = await blobla(t, png ? "image/png" : "image/jpeg", 0.88);
  for (let i = 0; i < 6 && b.size > SINIR; i++) { const k = tuval(t.width * 0.84, t.height * 0.84); cizer(k).drawImage(t, 0, 0, k.width, k.height); t = k; b = await blobla(t, png ? "image/png" : "image/jpeg", 0.84); }
  return { blob: b, w: t.width, h: t.height, mini: await mini(t, png) };
}
/** Küçültüp yeniden kaydeder: telefondan gelen büyük fotoğraf sığar, çekildiği yer ve cihaz bilgisi dosyada kalmaz. */
export async function fotoHazirla(f: Blob): Promise<Hazir> {
  const im = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = tuval(im.width * k, im.height * k), x = cizer(c, true); x.drawImage(im, 0, 0, c.width, c.height); im.close();
  let png = false; if (f.type !== "image/jpeg") { const d = x.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 40) if (d[i] < 250) { png = true; break; } }
  return paketle(c, png);
}
export async function gonder(b: Blob): Promise<string> { const fd = new FormData(); fd.set("file", new File([b], b.type === "image/png" ? "foto.png" : "foto.jpg", { type: b.type })); const r = await uploadImage(fd); if (!r.ok) throw new Error(r.error); return r.data.path; }

// ───── Arka plan silme ─────
/** Fotoğraf ve aynı boydaki maskesi; maskenin saydam yerleri silinir. */
export type Kesim = { renk: HTMLCanvasElement; maske: HTMLCanvasElement };
type Yanit = { is?: number; hazir?: boolean; hata?: string; w: number; h: number; alfa: Uint8Array };
let motor: Promise<HTMLIFrameElement> | undefined, sayac = 0; const bekleyen = new Map<number, (y: Yanit) => void>();
/** Kişi bulma modeli ayrı bir çerçevede, bu cihazda çalışır; ilk kullanımda indirilir. */
function motoruAc() {
  return (motor ??= new Promise<HTMLIFrameElement>((a, x) => {
    const f = document.createElement("iframe"), z = setTimeout(() => { motor = undefined; f.remove(); x(new Error("calismadi")); }, 40_000); f.title = "Arka plan silme"; f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.style.cssText = "position:fixed;width:1px;height:1px;border:0;opacity:0;pointer-events:none;bottom:0;left:0";
    window.addEventListener("message", (e: MessageEvent<Yanit>) => { if (e.source !== f.contentWindow || e.origin !== location.origin) return; if (e.data.hazir) { clearTimeout(z); a(f); } else if (e.data.is) { bekleyen.get(e.data.is)?.(e.data); bekleyen.delete(e.data.is); } });
    f.src = "/arka-plan/index.html"; document.body.append(f);
  }));
}
export async function kisiyiAyir(b: Blob): Promise<Kesim> {
  const f = await motoruAc(), im = await createImageBitmap(b), is = ++sayac;
  const y = await new Promise<Yanit>((a) => { const z = setTimeout(() => { bekleyen.delete(is); a({ hata: "calismadi" } as Yanit); }, 120_000); bekleyen.set(is, (r) => { clearTimeout(z); a(r); }); f.contentWindow!.postMessage({ is, bitmap: im }, location.origin, [im]); });
  if (y.hata) throw new Error(y.hata); const k = await tamKesim(b, y.w, y.h), x = cizer(k.maske, true), d = x.createImageData(y.w, y.h); for (let i = 0; i < y.alfa.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = y.alfa[i]; } x.putImageData(d, 0, 0); return k;
}
/** Hiçbir yeri silinmemiş kesim; elle silmeye buradan başlanır. */
export async function tamKesim(b: Blob, w?: number, h?: number): Promise<Kesim> { const im = await createImageBitmap(b), k = Math.min(1, 1400 / Math.max(im.width, im.height)), W = w ?? Math.round(im.width * k), H = h ?? Math.round(im.height * k), renk = tuval(W, H), maske = tuval(W, H); cizer(renk, true).drawImage(im, 0, 0, W, H); im.close(); const x = cizer(maske, true); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); return { renk, maske }; }
/** Kesilen kişiyi boşluksuz tuvale çizer. Yarı saydam kenarlardaki eski arka plan rengi temizlenir; kenar istenirse çıkartma gibi beyaz çevre eklenir. */
export function kesimCiz(k: Kesim, kenar: boolean): HTMLCanvasElement | null {
  const W = k.renk.width, H = k.renk.height, m = cizer(k.maske, true).getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[(y * W + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < x0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, g = cizer(k.renk, true).getImageData(x0, y0, w, h), d = g.data, bil = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = m[((y + y0) * W + x + x0) * 4 + 3]; d[(y * w + x) * 4 + 3] = a; bil[y * w + x] = a > 240 ? 1 : 0; }
  let sinir: number[] = []; for (let i = 0; i < bil.length; i++) if (!bil[i] && d[i * 4 + 3]) sinir.push(i);
  for (let tur = 0; tur < 14 && sinir.length; tur++) {
    const kalan: number[] = [], yeni: number[] = [];
    for (const i of sinir) { const x = i % w, y = (i / w) | 0; let r = 0, gg = 0, b = 0, n = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (bil[j]) { r += d[j * 4]; gg += d[j * 4 + 1]; b += d[j * 4 + 2]; n++; } } if (!n) { kalan.push(i); continue; } const t = 1 - d[i * 4 + 3] / 255; d[i * 4] += (r / n - d[i * 4]) * t; d[i * 4 + 1] += (gg / n - d[i * 4 + 1]) * t; d[i * 4 + 2] += (b / n - d[i * 4 + 2]) * t; yeni.push(i); }
    for (const i of yeni) bil[i] = 1; sinir = kalan;
  }
  const r = kenar ? Math.max(3, Math.round(Math.max(w, h) * 0.011)) : 0, a = tuval(w, h), o = tuval(w + r * 2, h + r * 2), ox = cizer(o); cizer(a).putImageData(g, 0, 0);
  if (r) { const s = tuval(w, h), sx = cizer(s); sx.drawImage(a, 0, 0); sx.globalCompositeOperation = "source-in"; sx.fillStyle = "#fff"; sx.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) ox.drawImage(s, r + Math.cos((i / 20) * Math.PI) * r, r + Math.sin((i / 20) * Math.PI) * r); }
  ox.drawImage(a, r, r); return o;
}
export const kesimPaketle = async (k: Kesim, kenar: boolean) => { const c = kesimCiz(k, kenar); if (!c) throw new Error("bos"); return paketle(c, true); };
export const HATA: Record<string, string> = { "kisi-yok": "Fotoğrafta kişi bulunamadı. Çocuğun belirgin göründüğü bir fotoğraf deneyin.", calismadi: "Arka plan silme bu tarayıcıda başlatılamadı. Güncel Chrome, Edge veya Safari ile deneyin.", bos: "Fotoğrafın tamamı silinmiş. En az bir bölümünü geri getirin." };
export const hataMetni = (e: unknown, yedek: string) => HATA[(e as Error)?.message] ?? yedek;
