import "server-only";
import type { ContentBody } from "@/content/types";
import { HAFTA, gunEtkinlikleri } from "@/content/tema-haftasi";
import { temaPlani, type TemaPlan } from "@/content/tema-plan";
import { ayinTemalari, temaSeti } from "@/content/tema-setleri";
import { AREA_TO_FIELD, ayHaftalari, CENTERS, haftaninGunleri, isAlan, itemKind, type AlanKey } from "@/lib/plans";
import { planSchemas, type PlanData, type PlanItem } from "@/lib/plan-sema";
import { fmtDate, fold } from "@/lib/utils";
import { temaSayfasi } from "@/scene/tema-seti";
import { getDetails, listContents, type Card, type Theme } from "./contents";
import { everyGame, type GameItem } from "./games";
import { temaIcerikleri, temaOyunlari } from "./tema";

/** Çocukların yaptığı etkinlikler; yazdırılacak materyaller ve plan örnekleri bunun dışındadır. */
export const ETKINLIK_TURLERI = ["etkinlik", "sanat", "oyun", "drama", "hikaye", "parmak-oyunu", "tekerleme", "bilmece"];
const KAGIT_TURLERI = ["calisma-kagidi", "kart-seti"];
type AlanMetni = { alan: string; baslik: string; metin: string };
/** Planın kurulduğu malzeme. Üyenin açamayacağı hiçbir şey burada yer almaz: plan, kilitli bağlantılarla dolmaz. */
export type Kaynak = { slug: string; ad: string; ozet: string; sorular: string[]; hedef: string[]; alanlar: AlanMetni[]; uyarlama: string; kartlar: Card[]; /** Kütüphanedeki çalışma sayfaları ve kartlar; üyeye açık tema sayfası olmayan günlere konur */ kagitlar: Card[]; oyunlar: GameItem[]; sayfa: (k: string) => boolean; plan: TemaPlan };

export async function temaKaynagi(t: Theme, yas: string | undefined, premium: boolean): Promise<Kaynak> {
  const [{ body, resimli, diger }, oyunlar] = await Promise.all([temaIcerikleri(t, yas), temaOyunlari(t)]), acik = [...resimli, ...diger].filter((c) => premium || !c.is_premium);
  return { slug: t.slug, ad: t.name, ozet: t.summary, sorular: temaSeti(t).sorular, hedef: t.goals ?? [], alanlar: body?.alanlar ?? [], uyarlama: yasaGore(body?.uyarlama, yas), plan: temaPlani(t),
    kartlar: acik.filter((c) => ETKINLIK_TURLERI.includes(c.material_type)), kagitlar: acik.filter((c) => KAGIT_TURLERI.includes(c.material_type)), oyunlar: oyunlar.filter((g) => premium || !g.is_premium), sayfa: (k) => premium || !!temaSayfasi(k)?.acik };
}
/** Öğretmenin yazdığı konu: kütüphanede o konuyla ilgili ne varsa kullanılır, olmayan uydurulmaz. */
export async function konuKaynagi(konu: string, yas: string | undefined, premium: boolean): Promise<Kaynak> {
  const w = fold(konu).split(/[^a-z0-9]+/).filter((x) => x.length > 1), [{ items }, oyunlar] = await Promise.all([listContents({ q: konu, yas, limit: 60, turler: [...ETKINLIK_TURLERI, ...KAGIT_TURLERI] }), everyGame()]);
  return { slug: "", ad: konu, ozet: "", sorular: temaSeti({ slug: "", name: konu, summary: "" }).sorular, hedef: [], alanlar: [], uyarlama: "", plan: temaPlani({ name: konu }), sayfa: () => false,
    kartlar: items.filter((c) => premium || !c.is_premium), kagitlar: [], oyunlar: oyunlar.filter((g) => g.status === "yayinda" && (premium || !g.is_premium) && w.length > 0 && w.every((x) => fold([g.name, g.summary, ...g.tags].join(" ")).includes(x))).slice(0, 3) };
}
export const yasaGore = (s: string | undefined, yas?: string) => (yas && s?.match(new RegExp(`${yas} ay: ([^.]+\\.)`))?.[1]) || "";
export const alanKey = (alan: string | null | undefined): AlanKey => { const k = AREA_TO_FIELD[alan ?? ""]; return isAlan(k) ? k : "oyun"; };
const alani = (a: AlanMetni) => isAlan(AREA_TO_FIELD[a.alan]);
const bul = (k: Kaynak, alan: string) => k.alanlar.find((a) => a.alan === alan);
export const paketSatiri = (a: AlanMetni): Omit<PlanItem, "id"> => ({ alan: alanKey(a.alan), text: `${a.baslik}: ${a.metin}`.slice(0, 2000) });
export const kartSatiri = (c: Pick<Card, "title" | "summary" | "slug" | "skill_area">): Omit<PlanItem, "id"> => ({ alan: alanKey(c.skill_area), slug: c.slug, text: `${c.title}: ${c.summary}`.slice(0, 2000) });
export const oyunSatiri = (g: Pick<GameItem, "name" | "summary" | "slug">): Omit<PlanItem, "id"> => ({ oyun: g.slug, text: `${g.name}: ${g.summary}`.slice(0, 2000) });
export const sayfaSatiri = (tema: string, k: string): Omit<PlanItem, "id"> => { const s = temaSayfasi(k)!; return { sayfa: `${tema}/${k}`, text: `${s.ad}: ${s.ne}` }; };
/** Günün hazır sayfaları ve oyunu. Üyeye açık sayfa yoksa boş kalır. */
const gunEkleri = (k: Kaynak, i: number) => { const g = HAFTA[i], o = g.oyun === undefined ? undefined : k.oyunlar[g.oyun]; return [...(k.slug ? g.sayfa.filter(k.sayfa).map((s) => sayfaSatiri(k.slug, s)) : []), ...(o ? [oyunSatiri(o)] : [])]; };
/** Her merkezin planda hangi alan etiketiyle görüneceği ve hangi gün etkinlik olarak önerileceği */
const MERKEZ_ALAN: Record<string, AlanKey> = { blok: "oyun", kitap: "turkce", sanat: "sanat", fen: "fen", muzik: "muzik", dramatik: "oyun", matematik: "matematik", duyu: "fen" }, MERKEZ_GUN = [["sanat", "dramatik"], ["blok", "muzik"], ["kitap", "duyu"], ["matematik"], ["fen"]], GUNLUK_ETKINLIK = 3;
export const merkezAdi = (k: string) => CENTERS.find((c) => c[0] === k)?.[1] ?? k;
export const merkezSatiri = (p: TemaPlan, m: string): Omit<PlanItem, "id"> => ({ alan: MERKEZ_ALAN[m], text: `${merkezAdi(m)}: ${p.merkez[m][0]}` });
/** Tema etkinliğinin ya da merkez fikrinin malzemeleri; öğretmenin kendi yazdığı satırda boştur. */
export const satirMalzemesi = (alanlar: AlanMetni[], p: TemaPlan, text: string): string => { const a = alanlar.find((x) => text.startsWith(`${x.baslik}:`)); return a ? p.malzeme[a.alan] ?? "" : Object.entries(p.merkez).find(([m, [e]]) => text.startsWith(`${merkezAdi(m)}: ${e.slice(0, 60)}`))?.[1][1] ?? ""; };
const numarala = (l: Omit<PlanItem, "id">[], on: string): PlanItem[] => l.map((x, i) => ({ id: `${on}${i + 1}`, ...x }));

export function haftalikKur(k: Kaynak): PlanData["haftalik"] {
  const et = gunEtkinlikleri(k.kartlar, k.alanlar.length ? 1 : 3), aile = bul(k, "Aile"), son = bul(k, "Değerlendirme"), kagit = [...k.kagitlar];
  return planSchemas.haftalik.parse({
    tema: k.slug, konu: (k.ozet ? `${k.ad}: ${k.ozet}` : k.ad).slice(0, 300),
    notlar: [aile && `Aile katılımı: ${aile.baslik}. ${aile.metin}`, son && `Hafta sonu sohbeti: ${son.metin}`, k.uyarlama && `Yaş grubunuz için: ${k.uyarlama}`].filter(Boolean).join("\n\n").slice(0, 4000),
    gunler: HAFTA.map((g, i) => {
      const e = [...k.alanlar.filter((a) => g.alan.includes(a.alan) && alani(a)).map(paketSatiri), ...et[i].map(kartSatiri)], ek = gunEkleri(k, i), sayfa = ek.some((x) => x.sayfa) ? undefined : kagit.shift();
      return numarala([{ tur: "soru", text: k.sorular[i] ?? k.sorular[0] }, ...e, ...MERKEZ_GUN[i].slice(0, Math.max(0, GUNLUK_ETKINLIK - e.length)).map((m) => merkezSatiri(k.plan, m)), ...(sayfa ? [kartSatiri(sayfa)] : []), ...ek], `g${i}-`);
    }),
  }) as PlanData["haftalik"];
}

export type Parca = { item: Omit<PlanItem, "id">; materyaller: string[]; aile: string; degerlendirme: string[] };
/** Kütüphane içeriğinin günlük plandaki karşılığı: adımlarıyla etkinlik, malzemeleri, aile katılımı ve değerlendirme soruları */
export const icerikParcasi = (c: Pick<Card, "title" | "summary" | "slug" | "skill_area">, body: ContentBody | null): Parca => ({ item: { ...kartSatiri(c), text: [`${c.title}: ${c.summary}`, ...(body?.adimlar ?? []).map((x, i) => `${i + 1}. ${x}`)].join("\n").slice(0, 2000) }, materyaller: body?.materyal ?? [], aile: body?.aile ?? "", degerlendirme: body?.degerlendirme ?? [] });

const buyuk = (s: string) => s.charAt(0).toLocaleUpperCase("tr") + s.slice(1), kucuk = (s: string) => (/^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(s) && !/^(Atatürk|Türk|Dünya)/.test(s) ? s.charAt(0).toLocaleLowerCase("tr") + s.slice(1) : s), tekil = (l: string[]) => { const g = new Set<string>(); return l.flatMap((x) => x.split(/,\s*/)).map((x) => kucuk(x.trim().replace(/\.$/, ""))).filter((x) => x && !g.has(fold(x)) && g.add(fold(x))); };
export const malzemeListesi = tekil;
export const malzemeMetni = (l: string[]) => buyuk(tekil(l).join(", ")).slice(0, 4000);
/** Öğretmenin kendi konusunda bulunan içerikler güne göre bölünmez; en uygun üçü alınır. */
const konuGunu = (k: Kaynak, i: number): PlanItem[] => { const e = k.kartlar.slice(0, GUNLUK_ETKINLIK).map(kartSatiri), m = [...MERKEZ_GUN[i], ...MERKEZ_GUN.flat().filter((x) => !MERKEZ_GUN[i].includes(x))]; return numarala([{ tur: "soru", text: k.sorular[i] ?? k.sorular[0] }, ...e, ...m.slice(0, GUNLUK_ETKINLIK - e.length).map((x) => merkezSatiri(k.plan, x)), ...k.oyunlar.slice(0, 1).map(oyunSatiri)], "k"); };
/** `satirlar` verilirse (haftalık plandan) günün etkinlikleri onlardır; yoksa tema haftasının o günü alınır. Böylece aynı temayla beş gün plan yapılınca etkinlikler yinelenmez. */
export async function gunlukKur(k: Kaynak, i: number, satirlar: PlanItem[] = k.alanlar.length || k.slug ? haftalikKur(k).gunler[i] : konuGunu(k, i)): Promise<PlanData["gunluk"]> {
  const l = satirlar.filter((x) => itemKind(x) !== "soru").map((x) => { const y: Partial<PlanItem> = { ...x }; delete y.id; return y as Omit<PlanItem, "id">; }), soru = satirlar.find((x) => itemKind(x) === "soru")?.text ?? k.sorular[i] ?? k.sorular[0];
  const slug = l.flatMap((x) => (x.slug ? [x.slug] : [])), kart = [...k.kartlar, ...k.kagitlar].filter((c) => slug.includes(c.slug)), ek = new Map(await Promise.all(kart.map(async (c) => [c.slug, icerikParcasi(c, (await getDetails(c.id))?.body ?? null)] as const)));
  // Öğretmen haftalık planda metni değiştirdiyse onun yazdığı kalır.
  const satir = l.map((x) => { const p = x.slug ? ek.get(x.slug) : undefined; return p && p.item.text.startsWith(x.text) ? { ...x, text: p.item.text } : x; }), aile = bul(k, "Aile"), son = bul(k, "Değerlendirme"), m = Object.keys(k.plan.merkez).filter((x) => !satir.some((y) => y.text.startsWith(`${merkezAdi(x)}:`))), bas = i % m.length, parca = [...ek.values()];
  return planSchemas.gunluk.parse({
    tema: k.slug, konu: (k.ozet ? `${k.ad}: ${k.ozet}` : k.ad).slice(0, 4000), kavramlar: buyuk(k.plan.kavram), etkinlikler: numarala(satir, "e"),
    akis: [`Güne başlama: Çember olup sohbet edin. “${soru}”`, "Öğrenme merkezleri: Çocuklar seçtikleri merkezde oynar.", "Beslenme ve temizlik: Eller yıkanır, sofra birlikte kurulup toplanır.", "Etkinlikler: Aralarda su ve dinlenme molası verin.", "Açık hava: Hava uygunsa bahçede serbest oyun oynanır.", "Günü değerlendirme: Çember olup günü birlikte hatırlayın."].join("\n"),
    merkezler: [0, 1, 2, 3].map((j) => m[(bas + j) % m.length]).map((x) => `${merkezAdi(x)}: ${k.plan.merkez[x][0]} (${k.plan.merkez[x][1]})`).join("\n"),
    aile: [aile && `${aile.baslik}: ${aile.metin}`, ...parca.map((p) => p.aile)].filter(Boolean)[0] ?? "",
    degerlendirme: [...(son ? son.metin.match(/[^.?!]+[.?!]+/g)?.map((x) => x.trim()) ?? [son.metin] : []), ...parca.flatMap((p) => p.degerlendirme).slice(0, 3), ...(k.uyarlama ? [`Yaş grubunuz için: ${k.uyarlama}`] : [])].join("\n").slice(0, 4000),
    materyaller: malzemeMetni([...satir.map((x) => (x.slug ? "" : satirMalzemesi(k.alanlar, k.plan, x.text))), ...parca.flatMap((p) => p.materyaller)]),
  }) as PlanData["gunluk"];
}

/** Belirli günlere yakışan temalar */
const GUN_TEMA: Record<string, string> = { "10-04": "hayvanlar", "10-29": "ulkemi-taniyorum", "12-12": "meyve-ve-sebzeler", "03-21": "orman", "04-23": "ulkemi-taniyorum", "06-05": "doga-ve-cevre" };
export function aylikKur(gun: string, temalar: Theme[]): PlanData["aylik"] {
  const hafta = ayHaftalari(gun), ay = gun.slice(0, 7), ozel = hafta.map((h) => haftaninGunleri(h).filter(([d]) => d.slice(0, 7) === ay)), sec = ozel.map((l) => temalar.find((t) => l.some(([d]) => GUN_TEMA[d.slice(5)] === t.slug)));
  const sira = ayinTemalari(temalar, gun, temalar.length).filter((t) => !sec.includes(t)); const l = sec.map((t) => t ?? sira.shift());
  return planSchemas.aylik.parse({
    temalar: l.flatMap((t) => t?.name ?? []).join(", ").slice(0, 600), hedefler: l.flatMap((t) => (t?.goals?.[0] ? [`${t.goals[0]}.`] : [])).join("\n"), ozelGunler: ozel.flat().map(([d, n]) => `${fmtDate(d, { day: "numeric", month: "long" })}: ${n}`).join("\n"),
    haftalar: l.map((t, i) => ({ konu: t?.name ?? "", tema: t?.slug ?? "", notlar: ozel[i].map(([, n]) => n).join(", ") })), gunler: Object.fromEntries(ozel.flat().map(([d, n]) => [String(+d.slice(8)), n])),
  }) as PlanData["aylik"];
}
export const merkezKur = (k: Pick<Kaynak, "slug" | "ad" | "plan">): PlanData["merkez"] => planSchemas.merkez.parse({ tema: k.slug, amac: `${k.ad} konusunu sekiz merkezde oyunla keşfetmek.`, merkezler: Object.fromEntries(Object.entries(k.plan.merkez).map(([m, [etkinlik, materyal]]) => [m, { etkinlik, materyal }])) }) as PlanData["merkez"];
