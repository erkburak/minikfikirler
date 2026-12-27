import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb } from "../scripts/local-db.mjs";
/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any, free: string, prem: string, draft: string, V: string; const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ADM = "00000000-0000-4000-8000-0000000000ad", ED = "00000000-0000-4000-8000-0000000000ed";
const q = async (uid: string | null, sql: string, p: any[] = []) => (await as(db, uid ? "authenticated" : "anon", uid, (tx: any) => tx.query(sql, p))).rows as any[];
beforeAll(async () => {
  db = await createDb({ seed: false }); await db.query(`insert into auth.users (id,email,raw_user_meta_data) values ('${A}','a@x.test','{}'),('${B}','b@x.test','{}'),('${ADM}','adm@x.test','{}'),('${ED}','ed@x.test','{}')`); await db.query(`update profiles set role='admin' where id='${ADM}'`); await db.query(`update profiles set role='editor' where id='${ED}'`);
  const cat = (await db.query("insert into interactive_game_categories (slug,name) values ('k','K') returning id")).rows[0].id, mk = async (slug: string, p: boolean, st: string) => { const id = (await db.query("insert into interactive_games (slug,name,category_id,is_premium,status,age_groups) values ($1,$1,$2,$3,$4,'{48-60}') returning id", [slug, cat, p, st])).rows[0].id; await db.query(`insert into interactive_game_data values ($1,'{"tur":"secme"}')`, [id]); await db.query("insert into storage.objects (bucket_id,name) values ('oyun-dosyalari',$1)", [`yayin/${id}/a.png`]); return id; };
  free = await mk("acik", false, "yayinda"); prem = await mk("kilitli", true, "yayinda"); draft = await mk("taslak-oyun", false, "taslak");
  await db.query(`insert into system_settings (key,value) values ('ucretsiz_limitler','{"user_games":2}')`); V = (await db.query("insert into curriculum_versions (name,version,source_url,document_name,status,accessed_at) values ('Program','2026','https://x.test','Belge','aktif',now()) returning id")).rows[0].id;
}, 60000);
const see = async (u: string | null, id: string) => [(await q(u, "select 1 from interactive_game_data where game_id=$1", [id])).length, (await q(u, "select 1 from storage.objects where name=$1", [`yayin/${id}/a.png`])).length];
describe("oyun kataloğu", () => {
  it("taslak görünmez; premium oyunun verisi ve dosyası yalnızca üyeye açılır", async () => {
    expect((await q(null, "select slug from interactive_games order by 1")).map((r) => r.slug)).toEqual(["acik", "kilitli"]);
    for (const u of [null, A]) { expect(await see(u, free)).toEqual([1, 1]); expect(await see(u, prem)).toEqual([0, 0]); expect(await see(u, draft)).toEqual([0, 0]); }
    await q(ADM, "select admin_set_membership($1, now() + interval '1 day')", [A]); expect(await see(A, prem)).toEqual([1, 1]); expect(await see(A, draft)).toEqual([0, 0]); await q(ADM, "select admin_set_membership($1, now() - interval '1 day')", [A]); expect(await see(A, prem)).toEqual([0, 0]);
  });
  it("öğretmen kataloğu, veriyi, kategoriyi ve katalog dosyasını değiştiremez", async () => {
    expect(await q(A, "update interactive_games set is_premium=false returning id")).toEqual([]); expect(await q(A, "delete from interactive_games returning id")).toEqual([]); expect(await q(A, "update interactive_game_data set data='{}' returning game_id")).toEqual([]); expect(await q(A, "update interactive_game_categories set name='x' returning id")).toEqual([]);
    await expect(q(A, "insert into interactive_games (slug,name,category_id) select 'x','xx',id from interactive_game_categories")).rejects.toThrow(/row-level/); await expect(q(A, "insert into storage.objects (bucket_id,name,owner) values ('oyun-dosyalari',$1,$2)", [`yayin/${free}/x.png`, A])).rejects.toThrow(/row-level/); await expect(q(null, "insert into game_favorites (game_id) values ($1)", [free])).rejects.toThrow();
  });
  it("editör düzenler ama silemez; adres değişmez, sürüm artar, işlem kayda geçer", async () => {
    expect(await q(ED, "delete from interactive_games where id=$1 returning id", [draft])).toEqual([]); const r = await q(ED, "update interactive_games set name='Yeni ad' where id=$1 returning revision", [draft]); expect(r[0].revision).toBe(2);
    await expect(q(ADM, "update interactive_games set slug='baska' where id=$1", [draft])).rejects.toThrow(/OYUN_ADRESI/); expect((await db.query("select 1 from audit_logs where actor_id=$1", [ED])).rows.length).toBeGreaterThan(0);
    await db.query("update interactive_games set status=status where id=$1", [draft]); expect((await db.query("select revision from interactive_games where id=$1", [draft])).rows[0].revision).toBe(2);
  });
  it("eşleştirme var olmayan oyuna yazılamaz; yaş veya içerik değişince onay düşer", async () => {
    const st = async () => (await db.query("select status from content_curriculum_sets where game_slug='acik'")).rows[0]?.status; await expect(db.query("insert into content_curriculum_sets (curriculum_version_id,game_slug) values ($1,'yok')", [V])).rejects.toThrow(/HEDEF_YOK/);
    await db.query("insert into content_curriculum_sets (curriculum_version_id,game_slug,status) values ($1,'acik','onaylandi')", [V]); expect((await q(null, "select 1 from content_curriculum_sets where game_slug='acik'")).length).toBe(1);
    await db.query("update interactive_games set summary='değişti' where slug='acik'"); expect(await st()).toBe("onaylandi"); await db.query("update interactive_games set age_groups='{36-48}' where slug='acik'"); expect(await st()).toBe("bekliyor"); expect((await q(A, "select 1 from content_curriculum_sets where game_slug='acik'")).length).toBe(0);
    await db.query("update content_curriculum_sets set status='onaylandi' where game_slug='acik'"); await db.query(`update interactive_game_data set data='{"tur":"secme","a":1}' where game_id=$1`, [free]); expect(await st()).toBe("bekliyor");
    await db.query("insert into content_curriculum_sets (curriculum_version_id,game_slug,status) values ($1,'taslak-oyun','onaylandi')", [V]); expect((await q(A, "select 1 from content_curriculum_sets where game_slug='taslak-oyun'")).length).toBe(0);
  });
});
describe("öğretmenin oyunları", () => {
  it("yalnızca sahibi görür ve değiştirir; yönetici dahil başkası göremez; ücretsiz sınır uygulanır", async () => {
    const add = (u: string) => q(u, "insert into user_games (kind,title) values ('secme','Benim') returning id"), id = (await add(A))[0].id; for (const u of [B, ADM, null]) expect(u ? await q(u, "select 1 from user_games where id=$1", [id]) : []).toEqual([]); await expect(q(null, "select 1 from user_games")).rejects.toThrow(/permission denied/);
    expect(await q(B, "update user_games set title='x' where id=$1 returning id", [id])).toEqual([]); expect(await q(B, "delete from user_games where id=$1 returning id", [id])).toEqual([]); await expect(q(B, "insert into user_games (user_id,kind,title) values ($1,'secme','x')", [A])).rejects.toThrow(/row-level/);
    await add(A); await expect(add(A)).rejects.toThrow(/UCRETSIZ_LIMIT/);
  });
  it("yüklenen dosyayı başka öğretmen, yönetici ve ziyaretçi okuyamaz", async () => {
    await q(A, "insert into storage.objects (bucket_id,name,owner) values ('oyun-dosyalari',$1,$2)", [`${A}/f.png`, A]); expect((await q(A, "select 1 from storage.objects where name=$1", [`${A}/f.png`])).length).toBe(1); for (const u of [B, ADM, null]) expect((await q(u, "select 1 from storage.objects where name=$1", [`${A}/f.png`])).length).toBe(0); await expect(q(B, "insert into storage.objects (bucket_id,name,owner) values ('oyun-dosyalari',$1,$2)", [`${A}/g.png`, B])).rejects.toThrow(/row-level/);
  });
  it("favoriler kişiye özeldir; askıdaki hesap yazamaz", async () => {
    await q(A, "insert into game_favorites (game_id) values ($1)", [free]); expect((await q(B, "select 1 from game_favorites")).length).toBe(0); await q(ADM, "select admin_set_user($1,'teacher','suspended')", [B]); await expect(q(B, "insert into game_favorites (game_id) values ($1)", [free])).rejects.toThrow(/row-level/); await expect(q(B, "insert into user_games (kind,title) values ('secme','x')")).rejects.toThrow(/row-level/);
  });
});
describe("laboratuvar bölümü", () => {
  let lab: string, L: string; const st = async () => (await db.query("select status, reviewed_by from content_curriculum_sets where game_slug='lab-hazir'")).rows[0], onay = () => db.query("update content_curriculum_sets set status='onaylandi' where game_slug='lab-hazir'");
  beforeAll(async () => {
    lab = (await db.query("insert into interactive_game_categories (slug,name,module) values ('lab','L','laboratuvar') returning id")).rows[0].id;
    L = (await db.query("insert into interactive_games (slug,name,category_id,status,age_groups,engine) values ('lab-hazir','Hazır',$1,'yayinda','{48-60}','hazir') returning id", [lab])).rows[0].id;
    await db.query("insert into content_curriculum_sets (game_slug,curriculum_version_id,status) values ('lab-hazir',$1,'onaylandi')", [V]);
  });
  it("eski kategoriler tahtada kalır; bölüm değişmez", async () => {
    expect((await db.query("select module from interactive_game_categories where slug='k'")).rows[0].module).toBe("tahta");
    await expect(q(ED, "update interactive_games set category_id=$1 where slug='acik'", [lab])).rejects.toThrow(/OYUN_BOLUMU/); await expect(q(ED, "update interactive_game_categories set module='tahta' where id=$1", [lab])).rejects.toThrow(/OYUN_BOLUMU/);
    await expect(db.query("insert into interactive_game_categories (slug,name,module) values ('z','Z','baska')")).rejects.toThrow(/check/);
  });
  it("sayfa eklemek ve kaldırmak onayı düşürür ama eşleştirmeyi silmez; öğretmen yapamaz", async () => {
    await expect(q(A, "insert into interactive_game_data values ($1,'{}')", [L])).rejects.toThrow(/row-level/);
    await q(ED, `insert into interactive_game_data values ($1,'{"sayfalar":{}}')`, [L]); expect((await st()).status).toBe("bekliyor"); await onay();
    expect(await q(A, "delete from interactive_game_data where game_id=$1 returning game_id", [L])).toEqual([]); expect((await st()).status).toBe("onaylandi");
    await q(ED, "delete from interactive_game_data where game_id=$1", [L]); expect((await st()).status).toBe("bekliyor");
    expect((await db.query("select revision from interactive_games where id=$1", [L])).rows[0].revision).toBeGreaterThan(2);
  });
});
