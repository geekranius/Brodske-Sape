// Vožnja buggyja po dinama (staza u utrke-dine.js). Bez Three.js: dijele je igra, botovi i testovi.
//  • gas ide sam, a brzina ovisi o tlu: utabano je brzo, mekani pijesak koči, nizbrdo ide samo
//  • s vrha dine vozilo stvarno poleti; naprijed i natrag u zraku namještaju nos za doskok
//  • let i dobar doskok pune nitro, a [Skok] ga troši
import { uz } from './sport-logika.js';
import { tockaStaze, nadjiNaStazi, razlika, kut, vratiNaSmjer } from './utrke-staze.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));
const NISTA = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0 };
const T = {};
const Q = {};

export const BP = {
  pocetni: 0.35, // nitro na startu
  trosi: 2.4, // sekundi punog nitra
  let: 0.2, doskok: 0.22, puni: 0.012, // koliko daju sekunda leta, dobar doskok i sekunda vožnje
  zemlja: 0.3, // ovjes: do te visine iznad tla kotači još drže
  dobar: 0.24, los: 0.72, // razlika nagiba vozila i tla pri doskoku
};

/** Nagib tla u smjeru (uzbrdo +) i poprijeko (lijeva strana viša +). */
export function nagibTla(S, x, z, h, o = {}) {
  const [a, b] = [Math.sin(h) * 1.3, Math.cos(h) * 1.3];
  o.uz = (S.tlo(x + a, z + b) - S.tlo(x - a, z - b)) / 2.6;
  o.bok = (S.tlo(x + b, z - a) - S.tlo(x - b, z + a)) / 2.6;
  return o;
}
const N = {};

/**
 * Jedan korak. ulaz i ev kao u korakVozila. V: brojke vozila (maks, ubrz, skret, trava, r, g, ovjes, nitro).
 * v je brzina, h kamo gleda nos, smjer kamo stvarno klizi.
 */
export function korakBuggyja(b, ulaz, dt, S, stat, brzina, V, turboMul) {
  const ev = [];
  const { brzina: sB = 0.5, ubrzanje: sU = 0.5, okretnost: sO = 0.5, izdrzljivost: sI = 0.5 } = stat;
  const u = b.vrti > 0 ? NISTA : ulaz;
  b.smjer ??= b.h;
  b.nitro ??= BP.pocetni;
  for (const k of ['turbo', 'vrti', 'imun', 'stit', 'sudar']) b[k] = Math.max(0, b[k] - dt);
  let maks = V.maks * brzina * uz(sB, 0.14);
  let gas = V.ubrz * uz(sU);

  // ---- nitro
  b.nitro = Math.min(1, b.nitro + BP.puni * (V.nitro ?? 1) * dt);
  if (u.skok && b.nitro > 0 && (b.pali || b.nitro > 0.08)) {
    if (!b.pali) ev.push('nitro');
    b.pali = true;
    b.nitro = Math.max(0, b.nitro - dt / (BP.trosi * uz(sI, 0.4)));
    b.turbo = Math.max(b.turbo, 0.1);
  } else b.pali = false;

  // ---- tlo: utabano, mekani pijesak ili plitka voda
  const pijesak = steg((Math.abs(b.u) - S.w / 2 + 0.4) / 3, 0, 1);
  b.gaz = !!S.gaz && b.s > S.gaz[0] && b.s < S.gaz[1];
  b.trava = pijesak > 0.4;
  nagibTla(S, b.x, b.z, b.smjer, N);
  if (!b.zrak) {
    const koci = 1 - pijesak * (1 - Math.min(1, V.trava));
    maks *= b.turbo > 0 ? 1 - (1 - koci) * 0.45 : koci;
    maks *= steg(1 - N.uz * 0.75, 0.72, 1.25);
    if (b.gaz) maks *= 0.86;
  }
  if (b.turbo > 0) {
    maks *= turboMul;
    gas *= 2.4;
  }

  // ---- brzina i smjer
  if (b.vrti > 0) b.v = Math.max(3, b.v - 14 * dt);
  else if (u.koci > 0.3 && !b.zrak) b.v = b.v > 0.5 ? b.v - 20 * u.koci * dt : Math.max(-4, b.v - 6 * dt);
  else if (b.zrak) b.v = Math.max(b.v - 0.6 * dt, Math.min(b.v, maks));
  else if (b.v < maks) b.v = Math.min(maks, b.v + gas * (1 - 0.6 * steg(b.v / maks, 0, 1)) * dt);
  else b.v = Math.max(maks, b.v - 7 * dt);
  b.volan += (steg(u.volan, -1, 1) - b.volan) * Math.min(1, dt * 10);
  b.h = kut(b.h + b.volan * V.skret * uz(sO, 0.2) * steg(b.v / 7, -1, 1) * (b.zrak ? 0.45 : 1) * dt);
  // stražnji kraj u pijesku klizi: smjer kretanja stiže za nosom, u mekom sporije, a u zraku nikako
  const klize = kut(b.h - b.smjer);
  if (!b.zrak) {
    b.smjer = kut(b.smjer + klize * Math.min(1, dt * (7.5 - 3.6 * pijesak)));
    if (b.v > 6) b.v -= Math.min(b.v * 0.5, Math.abs(Math.sin(klize)) * b.v * 0.35) * dt;
  }
  b.klizi = Math.abs(klize) > 0.16 && b.v > 9 && !b.zrak ? Math.sign(klize) * 0.5 : 0;

  // ---- mjesto na stazi; rub dopuštenog pijeska mekano vrati vozilo
  const s0 = b.s;
  b.x += Math.sin(b.smjer) * b.v * dt;
  b.z += Math.cos(b.smjer) * b.v * dt;
  nadjiNaStazi(S, b.x, b.z, b.s, Q);
  tockaStaze(S, Q.s, 0, T);
  const rub = S.w / 2 + T.rame - V.r * 0.6;
  if (Math.abs(Q.u) > rub) {
    const str = Math.sign(Q.u);
    const van = Math.sin(kut(b.smjer - T.h)) * str;
    if (van > 0) {
      if (van > 0.3 && b.v > 8 && !b.sudar && !b.zrak) {
        ev.push('ograda');
        b.sudar = 0.6;
      }
      b.v *= 1 - Math.min(0.9, van * 4 * dt);
      const uzduz = b.vraca || Math.cos(b.h - T.h) >= 0 ? T.h : T.h + Math.PI;
      b.h = kut(b.h + kut(uzduz - b.h) * Math.min(1, dt * 6));
      b.smjer = kut(b.smjer + kut(uzduz - b.smjer) * Math.min(1, dt * 9));
    }
    Q.u = str * rub;
    tockaStaze(S, Q.s, Q.u, T);
    b.x = T.x;
    b.z = T.z;
  }
  b.s = Q.s;
  b.u = Q.u;
  b.put += razlika(S, s0, b.s);
  const uzStazu = Math.cos(b.smjer - T.h);
  b.h = kut(b.h + vratiNaSmjer(b, uzStazu, T.h, dt));

  // ---- visina: slobodan pad dok tlo ne dodirne kotače
  const tlo = S.tlo(b.x, b.z);
  nagibTla(S, b.x, b.z, b.smjer, N);
  const nagib = Math.atan(N.uz);
  b.vy -= V.g * (b.zrak ? 1 : 1.35) * dt; // dok ovjes još drži, vozilo priljubi uz tlo
  b.y += b.vy * dt;
  if (b.y > tlo + BP.zemlja && !b.zrak) {
    b.zrak = true;
    b.zrakS = 0;
    ev.push('skok');
  }
  if (b.zrak) {
    b.zrakS += dt;
    // nos sam polako prati putanju, a vozač ga može namjestiti točnije
    const putanja = Math.atan2(b.vy, Math.max(4, b.v));
    b.nagib = Math.abs(u.nagni) > 0.2 ? steg(b.nagib - u.nagni * 2.2 * dt, -1.1, 1.1) : b.nagib + (putanja - b.nagib) * Math.min(1, dt * 1.5);
  } else b.nagib += (nagib - b.nagib) * Math.min(1, dt * 14);
  b.bok = (b.bok || 0) + (b.zrak ? -(b.bok || 0) * Math.min(1, dt * 2) : (Math.atan(N.bok) - (b.bok || 0)) * Math.min(1, dt * 12));
  if (b.y <= tlo) {
    if (b.zrak) {
      b.zrak = false;
      const greska = Math.abs(b.nagib - nagib);
      if (b.zrakS > 0.45) {
        b.nitro = Math.min(1, b.nitro + Math.min(1.6, b.zrakS) * BP.let * (V.nitro ?? 1));
        if (greska < BP.dobar) {
          b.nitro = Math.min(1, b.nitro + BP.doskok);
          b.turbo = Math.max(b.turbo, 0.5);
          ev.push('doskok');
        } else if (greska > BP.los * (V.ovjes || 1)) {
          b.v *= 1 - 0.32 / (V.ovjes || 1);
          ev.push('tezak');
        } else ev.push('tlo');
      }
    }
    b.y = tlo;
    // uspon iza kotača, a ne ispred: na oštrom vrhu dine zato ostane zalet prema gore
    b.vy = ((tlo - S.tlo(b.x - Math.sin(b.smjer) * 0.8, b.z - Math.cos(b.smjer) * 0.8)) / 0.8) * b.v;
  }
  if (!b.zrak) for (const [ps, pu] of S.turbo) if (Math.abs(razlika(S, ps, b.s)) < 1.8 && Math.abs(b.u - pu) < 2 && b.turbo < 0.8) {
    b.turbo = 1.1;
    ev.push('ploca');
  }
  return ev;
}

/** Ono što bot buggyja zna povrh običnog volana: nitro na ravnom i nos prema doskoku. */
export function botBuggyja(b, um, S, o, kMax, dt) {
  um.gura = !b.zrak && kMax < 0.035 && Math.abs(b.u) < S.w / 2 && (um.gura ? b.nitro > 0.04 : b.nitro > 0.95 - um.vjestina * 0.55);
  o.skok = um.gura;
  if (b.zrak && um.vjestina > 0.35) {
    // nagib tla tamo gdje će otprilike sletjeti
    const t = Math.max(0.05, (b.y - S.tlo(b.x, b.z)) / 9);
    const d = b.v * Math.min(0.6, t);
    nagibTla(S, b.x + Math.sin(b.smjer) * d, b.z + Math.cos(b.smjer) * d, b.smjer, N);
    o.nagni = steg((b.nagib - Math.atan(N.uz)) * 4 * um.vjestina, -1, 1);
  }
  return o;
}
