// Başlangıç kütüphanesini supabase/seed.sql dosyasına yazar. Çalıştırma: npm run seed:build
import { BOYAMA_TURU } from "../src/content/boyama.ts";
import { BOYAMALAR } from "../src/content/seed-boyama.ts";
import { SAYFALAR } from "./boyama/sayfalar.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { CATEGORIES } from "../src/content/taxonomy.ts";
import { THEMES } from "../src/content/seed-themes.ts";
import { ACIK_OYUNLAR, GAMES, GAME_CATS } from "../src/games/catalog.ts";
import { LAB_CATS, LAB_SEED } from "../src/games/lab-catalog.ts";
import { CONTENTS as LIB, type ContentSeed } from "../src/content/seed-contents.ts";
import { ATOLYE, EK } from "../src/content/seed-atolye.ts";
import { EK_ETIKET, TEMA_SETLERI } from "../src/content/tema-setleri.ts";
import { KIT_TURU, KITLER } from "../src/content/minik-atolye.ts";
import { MINIK_ATOLYE } from "../src/content/seed-minik-atolye.ts";
import { maarifOneri, OYUN_ONERILERI } from "../src/content/oyun-maarif.ts";
import { MASALLAR } from "../src/content/seed-masal.ts";
import { MASAL_TURU, okumaDakikasi } from "../src/content/masal.ts";

const q = (v: unknown): string => v === null || v === undefined ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const arr = (a: string[]) => `array[${a.map(q).join(",")}]::text[]`;
const js = (v: unknown) => (v === undefined ? "null" : `${q(JSON.stringify(v))}::jsonb`);
const o: string[] = ["-- OTOMATİK ÜRETİLDİ: npm run seed:build. Var olan kayıtların üzerine yazmaz.", "begin;"];

[["36-48", "36–48 ay"], ["48-60", "48–60 ay"], ["60-72", "60–72 ay"]].forEach(([id, n], i) => o.push(`insert into public.age_groups values (${q(id)},${q(n)},${i}) on conflict do nothing;`));
CATEGORIES.forEach((c, i) => {
  o.push(`insert into public.content_categories (slug,name,section,description,sort) values (${q(c.slug)},${q(c.name)},${q(c.section)},${q(c.desc)},${i}) on conflict do nothing;`);
  c.children.forEach(([s, n, d], j) => o.push(`insert into public.content_categories (parent_id,slug,name,section,description,sort) select id,${q(s)},${q(n)},${q(c.section)},${q(d)},${j} from public.content_categories where slug=${q(c.slug)} on conflict do nothing;`));
});
THEMES.forEach((t, i) => o.push(`insert into public.theme_packages (slug,name,summary,intro,goals,art,color,game_slug,stil,etiketler,grup,is_demo,sort) values (${q(t.slug)},${q(t.name)},${q(t.summary)},${q(t.intro)},${arr(t.goals)},${q(t.art)},${q(t.color)},${q(t.game)},${q(TEMA_SETLERI[t.slug].stil)},${arr(TEMA_SETLERI[t.slug].etiketler)},${q(TEMA_SETLERI[t.slug].grup)},true,${i}) on conflict do nothing;`));

const contentCats = new Set(CATEGORIES.flatMap((c) => [c.slug, ...c.children.map((x) => x[0])]));
[...GAME_CATS.map((c) => ({ ...c, mod: "tahta" })), ...LAB_CATS.map((c) => ({ ...c, mod: "laboratuvar" }))].forEach((c, i) => {
  for (const r of c.related) if (!contentCats.has(r)) throw new Error(`Oyun kategorisi ${c.slug}: içerik kategorisi yok: ${r}`);
  o.push(`insert into public.interactive_game_categories (slug,name,description,art,color,module,related,sort) values (${[c.slug, c.name, c.desc, c.art, c.color, c.mod].map(q).join(",")},${arr(c.related)},${i}) on conflict do nothing;`);
});
[...GAMES, ...LAB_SEED].forEach((g, i) => o.push(`insert into public.interactive_games (slug,name,summary,instruction,category_id,engine,age_groups,skill_area,duration_min,difficulty,is_premium,status,art,color,tags,guide,prepared_by,license_note,sort) select ${[g.slug, g.name, g.desc, g.how].map(q).join(",")},id,'hazir',${arr(g.ages)},${q(g.skill)},${g.min},'ayarlanir',${!ACIK_OYUNLAR.has(g.slug)},'yayinda',${q(g.art)},${q(g.color)},${arr(g.tags)},${js(g.guide)},'minikfikirler içerik ekibi','Özgün çizim ve yazılım. Sınıf içi kullanım içindir.',${i} from public.interactive_game_categories where slug=${q(g.cat)} on conflict do nothing;`));

// Sayfası olan materyallerde eksik sohbet sorusu ve fiziksel etkinlik önerisi tamamlanır.
/** Temanın ilk etiketi, o temaya da yakışan içeriklere eklenir (var olan kayıtlarda bunu 0012 yapar). */
const ekEtiket = (slug: string) => Object.entries(EK_ETIKET).flatMap(([t, l]) => (l.split(" ").includes(slug) ? [TEMA_SETLERI[t].etiketler[0]] : []));
const CONTENTS = [...LIB, ...ATOLYE].map((c) => ({ ...c, tags: [...new Set([...(c.tags ?? []), ...ekEtiket(c.slug)])] })).map((c) => (c.sheet && EK[c.sheet.g] ? { ...c, body: { ...EK[c.sheet.g], ...c.body } } : c));
const packs: ContentSeed[] = THEMES.map((t, i) => ({
  slug: `${t.slug}-tema-paketi`, title: `${t.name} Tema Paketi`, summary: t.summary + " Yedi alan etkinliği, aile katılımı ve değerlendirme.", cat: "gunluk-egitim-plani", theme: t.slug, section: "paket", type: "tema-paketi",
  ages: ["36-48", "48-60", "60-72"], tags: ["tema", "paket"], free: i === 0 || t.slug === "duygular", art: t.art, min: 300,
  body: { metin: t.intro, hedef: t.goals, alanlar: t.fields.split("\n").map((l) => { const [alan, baslik, metin] = l.split(">"); return { alan, baslik, metin }; }),
    uyarlama: "36-48 ay: etkinlikleri 10-15 dakikalık parçalara bölün, tek yönerge verin ve somut nesne kullanın. 48-60 ay: küçük grup çalışması ve basit kayıt tutma ekleyin. 60-72 ay: tahmin, karşılaştırma ve çocuğun planladığı adımlara daha çok yer verin." },
}));
const themeColor = Object.fromEntries(THEMES.map((t) => [t.slug, t.color]));
const all = [...packs, ...CONTENTS], seen = new Set<string>(), cats = contentCats;
all.forEach((c, i) => {
  if (seen.has(c.slug)) throw new Error("Yinelenen slug: " + c.slug); seen.add(c.slug);
  if (!cats.has(c.cat)) throw new Error("Kategori yok: " + c.cat);
  if (c.theme && !themeColor[c.theme]) throw new Error("Tema yok: " + c.theme);
  o.push(`with n as (insert into public.contents (slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,special_day,age_groups,tags,duration_min,is_premium,is_featured,is_demo,status,cover,prepared_by,license_note,published_at)
select ${[q(c.slug), q(c.title), q(c.summary)].join(",")},(select id from public.content_categories where slug=${q(c.cat)}),(select id from public.theme_packages where slug=${q(c.theme)}),${[q(c.section), q(c.skill), q(c.type), q(c.day)].join(",")},${arr(c.ages)},${arr(c.tags)},${q(c.min)},false,${!!c.feat},true,'yayinda',${js({ art: c.art, color: c.color ?? themeColor[c.theme ?? ""] ?? "#FDE9C9" })},'minikfikirler içerik ekibi (örnek kayıt)','Özgün metin ve çizim. Sınıf içi kullanım içindir; yeniden satılamaz ve toplu dağıtılamaz.',now() - interval '${i} minutes'
on conflict (slug) do nothing returning id) insert into public.content_details (content_id,body,sheet) select id,${js(c.body)},${js(c.sheet)} from n;`);
});
// Minik Atölye setleri yayımlanmadan eklenir: yönetici resimleriyle inceler, yayına kendisi alır.
MINIK_ATOLYE.forEach((c) => {
  const kit = KITLER.find((k) => k.slug === c.slug); if (kit?.kod !== c.kod) throw new Error("Atölye seti eşleşmiyor: " + c.slug);
  if (seen.has(c.slug)) throw new Error("Yinelenen slug: " + c.slug); seen.add(c.slug); if (!cats.has(c.kat) || !themeColor[c.tema]) throw new Error("Kategori ya da tema yok: " + c.slug);
  o.push(`with n as (insert into public.contents (slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,age_groups,tags,duration_min,is_premium,is_featured,is_demo,status,cover,prepared_by,license_note)
select ${[c.slug, c.title, c.ozet].map(q).join(",")},(select id from public.content_categories where slug=${q(c.kat)}),(select id from public.theme_packages where slug=${q(c.tema)}),'sanat',${q(c.alan)},${q(KIT_TURU)},${arr(c.yas ?? ["36-48", "48-60", "60-72"])},${arr(c.etiket)},${c.dk},${!c.ucretsiz},false,false,'yayina-hazir',${js({ color: kit.renk })},'minikfikirler içerik ekibi','Özgün tasarım, metin ve çizim. Sınıf içi kullanım içindir; yeniden satılamaz ve toplu dağıtılamaz.'
on conflict (slug) do nothing returning id) insert into public.content_details (content_id,body,sheet) select id,${js(c.body)},${js({ g: "atolye", set: c.kod })} from n;`);
});
// Masallar da yayımlanmadan eklenir: yönetici okur, dinler ve yayına kendisi alır.
MASALLAR.forEach((m) => {
  if (seen.has(m.slug)) throw new Error("Yinelenen slug: " + m.slug); seen.add(m.slug); if (m.tema && !themeColor[m.tema]) throw new Error("Tema yok: " + m.slug);
  o.push(`with n as (insert into public.contents (slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,age_groups,tags,duration_min,is_premium,is_featured,is_demo,status,cover,prepared_by,license_note)
select ${[m.slug, m.title, m.ozet].map(q).join(",")},(select id from public.content_categories where slug='hikayeler'),(select id from public.theme_packages where slug=${q(m.tema)}),${q(m.tema ? "hikaye" : undefined)},'Türkçe',${q(MASAL_TURU)},${arr(m.yas)},${arr(m.etiket)},${okumaDakikasi(m.masal)},${!m.ucretsiz},false,false,'yayina-hazir',${js({ art: m.art, color: m.renk, masal: m.kapak })},'minikfikirler içerik ekibi',${q(m.masal.tur === "halk" ? "Eski bir halk anlatısının özgün yeniden yazımı. Metin ve resimler sınıf içi kullanım içindir; yeniden satılamaz ve toplu dağıtılamaz." : "Özgün metin ve resimler. Sınıf içi kullanım içindir; yeniden satılamaz ve toplu dağıtılamaz.")}
on conflict (slug) do nothing returning id) insert into public.content_details (content_id,body) select id,${js({ ...m.ek, sorular: m.masal.sonra, masal: m.masal })} from n;`);
});
// Boyama sayfaları da yayımlanmadan eklenir: yönetici resimleriyle inceler ve yayına kendisi alır.
BOYAMALAR.forEach((b) => {
  const s = (SAYFALAR as Record<string, { yas: string; tur: string; d?: number }>)[b.kod]; if (!s || s.yas !== b.yas || s.tur !== b.tur) throw new Error("Boyama sayfası eşleşmiyor: " + b.kod); if (seen.has(b.slug)) throw new Error("Yinelenen slug: " + b.slug); seen.add(b.slug); if (!themeColor[b.tema]) throw new Error("Tema yok: " + b.slug);
  o.push(`with n as (insert into public.contents (slug,title,summary,category_id,theme_id,theme_section,skill_area,material_type,age_groups,tags,duration_min,is_premium,is_featured,is_demo,status,cover,prepared_by,license_note)
select ${[b.slug, b.title, b.ozet].map(q).join(",")},(select id from public.content_categories where slug='boyama'),(select id from public.theme_packages where slug=${q(b.tema)}),'sanat',${q(b.alan)},${q(BOYAMA_TURU)},${arr([b.yas])},${arr(b.etiket)},${b.dk},${!b.ucretsiz},false,false,'yayina-hazir',${js({ color: themeColor[b.tema], boyama: { kod: b.kod, tur: b.tur, ...(s.d ? { d: 1 } : {}), ...(b.ucretsiz ? { s: 1 } : {}) } })},'minikfikirler içerik ekibi','Özgün tasarım, metin ve çizim. Sınıf içi kullanım içindir; yeniden satılamaz ve toplu dağıtılamaz.'
on conflict (slug) do nothing returning id) insert into public.content_details (content_id,body) select id,${js(b.body)} from n;`);
});
// Daha önce kurulmuş örnek kayıtlara yalnızca eksik alanlar eklenir; var olan metne dokunulmaz.
LIB.filter((c) => c.sheet && EK[c.sheet.g]).forEach((c) => o.push(`update public.content_details d set body = ${js(EK[c.sheet!.g])} || d.body from public.contents c where c.id = d.content_id and c.slug = ${q(c.slug)} and c.is_demo and not d.body ? 'fiziksel';`));
o.push(`insert into public.membership_plans (slug,name,description,price_kurus,interval_months) values ('aylik','Premium Aylık','Tüm içerik ve araçlara 1 ay erişim',9900,1) on conflict do nothing;`);
const settings: [string, unknown, boolean][] = [
  ["site", { ad: "minikfikirler.com", aciklama: "Okul öncesi öğretmenleri için planlama, materyal, tasarım ve oyun platformu.", iletisim: "", instagram: "", youtube: "", facebook: "" }, true],
  ["seo", { baslik: "Okul Öncesi Etkinlikleri, Boyama ve Planlar", aciklama: "Okul öncesi etkinlikleri, boyama ve çalışma sayfaları, günlük plan örnekleri, pano ve akıllı tahta oyunları. 3-6 yaşa uygun, PDF indirip yazdırın." }, true],
  ["anasayfa", { baslik: "Okul öncesi etkinlikleri, planlar ve oyunlar tek yerde", metin: "Boyama ve çalışma sayfalarını PDF indirin, günlük planınızı hazırlayın, sınıf panonuzu tasarlayın ve akıllı tahtada çocuklarla oynayın." }, true],
  ["bakim", { acik: false, mesaj: "Kısa bir bakım çalışması yapıyoruz. Birazdan buradayız." }, true],
  ["odeme", { saglayici: "", test: true }, false], ["ucretsiz_limitler", { plans: 5, user_designs: 3, teacher_documents: 5, user_stories: 3, user_games: 3, activities: 5 }, true],
  ["ai_limitler", { kullanici_gunluk: 10, kullanici_aylik: 100, genel_gunluk: 500, genel_aylik: 10000 }, false], ["eposta", { sunucu: "", port: 587, kullanici: "", gonderen: "" }, false],
];
settings.forEach(([k, v, p]) => o.push(`insert into public.system_settings (key,value,is_public) values (${q(k)},${js(v)},${p}) on conflict do nothing;`));
["anthropic", "openai", "gemini"].forEach((p) => o.push(`insert into public.ai_provider_settings (provider) values (${q(p)}) on conflict do nothing;`));
// Resmî program: taslak sürüm olarak, bütün kayıtlar "doğrulama bekliyor" durumunda eklenir. Sürümde kayıt varsa dokunulmaz.
const mm = JSON.parse(readFileSync("supabase/curriculum/okul-oncesi-2026.json", "utf8")) as { surum: Record<string, string>; satirlar: object[] }, s = mm.surum;
o.push(`insert into public.curriculum_versions (name,version,source_url,document_url,document_name,document_sha256,publication_date,accessed_at,notes) values (${[s.ad, s.surum, s.kaynak_url, s.belge_url, s.belge_adi, s.belge_sha256, s.yayin_tarihi, s.erisim_tarihi, s.notlar].map(q).join(",")}) on conflict do nothing;`);
o.push(`select public.curriculum_apply(v.id, ${js(mm.satirlar)}) from public.curriculum_versions v where v.name=${q(s.ad)} and v.version=${q(s.surum)} and v.status='taslak' and not exists (select 1 from public.curriculum_domains d where d.curriculum_version_id=v.id);`);
// Oyun, masal ve boyama sayfalarının program eşleştirme önerileri: yalnızca hiç eşleştirmesi olmayana, "uzman incelemesinde" durumunda eklenir. Bir kodu bile sürümde bulunmayan öneri hiç eklenmez.
const oneriler = [...OYUN_ONERILERI.map((x) => ({ ...x, icerik: false })), ...MASALLAR.map((m) => ({ slug: m.slug, ...maarifOneri(m.maarif), icerik: true })), ...BOYAMALAR.map((b) => ({ slug: b.slug, ...maarifOneri(b.maarif), icerik: true }))];
o.push(`do $mf$ declare r record; sid uuid; n integer; begin
  for r in select v.id as ver, ct.id as cid, x.* from public.curriculum_versions v cross join jsonb_to_recordset(${js(oneriler)}) as x(slug text, bilesen jsonb, oge jsonb, neden text, icerik boolean) left join public.interactive_games g on not x.icerik and g.slug = x.slug left join public.contents ct on x.icerik and ct.slug = x.slug
    where v.name = ${q(s.ad)} and v.version = ${q(s.surum)} and v.status <> 'arsiv' and (g.id is not null or ct.id is not null) and not exists (select 1 from public.content_curriculum_sets c where c.curriculum_version_id = v.id and case when x.icerik then c.content_id = ct.id else c.game_slug = x.slug end) loop
    insert into public.content_curriculum_sets (curriculum_version_id, game_slug, content_id, status, note) values (r.ver, case when r.icerik then null else r.slug end, r.cid, 'bekliyor', r.neden) returning id into sid;
    insert into public.content_curriculum_mappings (set_id, process_component_id) select sid, c.id from jsonb_array_elements(r.bilesen) b join public.curriculum_learning_outcomes lo on lo.curriculum_version_id = r.ver and lo.code = b ->> 0 and lo.status <> 'pasif' join public.curriculum_age_groups a on a.curriculum_version_id = r.ver and a.code = b ->> 1 join public.curriculum_process_components c on c.learning_outcome_id = lo.id and c.age_group_id = a.id and c.code = b ->> 2 and c.status <> 'pasif';
    get diagnostics n = row_count; if n <> jsonb_array_length(r.bilesen) then delete from public.content_curriculum_sets where id = sid; raise notice 'Eşleştirme önerisi atlandı: %', r.slug; continue; end if;
    insert into public.content_curriculum_mappings (set_id, item_id) select sid, i.id from jsonb_array_elements(r.oge) b join public.curriculum_items i on i.curriculum_version_id = r.ver and i.kind = b ->> 0 and case when i.kind = 'kavram' then i.name else i.code end = b ->> 1 and i.status <> 'pasif';
    get diagnostics n = row_count; if n <> jsonb_array_length(r.oge) then delete from public.content_curriculum_sets where id = sid; raise notice 'Eşleştirme önerisi atlandı: %', r.slug; continue; end if;
    insert into public.content_curriculum_mappings (set_id, learning_outcome_id) select distinct sid, c.learning_outcome_id from public.content_curriculum_mappings m join public.curriculum_process_components c on c.id = m.process_component_id where m.set_id = sid;
    update public.content_curriculum_sets set status = 'incelemede' where id = sid;
  end loop;
end $mf$;`);
o.push("commit;", "");
writeFileSync("supabase/seed.sql", o.join("\n"));
console.log(`${all.length} içerik, ${MINIK_ATOLYE.length} atölye seti, ${MASALLAR.length} masal, ${BOYAMALAR.length} boyama sayfası, ${THEMES.length} tema, ${GAMES.length} oyun, ${LAB_SEED.length} laboratuvar etkinliği, ${mm.satirlar.length} resmî program satırı, ${oneriler.length} eşleştirme önerisi`);
