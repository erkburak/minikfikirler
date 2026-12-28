// Duman testleri veritabanına yazar (müfredatı etkinleştirir, deneme kaydı açar). Yanlışlıkla günlük çalışma veritabanına gitmesin diye hedef açıkça istenir.
export function hedef() {
  const { APP_PORT, API_PORT } = process.env;
  if (!APP_PORT || !API_PORT) { console.error("Bu test veri yazar. Ayrı bir LOCAL_DB_DIR ile açtığınız sunucunun APP_PORT ve API_PORT değerlerini verin (README, Testler)."); process.exit(1); }
  return { APP: `http://localhost:${APP_PORT}`, API: `http://127.0.0.1:${API_PORT}` };
}
