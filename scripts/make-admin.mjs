// Kullanım: npm run admin:yap -- e-posta@adres
import { client, explain } from "./pg-baglan.mjs";
const email = process.argv[2];
if (!email) { console.error("Kullanım: npm run admin:yap -- e-posta@adres"); process.exit(1); }
const c = client();
try {
  await c.connect();
  const r = await c.query("update public.profiles set role = 'admin' where lower(email) = lower($1) returning id", [email]);
  if (r.rowCount) console.log("✓ Yönetici yetkisi verildi."); else { console.error("Bu e-postayla kayıtlı kullanıcı yok. Önce hesabı oluşturun."); process.exitCode = 1; }
} catch (e) { console.error("Hata:", explain(e)); process.exitCode = 1; }
finally { await c.end().catch(() => {}); }
