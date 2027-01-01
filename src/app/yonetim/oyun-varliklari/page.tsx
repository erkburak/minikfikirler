import { SecretInput } from "@/components/admin";
import { PageHead } from "@/components/ui";
import { SarkiYonetimi } from "@/components/sarki-admin";
import { CizimYonetimi, SesYonetimi } from "@/components/varlik-admin";
import { elevenHesap, SESLENDIRME } from "@/server/ai/ses";
import { requireAdmin } from "@/server/auth";
import { CIZIMLER } from "@/server/oyun-cizim";
import { durum, sarkiKayitlari, SAYI_SESLERI, sesAnahtari, SOZLER } from "@/server/oyun-varlik";
import { secretHints } from "@/server/system";
export const metadata = { title: "Oyun çizim ve sesleri" };
export const maxDuration = 300;
const tl = (n: number) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} TL`;
export default async function Page() {
  await requireAdmin(); const eleven = await sesAnahtari("elevenlabs"), [d, h, sarkilar, hesap, anahtar] = await Promise.all([durum(), secretHints(), sarkiKayitlari(), eleven ? elevenHesap(eleven) : null, Promise.all(Object.keys(SESLENDIRME).map(async (k) => [k, !!(await sesAnahtari(k))] as const))]), harcama = d.usd * d.kur;
  return <><PageHead title="Oyun çizim ve sesleri" desc="Akıllı tahta oyunlarında ve sitede görünen resimli çizimleri, sahneleri ve seslendirmeleri buradan üretin. Siz yayına almadan hiçbiri öğretmenlere görünmez." />
    <nav aria-label="Sayfadaki bölümler" className="mb-5 flex flex-wrap gap-2"><a href="#ses-listesi" className="btn btn-1 btn-s">Bir sesi dinle ve düzelt</a><a href="#sesler" className="btn btn-2 btn-s">Seslendirme</a><a href="#sarkilar" className="btn btn-2 btn-s">İngilizce şarkılar</a><a href="#cizimler" className="btn btn-2 btn-s">Çizimler</a></nav>
    <section className="card mb-6 p-5"><div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg">Oyunlar için harcanan</h2><p className="text-xl font-extrabold">{tl(harcama)} / {tl(d.ayar.butce)}</p></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-paper" role="img" aria-label={`Bütçenin yüzde ${Math.round((harcama / d.ayar.butce) * 100)} kadarı kullanıldı`}><div className="h-full rounded-full bg-yaprak" style={{ width: `${Math.min(100, (harcama / d.ayar.butce) * 100)}%` }} /></div><p className="mt-1 text-sm text-soft">Üretim bu sınıra yaklaşınca durur. Sınırı aşağıdaki seslendirme ayarlarından değiştirebilirsiniz. Tutar, sağlayıcının birim fiyatlarıyla hesaplanan bir tahmindir. ElevenLabs üyeliğinizdeki harfle çalıştığı için bu tutara girmez.</p></section>
    <div className="space-y-6"><CizimYonetimi liste={d.cizimler} toplam={CIZIMLER.length} eksik={d.eksikCizim.length} butce={d.ayar.butce} />
      <SesYonetimi key={JSON.stringify(d.ayar)} liste={d.sesler} toplam={SOZLER.length + SAYI_SESLERI.length} eksik={d.eksikSoz} eksikDil={d.eksikDil} harf={d.harf} ayar={d.ayar} okunuslar={d.okunuslar} okumaTl={d.okumaTl} hazir={Object.fromEntries(anahtar)} saglayicilar={Object.entries(SESLENDIRME).map(([k, p]) => ({ k, ad: p.ad, modeller: p.modeller }))} />
      <SarkiYonetimi kayitlar={sarkilar} anahtar={!!eleven} kalan={hesap && Math.max(0, hesap.sinir - hesap.kullanilan)} />
      <section className="card space-y-3 p-5"><h2 className="text-xl">ElevenLabs (isteğe bağlı)</h2><p>Daha duygulu bir ses için elevenlabs.io üzerinden hesap açıp API anahtarınızı buraya yazın; sonra yukarıdan sağlayıcıyı değiştirin. ElevenLabs seçiliyken kedi, inek, tren gibi gerçek sesler de üretebilirsiniz.</p><p className="text-sm text-soft">Ücretsiz ElevenLabs hesabının ticari kullanım hakkını hesabınızın koşullarından kontrol edin; sitede kullanmak için ücretli bir plan gerekebilir.</p><SecretInput name="ses:elevenlabs" label="ElevenLabs API anahtarı" hint={h["ses:elevenlabs"]} /></section></div></>;
}
