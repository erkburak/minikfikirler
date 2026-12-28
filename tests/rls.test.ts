import { beforeAll, describe, expect, it } from "vitest";
import { createDb, as } from "../scripts/local-db.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let db: any;
const A = "00000000-0000-4000-8000-00000000000a", B = "00000000-0000-4000-8000-00000000000b", ADM = "00000000-0000-4000-8000-0000000000ad";
const q = async (role: string, uid: string | null, sql: string, p: any[] = []) =>
  (await as(db, role, uid, (tx: any) => tx.query(sql, p))).rows as any[];
let free: string, prem: string, draft: string;

beforeAll(async () => {
  db = await createDb({ seed: false });
  await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ('${A}','a@x.test','{"full_name":"A","role":"admin"}'),('${B}','b@x.test','{}'),('${ADM}','adm@x.test','{}')`);
  await db.query(`update profiles set role='admin' where id='${ADM}'`);
  const cat = (await db.query(`insert into content_categories (slug,name,section) values ('boyama','Boyama Çalışmaları','etkinlikler') returning id`)).rows[0].id;
  const mk = async (slug: string, p: boolean, st: string) => {
    const id = (await db.query(`insert into contents (slug,title,category_id,is_premium,status,tags) values ($1,$2,$3,$4,$5,'{ağaç,İLKBAHAR}') returning id`, [slug, "Işıltılı " + slug, cat, p, st])).rows[0].id;
    await db.query(`insert into content_details (content_id, body) values ($1,'{"gizli":1}')`, [id]);
    await db.query(`insert into content_files (content_id, path, file_name) values ($1,$2,'a.pdf')`, [id, id + "/a.pdf"]);
    await db.query(`insert into storage.objects (bucket_id, name) values ('icerik-dosyalari',$1)`, [id + "/a.pdf"]);
    return id;
  };
  free = await mk("ucretsiz", false, "yayinda"); prem = await mk("premium", true, "yayinda"); draft = await mk("taslak", false, "taslak");
  await db.query(`insert into system_settings (key,value) values ('ucretsiz_limitler','{"plans":2}'),('gizli','1')`);
  await db.query(`insert into secret_settings (key,ciphertext) values ('ai:openai','x')`);
}, 60000);

describe("içerik erişimi", () => {
  it("ziyaretçi yalnızca yayındaki içeriği ve ücretsiz gövdeyi görür", async () => {
    expect((await q("anon", null, "select slug from contents order by 1")).map((r) => r.slug)).toEqual(["premium", "ucretsiz"]);
    expect((await q("anon", null, "select content_id from content_details")).map((r) => r.content_id)).toEqual([free]);
  });
  it("ücretsiz üye premium gövde, dosya kaydı ve storage nesnesine ulaşamaz; premium üye ulaşır", async () => {
    const see = async () => [
      (await q("authenticated", A, "select 1 from content_details where content_id=$1", [prem])).length,
      (await q("authenticated", A, "select 1 from content_files where content_id=$1", [prem])).length,
      (await q("authenticated", A, "select 1 from storage.objects where name=$1", [prem + "/a.pdf"])).length];
    expect(await see()).toEqual([0, 0, 0]);
    await q("authenticated", ADM, "select admin_set_membership($1, now() + interval '1 day')", [A]);
    expect(await see()).toEqual([1, 1, 1]);
    await q("authenticated", ADM, "select admin_set_user($1,'teacher','suspended')", [A]);
    expect(await see()).toEqual([0, 0, 0]);
    await q("authenticated", ADM, "select admin_set_user($1,'teacher','active')", [A]);
    await q("authenticated", ADM, "select admin_set_membership($1, now() - interval '1 day')", [A]);
    expect(await see()).toEqual([0, 0, 0]);
  });
  it("öğretmen taslağı göremez ve içerik yazamaz", async () => {
    expect(await q("authenticated", A, "select 1 from contents where id=$1", [draft])).toEqual([]);
    expect(await q("authenticated", A, "update contents set is_premium=false returning id")).toEqual([]);
    await expect(q("authenticated", A, "insert into content_categories (slug,name,section) values ('x','x','planlar')")).rejects.toThrow(/row-level/);
  });
  it("Türkçe harfe duyarsız arama metni üretir", async () => {
    const r = await q("anon", null, "select search_text from contents where id=$1", [free]);
    expect(r[0].search_text).toContain("isiltili"); expect(r[0].search_text).toContain("ilkbahar"); expect(r[0].search_text).toContain("boyama calismalari");
  });
});

describe("yetki yükseltme", () => {
  it("kayıt metadata'sındaki rol yok sayılır", async () =>
    expect((await q("authenticated", A, "select role from profiles where id=$1", [A]))[0].role).toBe("teacher"));
  it("kullanıcı rolünü, aboneliğini, ödemesini değiştiremez", async () => {
    await expect(q("authenticated", A, "update profiles set role='admin' where id=$1", [A])).rejects.toThrow(/permission denied/);
    await expect(q("authenticated", A, "insert into subscriptions (user_id,current_period_end) values ($1,now()+interval '1 year')", [A])).rejects.toThrow(/permission denied/);
    await expect(q("authenticated", A, "select apply_payment('x','y',true,1,'')")).rejects.toThrow(/permission denied/);
    await expect(q("authenticated", A, "select admin_set_membership($1, now())", [A])).rejects.toThrow(/YETKISIZ/);
    await expect(q("authenticated", A, "select admin_stats()")).rejects.toThrow(/YETKISIZ/);
  });
  it("gizli anahtarları yönetici bile API'den okuyamaz", async () => {
    await expect(q("authenticated", ADM, "select * from secret_settings")).rejects.toThrow(/permission denied/);
    expect(await q("authenticated", A, "select key from system_settings where not is_public")).toEqual([]);
  });
  it("işlemler denetim kaydına düşer", async () => {
    const r = await q("authenticated", ADM, "select actor_id from audit_logs where entity='profiles'");
    expect(r.length).toBeGreaterThan(0); expect(r.some((x) => x.actor_id === ADM)).toBe(true);
    expect(await q("authenticated", A, "select * from audit_logs")).toEqual([]);
  });
});

describe("kullanıcı verisi", () => {
  it("planlar yalıtılmıştır ve ücretsiz sınır uygulanır", async () => {
    await q("authenticated", B, "insert into plans (type,title) values ('gunluk','1')");
    await q("authenticated", B, "insert into plans (type,title) values ('gunluk','2')");
    await expect(q("authenticated", B, "insert into plans (type,title) values ('gunluk','3')")).rejects.toThrow(/UCRETSIZ_LIMIT/);
    expect(await q("authenticated", A, "select * from plans")).toEqual([]);
    expect(await q("authenticated", A, "delete from plans returning id")).toEqual([]);
    await expect(q("authenticated", A, "insert into plans (type,title,user_id) values ('gunluk','x',$1)", [B])).rejects.toThrow();
    await expect(q("anon", null, "select * from plans")).rejects.toThrow(/permission denied/);
  });
  it("başkasının klasörüne dosya yüklenemez", async () => {
    await q("authenticated", A, "insert into storage.objects (bucket_id,name) values ('ogretmen-dosyalari',$1)", [A + "/r.png"]);
    await expect(q("authenticated", A, "insert into storage.objects (bucket_id,name) values ('ogretmen-dosyalari',$1)", [B + "/r.png"])).rejects.toThrow(/row-level/);
    expect(await q("authenticated", B, "select 1 from storage.objects where bucket_id='ogretmen-dosyalari'")).toEqual([]);
  });
});

describe("ödeme ve AI hakları", () => {
  it("ödeme bir kez işlenir, eksik tutar reddedilir", async () => {
    await db.query("insert into membership_plans (slug,name,price_kurus) values ('aylik','Aylık',9900)");
    for (const ref of ["r1", "r2"]) await db.query("insert into payments (user_id,membership_plan_id,provider,provider_ref,amount_kurus) select $1,id,'paytr',$2,9900 from membership_plans", [B, ref]);
    const pay = async (ref: string, amt: number) => (await q("service_role", null, "select apply_payment('paytr',$1,true,$2,'') r", [ref, amt]))[0].r;
    expect(await pay("r2", 100)).toBe("tutar-uyusmuyor");
    expect(await pay("r1", 9900)).toBe("odendi");
    const end = async () => String((await db.query("select current_period_end e from subscriptions where user_id=$1", [B])).rows[0].e);
    const e1 = await end();
    expect(await pay("r1", 9900)).toBe("zaten-islendi");
    expect(await end()).toBe(e1);
    expect(await pay("yok", 9900)).toBe("bulunamadi");
  });
  it("AI günlük sınırı ve hız sınırı", async () => {
    const r = () => q("service_role", null, "select reserve_ai_usage($1,'plan','openai','m',2,10,99,99)", [A]);
    await r(); await r(); await expect(r()).rejects.toThrow(/AI_GUNLUK_LIMIT/);
    const h = async () => (await q("service_role", null, "select hit_rate_limit('k',2,86400) ok"))[0].ok;
    expect([await h(), await h(), await h()]).toEqual([true, true, false]);
  });
});
describe("sınıf bilgisi", () => {
  it("yalnızca sahibi okur ve değiştirir; yönetici de göremez", async () => {
    const ekle = (uid: string, sahip = uid) => q("authenticated", uid, `insert into teacher_class_info (user_id, data) values ($1, '{"cocuklar":["Ada"]}') returning user_id`, [sahip]);
    expect((await ekle(A)).length).toBe(1); await expect(ekle(B, A)).rejects.toThrow();
    for (const u of [B, ADM]) { expect(await q("authenticated", u, "select 1 from teacher_class_info")).toEqual([]); expect(await q("authenticated", u, "update teacher_class_info set data='{}' returning user_id")).toEqual([]); expect(await q("authenticated", u, "delete from teacher_class_info returning user_id")).toEqual([]); }
    await expect(q("anon", null, "select 1 from teacher_class_info")).rejects.toThrow(/permission denied/);
    expect((await q("authenticated", A, "select data->'cocuklar'->>0 ad from teacher_class_info")).map((r) => r.ad)).toEqual(["Ada"]);
  });
  it("askıdaki üye yazamaz, dizi ve aşırı büyük kayıt reddedilir", async () => {
    await expect(q("authenticated", A, "update teacher_class_info set data='[]'")).rejects.toThrow(/check/);
    await expect(q("authenticated", A, "update teacher_class_info set data=jsonb_build_object('x', (select string_agg(md5(i::text), '') from generate_series(1, 2000) i))")).rejects.toThrow(/check/);
    await q("authenticated", ADM, "select admin_set_user($1,'teacher','suspended')", [A]);
    await expect(q("authenticated", A, "update teacher_class_info set data='{}'")).rejects.toThrow(/row-level/);
    await q("authenticated", ADM, "select admin_set_user($1,'teacher','active')", [A]);
  });
});
