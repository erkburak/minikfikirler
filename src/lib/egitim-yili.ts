import { gunler } from "../scene/takvim.ts";
import { addDays, fmtDate, mondayOf, today } from "./utils.ts";
/** Millî Eğitim Bakanlığı çalışma takvimi. Yalnızca yayımlanan yıllar yazılır; bilinmeyen yıl için tarih tahmin edilmez.
 *  2026-2027: İstanbul Valiliği 2026-2027 Eğitim Öğretim Yılı Çalışma Takvimi. */
export type YilTakvimi = { uyum: [string, string]; bas: string; ara1: [string, string]; don1Son: string; yariyil: [string, string]; don2: string; ara2: [string, string]; son: string };
export const YILLAR: Record<string, YilTakvimi> = {
  "2026-2027": { uyum: ["2026-09-07", "2026-09-11"], bas: "2026-09-14", ara1: ["2026-11-16", "2026-11-20"], don1Son: "2027-01-22", yariyil: ["2027-01-25", "2027-02-05"], don2: "2027-02-08", ara2: ["2027-03-08", "2027-03-12"], son: "2027-06-25" },
};
/** Ağustosla birlikte yeni eğitim yılı başlar. */
export const egitimYili = (gun: string) => { const [y, a] = gun.split("-").map(Number); return a >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; };
/** Eğitim yılı içindeki ayın takvim yılı: "2026-2027" ve 9 → "2026-09" */
export const yilinAyi = (yil: string, ay: number) => `${yil.split("-")[ay >= 8 ? 0 : 1]}-${String(ay).padStart(2, "0")}`;
/** “2026-2027 yarıyıl tatili 25 Ocak Pazartesi başlıyor, 5 Şubat Cuma bitiyor.” Tatil geçtiyse ya da takvim yayımlanmadıysa boş döner. */
export function yariyilMetni(gun = today()) { const y = egitimYili(gun), t = YILLAR[y], g = (d: string) => fmtDate(d + "T12:00:00Z", { day: "numeric", month: "long", weekday: "long" }); return t && gun <= t.yariyil[1] ? `${y} yarıyıl tatili ${g(t.yariyil[0])} başlıyor, ${g(t.yariyil[1])} bitiyor.` : ""; }
/** Okulun kapalı olduğu gün: hafta sonu, tatil haftası ya da resmî tatil. */
export function kapaliGun(gun: string): string | null {
  const h = new Date(gun + "T12:00:00Z").getUTCDay(); if (h === 0 || h === 6) return "Hafta sonu";
  const t = YILLAR[egitimYili(gun)], ic = ([a, b]: [string, string]) => gun >= a && gun <= b; if (t) { if (ic(t.ara1) || ic(t.ara2)) return "Ara tatil"; if (ic(t.yariyil)) return "Yarıyıl tatili"; if (gun < t.uyum[0] || gun > t.son) return "Ders yılı dışında"; }
  const [y, a, g] = gun.split("-").map(Number); return gunler(y, a, { tatil: true }).find((x) => x.tur === "tatil" && g >= x.g && g <= (x.s ?? x.g))?.ad ?? null;
}
/** Ders yapılan haftaların pazartesileri, dönemlere ayrılmış. */
export function okulHaftalari(yil: string): [string[], string[]] | null {
  const t = YILLAR[yil]; if (!t) return null;
  const say = (bas: string, son: string) => { const l: string[] = []; for (let d = mondayOf(bas); d <= son; d = addDays(d, 7)) if (d !== t.ara1[0] && d !== t.ara2[0]) l.push(d); return l; };
  return [say(t.bas, t.don1Son), say(t.don2, t.son)];
}
export const DERS_AYLARI = [9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
