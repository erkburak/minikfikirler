-- İngilizce oyunlardaki şarkıların söylenmiş kayıtları. Ses dosyasının yanında her hecenin söylendiği an (ms) tutulur;
-- ekrandaki sözler ve parmaklar buna göre ilerler. Yayın ve arşiv kuralları öteki oyun sesleriyle aynıdır.
alter table public.game_assets drop constraint game_assets_kind_check;
alter table public.game_assets add constraint game_assets_kind_check check (kind in ('cizim', 'ses', 'sarki'));
alter table public.game_assets drop constraint game_assets_path_check;
alter table public.game_assets add constraint game_assets_path_check check (path ~ '^(cizim|ses|sarki)/[a-z0-9_-]{1,80}/[0-9a-f-]{36}\.(webp|mp3)$');
alter table public.game_assets add column zaman jsonb check (pg_column_size(zaman) < 20000);
alter table public.game_assets add constraint game_assets_sarki_zaman check (kind <> 'sarki' or jsonb_typeof(zaman -> 'anlar') = 'array');
grant select (zaman) on public.game_assets to anon, authenticated;
