// Kullanım: npm run admin:yap -- e-posta@adres
import pg from "pg";
const email = process.argv[2];
if (!email || !process.env.DATABASE_URL) { console.error("Kullanım: npm run admin:yap -- e-posta@adres (.env.local içinde DATABASE_URL gerekir)"); process.exit(1); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query("update public.profiles set role = 'admin' where lower(email) = lower($1) returning id", [email]);
console.log(r.rowCount ? "✓ Yönetici yetkisi verildi." : "Bu e-postayla kayıtlı kullanıcı yok. Önce siteden kayıt olun.");
await c.end();
