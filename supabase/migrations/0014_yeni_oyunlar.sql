-- Yeni oyunlar ve iki yeni kategori listenin başında görünür. Kayıtların kendisini başlangıç kütüphanesi (seed.sql) ekler;
-- burada yalnızca var olanlara sekiz ve iki sıra yer açılır, aralarındaki sıra değişmez.
update public.interactive_games set sort = sort + 8;
update public.interactive_game_categories set sort = sort + 2;
