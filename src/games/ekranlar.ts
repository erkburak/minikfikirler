import type { CanliRound } from "./canli";
import type { Round } from "./engine";
import type { IngRound } from "./ingilizce";
import type { KesifRound } from "./kesif";
import { TURLAR, type Ekran } from "./turlar";

/** Temel turların ekranları oyunla birlikte gelir. Ötekiler ayrı dosyalardadır ve yalnızca o turun geçtiği oyunda iner; eski akıllı tahtalar böylece oynanmayan oyunların kodunu yüklemez. */
const DOSYA = {
  dans: "canli", komut: "canli", hece: "canli", vurus: "canli", fener: "canli", perde: "canli", kod: "canli", tart: "canli", esitle: "canli", karisim: "canli",
  oylama: "kesif", su: "kesif", hamur: "kesif", kayik: "kesif", harita: "kesif", ebru: "sahne", kukla: "sahne", orkestra: "sahne", kulak: "sahne", el: "sahne",
  sarki: "ingilizce", parmak: "ingilizce", yuz: "ingilizce", emir: "ingilizce", cali: "ingilizce", acikan: "ingilizce", boyaci: "ingilizce", renkavi: "ingilizce", bingo: "ingilizce",
} as const satisfies Record<CanliRound["t"], "canli"> & Record<KesifRound["t"], "kesif" | "sahne"> & Record<IngRound["t"], "ingilizce">;
type Dosya = (typeof DOSYA)[keyof typeof DOSYA];
const YUKLE: Record<Dosya, () => Promise<Partial<Record<string, Ekran>>>> = {
  canli: () => import("./canli-turlar").then((m) => m.CANLI), kesif: () => import("./kesif-turlar").then((m) => m.KESIF),
  sahne: () => import("./sahne-turlar").then((m) => m.SAHNELER), ingilizce: () => import("./ingilizce-turlar").then((m) => m.INGILIZCE),
};
const dosyasi = (t: string): Dosya | undefined => (DOSYA as Partial<Record<string, Dosya>>)[t];
export const canliMi = (r: Round): r is Round & CanliRound => dosyasi(r.t) === "canli";
export const kesifMi = (r: Round): r is Round & KesifRound => dosyasi(r.t) === "kesif" || dosyasi(r.t) === "sahne";

/** Tur türü → ekran; inen dosyalarla dolar. */
export const EKRAN: Partial<Record<string, Ekran>> = { ...TURLAR };
/** Bu turların ekranlarını indirir. İnmişse hemen biter, bağlantı koparsa hata verir. */
export async function ekranlariYukle(l: Round[]): Promise<void> {
  const d = new Set(l.flatMap((r) => (EKRAN[r.t] ? [] : dosyasi(r.t) ?? []))); await Promise.all([...d].map(async (k) => { Object.assign(EKRAN, await YUKLE[k]()); }));
}
