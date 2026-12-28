/** Maarif Modeli müfredat kayıtlarının ortak biçimi, içe aktarma denetimi ve sürüm karşılaştırması. Veritabanına dokunmaz. */
export const KINDS = { "yas-grubu": "Yaş grupları", "alan-becerisi": "Alan becerileri", "ogrenme-ciktisi": "Öğrenme çıktıları", "surec-bileseni": "Süreç bileşenleri", kavram: "Kavramlar", deger: "Değerler", "sosyal-duygusal": "Sosyal-duygusal öğrenme becerileri", egilim: "Eğilimler", okuryazarlik: "Okuryazarlık becerileri" } as const;
export type Kind = keyof typeof KINDS;
export const ITEM_KINDS = ["kavram", "deger", "sosyal-duygusal", "egilim", "okuryazarlik"] as const;
export const REC_STATUS: Record<string, string> = { bekliyor: "Doğrulama bekliyor", dogrulandi: "Doğrulandı", pasif: "Pasif" };
export const VERSION_STATUS: Record<string, string> = { taslak: "Taslak", aktif: "Etkin", arsiv: "Arşiv" };
export const MAP_STATUS: Record<string, string> = { yok: "Eşleştirme yapılmadı", bekliyor: "Eşleştirme bekliyor", incelemede: "Uzman incelemesinde", onaylandi: "Onaylandı", revizyon: "Revizyon gerekiyor" };
export const NO_APPROVED = "Bu öğrenme çıktısı için henüz onaylanmış bir etkinlik bulunmuyor.";
export const AREAS = ["Türkçe", "Matematik", "Fen", "Sosyal", "Hareket ve Sağlık", "Sanat", "Müzik"];

export type Row = { tur: Kind; kod: string; ad: string; ust: string; yas: string; alan: string; kategori: string; aciklama: string; sayfa: number | null; aciklama_sayfasi?: number | null };
export type DumpRow = Row & { id: string; durum: string; sort: number };
export const COLS = ["tur", "kod", "ad", "ust", "yas", "alan", "kategori", "aciklama", "sayfa", "aciklama_sayfasi"] as const;
/** Bir kaydı sürümler arasında tanıyan anahtar. */
export const rowKey = (r: Row) => [r.tur, r.tur === "surec-bileseni" ? r.ust : "", r.yas, r.kod || `${r.kategori}/${r.ad}`].join("|");
export const rowName = (r: Row) => `${KINDS[r.tur]}: ${r.tur === "surec-bileseni" ? `${r.ust} (${r.yas}) ${r.kod}` : [r.kod || r.ad, r.yas && `(${r.yas})`].filter(Boolean).join(" ")}`;

/** Virgül veya noktalı virgül ayraçlı, tırnaklı CSV. Excel'in Türkçe çıktısı da okunur. */
export function parseCsv(text: string): Record<string, string>[] {
  const t = text.replace(/^\uFEFF/, ""), first = t.slice(0, t.search(/\r?\n|$/)), sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [[]]; let cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === sep) { rows.at(-1)!.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; rows.at(-1)!.push(cell); cell = ""; rows.push([]); }
    else cell += c;
  }
  if (q) throw new Error("Dosyada kapanmamış tırnak var.");
  rows.at(-1)!.push(cell);
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim())), keys = (head ?? []).map((h) => h.trim().toLocaleLowerCase("tr"));
  if (!keys.includes("tur") || !keys.includes("ad")) throw new Error(`İlk satırda sütun adları olmalı: ${COLS.join(", ")}`);
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}
export const toCsv = (rows: Partial<Row>[]) => "\uFEFF" + [COLS.join(";"), ...rows.map((r) => COLS.map((c) => { const v = String(r[c] ?? ""); return /[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }).join(";"))].join("\r\n");
/** Dosyayı ham satırlara çevirir. JSON'da düz dizi ya da { satirlar: [...] } kabul edilir. */
export function parseFile(text: string): Record<string, unknown>[] {
  if (/^\s*[[{]/.test(text.replace(/^\uFEFF/, ""))) {
    let j: unknown; try { j = JSON.parse(text.replace(/^\uFEFF/, "")); } catch { throw new Error("JSON dosyası okunamadı."); }
    const l = Array.isArray(j) ? j : (j as { satirlar?: unknown }).satirlar;
    if (!Array.isArray(l) || l.some((x) => !x || typeof x !== "object")) throw new Error("JSON bir kayıt dizisi ya da “satirlar” dizisi içermeli.");
    return l as Record<string, unknown>[];
  }
  return parseCsv(text);
}

export type Report = { toplam: number; gecerli: number; yeni: number; ayni: number; degisen: { ad: string; eski: string; yeni: string }[]; hatalar: { satir: number; ad: string; neden: string }[]; yinelenen: { satir: number; ad: string }[]; uyarilar: { satir: number; ad: string; neden: string }[]; turler: Record<string, number> };
const CMP = ["ad", "aciklama", "ust", "alan", "kategori", "sayfa"] as const;
const norm = (v: unknown) => String(v ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
/** Boş gelen isteğe bağlı alan mevcut bilgiyi silmez; bu yüzden fark sayılmaz. */
const diffs = (a: Row, b: Row) => CMP.filter((k) => norm(b[k]) !== norm(a[k]) && (k === "ad" || norm(b[k]) !== ""));
export function analyze(raw: Record<string, unknown>[], existing: Row[]): { rows: Row[]; report: Report } {
  const old = new Map(existing.map((r) => [rowKey(r), r])), labels = new Map(Object.entries(KINDS).map(([k, n]) => [n.toLocaleLowerCase("tr"), k]));
  const rep: Report = { toplam: raw.length, gecerli: 0, yeni: 0, ayni: 0, degisen: [], hatalar: [], yinelenen: [], uyarilar: [], turler: {} };
  const list = raw.map((x, i) => {
    const s = (k: string) => norm(x[k]), t = s("tur"), page = (k: string) => (s(k) === "" ? null : Number(s(k)));
    const r = { tur: (labels.get(t.toLocaleLowerCase("tr")) ?? t) as Kind, kod: s("kod"), ad: s("ad"), ust: s("ust"), yas: s("yas").replace("–", "-").replace(/ ?ay$/, ""), alan: s("alan"), kategori: s("kategori"), aciklama: s("aciklama"), sayfa: page("sayfa"), aciklama_sayfasi: page("aciklama_sayfasi") } as Row;
    const bad: string[] = [], known = Object.hasOwn(KINDS, r.tur);
    if (!known) bad.push(t ? `Bilinmeyen tür: ${t}` : "Tür eksik");
    if (!r.ad) bad.push("Ad / resmî ifade eksik");
    if (r.ad.length > 1000 || r.aciklama.length > 4000) bad.push("Metin çok uzun");
    if (/\uFFFD|[\u0000-\u0008]/.test(r.ad + r.aciklama + r.kod)) bad.push("Okunamayan karakter var");
    if (known && r.tur !== "kavram" && !r.kod) bad.push("Kod eksik");
    if (r.tur === "yas-grubu" && r.kod && !/^\d{2}-\d{2}$/.test(r.kod)) bad.push("Yaş grubu kodu 36-48 biçiminde olmalı");
    if (r.tur === "alan-becerisi" && !r.alan) bad.push("Alan eksik (ör. Türkçe)");
    if (r.tur === "ogrenme-ciktisi" && !r.yas && !r.ust) bad.push("Üst kod eksik: bağlı olduğu alan becerisi");
    if (r.tur === "surec-bileseni" && !r.ust) bad.push("Üst kod eksik: bağlı olduğu öğrenme çıktısı");
    if (r.tur === "surec-bileseni" && !r.yas) bad.push("Yaş grubu eksik");
    if (r.tur === "surec-bileseni" && r.kod && !/^[a-zçğıöşü]$/.test(r.kod)) bad.push("Bileşen kodu tek küçük harf olmalı");
    if ([r.sayfa, r.aciklama_sayfasi].some((n) => n !== null && n !== undefined && (!Number.isInteger(n) || n < 1 || n > 5000))) bad.push("Sayfa numarası geçersiz");
    return { i: i + 1, r, bad, key: rowKey(r) };
  });
  const seen = new Map<string, (typeof list)[number]>(), dup = new Set<number>();
  for (const x of list) if (!x.bad.length) {
    const p = seen.get(x.key);
    if (!p) seen.set(x.key, x);
    else if (CMP.every((k) => norm(p.r[k]) === norm(x.r[k]))) dup.add(x.i);
    else { x.bad.push(`Kod çakışması: ${p.i}. satırda aynı kod farklı bilgiyle var`); if (!p.bad.some((b) => b.startsWith("Kod çakışması"))) p.bad.push(`Kod çakışması: ${x.i}. satırda aynı kod farklı bilgiyle var`); }
  }
  // Üst kaydı hatalı olan satır da alınmaz; zincir bitene kadar tekrar bakılır.
  for (let again = true; again;) {
    again = false; const ok = new Set([...old.keys(), ...list.filter((x) => !x.bad.length).map((x) => x.key)]);
    for (const x of list) if (!x.bad.length) {
      const { r } = x, need: [string, string][] = [];
      if (r.yas) need.push([`yas-grubu|||${r.yas}`, `Yaş grubu yok: ${r.yas}`]);
      if (r.tur === "ogrenme-ciktisi") need.push(r.yas ? [`ogrenme-ciktisi|||${r.kod}`, "Çıktının yaşsız ana satırı yok"] : [`alan-becerisi|||${r.ust}`, `Alan becerisi yok: ${r.ust}`]);
      else if (r.tur === "surec-bileseni") need.push([`ogrenme-ciktisi|||${r.ust}`, `Öğrenme çıktısı yok: ${r.ust}`], [`ogrenme-ciktisi||${r.yas}|${r.ust}`, `Çıktı bu yaş grubunda tanımlı değil: ${r.ust} (${r.yas})`]);
      else if (r.ust && r.tur !== "alan-becerisi") need.push([`${r.tur}|||${r.ust}`, `Üst kayıt yok: ${r.ust}`]);
      const miss = need.filter(([k]) => !ok.has(k)); if (miss.length) { x.bad.push(...miss.map((m) => m[1])); again = true; }
    }
  }
  const rows: Row[] = [];
  for (const x of list) {
    const ad = Object.hasOwn(KINDS, x.r.tur) ? rowName(x.r) : x.r.ad || "Adsız satır";
    if (x.bad.length) { rep.hatalar.push({ satir: x.i, ad, neden: x.bad.join(". ") }); continue; }
    if (dup.has(x.i)) { rep.yinelenen.push({ satir: x.i, ad }); continue; }
    if (!x.r.sayfa && x.r.tur !== "yas-grubu") rep.uyarilar.push({ satir: x.i, ad, neden: "Kaynak sayfası yok" });
    const o = old.get(x.key), d = o ? diffs(o, x.r) : [];
    if (!o) rep.yeni++; else if (!d.length) rep.ayni++;
    else rep.degisen.push({ ad, eski: d.map((k) => norm(o[k]) || "(boş)").join(" / "), yeni: d.map((k) => norm(x.r[k]) || "(boş)").join(" / ") });
    rep.turler[x.r.tur] = (rep.turler[x.r.tur] ?? 0) + 1; rows.push(x.r);
  }
  rep.gecerli = rows.length;
  return { rows, report: rep };
}

/** İki sürüm arasındaki fark: eklenen, kaldırılan ve ifadesi değişen kayıtlar. Sayfa numarası değişikliği fark sayılmaz. */
export function compareVersions(a: Row[], b: Row[]) {
  const A = new Map(a.map((r) => [rowKey(r), r])), B = new Map(b.map((r) => [rowKey(r), r])), keys = CMP.filter((k) => k !== "sayfa");
  return {
    eklenen: b.filter((r) => !A.has(rowKey(r))), kaldirilan: a.filter((r) => !B.has(rowKey(r))),
    degisen: b.flatMap((r) => { const o = A.get(rowKey(r)); return o && keys.some((k) => norm(o[k]) !== norm(r[k])) ? [{ eski: o, yeni: r }] : []; }),
  };
}

/** Bütünlük denetimi: ilişki, harf sırası, eksik kaynak. */
export function checkDump(rows: DumpRow[]) {
  const out: { tur: string; ad: string }[] = [], ages = new Map<string, Set<string>>(), comps = new Map<string, string[]>(), AZ = "abcçdefgğhıijklmnoöprsştuüvyz";
  for (const r of rows) {
    if (r.durum === "pasif") continue;
    if (r.tur === "ogrenme-ciktisi" && r.yas) (ages.get(r.kod) ?? ages.set(r.kod, new Set()).get(r.kod)!).add(r.yas);
    if (r.tur === "surec-bileseni") { const k = `${r.ust}|${r.yas}`; (comps.get(k) ?? comps.set(k, []).get(k)!).push(r.kod); }
    if (!r.sayfa && r.tur !== "yas-grubu") out.push({ tur: "Kaynak sayfası eksik", ad: rowName(r) });
  }
  for (const r of rows) if (r.tur === "ogrenme-ciktisi" && !r.yas && r.durum !== "pasif") {
    const a = ages.get(r.kod); if (!a) { out.push({ tur: "Yaş grubu bağlantısı yok", ad: rowName(r) }); continue; }
    for (const y of a) { const l = (comps.get(`${r.kod}|${y}`) ?? []).sort((x, z) => AZ.indexOf(x) - AZ.indexOf(z)); if (!l.length) out.push({ tur: "Süreç bileşeni yok", ad: `${r.kod} (${y})` }); else if (l.join("") !== AZ.slice(0, l.length)) out.push({ tur: "Bileşen harfleri sıralı değil", ad: `${r.kod} (${y}): ${l.join(", ")}` }); }
  }
  for (const k of comps.keys()) { const [o, y] = k.split("|"); if (!ages.get(o)?.has(y)) out.push({ tur: "Bileşenin çıktısı bu yaşta yok", ad: `${o} (${y})` }); }
  return out;
}

/** Yapay zekâ metninden resmî kod gibi görünen her şeyi çıkarır; kodları yalnızca sistem, veritabanından yazar. */
export const stripCodes = (t: string) => t.replace(/\(?[ \t]*\b(?:SDB\d\.\d(?:\.SB\d+(?:\.G\d+)?)?|OB\d+\.\d(?:\.SB\d+)?|OB\d{1,2}|D\d{1,2}(?:\.\d+)+|E[1-3]\.\d{1,2}|[A-ZÇĞİÖŞÜ]{2,6}\d{0,2}\.\d{1,2}(?:\.[a-zçğ]\b)?)(?:\.(?=\s|$))?[ \t]*\)?:?/gu, " ").replace(/[ \t]{2,}/g, " ").replace(/ +([.,;:])/g, "$1");
export const pdfPage = (url: string, page?: number | null) => (url ? `${url}${page ? `#page=${page}` : ""}` : "");
/** İki kayıt kümesinin birebir aynı olup olmadığına bakar; harf ve sayfa farkı da sayılır (yaş gruplarında sayfa tutulmaz). */
export function diffRows(ref: Partial<Row>[], cur: Partial<Row>[]): string[] {
  const full = (x: Partial<Row>) => ({ kod: "", ad: "", ust: "", yas: "", alan: "", kategori: "", aciklama: "", sayfa: null, aciklama_sayfasi: null, ...x }) as Row, a = new Map(ref.map((x) => [rowKey(full(x)), full(x)])), b = new Map(cur.map((x) => [rowKey(full(x)), full(x)])), out: string[] = [];
  for (const [k, x] of a) { const y = b.get(k); if (!y) { out.push(`Sitede yok: ${rowName(x)}`); continue; } for (const c of ["ad", "ust", "alan", "kategori", "aciklama", "sayfa"] as const) if (!(c === "sayfa" && x.tur === "yas-grubu") && String(x[c] ?? "") !== String(y[c] ?? "")) out.push(`Farklı (${c}): ${rowName(x)}`); }
  for (const [k, x] of b) if (!a.has(k)) out.push(`Belgede yok: ${rowName(x)}`); return out;
}
