/** Tasarla'daki yazı tipleri. Hepsi açık lisanslıdır (SIL OFL 1.1; Luckiest Guy Apache 2.0), Türkçe harfleri tamdır ve yalnızca kullanılan karakterlere indirgenmiştir.
 *  sat: satır aralığı, ust: ilk satırın taban çizgisi (punto katı). */
export const YAZILAR = {
  tombul: { ad: "Tombul", dosya: "Baloo2-ExtraBold", sat: 1.22, ust: 0.94 },
  neseli: { ad: "Neşeli", dosya: "Grandstander-ExtraBold", sat: 1.2, ust: 0.92 },
  afis: { ad: "Afiş", dosya: "LuckiestGuy-Regular", sat: 1.16, ust: 0.95, buyuk: true },
  okul: { ad: "Okul", dosya: "Mali-SemiBold", sat: 1.36, ust: 1.02 },
  elyazisi: { ad: "El yazısı", dosya: "PatrickHand-Regular", sat: 1.26, ust: 0.98 },
  firca: { ad: "Fırça", dosya: "CaveatBrush-Regular", sat: 1.16, ust: 0.92 },
  ince: { ad: "İnce uzun", dosya: "AmaticSC-Bold", sat: 1.14, ust: 0.98, buyuk: true },
  suslu: { ad: "Süslü", dosya: "Pacifico-Regular", sat: 1.6, ust: 1.16 },
} as const;
export type YaziTipi = keyof typeof YAZILAR;
export const YAZI_ANAHTAR = Object.keys(YAZILAR) as YaziTipi[];
/** Yalnızca büyük harf çizen tiplerde küçük "i" noktasız görünür; yazı Türkçe kuralla büyütülerek çizilir, kayıtlı metin değişmez. */
export const gorunen = (s: string, f?: YaziTipi) => (f && "buyuk" in YAZILAR[f] ? s.toLocaleUpperCase("tr") : s);
/** globals.css'teki @font-face adı */
export const yaziAilesi = (f?: YaziTipi) => (f ? `mf-${f}` : undefined);
