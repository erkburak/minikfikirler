import { beforeAll, describe, expect, it } from "vitest";
import { createDb, as } from "../scripts/local-db.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any, v1: string, content: string, content2: string;
const T = "00000000-0000-4000-8000-00000000000a", ED = "00000000-0000-4000-8000-0000000000ed", UZ = "00000000-0000-4000-8000-0000000000fa", ADM = "00000000-0000-4000-8000-0000000000ad";
const q = async (uid: string | null, sql: string, p: any[] = []) => (await as(db, uid ? "authenticated" : "anon", uid, (tx: any) => tx.query(sql, p))).rows as any[];
const one = async (sql: string, p: any[] = []) => (await db.query(sql, p)).rows[0];
const rows = (son = "Bakar", ek: any[] = []) => [{ tur: "yas-grubu", kod: "48-60", ad: "48-60 ay" }, { tur: "alan-becerisi", kod: "X", ad: "Beceri", alan: "Fen", sayfa: 1 }, { tur: "ogrenme-ciktisi", kod: "X.1", ad: "Çıktı bir", ust: "X", sayfa: 2 }, { tur: "ogrenme-ciktisi", kod: "X.1", ad: "Çıktı bir", yas: "48-60", sayfa: 2 }, { tur: "ogrenme-ciktisi", kod: "X.2", ad: "Çıktı iki", ust: "X", sayfa: 2 }, { tur: "surec-bileseni", kod: "a", ad: son, ust: "X.1", yas: "48-60", sayfa: 3 }, { tur: "deger", kod: "D1", ad: "Adalet", sayfa: 4 }, { tur: "deger", kod: "D1.1", ad: "Alt", ust: "D1", sayfa: 4 }, ...ek];
const version = async (v: string) => (await q(ADM, "insert into curriculum_versions (name,version,source_url,document_name,accessed_at) values ('Program',$1,'https://ornek.test','Belge','2026-01-01') returning id", [v]))[0].id as string;
const load = async (v: string, r: any[]) => { const id = (await q(ADM, "insert into curriculum_imports (curriculum_version_id,file_name,rows,report) values ($1,'a.csv',$2,'{}') returning id", [v, JSON.stringify(r)]))[0].id; await q(ADM, "select curriculum_apply_import($1)", [id]); return id; };
const dump = async (uid: string | null, v: string) => (await q(uid, "select curriculum_dump($1) d", [v]))[0].d as any[];
const verifyAll = async (v: string) => { const d = await dump(ADM, v); for (const [k, f] of [["alan-becerisi", (r: any) => r.tur === "alan-becerisi"], ["ogrenme-ciktisi", (r: any) => r.tur === "ogrenme-ciktisi" && !r.yas], ["cikti-yas", (r: any) => r.tur === "ogrenme-ciktisi" && r.yas], ["surec-bileseni", (r: any) => r.tur === "surec-bileseni"], ["oge", (r: any) => r.tur === "deger"]] as const) await q(ADM, "select curriculum_verify($1,$2,'dogrulandi')", [k, d.filter(f).map((r) => r.id)]); };
const idOf = async (v: string, tur: string, kod: string) => (await dump(ADM, v)).find((r) => r.tur === tur && r.kod === kod && (tur !== "ogrenme-ciktisi" || !r.yas)).id;
const map = (uid: string, ref: string, v: string, o: string[], c: string[] = [], i: string[] = [], submit = true) => q(uid, "select curriculum_save_mapping('icerik',$1,$2,$3,$4,$5,'',$6) id", [ref, v, o, c, i, submit]).then((r) => r[0].id);
const st = async (id: string) => (await one("select status from content_curriculum_sets where id=$1", [id])).status;

beforeAll(async () => {
  db = await createDb({ seed: false });
  await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ${[T, ED, UZ, ADM].map((x, i) => `('${x}','u${i}@x.test','{}')`)}`);
  await db.query(`update profiles set role = case id when '${ED}' then 'editor' when '${UZ}' then 'uzman' when '${ADM}' then 'admin' else 'teacher' end`);
  const cat = (await one("insert into content_categories (slug,name,section) values ('b','B','etkinlikler') returning id")).id, mk = async (s: string) => (await one("insert into contents (slug,title,category_id,is_premium,status,age_groups) values ($1,$1,$2,false,'yayinda','{48-60}') returning id", [s, cat])).id;
  content = await mk("bir"); content2 = await mk("iki"); v1 = await version("1"); await load(v1, rows());
}, 60000);

describe("resmî kayıtlar", () => {
  it("aktarılan kayıt doğrulanmadan öğretmene görünmez; taslak sürüm gizlidir", async () => {
    expect((await dump(ADM, v1)).filter((r) => r.tur !== "yas-grubu").every((r) => r.durum === "bekliyor")).toBe(true);
    expect(await dump(T, v1)).toEqual([]); expect(await q(T, "select id from curriculum_versions")).toEqual([]);
    await expect(q(ADM, "select curriculum_set_version_status($1,'aktif')", [v1])).rejects.toThrow(/DOGRULANMIS_CIKTI_YOK/);
  });
  it("öğretmen, editör ve uzman resmî kaydı değiştiremez, doğrulayamaz, aktaramaz", async () => {
    for (const u of [T, ED, UZ]) {
      expect(await q(u, "update curriculum_domains set name='x' returning id")).toEqual([]); expect(await q(u, "delete from curriculum_items returning id")).toEqual([]);
      await expect(q(u, "insert into curriculum_domains (curriculum_version_id,code,area,name) values ($1,'Z','Fen','Z')", [v1])).rejects.toThrow(/row-level/);
      await expect(q(u, "select curriculum_verify('oge','{}','dogrulandi')")).rejects.toThrow(/YETKISIZ/); await expect(q(u, "select curriculum_set_version_status($1,'aktif')", [v1])).rejects.toThrow(/YETKISIZ/);
      await expect(q(u, "insert into curriculum_imports (curriculum_version_id,file_name,rows,report) values ($1,'a','[]','{}')", [v1])).rejects.toThrow(/row-level/);
      await expect(q(u, "insert into storage.objects (bucket_id,name) values ('mufredat','x.pdf')")).rejects.toThrow(/row-level/);
    }
    for (const f of ["curriculum_dump($1)", "curriculum_set_version_status($1,'aktif')"]) if (!f.includes("dump")) await expect(q(null, `select ${f}`, [v1])).rejects.toThrow(/permission denied/);
    await expect(q(ADM, "select curriculum_apply($1,'[]')", [v1])).rejects.toThrow(/permission denied/);
  });
  it("durum, yönetici tarafından bile doğrudan yazılamaz", () => expect(q(ADM, "update curriculum_domains set status='dogrulandi'")).rejects.toThrow(/permission denied/));
  it("doğrulanıp etkinleşince öğretmen okur; metin değişirse yeniden doğrulama ister", async () => {
    await verifyAll(v1); await q(ADM, "select curriculum_set_version_status($1,'aktif')", [v1]); expect((await dump(T, v1)).length).toBe(8);
    await q(ADM, "update curriculum_outcome_ages set title='Başka'"); expect((await dump(T, v1)).length).toBe(7); await load(v1, rows()); expect((await dump(ADM, v1)).filter((r) => r.durum === "bekliyor").length).toBe(1); await verifyAll(v1); expect((await dump(T, v1)).length).toBe(8);
  });
  it("yayımlanmış sürümün kaydı silinemez, aktarım ikinci kez uygulanamaz", async () => {
    await expect(q(ADM, "delete from curriculum_items")).rejects.toThrow(/SURUM_SILINEMEZ/); await expect(q(ADM, "delete from curriculum_versions where id=$1", [v1])).rejects.toThrow(/SURUM_SILINEMEZ/);
    const i = await load(v1, rows()); await expect(q(ADM, "select curriculum_apply_import($1)", [i])).rejects.toThrow();
  });
  it("işlemler kayda geçer", async () => expect((await one("select count(*)::int n from audit_logs where actor_id=$1 and entity like 'curriculum_%'", [ADM])).n).toBeGreaterThan(3));
});

describe("eşleştirme ve uzman onayı", () => {
  let set: string;
  it("öğretmen eşleştiremez; editör gönderir ama onaylayamaz; uzman onaylar", async () => {
    const o = await idOf(v1, "ogrenme-ciktisi", "X.1"), c = await idOf(v1, "surec-bileseni", "a"), d = await idOf(v1, "deger", "D1.1");
    await expect(map(T, content, v1, [o])).rejects.toThrow(/YETKISIZ/); set = await map(ED, content, v1, [], [c], [d]);
    expect((await one("select count(*)::int n from content_curriculum_mappings where set_id=$1 and learning_outcome_id=$2", [set, o])).n).toBe(1);
    expect(await q(T, "select id from content_curriculum_sets")).toEqual([]); expect(await q(T, "select id from content_curriculum_mappings")).toEqual([]);
    await expect(q(ED, "select curriculum_review($1,'onaylandi','')", [set])).rejects.toThrow(/YETKISIZ/); await expect(q(ED, "update content_curriculum_sets set status='onaylandi'")).rejects.toThrow(/permission denied/);
    await expect(q(UZ, "select curriculum_review($1,'revizyon','')", [set])).rejects.toThrow(/NOT_GEREKLI/); await q(UZ, "select curriculum_review($1,'onaylandi','')", [set]);
    expect(await one("select status, mapped_by, reviewed_by from content_curriculum_sets where id=$1", [set])).toEqual({ status: "onaylandi", mapped_by: ED, reviewed_by: UZ });
    expect((await q(T, "select content_id from curriculum_targets($1,null,'{}')", [[o]])).map((r) => r.content_id)).toEqual([content]);
    expect((await q(T, "select content_id from curriculum_targets('{}',null,$1)", [[await idOf(v1, "deger", "D1")]])).length).toBe(1);
    expect(await q(T, "select content_id from curriculum_targets($1,null,'{}')", [[await idOf(v1, "ogrenme-ciktisi", "X.2")]])).toEqual([]);
  });
  it("eşleştirme veya yaş grubu değişince onay düşer", async () => {
    const o = await idOf(v1, "ogrenme-ciktisi", "X.1"), o2 = await idOf(v1, "ogrenme-ciktisi", "X.2"); await map(ED, content, v1, [o, o2]); expect(await st(set)).toBe("incelemede"); await q(UZ, "select curriculum_review($1,'onaylandi','')", [set]);
    await db.query("update contents set age_groups='{36-48}' where id=$1", [content]); expect(await st(set)).toBe("bekliyor"); expect(await q(T, "select id from content_curriculum_sets")).toEqual([]);
    await map(ED, content, v1, [o, o2]); await q(UZ, "select curriculum_review($1,'onaylandi','')", [set]);
  });
  it("doğrulanmamış kayda dayanan eşleştirme onaylanamaz", async () => {
    const o = await idOf(v1, "ogrenme-ciktisi", "X.2"); await q(ADM, "select curriculum_verify('ogrenme-ciktisi',$1,'bekliyor')", [[o]]); const s = await map(ED, content2, v1, [o]);
    await expect(q(UZ, "select curriculum_review($1,'onaylandi','')", [s])).rejects.toThrow(/KAYIT_DOGRULANMAMIS/); await q(ADM, "select curriculum_verify('ogrenme-ciktisi',$1,'dogrulandi')", [[o]]); await q(UZ, "select curriculum_review($1,'revizyon','Açıklama ekleyin')", [s]); expect(await st(s)).toBe("revizyon");
  });
  it("yeni sürüm eskisini silmez, onayı taşımaz, karşılığı olmayanı bildirir", async () => {
    const v2 = await version("2"); await load(v2, rows("İnceler").filter((r) => r.kod !== "X.2")); await verifyAll(v2); await expect(map(ED, content, v2, [await idOf(v1, "ogrenme-ciktisi", "X.1")])).rejects.toThrow(/SURUM_UYUSMUYOR/);
    await q(ADM, "select curriculum_set_version_status($1,'aktif')", [v2]); expect((await one("select status from curriculum_versions where id=$1", [v1])).status).toBe("arsiv");
    expect(await st(set)).toBe("onaylandi"); expect(await q(T, "select content_id from curriculum_targets('{}',null,'{}')")).toEqual([]);
    expect((await q(ED, "select curriculum_carry($1,$2) n", [set, v2]))[0].n).toBe(1); const s2 = (await one("select id from content_curriculum_sets where content_id=$1 and curriculum_version_id=$2", [content, v2])).id;
    expect(await st(s2)).toBe("bekliyor"); expect(await st(set)).toBe("onaylandi"); await expect(q(ED, "select curriculum_carry($1,$2)", [set, v2])).rejects.toThrow(/ZATEN_VAR/); await expect(map(ED, content2, v1, [await idOf(v1, "ogrenme-ciktisi", "X.1")])).rejects.toThrow(/SURUM_ARSIV/);
  });
});
