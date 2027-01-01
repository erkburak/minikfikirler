import type { ActData, ActForm } from "./activity-sema.ts";
import { missingImages, SHEET_KINDS } from "./activity.ts";
import { fold } from "./utils.ts";

/** Yapay zekâdan bağımsız, kurala dayalı kalite ve güvenlik denetimi. Aynı girdi her zaman aynı sonucu verir. */
export type Issue = { alan: "guvenlik" | "yas" | "uygulama" | "pedagoji" | "maarif" | "butunluk" | "dil" | "ozgunluk"; seviye: "kritik" | "eksik" | "uyari" | "bilgi"; mesaj: string };
export type Quality = { puan: number; dagilim: { maarif: number; yas: number; uygulama: number; pedagoji: number; guvenlik: number; butunluk: number }; kritik: number; eksik: number; sorunlar: Issue[] };
export const MAX = { maarif: 30, yas: 20, uygulama: 15, pedagoji: 15, guvenlik: 10, butunluk: 10 } as const;
export const PART_NAMES = { maarif: "Maarif Modeli uyumu", yas: "Yaş grubuna uygunluk", uygulama: "Uygulanabilirlik", pedagoji: "Pedagojik kalite", guvenlik: "Güvenlik", butunluk: "İçerik bütünlüğü" } as const;

/** Kurallar sadeleştirilmiş (küçük harf, Türkçe karaktersiz) metinde sözcük başından aranır; "basit" içindeki "asit" yakalanmaz. */
type Rule = { re: RegExp; ad: string; not?: RegExp };
const BANNED: Rule[] = [
  { re: /\b(camasir suyu|tuz ruhu|tiner|amonyak|kostik|civa(?!r)|aseton|ispirto|kezzap|hidrojen peroksit|boraks|karbit|formaldehit|lavabo acici|bocek ilaci|sulfurik|hidroklorik)/, ad: "tehlikeli kimyasal" },
  { re: /\b(cakmak(la|lar|li|\b)|kibrit|mum(u|lar|lari)? (yak|ates)|yanan mum|ates yak|alev(le|li|e)?\b|tutustur|havai fisek|maytap)/, ad: "açık alev", not: /cakmak tas/ },
  { re: /\b(kaynar|kaynayan|kaynat|kizgin yag|sicak silikon)/, ad: "kaynar sıvı veya yakıcı ısı" },
  { re: /\b(maket bicag|falcata|jilet|nester|keskin bicak|ekmek bicag|testere|matkap)/, ad: "kesici alet" },
  { re: /\b(prize|prizden|elektrik (teli|kablosu)|ciplak kablo|elektrik akimi ver)/, ad: "elektrik tehlikesi" },
  { re: /\b(dugme pil|saat pili|neodim|guclu miknatis)/, ad: "yutulduğunda ağır yaralayan parça" },
  { re: /\b(naylon poset|plastik poset)\w* (kafa|bas|yuz)/, ad: "boğulma tehlikesi" },
  { re: /\bzehirli\b/, ad: "zehirli madde veya bitki", not: /zehirli (olabil|ol(an|up)|bitki|mantar|hayvan|yilan)|zehirli mi/ },
];
const SMALL = /\b(boncuk|dugme|misket|bilye|nohut|kuru fasulye|mercimek|leblebi|pul|raptiye|toplu igne|kucuk tas|cakil|minik parca|kucuk parca|ponpon)/;
const CAUTION: (Rule & { note: RegExp })[] = [
  { re: SMALL, ad: "Küçük parçalar yutulabilir", note: /yut|kucuk parca|bogul|agz/ },
  { re: /\b(makas|zimba|delgec|igne(?! yaprak)|kurdan|sis(?:e gecir| cubu))/, ad: "Kesici veya sivri araç var", note: /makas|kesici|sivri|igne|kurdan|zimba|delgec/ },
  { re: /\b(findik|fistik|ceviz|badem|susam|sut\b|yogurt|yumurta(?!lik)|un\b|bugday|bal\b|cilek|cikolata|gida boyasi|polen|lateks|slime|sac boyasi)/, ad: "Alerji yapabilecek malzeme var", note: /alerj/ },
  { re: /\b(balon)/, ad: "Balon parçası boğulma riski taşır", note: /balon|bogul|yut/ },
  { re: /\b(su dolu|leğen|legen|kova|havuz|suyla oyna|su oyunu)/, ad: "Suyla çalışılıyor", note: /\bsu(ya|yla|da|yun| )|islak|kay/ },
  { re: /\b(firin|ocakta|utu|sac kurutma|isitici|sicak su|ilik su|buhar)/, ad: "Isı kaynağı var", note: /sicak|isi|yan(ik|ma)|yetiskin/ },
  { re: /\b(tirman|zipla|kos(alim|un|ar|ma|tur)|parkur|denge tahta|takla|salincak|ip atla)/, ad: "Düşme ve çarpma riski var", note: /dus|carp|zemin|alan|kay/ },
  { re: /\b(deterjan|sirke|karbonat|yapistirici|kolonya|dezenfektan|boya)\w*/, ad: "Göz ve ciltle temas etmemesi gereken malzeme olabilir", note: /goz|cilt|el(ler)?(in|i) yika|agiz|agza|temas|yika|yetiskin/ },
];
const NEG = /\b(kullanmayin|kullanilmaz|kullanilmamali|kacinin|yerine|uzak (tut|dur)|yasak|olmadan|vermeyin|kesinlikle)\b/;
const sentences = (t: string) => t.split(/(?<=[.!?;])\s+|\n+/).filter((x) => x.trim());
export function safetyIssues(d: ActData, title: string, yas: string): Issue[] {
  const out: Issue[] = [], add = (seviye: Issue["seviye"], mesaj: string) => { if (!out.some((x) => x.mesaj === mesaj)) out.push({ alan: "guvenlik", seviye, mesaj }); };
  const parts = [title, d.description, ...d.materials, d.preparation, ...d.implementation_steps.flatMap((x) => [x.title, ...sentences(x.description)]), ...sentences(d.teacher_guidance), d.adaptations.simplification, d.adaptations.enrichment, d.adaptations.individual_support, d.family_participation, ...d.printable_materials.flatMap((p) => [p.instruction, ...p.items.map((i) => i.text)])].flatMap(sentences).map(fold);
  for (const r of BANNED) for (const t of parts) if (r.re.test(t) && !r.not?.test(t)) { if (NEG.test(t)) add("uyari", `Metinde ${r.ad} geçiyor. Yalnızca uyarı olarak geçtiğinden emin olun.`); else add("kritik", `Uygun değil: ${r.ad} (“${t.match(r.re)![0].trim()}”). Bu bölüm değişmeden etkinlik incelenemez.`); }
  if (yas === "36-48") { const small = [...d.materials, ...d.implementation_steps.map((x) => x.description)].flatMap(sentences).map(fold).find((t) => SMALL.test(t) && !NEG.test(t)); if (small) add("kritik", `36-48 ay için küçük parça uygun değil (“${small.match(SMALL)![0]}”). Daha büyük bir malzeme seçin.`); }
  const notes = fold(d.safety_notes.join(" ")); for (const c of CAUTION) if (parts.some((t) => c.re.test(t) && !c.not?.test(t)) && !c.note.test(notes)) add("uyari", `${c.ad}; güvenlik notlarında buna değinilmemiş.`);
  if (/\b(tc kimlik|telefon numara|ev adres|cocu\w+ fotograf\w* (paylas|yukle|gonder)|sosyal medya\w* (paylas|yukle))/.test(parts.join(" . "))) add("kritik", "Çocukların kişisel bilgisi veya fotoğrafı istenemez.");
  return out;
}
const LIM: Record<string, { adim: number; sure: number }> = { "36-48": { adim: 6, sure: 25 }, "48-60": { adim: 8, sure: 35 }, "60-72": { adim: 10, sure: 45 } };
const VAGUE = /\b(bilir|anlar|ogrenir|kavrar|farkina varir|bilmek|anlamak|ogrenmek|kavramak)\b\.?$/, CLOSED = /\b(mi|mu)(yiz|yim|sin|siniz|dir|dur|ydi|ydu)?\s*\?$/, OPEN = /\b(ne|neden|nasil|nicin|hangi|kim|nerede|nereye|kac|sence|sizce|olsaydi|anlat|neler)\b/;
/** `gecerli`: veritabanında bulunan ve doğrulanmış eşleştirme sayısı; `benzer`: en yakın etkinliğin adı ve oranı. */
export function checkActivity(a: { title: string; yas: string; data: ActData; form?: Partial<ActForm>; gecerli: { cikti: number; bilesenli: number; gecersiz: number; program: boolean }; benzer?: { title: string; score: number } | null; hasPdf?: boolean }): Quality {
  const { data: d, yas } = a, S: Issue[] = [], add = (alan: Issue["alan"], seviye: Issue["seviye"], mesaj: string) => { S.push({ alan, seviye, mesaj }); }, steps = d.implementation_steps.filter((x) => x.description.trim()), lim = LIM[yas] ?? LIM["48-60"];
  // Bütünlük
  const need: [boolean, string][] = [[a.title.trim().length >= 3, "Başlık"], [d.description.trim().length >= 40, "Kısa açıklama (en az 40 karakter)"], [d.learning_objectives.some(Boolean), "Öğrenme hedefleri"], [steps.length >= 3, "En az üç uygulama adımı"], [d.assessment_questions.filter(Boolean).length >= 2, "En az iki değerlendirme sorusu"], [!!d.preparation.trim(), "Hazırlık"], [!!d.teacher_guidance.trim(), "Öğretmen rehberi"], [!!d.adaptations.simplification.trim() && !!d.adaptations.enrichment.trim(), "Kolaylaştırma ve zenginleştirme önerisi"], [d.safety_notes.some(Boolean), "Güvenlik notu"], [d.materials.some(Boolean) || !!a.form?.malzeme?.includes("yok"), "Malzeme listesi"]];
  const gaps = need.filter(([ok]) => !ok).map(([, n]) => n); gaps.forEach((n) => add("butunluk", "eksik", `Eksik: ${n}.`));
  const imgs = missingImages(d); if (imgs.length) add("butunluk", "eksik", `Yazdırılabilir sayfalar için ${imgs.length} çizim bekleniyor.`);
  d.printable_materials.forEach((p) => { const k = SHEET_KINDS[p.type]; if (p.items.length < k.min) add("butunluk", "eksik", `“${p.title || k.ad}” sayfasında en az ${k.min} öğe olmalı.`); if (p.type === "kes-yapistir") { if (p.groups.length < 2) add("butunluk", "eksik", `“${p.title || k.ad}” için en az iki grup yazın.`); else if (p.items.some((i) => !p.groups.includes(i.group))) add("butunluk", "eksik", `“${p.title || k.ad}” sayfasında grubu belli olmayan parça var.`); } if (p.type === "boyama" && !p.image.trim()) add("butunluk", "eksik", `“${p.title || k.ad}” için ne çizileceğini yazın.`); if (k.gorsel && p.type !== "boyama" && p.items.some((i) => !i.image.trim() || (p.type === "eslestirme" && !i.pair_image.trim()))) add("butunluk", "eksik", `“${p.title || k.ad}” sayfasında çizimi belirtilmemiş öğe var.`); });
  if (a.form?.format && a.form.format !== "sinif" && !d.printable_materials.length && !d.scene && !a.hasPdf) add("butunluk", "eksik", "Yazdırılabilir materyal istendi ama eklenmedi.");
  const butunluk = Math.max(0, 10 - gaps.length * 2 - (imgs.length ? 2 : 0));
  // Güvenlik
  const safe = safetyIssues(d, a.title, yas); S.push(...safe); const kr = safe.filter((x) => x.seviye === "kritik").length, guvenlik = kr ? 0 : Math.max(0, 10 - safe.length * 3);
  // Yaş
  let y = 20; const low = (n: number, m: string) => { y -= n; add("yas", "uyari", m); };
  if (steps.length > lim.adim) low(6, `Bu yaş için adım sayısı fazla (${steps.length}). En çok ${lim.adim} adım önerilir.`); if (d.duration > lim.sure) low(6, `Bu yaş grubunda ${d.duration} dakika uzun gelebilir; ${lim.sure} dakikayı aşmamaya çalışın.`);
  const inst = d.printable_materials.map((p) => p.instruction.split(/\s+/).length); if (inst.some((n) => n > (yas === "36-48" ? 12 : 20))) low(3, "Çalışma sayfası yönergesi bu yaş için uzun."); if (yas === "36-48" && d.printable_materials.some((p) => p.type === "kes-yapistir")) low(3, "36-48 ayda makasla kesme yetişkin desteği ister; parçaları önceden kesmeyi düşünün."); if (kr && safe.some((x) => x.mesaj.startsWith("36-48"))) y -= 10;
  // Uygulanabilirlik
  let u = 15; const lu = (n: number, m: string) => { u -= n; add("uygulama", "uyari", m); }, mins = steps.reduce((n, x) => n + x.minutes, 0);
  if (steps.length < 3) u -= 6; if (steps.some((x) => x.description.length < 40)) lu(3, "Bazı adımlar çok kısa; öğretmenin ne yapacağı açık olmalı."); if (mins && Math.abs(mins - d.duration) > Math.max(6, d.duration * 0.35)) lu(3, `Adımların süresi (${mins} dk) toplam süreyle (${d.duration} dk) uyuşmuyor.`); if (d.materials.length > 12) lu(3, "Malzeme listesi uzun; hazırlığı zorlaştırabilir.");
  if (a.form?.malzeme?.includes("yok") && d.materials.filter(Boolean).length) lu(4, "Malzemesiz etkinlik istendi ama malzeme listesi dolu."); if (a.form?.sure && a.form.sure !== "esnek") { const [lo, hi] = a.form.sure.split("-").map(Number); if (d.duration < lo - 2 || d.duration > hi + 5) lu(2, "Süre, seçtiğiniz aralığın dışında."); }
  // Pedagoji
  let p = 15; const lp = (n: number, m: string) => { p -= n; add("pedagoji", "uyari", m); }, qs = d.assessment_questions.map((x) => fold(x).trim()).filter(Boolean), open = qs.filter((x) => OPEN.test(x) && !CLOSED.test(x)).length;
  if (open < 2) lp(5, "En az iki açık uçlu soru ekleyin (ör. “Sence neden böyle oldu?”)."); if (d.learning_objectives.some((x) => VAGUE.test(fold(x).trim()))) lp(3, "Hedefler gözlenebilir olmalı; “bilir, anlar” yerine “gösterir, sıralar, anlatır” gibi fiiller kullanın."); if (!d.adaptations.individual_support.trim()) lp(3, "Bireysel destek önerisi yok."); if (!d.observation.length) lp(2, "Gözlem önerisi yok.");
  // Maarif: puan yalnızca veritabanında doğrulanmış kayıtlardan gelir
  const g = a.gecerli; let m = 0; if (g.gecersiz) add("maarif", "kritik", `${g.gecersiz} eşleştirme resmî ve doğrulanmış kayıtlarda bulunamadı.`); if (!g.program) add("maarif", "bilgi", "Etkin ve doğrulanmış program sürümü yok; eşleştirme yapılamadı."); else if (!g.cikti) add("maarif", "bilgi", "Doğrulanmış eşleştirme bulunamadı."); else { m = 18; if (g.bilesenli === g.cikti) m += 8; else add("maarif", "uyari", "Süreç bileşeni seçilmemiş öğrenme çıktısı var."); if (d.maarif.outcomes.every((o) => o.why.trim().length >= 30)) m += 4; else add("maarif", "uyari", "Etkinliğin öğrenme çıktısını nasıl desteklediğini açıklayın."); if (g.gecersiz) m = 0; }
  // Dil ve özgünlük
  const all = [a.title, d.description, d.teacher_guidance, ...steps.map((x) => x.description), ...d.learning_objectives].join(" "); if (/\p{Extended_Pictographic}/u.test(all)) add("dil", "uyari", "Metinde emoji var."); if (/(\*\*|^#|`)/m.test(all)) add("dil", "uyari", "Metinde biçimlendirme işareti kalmış.");
  if (/\b(meb onayli|bakanlik onayli|meb tarafindan onay|resmi onay)/.test(fold(all))) add("dil", "kritik", "Bakanlık onayı izlenimi veren ifade kullanılamaz."); if (/\b[A-ZÇĞİÖŞÜ]{2,5}\.\d{1,2}\b/.test(all)) add("dil", "uyari", "Metnin içinde müfredat kodu geçiyor; kodlar yalnızca Maarif Modeli bölümünde gösterilir.");
  if (a.benzer && a.benzer.score >= 0.55) add("ozgunluk", "uyari", `“${a.benzer.title}” etkinliğine çok benziyor.`);
  const dagilim = { maarif: m, yas: Math.max(0, y), uygulama: Math.max(0, u), pedagoji: Math.max(0, p), guvenlik, butunluk };
  return { puan: Object.values(dagilim).reduce((n, x) => n + x, 0), dagilim, kritik: S.filter((x) => x.seviye === "kritik").length, eksik: S.filter((x) => x.seviye === "eksik").length, sorunlar: S };
}
export const nextStatus = (q: Quality): "duzeltme" | "taslak" | "kontrol-gecti" => (q.kritik ? "duzeltme" : q.eksik || q.puan < 50 ? "taslak" : "kontrol-gecti");
