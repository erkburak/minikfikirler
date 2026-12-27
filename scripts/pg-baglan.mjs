// DATABASE_URL'i okur. Supabase'in şablonundaki [YOUR-PASSWORD] ayraçları şifrenin çevresinde kalmışsa atılır; kodlanmamış özel karakterler sorun çıkarmaz.
import pg from "pg";
export function parseUrl(raw) {
  const m = (raw ?? "").trim().match(/^postgres(?:ql)?:\/\/([^:/@]+):(.*)@([^@/:]+)(?::(\d+))?\/([^?]*)/); if (!m) return null;
  let password = m[2].replace(/^\[(.*)\]$/, "$1"); try { password = decodeURIComponent(password); } catch { /* kodlanmamış % işareti: olduğu gibi kullanılır */ }
  return { user: decodeURIComponent(m[1]), password, host: m[3], port: Number(m[4] ?? 5432), database: m[5] || "postgres" };
}
export function client() {
  const c = parseUrl(process.env.DATABASE_URL); if (!c) { console.error("DATABASE_URL boş veya okunamıyor. .env.local dosyasına Supabase bağlantı adresinizi yazın."); process.exit(1); }
  return new pg.Client({ ...c, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 20000 });
}
export const explain = (e) => `${e.message}${e.code === "28P01" ? "\nSupabase şifreyi kabul etmedi. Project Settings → Database → Reset database password ile yenileyip .env.local dosyasını güncelleyin." : ["ENOTFOUND", "ENETUNREACH"].includes(e.code) ? "\nDoğrudan adres IPv6 ister. Supabase → Connect → Session pooler adresini kullanın." : ""}`;
