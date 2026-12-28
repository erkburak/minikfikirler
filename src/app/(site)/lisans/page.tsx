import { Legal } from "@/components/legal";
import { sayfaSeo } from "@/lib/seo";
export const metadata = sayfaSeo("/lisans");
const ITEMS: [string, string][] = [["İzin verilenler", "Materyalleri kendi sınıfınızda kullanmak için dilediğiniz kadar yazdırabilir ve öğrencilerinizin ailelerine etkinlik amacıyla verebilirsiniz."], ["İzin verilmeyenler", "Materyalleri satamaz, başka bir sitede yayımlayamaz, sosyal medya grupları veya bulut klasörleriyle toplu olarak dağıtamazsınız. Sayfalardaki kaynak bilgisini kaldıramazsınız."], ["Görseller", "Platformdaki çizimler minikfikirler için özgün olarak hazırlanmıştır. Kendi yüklediğiniz görsellerin kullanım hakkından siz sorumlusunuz."], ["Yazı tipi", "PDF'lerde SIL Open Font License ile sunulan Nunito yazı tipi kullanılır."]];
export default function Page() { return <Legal title="Lisans Koşulları" desc="İndirdiğiniz materyalleri nasıl kullanabilirsiniz?" items={ITEMS} />; }
