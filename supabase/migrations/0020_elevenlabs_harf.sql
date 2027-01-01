-- ElevenLabs üyelikteki harfle çalışır; oyunların TL bütçesine yalnızca istek başına ücretlenen sağlayıcılar yazılır.
-- Kullanım kayıtları silinmez; ElevenLabs'in tahmini tutarı "ai_usage_logs" içinde durur.
create or replace function public.game_assets_spent() returns numeric
language sql stable security definer set search_path = '' as $$
  select case when public.is_admin() then (select coalesce(sum(cost_usd), 0) from public.ai_usage_logs where feature in ('oyun-cizim', 'oyun-ses') and provider is distinct from 'elevenlabs') end
$$;
