# Yapay Zekâ Etkinlik Stüdyosu: analiz ve mimari kararlar

> Yapay zekâ içerik üretir, resmî müfredat verisi doğruluğu sağlar, kalite kontrolü güvenliği sağlar, uzman pedagojik onayı verir.

## Başlangıç durumu
- Next.js, Supabase (Auth, RLS, Storage), müfredat sürümleri, uzman onaylı eşleştirme, PDF üretimi, Premium kontrolü ve yapay zekâ kullanım kaydı zaten vardı. Hepsi korundu; ikinci bir müfredat, PDF veya üyelik sistemi kurulmadı.
- Eksik olanlar: öğretmenin etkinlik üretip onaya göndermesi, onaylananın sitede yayımlanması, gerçek çizimler için görsel kütüphanesi, maliyet takibi.
- Başlangıçta gelen örnek içerikler emoji çizimliydi ve bir bölümü Premium'du. Artık hepsi ücretsiz ve "Örnek" etiketlidir. Veritabanı örnek bir içeriğin Premium yapılmasını reddeder. Ayarlar'dan tek seçimle gizlenebilirler.

## İstenen tablolar ile gerçek tablolar
| İstenen | Kullanılan | Neden |
|---|---|---|
| `activities`, `activity_versions`, `expert_reviews`, `content_sources` | Aynı adlarla yeni | |
| `maarif_program_versions` | `curriculum_versions` | Zaten vardı |
| `maarif_outcomes` | `curriculum_learning_outcomes`, `curriculum_outcome_ages`, `curriculum_process_components` | Çıktı, yaş ve bileşen ayrı doğrulanıyor |
| `activity_maarif_mappings` | Taslakta `activities.data`, onayda `content_curriculum_sets` ve `content_curriculum_mappings` | Sitedeki eşleştirme tek yerden okunur |
| `activity_materials` | Sayfalar `activities.data`, çizimler `visual_assets` | PDF, sayfa tanımından her seferinde üretilir |
| `ai_generation_logs` | `ai_usage_logs` (etkinlik ve istem sürümü eklendi) | Sınır ve maliyet tek tabloda |
| Yayındaki etkinlik | `contents`, `content_details` | Arama, favori, plan ve üyelik kontrolü kendiliğinden çalışır |

## Akış
1. Form doğrulanır; aynı seçimle veya benzer başlıkla hazırlanmış etkinlik varsa önce o önerilir.
2. `curriculum_search`, etkin programın **doğrulanmış** kayıtlarından yaşa ve alana uyanları Postgres tam metin aramasıyla sıralar. Belgenin tamamı gönderilmez.
3. Model yalnızca bu kayıtlardan kod seçebilir. Yanıt JSON şemasıyla ve veritabanıyla karşılaştırılır. Bilinmeyen kod atılır ve bir kez düzeltme istenir. Resmî metin her zaman veritabanından gösterilir.
4. Güvenlik ve bütünlük kuralları (`src/lib/activity-check.ts`) çalışır. Puan 30/20/15/15/10/10 dağılımındadır. Uzman onayı sayılmaz.
5. Öğretmen düzenler, onaya gönderir. İncelemedeyken etkinlik değişmez.
6. Uzman veya yönetici onaylar. `activity_review` tek işlemde kütüphane kaydını ve eşleştirmeyi yazar; kritik sorun, eksik alan veya doğrulanmamış kayıt varsa reddeder.
7. `activity_publish` ile `/okul-oncesi-etkinlikleri/<slug>` açılır, listelere ve site haritasına girer. Öğretmenin sonraki değişikliği yayını etkilemez; yeniden onay ister.

## Güvenlik
- Özel taslağı yalnızca sahibi görür; yönetim ekibi de onaya gönderilene kadar göremez.
- Durum, inceleyen ve yayın bağı istemciden değiştirilemez (tetikleyici ve `SECURITY DEFINER` işlevler).
- API anahtarı yalnızca sunucudadır: yönetim panelinden girilirse şifreli saklanır, yoksa ortam değişkeni okunur.
- Kullanım önce ayrılır, sonra çağrı yapılır; kişisel ve site genelinde günlük ve aylık sınır vardır. Geçici hatalar yeniden denenir.

## Görseller
Sıra: kütüphanedeki uygun çizim → yüklenen çizim → yapay zekâ çizimi. Her görselin kaynağı ve lisansı kaydedilir; ticari kullanımı ve dağıtımı açık olmayan görsel kütüphaneye onaylanamaz. Öğretmenlerden çocuk fotoğrafı istenmez.

## Sınama
- `npm test`: kurallar, kod denetimi, dokuz sayfa türünde taşma, veritabanı yetkileri.
- `npm run smoke:studyo`: çalışan yerel sunucuda gizlilik, onay, yayın, arşiv ve anahtar sızıntısı.
- `node scripts/sahte-openai.mjs`: gerçek anahtar olmadan akışı denemek için yerel taklit. Sunucuyu `OPENAI_API_KEY=sahte`, `OPENAI_MODEL=sahte-metin`, `OPENAI_BASE_URL=http://127.0.0.1:54400/v1` ile açın. İçerik kalitesi hakkında fikir vermez.

## Bilinen sınırlar
- Güvenlik denetimi sözcük kurallarına dayanır; uzman okumasının yerini tutmaz.
- Arama tam metindir; `pgvector` gerek görülürse eklenebilir.
- PDF sunucuda üretildiği için birim API maliyeti yoktur; maliyet tablosunda yalnızca metin ve çizim çağrıları vardır.
