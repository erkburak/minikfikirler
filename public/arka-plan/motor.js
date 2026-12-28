/* Kişiyi arka plandan ayırır: kaba maske modelden gelir, kenarlar fotoğrafın kendi renklerine göre inceltilir.
   Üst sayfa { is, bitmap } gönderir; { is, w, h, alfa } ya da { is, hata } alır. Hiçbir ağ isteğinde fotoğraf yoktur. */
(() => {
  const EN = 1400, IC = 256;
  let motor, gelen;
  const yukle = () => (motor ??= (async () => {
    const m = new SelfieSegmentation({ locateFile: (f) => f });
    m.setOptions({ modelSelection: 0, selfieMode: false }); m.onResults((r) => gelen(r)); await m.initialize(); return m;
  })().catch((e) => { motor = undefined; throw e; }));
  const tuval = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  /** Görselin (x, y, w, h) parçası için 256 × 256 kişi olasılığı */
  async function maske(m, im, x, y, w, h) {
    const c = tuval(IC, IC), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, x, y, w, h, 0, 0, IC, IC);
    let sonuc; const bekle = new Promise((a) => { gelen = (r) => { const k = tuval(IC, IC), q = k.getContext("2d", { willReadFrequently: true }); q.drawImage(r.segmentationMask, 0, 0, IC, IC); sonuc = q.getImageData(0, 0, IC, IC).data; a(); }; });
    m.reset(); await m.send({ image: c }); await bekle;
    const o = new Float32Array(IC * IC); for (let i = 0; i < o.length; i++) o[i] = sonuc[i * 4 + 3] / 255; return o;
  }
  /** Kaba maskeyi büyütüp hedefteki yerine koyar (çift doğrusal) */
  function yay(o, W, H, x, y, w, h) {
    const d = new Float32Array(W * H);
    for (let j = Math.max(0, Math.floor(y)); j < Math.min(H, y + h); j++) for (let i = Math.max(0, Math.floor(x)); i < Math.min(W, x + w); i++) {
      const u = Math.min(IC - 1.001, Math.max(0, ((i + 0.5 - x) / w) * IC - 0.5)), v = Math.min(IC - 1.001, Math.max(0, ((j + 0.5 - y) / h) * IC - 0.5)), a = u | 0, b = v | 0, p = u - a, q = v - b, k = b * IC + a;
      d[j * W + i] = (o[k] * (1 - p) + o[k + 1] * p) * (1 - q) + (o[k + IC] * (1 - p) + o[k + IC + 1] * p) * q;
    }
    return d;
  }
  function kutu(s, W, H, r) { // yarıçapı r olan ortalama; süre r'den bağımsız
    const t = new Float32Array(W * H), d = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { let a = 0; const o = y * W; for (let x = 0; x <= Math.min(r, W - 1); x++) a += s[o + x]; for (let x = 0; x < W; x++) { t[o + x] = a / (Math.min(W - 1, x + r) - Math.max(0, x - r) + 1); if (x + r + 1 < W) a += s[o + x + r + 1]; if (x - r >= 0) a -= s[o + x - r]; } }
    const a = new Float32Array(W); for (let y = 0; y <= Math.min(r, H - 1); y++) for (let x = 0; x < W; x++) a[x] += t[y * W + x];
    for (let y = 0; y < H; y++) { const n = Math.min(H - 1, y + r) - Math.max(0, y - r) + 1; for (let x = 0; x < W; x++) d[y * W + x] = a[x] / n; if (y + r + 1 < H) for (let x = 0; x < W; x++) a[x] += t[(y + r + 1) * W + x]; if (y - r >= 0) for (let x = 0; x < W; x++) a[x] -= t[(y - r) * W + x]; }
    return d;
  }
  const carp = (a, b) => { const d = new Float32Array(a.length); for (let i = 0; i < d.length; i++) d[i] = a[i] * b[i]; return d; };
  /** Renkli kılavuzlu süzgeç: maskenin sınırını fotoğraftaki gerçek kenarlara oturtur. */
  function kilavuzlu(R, G, B, p, W, H, r, eps) {
    const K = (s) => kutu(s, W, H, r), mR = K(R), mG = K(G), mB = K(B), mp = K(p), rr = K(carp(R, R)), rg = K(carp(R, G)), rb = K(carp(R, B)), gg = K(carp(G, G)), gb = K(carp(G, B)), bb = K(carp(B, B)), rp = K(carp(R, p)), gp = K(carp(G, p)), bp = K(carp(B, p)), n = W * H;
    const aR = new Float32Array(n), aG = new Float32Array(n), aB = new Float32Array(n), b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s0 = rr[i] - mR[i] * mR[i] + eps, s1 = rg[i] - mR[i] * mG[i], s2 = rb[i] - mR[i] * mB[i], s3 = gg[i] - mG[i] * mG[i] + eps, s4 = gb[i] - mG[i] * mB[i], s5 = bb[i] - mB[i] * mB[i] + eps, c0 = rp[i] - mR[i] * mp[i], c1 = gp[i] - mG[i] * mp[i], c2 = bp[i] - mB[i] * mp[i];
      const k0 = s3 * s5 - s4 * s4, k1 = s2 * s4 - s1 * s5, k2 = s1 * s4 - s2 * s3, det = s0 * k0 + s1 * k1 + s2 * k2 || 1e-9;
      aR[i] = (k0 * c0 + k1 * c1 + k2 * c2) / det; aG[i] = (k1 * c0 + (s0 * s5 - s2 * s2) * c1 + (s1 * s2 - s0 * s4) * c2) / det; aB[i] = (k2 * c0 + (s1 * s2 - s0 * s4) * c1 + (s0 * s3 - s1 * s1) * c2) / det;
      b[i] = mp[i] - aR[i] * mR[i] - aG[i] * mG[i] - aB[i] * mB[i];
    }
    const xR = K(aR), xG = K(aG), xB = K(aB), xb = K(b), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = Math.min(1, Math.max(0, xR[i] * R[i] + xG[i] * G[i] + xB[i] * B[i] + xb[i])); return d;
  }
  /** Ana kişiden kopuk küçük parçaları siler, içerideki delikleri doldurur. */
  function temizle(a, W, H) {
    const n = W * H, et = new Int32Array(n), yigin = new Int32Array(n);
    const gez = (uygun, isle) => { et.fill(0); let no = 0; const alan = [0], kenar = [false]; for (let s = 0; s < n; s++) { if (et[s] || !uygun(s)) continue; no++; let u = 0, say = 0, k = false; yigin[u++] = s; et[s] = no; while (u) { const i = yigin[--u], x = i % W, y = (i / W) | 0; say++; if (!x || !y || x === W - 1 || y === H - 1) k = true; if (x && !et[i - 1] && uygun(i - 1)) { et[i - 1] = no; yigin[u++] = i - 1; } if (x < W - 1 && !et[i + 1] && uygun(i + 1)) { et[i + 1] = no; yigin[u++] = i + 1; } if (y && !et[i - W] && uygun(i - W)) { et[i - W] = no; yigin[u++] = i - W; } if (y < H - 1 && !et[i + W] && uygun(i + W)) { et[i + W] = no; yigin[u++] = i + W; } } alan[no] = say; kenar[no] = k; } isle(alan, kenar); };
    gez((i) => a[i] > 0.12, (alan) => { const en = Math.max(...alan); for (let i = 0; i < n; i++) if (et[i] ? alan[et[i]] < en * 0.12 : true) a[i] = 0; });
    gez((i) => a[i] < 0.5, (alan, kenar) => { for (let i = 0; i < n; i++) if (et[i] && !kenar[et[i]] && alan[et[i]] < n * 0.002) a[i] = 1; });
    return a;
  }
  async function ayir(bitmap) {
    const m = await yukle(), k = Math.min(1, EN / Math.max(bitmap.width, bitmap.height)), W = Math.max(1, Math.round(bitmap.width * k)), H = Math.max(1, Math.round(bitmap.height * k)), c = tuval(W, H), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(bitmap, 0, 0, W, H); bitmap.close?.();
    const kaba = await maske(m, c, 0, 0, W, H); let x0 = IC, y0 = IC, x1 = -1, y1 = -1, dolu = 0;
    for (let y = 0; y < IC; y++) for (let x = 0; x < IC; x++) if (kaba[y * IC + x] > 0.4) { dolu++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (dolu < IC * IC * 0.004) throw new Error("kisi-yok");
    // İkinci bakış: kişi çerçeveyi doldursun ki saç ve parmak ayrıntısı artsın.
    const px = Math.max(8, (x1 - x0) * 0.12), py = Math.max(8, (y1 - y0) * 0.1), X = Math.max(0, ((x0 - px) / IC) * W), Y = Math.max(0, ((y0 - py) / IC) * H), w = Math.min(W, ((x1 + px) / IC) * W) - X, h = Math.min(H, ((y1 + py) / IC) * H) - Y;
    let p = yay(kaba, W, H, 0, 0, W, H); if (w * h < W * H * 0.8) { const ince = yay(await maske(m, c, X, Y, w, h), W, H, X, Y, w, h); for (let i = 0; i < p.length; i++) p[i] = p[i] * 0.3 + ince[i] * 0.7; }
    const d = g.getImageData(0, 0, W, H).data, n = W * H, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) { R[i] = d[i * 4] / 255; G[i] = d[i * 4 + 1] / 255; B[i] = d[i * 4 + 2] / 255; }
    for (let i = 0; i < n; i++) p[i] = Math.min(1, Math.max(0, (p[i] - 0.2) / 0.6));
    const s = Math.max(W, H), q = temizle(kilavuzlu(R, G, B, p, W, H, Math.max(3, Math.round(s / 110)), 4e-4), W, H), alfa = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const v = Math.min(1, Math.max(0, (q[i] - 0.18) / 0.64)); alfa[i] = Math.round(v * v * (3 - 2 * v) * 255); }
    return { w: W, h: H, alfa };
  }
  let sira = Promise.resolve();
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || !e.data?.is) return; const { is, bitmap } = e.data, ver = (o, t) => e.source.postMessage({ is, ...o }, location.origin, t);
    sira = sira.then(() => ayir(bitmap)).then((r) => ver(r, [r.alfa.buffer])).catch((x) => ver({ hata: x?.message === "kisi-yok" ? "kisi-yok" : "calismadi" }) ?? console.error(x));
  });
  parent.postMessage({ hazir: true }, location.origin);
})();
