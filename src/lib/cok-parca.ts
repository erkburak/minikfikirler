/** "multipart/mixed" yanıtını parçalarına ayırır: her parçanın türü ve ham verisi. Ses verisinin içindeki satır sonlarına dokunulmaz. */
export function cokParca(b: Buffer, tur: string): { tur: string; veri: Buffer }[] {
  const sinir = tur.match(/boundary="?([^";]+)"?/i)?.[1] ?? b.subarray(0, 200).toString("latin1").match(/^\s*--([^\r\n]+)/)?.[1]; if (!sinir) return [];
  const isaret = Buffer.from(`--${sinir}`), l: { tur: string; veri: Buffer }[] = []; let i = b.indexOf(isaret);
  while (i >= 0) {
    const bas = i + isaret.length; if (b.toString("latin1", bas, bas + 2) === "--") break; let son = b.indexOf(isaret, bas); while (son > 0 && b[son - 1] !== 10) son = b.indexOf(isaret, son + 1); // sınır satır başında olmalı
    const p = b.subarray(bas, son < 0 ? b.length : son), a = p.indexOf("\r\n\r\n"), c = p.indexOf("\n\n"), crlf = a >= 0 && (c < 0 || a < c), k = crlf ? a : c;
    if (k >= 0) { const veri = p.subarray(k + (crlf ? 4 : 2)), kirp = son < 0 ? 0 : veri.at(-2) === 13 && veri.at(-1) === 10 ? 2 : veri.at(-1) === 10 ? 1 : 0; l.push({ tur: p.toString("latin1", 0, k).match(/content-type:\s*([^\r\n;]+)/i)?.[1].trim().toLowerCase() ?? "", veri: veri.subarray(0, veri.length - kirp) }); } i = son;
  }
  return l;
}
