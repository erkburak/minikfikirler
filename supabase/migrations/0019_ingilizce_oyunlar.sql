-- İngilizce oyunlar ve üyelere özel masallar.
-- Sekiz İngilizce oyun ve kategorisi listenin başında görünür. Kayıtların kendisini başlangıç kütüphanesi (seed.sql) ekler; burada yalnızca yer açılır.
update public.interactive_games set sort = sort + 8;
update public.interactive_game_categories set sort = sort + 1;

-- Masalın metni, resimleri, PDF'i ve ses kayıtları yalnızca giriş yapmış üyelere açılır; adı, kapağı ve özeti herkese açık kalır.
-- İçerik ayrıntıları, dosyalar ve masal sesleri aynı işlevi kullandığı için kural tek yerdedir.
create or replace function public.can_open_content(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_staff() or exists (
    select 1 from public.contents c where c.id = cid and c.status = 'yayinda' and (not c.is_demo or public.demo_visible())
      and (not c.is_premium or public.is_premium()) and (c.material_type <> 'masal' or auth.uid() is not null))
$$;
