import "server-only";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
/** Google'a yazılacak dönüş adresi; Supabase'in kendi ucudur. */
export const googleDonus = () => `${url}/auth/v1/callback`;
/** Google sağlayıcısı Supabase'de açılınca düğme kendiliğinden görünür. Ayar okunamazsa düğme gizli kalır, e-postayla giriş etkilenmez. */
export async function googleAcik() {
  try { const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, next: { revalidate: 60 }, signal: AbortSignal.timeout(2500) }); return r.ok && ((await r.json()) as { external?: { google?: boolean } }).external?.google === true; }
  catch { return false; }
}
