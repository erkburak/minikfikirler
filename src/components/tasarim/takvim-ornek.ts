import { kurTakvim } from "@/scene/takvim-sablon";
/** Takvim örnekleri: fotoğraf yokken yerini çizimler tutar. */
export const takvimOrnegi = (sablon: string, sayfa: number, acik?: (k: string) => boolean) => kurTakvim({ sablon, yil: 2027, baslik: "Sınıfımız", alt: "", fotolar: [], dogum: [], tatil: true, ozel: false }, { acik }, sayfa);
