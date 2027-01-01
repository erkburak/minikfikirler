// Docker'sız yerel geliştirme: gerçek migration'larla gömülü Postgres + Supabase REST/Auth/Storage alt kümesi + next dev.
// Yalnızca localhost içindir; veriler .local-db klasöründe tutulur. Sıfırlamak için klasörü silin.
import http from "node:http";
import { createHash, createHmac, randomUUID, scryptSync } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { spawn } from "node:child_process";
import { createDb, as } from "./local-db.mjs";

const PORT = Number(process.env.API_PORT ?? 54329), APP = process.env.APP_PORT ?? "3100", ROOT = process.env.LOCAL_DB_DIR ?? ".local-db", KEY = "yerel-imza", ANON = "sb_publishable_yerel", SECRET = "sb_secret_yerel";
mkdirSync(ROOT, { recursive: true });
const db = await createDb({ dataDir: join(ROOT, "pg") });
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
const sign = (p) => { const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(p)}`; return `${h}.${createHmac("sha256", KEY).update(h).digest("base64url")}`; };
const verify = (t) => { const [h, p, s] = (t ?? "").split("."); if (!s || createHmac("sha256", KEY).update(`${h}.${p}`).digest("base64url") !== s) return null; const c = JSON.parse(Buffer.from(p, "base64url")); return c.exp * 1000 > Date.now() ? c : null; };
const hash = (pw) => scryptSync(pw, "yerel", 32).toString("hex");
const lit = (v) => `'${String(v).replace(/'/g, "''")}'`;
const id = (s) => { if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error("ad: " + s); return `"${s}"`; };
const userOf = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, email_confirmed_at: u.email_confirmed_at, user_metadata: u.raw_user_meta_data ?? {}, app_metadata: u.encrypted_password ? { provider: "email", providers: ["email"] } : { provider: "google", providers: ["google"] }, created_at: u.created_at });
const session = (u) => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: sign({ sub: u.id, role: "authenticated", email: u.email, exp }), token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: sign({ sub: u.id, r: 1, exp: exp + 1e6 }), user: userOf(u) }; };
const one = async (sql, p) => (await db.query(sql, p)).rows[0];

// Yerel test hesapları (yalnızca bu gömülü veritabanında vardır)
for (const [email, name, role, prem] of [["ogretmen@yerel.test", "Deneme Öğretmen", "teacher", 0], ["premium@yerel.test", "Premium Öğretmen", "teacher", 1], ["admin@yerel.test", "Yerel Yönetici", "admin", 0]]) {
  if (await one("select 1 from auth.users where email=$1", [email])) continue;
  const u = await one("insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1,$2,$3) returning id", [email, hash("yerel-deneme-1"), JSON.stringify({ full_name: name })]);
  await db.query("update profiles set role=$2 where id=$1", [u.id, role]);
  if (prem) await db.query("insert into subscriptions (user_id, source, current_period_end) values ($1,'admin', now() + interval '30 days')", [u.id]);
}

function where(params) {
  const out = [];
  for (const [k, v] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    if (k === "or") { out.push(`(${[...v.slice(1, -1).matchAll(/([a-z_]+)\.([a-z]+)\.(\{[^}]*\}|[^,]*)/g)].map((m) => where([[m[1], `${m[2]}.${m[3]}`]]).slice(7)).join(" or ")})`); continue; }
    let [op, ...r] = v.split("."), val = r.join("."), not = "";
    if (op === "not") { not = "not "; [op, ...r] = r; val = r.join("."); }
    const c = id(k), cmp = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" }[op];
    if (cmp) out.push(`${not}${c} ${cmp} ${lit(val)}`);
    else if (op === "is") out.push(`${c} is ${not}${/^(null|true|false)$/.test(val) ? val : "null"}`);
    else if (op === "ilike" || op === "like") out.push(`${not}${c} ${op} ${lit(val.replace(/\*/g, "%"))}`);
    else if (op === "in") out.push(`${not}${c} in (${[...val.slice(1, -1).matchAll(/"((?:[^"\\]|\\.)*)"|([^,]+)/g)].map((m) => lit(m[1] ?? m[2])).join(",") || "null"})`);
    else if (op === "cs") out.push(`${not}${c} @> ${lit(val)}`);
    else if (op === "ov") out.push(`${not}${c} && ${lit(val)}`);
    else throw new Error("desteklenmeyen filtre: " + op);
  }
  return out.length ? " where " + out.join(" and ") : "";
}
async function rest(req, url, body, role, uid) {
  const name = url.pathname.split("/").pop(), prefer = req.headers.prefer ?? "", single = (req.headers.accept ?? "").includes("vnd.pgrst.object");
  return as(db, role, uid, async (tx) => {
    if (url.pathname.includes("/rpc/")) {
      const a = JSON.parse(body.toString() || "{}"), ks = Object.keys(a);
      const rows = (await tx.query(`select * from public.${id(name)}(${ks.map((k) => `${id(k)} => ${a[k] === null ? "null" : lit(Array.isArray(a[k]) ? `{${a[k].join(",")}}` : typeof a[k] === "object" ? JSON.stringify(a[k]) : a[k])}`).join(",")})`)).rows;
      const scalar = rows.length === 1 && Object.keys(rows[0]).length === 1 && Object.keys(rows[0])[0] === name;
      return { data: scalar ? (rows[0][name] === "" ? null : rows[0][name]) : rows };
    }
    const p = [...url.searchParams], g = (k) => url.searchParams.get(k), t = `public.${id(name)}`, w = where(p);
    const cols = !g("select") || g("select") === "*" ? "*" : g("select").split(",").map((c) => { const j = c.trim().match(/^(\w+):(\w+)((?:->>?\w+)+)$/); return j ? `${id(j[2])}${j[3].replace(/(->>?)(\w+)/g, "$1'$2'")} as ${id(j[1])}` : id(c.trim()); }).join(",");
    let rows, count;
    if (req.method === "GET" || req.method === "HEAD") {
      if (prefer.includes("count=exact")) count = Number((await tx.query(`select count(*) n from ${t}${w}`)).rows[0].n);
      const ord = g("order") ? " order by " + g("order").split(",").map((o) => { const [c, d, n] = o.split("."); return `${id(c)} ${d === "desc" ? "desc" : "asc"}${n === "nullslast" ? " nulls last" : ""}`; }).join(",") : "";
      rows = req.method === "HEAD" ? [] : (await tx.query(`select ${cols} from ${t}${w}${ord}${g("limit") ? " limit " + Number(g("limit")) : ""}${g("offset") ? " offset " + Number(g("offset")) : ""}`)).rows;
    } else {
      const ret = prefer.includes("return=representation") ? ` returning ${cols}` : "";
      if (req.method === "DELETE") rows = (await tx.query(`delete from ${t}${w}${ret}`)).rows;
      else {
        const j = JSON.parse(body.toString()), list = Array.isArray(j) ? j : [j], ks = [...new Set(list.flatMap(Object.keys))], names = ks.map(id).join(",");
        if (req.method === "PATCH") rows = (await tx.query(`update ${t} set ${ks.map((k) => `${id(k)} = s.${id(k)}`).join(",")} from (select ${names} from json_populate_record(null::${t}, ${lit(JSON.stringify(j))}::json)) s${w.replace(/(where| and) "/g, (m, a) => `${a} ${t}."`).replace(/ in \(/g, " in (")}${ret ? ` returning ${cols === "*" ? `${t}.*` : cols.split(",").map((c) => `${t}.${c}`).join(",")}` : ""}`)).rows;
        else {
          // PostgREST gibi: on_conflict verilmezse tablonun birincil anahtarı
          const pk = g("on_conflict")?.split(",") ?? (prefer.includes("resolution=merge") ? (await tx.query("select a.attname n from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = $1::regclass and i.indisprimary", [t])).rows.map((r) => r.n) : undefined), oc = pk?.map(id), up = ks.filter((k) => !pk?.includes(k));
          const conf = !prefer.includes("resolution=") ? "" : prefer.includes("ignore") || !up.length ? ` on conflict ${oc ? `(${oc})` : ""} do nothing` : ` on conflict (${oc}) do update set ${up.map((k) => `${id(k)} = excluded.${id(k)}`).join(",")}`;
          rows = list.length ? (await tx.query(`insert into ${t} (${names}) select ${names} from json_populate_recordset(null::${t}, ${lit(JSON.stringify(list))}::json)${conf}${ret}`)).rows : [];
        }
      }
      if (!ret) return { status: 204 };
    }
    if (single) { if (rows.length !== 1) return { status: 406, data: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${rows.length} rows` } }; return { data: rows[0] }; }
    return { data: rows, count };
  });
}
const KODLAR = new Map();
async function auth(req, url, body, claims) {
  const path = url.pathname.replace("/auth/v1", ""), j = body.length ? JSON.parse(body.toString()) : {}, bad = (status, code, msg) => ({ status, data: { code: status, error_code: code, msg } });
  if (path === "/signup") {
    if (await one("select 1 from auth.users where email=$1", [j.email])) return bad(422, "user_already_exists", "User already registered");
    return { data: session(await one("insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1,$2,$3) returning *", [j.email, hash(j.password), JSON.stringify(j.data ?? {})])) };
  }
  // Google girişinin yerel taklidi: hesap seçme sayfası yerine iki bağlantı gösterir.
  if (path === "/settings") return { data: { external: { email: true, google: process.env.YEREL_GOOGLE !== "0" } } };
  if (path === "/authorize") {
    const q = url.searchParams, u = (await one("select * from auth.users where email=$1", ["google@yerel.test"])) ?? (await one("insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1,$2,$3) returning *", ["google@yerel.test", "", JSON.stringify({ full_name: "Google Öğretmen", name: "Google Öğretmen" })])), kod = randomUUID(), don = (o) => { const a = new URL(q.get("redirect_to")); for (const [k, v] of Object.entries(o)) a.searchParams.set(k, v); return a.href.replaceAll("&", "&amp;"); };
    KODLAR.set(kod, { id: u.id, soru: q.get("code_challenge") });
    return { raw: `<!doctype html><meta charset="utf-8"><title>Yerel Google taklidi</title><p>Yerel deneme: ${q.get("provider")}</p><p><a id="devam" href="${don({ code: kod })}">Google Öğretmen olarak devam et</a></p><p><a id="iptal" href="${don({ error: "access_denied", error_description: "iptal" })}">İptal</a></p>`, type: "text/html; charset=utf-8" };
  }
  if (path === "/token" && url.searchParams.get("grant_type") === "pkce") {
    const k = KODLAR.get(j.auth_code); KODLAR.delete(j.auth_code);
    return k && createHash("sha256").update(j.code_verifier ?? "").digest("base64url") === k.soru ? { data: session(await one("select * from auth.users where id=$1", [k.id])) } : bad(400, "bad_code_verifier", "code verifier does not match");
  }
  if (path === "/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") { const c = verify(j.refresh_token); return c ? { data: session(await one("select * from auth.users where id=$1", [c.sub])) } : bad(400, "refresh_token_not_found", "Invalid Refresh Token"); }
    const u = await one("update auth.users set last_sign_in_at=now() where email=$1 and encrypted_password=$2 returning *", [j.email, hash(j.password ?? "")]);
    return u ? { data: session(u) } : bad(400, "invalid_credentials", "Invalid login credentials");
  }
  if (path === "/recover") { console.log("[yerel] şifre sıfırlama istendi:", j.email); return { data: {} }; }
  if (path === "/logout") return { status: 204 };
  if (path === "/user") {
    const u = claims && (await one("select * from auth.users where id=$1", [claims.sub]));
    if (!u) return bad(403, "bad_jwt", "invalid JWT");
    if (req.method === "PUT" && j.password) await db.query("update auth.users set encrypted_password=$2 where id=$1", [u.id, hash(j.password)]);
    return { data: userOf(u) };
  }
  return bad(404, "not_found", path);
}
async function storage(req, url, body, role, uid) {
  const path = decodeURIComponent(url.pathname.replace("/storage/v1", "")), file = (b, n) => join(ROOT, "storage", b, n), deny = { status: 400, data: { statusCode: "403", error: "Unauthorized", message: "new row violates row-level security policy" } };
  const send = (b, n) => (existsSync(file(b, n)) ? { raw: readFileSync(file(b, n)), type: ({ pdf: "application/pdf", png: "image/png", webp: "image/webp", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4" })[n.split(".").pop()] ?? "image/jpeg" } : { status: 404, data: { message: "Object not found" } });
  let m;
  if ((m = path.match(/^\/object\/public\/([^/]+)\/(.+)$/))) return m[1] === "kapaklar" ? send(m[1], m[2]) : { status: 400, data: { message: "Bucket not public" } };
  if ((m = path.match(/^\/object\/sign\/([^/]+)\/(.+)$/))) {
    if (req.method === "GET") { const c = verify(url.searchParams.get("token")); return c?.p === m[2] ? send(m[1], m[2]) : { status: 400, data: { message: "InvalidJWT" } }; }
    const ok = await as(db, role, uid, (tx) => tx.query("select 1 from storage.objects where bucket_id=$1 and name=$2", [m[1], m[2]]));
    if (!ok.rows.length) return { status: 400, data: { statusCode: "404", error: "not_found", message: "Object not found" } };
    return { data: { signedURL: `/object/sign/${m[1]}/${m[2]}?token=${sign({ p: m[2], exp: Date.now() / 1000 + JSON.parse(body.toString()).expiresIn })}` } };
  }
  if ((m = path.match(/^\/object\/upload\/sign\/([^/]+)\/(.+)$/))) {
    if (req.method === "POST") { try { await as(db, role, uid, (tx) => tx.query("insert into storage.objects (bucket_id,name,owner) values ($1,$2,$3)", [m[1], m[2], uid])); } catch { return deny; } return { data: { url: `/object/upload/sign/${m[1]}/${m[2]}?token=${sign({ p: m[2], exp: Date.now() / 1000 + 7200 })}` } }; }
    const c = verify(url.searchParams.get("token")), bk = await one("select * from storage.buckets where id=$1", [m[1]]); if (c?.p !== m[2]) return deny;
    if (!bk?.allowed_mime_types.includes(req.headers["content-type"]) || body.length > Number(bk.file_size_limit)) return { status: 400, data: { statusCode: "415", message: "invalid file" } };
    mkdirSync(dirname(file(m[1], m[2])), { recursive: true }); writeFileSync(file(m[1], m[2]), body); return { data: { Key: `${m[1]}/${m[2]}` } };
  }
  if (req.method === "POST" && (m = path.match(/^\/object\/list\/([^/]+)$/))) { const pre = JSON.parse(body.toString()).prefix.replace(/\/?$/, "/"), r = await as(db, role, uid, (tx) => tx.query("select name from storage.objects where bucket_id=$1 and starts_with(name, $2)", [m[1], pre])); return { data: r.rows.map((x) => ({ name: x.name.slice(pre.length) })) }; }
  if (req.method === "DELETE" && (m = path.match(/^\/object\/([^/]+)$/))) { const names = JSON.parse(body.toString()).prefixes; await as(db, role, uid, (tx) => tx.query("delete from storage.objects where bucket_id=$1 and name = any($2)", [m[1], names])); names.forEach((n) => rmSync(file(m[1], n), { force: true })); return { data: [] }; }
  if ((m = path.match(/^\/object\/(?:authenticated\/)?([^/]+)\/(.+)$/))) {
    if (req.method === "GET") { const ok = await as(db, role, uid, (tx) => tx.query("select 1 from storage.objects where bucket_id=$1 and name=$2", [m[1], m[2]])); return ok.rows.length ? send(m[1], m[2]) : { status: 400, data: { message: "Object not found" } }; }
    let bytes = body, type = req.headers["content-type"] ?? "";
    if (type.startsWith("multipart")) { const f = [...(await new Response(body, { headers: { "content-type": type } }).formData()).values()].find((v) => typeof v !== "string"); bytes = Buffer.from(await f.arrayBuffer()); type = f.type; }
    const bk = await one("select * from storage.buckets where id=$1", [m[1]]);
    if (!bk?.allowed_mime_types.includes(type) || bytes.length > Number(bk.file_size_limit)) return { status: 400, data: { statusCode: "415", message: "invalid file" } };
    try { await as(db, role, uid, (tx) => tx.query("insert into storage.objects (bucket_id,name,owner) values ($1,$2,$3) on conflict (bucket_id,name) do update set owner=excluded.owner", [m[1], m[2], uid])); } catch { return deny; }
    mkdirSync(dirname(file(m[1], m[2])), { recursive: true }); writeFileSync(file(m[1], m[2]), bytes);
    return { data: { Id: randomUUID(), Key: `${m[1]}/${m[2]}` } };
  }
  return { status: 404, data: { message: path } };
}
http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks), url = new URL(req.url, `http://127.0.0.1:${PORT}`), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  const tok = (req.headers.authorization ?? "").replace("Bearer ", ""), claims = verify(tok), svc = tok === SECRET || (!claims && req.headers.apikey === SECRET), role = svc ? "service_role" : claims ? "authenticated" : "anon";
  let r;
  try { r = url.pathname.startsWith("/rest/") ? await rest(req, url, body, role, claims?.sub) : url.pathname.startsWith("/auth/") ? await auth(req, url, body, claims) : await storage(req, url, body, role, claims?.sub); }
  catch (e) { r = { status: e.code === "42501" ? 403 : 400, data: { code: e.code, message: e.message, hint: e.hint, details: null } }; if (!/UCRETSIZ|AI_|YETKISIZ/.test(e.message)) console.error("[yerel-api]", req.method, req.url, e.message); }
  if (r.raw) return res.writeHead(200, { ...cors, "content-type": r.type }).end(r.raw);
  const n = r.data?.length ?? 0;
  res.writeHead(r.status ?? 200, { ...cors, "content-type": "application/json", ...(r.count !== undefined ? { "content-range": `${n ? `0-${n - 1}` : "*"}/${r.count}` } : {}) }).end(r.status === 204 ? undefined : JSON.stringify(r.data ?? null));
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Yerel API: http://127.0.0.1:${PORT} — hesaplar: ogretmen@ / premium@ / admin@yerel.test (parola bu dosyada)`);
  const mode = ["start", "build"].includes(process.argv[2]) ? process.argv[2] : "dev";
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", mode, ...(mode === "build" ? [] : ["-p", APP])], { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${PORT}`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ANON, SUPABASE_SECRET_KEY: SECRET, APP_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString("base64"), CRON_SECRET: "yerel-cron", NEXT_PUBLIC_SITE_URL: `http://localhost:${APP}` } });
  child.on("exit", (c) => process.exit(c ?? 0));
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill());
});
