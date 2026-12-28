import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { EVRAKLAR, type Bilgi, type Evrak } from "@/content/evrak";
import { kurEvrak, type Mufredat } from "@/content/evrak/kur";
import { evrakPdf } from "@/server/evrak-pdf";

/** Uydurma okul ve kişiler; tanıtım görselleri de bu bilgiyle basılır (scripts/evrak-kapak.mjs). */
const bilgi: Bilgi = { okul: "Papatya Anaokulu", ilce: "Çankaya", il: "Ankara", mudur: "Ahmet Demir", ogretmen: "Zeynep Yıldız", sinif: "Güneş Sınıfı", yas: "48-60", yil: "2026-2027", saat: "09:00", rehber: "Selin Aksoy", zumre: ["Elif Kaya", "Merve Şahin"], cocuklar: ["Ada", "Ali", "Asya", "Can", "Defne", "Deniz", "Ece", "Ege", "Elif", "Kerem", "Mert", "Mira", "Nehir", "Ömer", "Poyraz", "Toprak", "Umut", "Zeynep"] };
type S = { tur: string; kod: string; ad: string; ust?: string; yas?: string; alan?: string; kategori?: string };
const satirlar = (JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")) as { satirlar: S[] }).satirlar, tur = (t: string) => satirlar.filter((x) => x.tur === t && !x.ust).map((x) => `${x.kod}. ${x.ad}`), alan = satirlar.filter((x) => x.tur === "alan-becerisi");
const mufredat: Mufredat = { surum: "Deneme", alanlar: [...new Set(alan.map((x) => x.alan!))].map((a) => [`${a} Alanı`, satirlar.filter((x) => x.tur === "ogrenme-ciktisi" && x.ust && alan.some((d) => d.kod === x.ust && d.alan === a)).map((x) => `${x.kod}. ${x.ad}`)]), bilesenler: [["Eğilimler", tur("egilim")], ["Değerler", tur("deger")]], degerler: satirlar.filter((x) => x.tur === "deger" && !x.ust).map((x) => x.ad) };
/** Öğretmenin hazır örnek ve cümlelerle doldurduğu hâli */
const yazili = (e: Evrak) => { const v = { ...kurEvrak(e, { bilgi, mufredat, bugun: "2026-12-29" }), ...e.ornekler?.[0][1] }; for (const a of e.alanlar) if (a.tip === "uzun" && !v[a.k]) v[a.k] = a.oneri === "ciktilar" ? mufredat.alanlar[0][1].slice(0, 2).join("\n") : a.oneri === "degerler" ? mufredat.degerler.slice(0, 2).join(", ") : (a.oneri?.[0][1].slice(0, 3).join("\n") ?? ""); return v; };
/** EVRAK_CIKTI verilirse PDF'ler gözle incelemek için oraya yazılır. */
const cikti = process.env.EVRAK_CIKTI, sec = process.env.EVRAK_SEC?.split(",");
const oku = async (b: Uint8Array) => (await PDFDocument.load(b)).getPageCount();
describe("evrak PDF'leri", () => {
  it.each(EVRAKLAR.filter((e) => !sec || sec.includes(e.slug)).map((e) => [e.slug, e] as const))("%s dolu ve boş hâliyle basılır", async (slug, e) => {
    for (const [ad, v] of [["dolu", yazili(e)], ["bos", kurEvrak(e, { bugun: "2026-12-29" })]] as const) {
      const b = await evrakPdf(e, e.ad, v, { premium: ad === "dolu" }); if (cikti) { mkdirSync(cikti, { recursive: true }); writeFileSync(join(cikti, `${slug}-${ad}.pdf`), b); }
      const n = await oku(b); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(slug === "gezi-dosyasi" ? 18 : slug === "dosya-kapaklari" ? 11 : 9);
    }
  });
  it("her çocuk için ayrı kopya basılır", async () => { const e = EVRAKLAR.find((x) => x.slug === "teslim-yetkisi")!, v = kurEvrak(e, { bilgi, bugun: "2026-12-29" }); expect(await oku(await evrakPdf(e, e.ad, v, { premium: true, cocuklar: bilgi.cocuklar }))).toBe(18); });
});
