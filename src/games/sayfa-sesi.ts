/** Kitap sayfasının çevrilme sesi: kâğıdın havayı yarması, küçük çıtırtılar ve sayfanın yumuşakça yerine inmesi.
 *  Dosya indirilmez; her çevirişte biraz farklı üretilir. Ortalama düzeyi hep 0,2 RMS'tir, kısıklığı çalan belirler. */
export const SAYFA_SN = 0.62;
export function sayfaHisirtisi(hz: number, r: () => number = Math.random): Float32Array<ArrayBuffer> {
  const n = Math.ceil(hz * SAYFA_SN), d = new Float32Array(n), adim = Math.max(1, Math.round(hz / 38)), yum = 1 - Math.exp(-1 / (hz * 0.008)), g = () => r() * 2 - 1; let alcak = 0, bant = 0, titre = 0.7, hedef = 0.7;
  // Hışırtı: tizleşip pesleşen, kâğıt gibi titreyen gürültü
  for (let i = 0; i < n; i++) { const t = i / n; if (i % adim === 0) hedef = 0.45 + r() * 0.75; titre += (hedef - titre) * yum; const f = Math.min(hz / 7, 1100 + 2700 * Math.sin(Math.PI * Math.min(1, t * 1.15))), k = 2 * Math.sin((Math.PI * f) / hz); alcak += k * bant; bant += k * (g() - alcak - 0.9 * bant); d[i] = 0.7 * bant * titre * Math.sin(Math.PI * t ** 0.62) ** 2; }
  // Kâğıdın çıtırtıları
  for (let i = 0; i < 34; i++) { const b = Math.floor(n * (0.1 + 0.62 * r())), uz = hz * (0.0008 + 0.002 * r()), s = 0.3 + 0.9 * r() ** 2; for (let j = 0; j < uz * 5 && b + j < n; j++) d[b + j] += g() * s * Math.exp(-j / uz); }
  // Yerine inişi
  const b = Math.floor(n * 0.7), L = Math.floor(hz * 0.1); let y = 0; for (let j = 0; j < L && b + j < n; j++) { y += 0.045 * (g() - y); d[b + j] += y * 1.5 * Math.sin((Math.PI * j) / L); }
  // Tizleri yumuşat, düzeyi sabitle, sonunu söndür
  const yk = 1 - Math.exp((-2 * Math.PI * Math.min(6500, hz / 3)) / hz); let z = 0, e = 0; for (let i = 0; i < n; i++) { z += yk * (d[i] - z); d[i] = z; e += z * z; }
  const kat = 0.2 / Math.sqrt(e / n), son = hz * 0.03; for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * kat) * Math.min(1, (n - 1 - i) / son); return d;
}
