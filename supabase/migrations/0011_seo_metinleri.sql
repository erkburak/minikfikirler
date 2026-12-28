-- Ana sayfanın arama ve karşılama metinleri. Yönetici metni kendisi değiştirdiyse dokunulmaz.
update public.system_settings set value = value || '{"baslik": "Okul Öncesi Etkinlikleri, Boyama ve Planlar"}'::jsonb
  where key = 'seo' and value->>'baslik' = 'Okul Öncesi Öğretmenleri İçin Dijital Çalışma Alanı';
update public.system_settings set value = value || '{"aciklama": "Okul öncesi etkinlikleri, boyama ve çalışma sayfaları, günlük plan örnekleri, pano ve akıllı tahta oyunları. 3-6 yaşa uygun, PDF indirip yazdırın."}'::jsonb
  where key = 'seo' and value->>'aciklama' = 'Günlük planınızı hazırlayın, yazdırılabilir etkinliklere ulaşın, kendi materyalinizi tasarlayın ve akıllı tahtada interaktif oyunlar oynatın.';
update public.system_settings set value = value || '{"baslik": "Okul öncesi etkinlikleri, planlar ve oyunlar tek yerde"}'::jsonb
  where key = 'anasayfa' and value->>'baslik' = 'Sınıfınız için ihtiyacınız olan her şey, tek yerde';
update public.system_settings set value = value || '{"metin": "Boyama ve çalışma sayfalarını PDF indirin, günlük planınızı hazırlayın, sınıf panonuzu tasarlayın ve akıllı tahtada çocuklarla oynayın."}'::jsonb
  where key = 'anasayfa' and value->>'metin' = 'Planınızı hazırlayın, etkinliğinizi bulun, kendi materyalinizi tasarlayın ve akıllı tahtada çocuklarla oynayın.';
