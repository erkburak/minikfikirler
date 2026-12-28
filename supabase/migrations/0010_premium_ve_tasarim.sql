-- Oyunların tümü Premium üyeliğe geçer. Laboratuvar etkinliklerinin ilk örnek sayfası ücretsiz kalır (uygulama denetler).
update public.interactive_games set is_premium = true where not is_premium;

-- Kendi oyununu hazırlama da Premium. Ücretsiz üyenin önceden hazırladığı oyunlar silinmez, yalnızca yenisi açılmaz.
update public.system_settings set value = value || '{"user_games": 0}'::jsonb where key = 'ucretsiz_limitler';

-- Tasarla stüdyosu: davetiye, afiş, belge gibi serbest tasarımlar.
alter table public.user_designs drop constraint user_designs_kind_check;
alter table public.user_designs add constraint user_designs_kind_check check (kind in ('calisma-kagidi', 'kart', 'pano', 'etiket', 'serbest'));
