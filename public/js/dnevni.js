// Koja tri dnevna zadatka dolaze danas. Isti dan = isti zadaci za sve igrače. Zadaci se dijele kao
// karte iz promiješanog špila: dok svi ne prođu, nijedan se ne vraća, a ni zadnji iz prošlog špila
// ne dolazi odmah u novome.
const promijesaj = (ids, sjeme) => {
  let h = 2166136261;
  for (const ch of sjeme) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const out = [...ids];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** dan = 'GGGG-MM-DD', ids = svi zadaci, n = koliko na dan. */
export function zadaciZaDan(dan, ids, n = 3) {
  const [g, m, d] = dan.split('-').map(Number);
  const broj = Math.round(Date.UTC(g, m - 1, d) / 86400000);
  const dana = Math.floor(ids.length / n); // koliko dana traje jedan špil
  const spil = Math.floor(broj / dana);
  const red = promijesaj(ids, `spil:${spil}`);
  const prosli = promijesaj(ids, `spil:${spil - 1}`).slice((dana - 1) * n, dana * n);
  // jučerašnji zadaci s kraja prošlog špila zamijene mjesto s idućima, a kraj ovog špila ostaje isti
  if (dana > 2) {
    let j = n;
    for (let i = 0; i < n; i++) {
      if (!prosli.includes(red[i])) continue;
      while (prosli.includes(red[j])) j++;
      [red[i], red[j]] = [red[j], red[i]];
      j++;
    }
  }
  const od = (broj - spil * dana) * n;
  return red.slice(od, od + n);
}
