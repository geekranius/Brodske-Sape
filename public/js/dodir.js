// Siguran dodir gumba. Preglednik ne pošalje „click” kad drugi prst drži palicu, kad prst malo
// sklizne, kad se gumb drži dulje ili kad se popis pod prstom iznova nacrta. Zato se dodir gumba
// prati ovdje i klik se pošalje čim se prst digne.
const GUMB = 'button,[role="button"]';
const KLIZI = '.modal,#lobby,.lobbyModal'; // ovdje se sadržaj povlači prstom
const NAJDULJE = 1500;
const PRITISAK = 420; // na traci gradnje dulji pritisak ima svoje značenje

/** Je li podignut prst značio klik? r = okvir gumba, od/do = točke dodira. */
export function jeKlik({ r, od, doo, ms, klizi = false, traka = false }) {
  if (ms > (traka ? PRITISAK : NAJDULJE)) return false;
  const put = Math.hypot(doo.x - od.x, doo.y - od.y);
  if (klizi) return put <= 10;
  const rub = 14;
  return put <= 40 && doo.x >= r.left - rub && doo.x <= r.right + rub && doo.y >= r.top - rub && doo.y <= r.bottom + rub;
}

const gumbNa = (x, y) => document.elementFromPoint(x, y)?.closest?.(GUMB) || null;
// isti gumb u iznova nacrtanom popisu
const isti = (a, b) => !!b && a.className === b.className && a.textContent === b.textContent;

export function ukljuciDodir() {
  const prsti = new Map();
  const pusti = (p) => p?.el.classList.remove('pritisnut');

  window.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      const el = t.target.closest?.(GUMB);
      if (!el || el.disabled) continue;
      el.classList.add('pritisnut'); // vidi se odmah, i kad se prozor tek slaže
      prsti.set(t.identifier, { el, r: el.getBoundingClientRect(), od: { x: t.clientX, y: t.clientY }, kad: performance.now() });
    }
  }, { capture: true, passive: true });

  window.addEventListener('touchcancel', (e) => {
    for (const t of e.changedTouches) {
      pusti(prsti.get(t.identifier));
      prsti.delete(t.identifier);
    }
  }, { capture: true, passive: true });

  window.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      const p = prsti.get(t.identifier);
      if (!p) continue;
      prsti.delete(t.identifier);
      pusti(p);
      // preglednikov klik se gasi uvijek, inače bi pogodio ono što se u međuvremenu otvorilo ispod prsta
      if (e.cancelable) e.preventDefault();
      const doo = { x: t.clientX, y: t.clientY };
      if (!jeKlik({ r: p.r, od: p.od, doo, ms: performance.now() - p.kad, klizi: !!p.el.closest(KLIZI), traka: !!p.el.closest('#dvDno') })) continue;
      let el = p.el;
      if (!el.isConnected) {
        el = gumbNa(doo.x, doo.y);
        if (!isti(p.el, el)) continue;
      }
      if (el.disabled) continue;
      // tipkovnica se spusti kao kod običnog klika; chat sam čuva svoje polje
      const polje = document.activeElement;
      if (polje && /^(INPUT|TEXTAREA)$/.test(polje.tagName) && !el.closest('#chatWrap')) polje.blur();
      el.click();
    }
  }, { capture: true, passive: false });

  // miš: gumb nacrtan iznova između pritiska i otpuštanja izgubio bi klik
  let mis = null;
  window.addEventListener('mousedown', (e) => {
    mis = e.button === 0 ? e.target.closest?.(GUMB) || null : null;
  }, true);
  window.addEventListener('mouseup', (e) => {
    const el = mis;
    mis = null;
    if (!el || el.isConnected || e.button !== 0) return;
    const novi = gumbNa(e.clientX, e.clientY);
    if (isti(el, novi) && !novi.disabled) novi.click();
  }, true);
}
