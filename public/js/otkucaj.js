// Otkucaj servera koji ne uspori kad je kartica u pozadini.
// Preglednik skrivenoj kartici setInterval pušta najviše jednom u sekundi, pa bi domaćinu koji
// ode u drugu karticu svim prijateljima psi skakali. Brojač u Workeru to ograničenje nema.
export function otkucaj(fn, ms) {
  if (typeof document === 'undefined' || typeof Worker === 'undefined' || typeof Blob === 'undefined') return obican(fn, ms);
  let gasi = null;
  let w = null;
  let url = '';
  try {
    url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${Number(ms)})`], { type: 'text/javascript' }));
    w = new Worker(url);
  } catch {
    if (url) URL.revokeObjectURL(url);
    return obican(fn, ms);
  }
  w.onmessage = () => fn();
  gasi = () => {
    w.terminate();
    URL.revokeObjectURL(url);
  };
  // preglednik koji ne dopušta takav Worker: obični brojač
  w.onerror = () => {
    if (!gasi) return;
    gasi();
    gasi = obican(fn, ms);
  };
  return () => {
    gasi?.();
    gasi = null;
  };
}

function obican(fn, ms) {
  const t = setInterval(fn, ms);
  return () => clearInterval(t);
}
