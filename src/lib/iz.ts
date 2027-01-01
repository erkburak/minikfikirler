/** Öğretmen hareketleri: hangi araç kullanıldı, oyun oynatıldı mı, sayfa yazdırıldı mı. Yazılan içerik gönderilmez.
 *  Üye olmayan ziyaretçide yalnızca günlük toplam sayı artar. Kayıt tutulamazsa sayfa bundan etkilenmez. */
export const IZLER = ["sayfa", "ayrildi", "ziyaret", "devam", "oyun", "oyun-bitti", "masal", "masal-bitti", "boyama", "uyelik", "whatsapp"] as const;
export type Iz = (typeof IZLER)[number];
export function iz(t: Iz, r = "") {
  try { void fetch("/api/iz", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t, r, y: location.pathname }) }).catch(() => {}); } catch { /* kayıt tutulamadı */ }
}
