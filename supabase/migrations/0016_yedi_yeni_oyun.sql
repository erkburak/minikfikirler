-- Programın yedi öğrenme alanından birer yeni oyun ve dört yeni kategori listenin başında görünür. Kayıtların kendisini başlangıç
-- kütüphanesi (seed.sql) ekler; burada yalnızca var olanlara yedi ve dört sıra yer açılır, aralarındaki sıra değişmez.
update public.interactive_games set sort = sort + 7;
update public.interactive_game_categories set sort = sort + 4;
