// Kretnje psa na dasci (snowboard i skateboard). Zapis je isti kao u pokreti.js; `led: true` znači da
// ih nema na kotačiću. `daska`: 's' daska ide s tijelom (salto, hvat), a funkcija vraća vlastitu
// vrtnju daske ispod psa: { x, y, z, vis }. Idu mrežom kao animacija, pa trik vide i ostali igrači.
const S = Math.sin;
const PI2 = Math.PI * 2;
const stegni = (v) => Math.max(0, Math.min(1, v));
const od = (t, a, b) => { const u = stegni((t - a) / (b - a)); return u * u * (3 - 2 * u); };
// čučanj na savijenim nogama; najniža šapa ostaje na dasci
const cuc = (c, jos) => ({ fl: 0.9 * c, fr: 0.9 * c, kf: -1.75 * c, sf: 0.85 * c, bl: -0.8 * c, br: -0.8 * c, kb: 1.7 * c, sb: -0.95 * c, tlo: true, jezik: true, rep: 6, ...jos });
const luk = (t, T) => S(stegni(t / T) * Math.PI);
const hvat = (jos) => (t) => { const v = od(t, 0, 0.16); const p = jos(v, t); return cuc(0.45 + 0.35 * v, p); };
const okret = (id, name, traje, f) => ({ id, led: true, icon: '🛹', name, traje, daska: (t) => ({ vis: 0.16 * luk(t, traje), ...f(od(t, 0.02, traje)) }), f: (t) => cuc(0.55, { tlo: false, y: 0.3 * luk(t, traje), h: 0.3, rep: 10 }) });

export const POKRETI_DASKE = [
  { id: 'dvozi', led: true, icon: '🏂', name: 'Vožnja', daska: 's', f: (t) => cuc(0.24, { rz: S(t * 2.2) * 0.04, h: -0.05 }) },
  { id: 'dcuci', led: true, icon: '💨', name: 'Spust', daska: 's', f: (t) => cuc(0.62, { rx: 0.06, rz: S(t * 3) * 0.03, h: -0.25, rep: 3, repx: 0.4 }) },
  { id: 'dlet', led: true, icon: '🪽', name: 'Let', daska: 's', f: (t) => cuc(0.5, { rx: -0.08, h: 0.1, rep: 9, rz: S(t * 7) * 0.03 }) },
  { id: 'dklizi', led: true, icon: '🛤️', name: 'Klizanje', daska: 's', f: (t) => cuc(0.42, { rz: S(t * 9) * 0.05, h: 0.12, rep: 10 }) },
  { id: 'dnos', led: true, icon: '🛤️', name: 'Nosegrind', daska: 's', f: (t) => cuc(0.4, { piv: 'prednje', rx: 0.26 * od(t, 0, 0.15) + S(t * 9) * 0.03, tlo: false, h: -0.2, rep: 10 }) },
  { id: 'dbalans', led: true, icon: '⚖️', name: 'Balans', daska: 's', f: (t) => cuc(0.3, { rx: -0.36 * od(t, 0, 0.18) + S(t * 6) * 0.04, tlo: false, h: 0.3, rep: 11 }) },
  // hvatovi: šapa ili njuška drži dasku
  { id: 'dhindy', led: true, icon: '🐾', name: 'Indy', daska: 's', f: hvat((v) => ({ rz: 0.42 * v, fr: 0.1, kfr: -0.2, h: 0.45 * v, hy: -0.4 * v })) },
  { id: 'dhmelon', led: true, icon: '🐾', name: 'Melon', daska: 's', f: hvat((v) => ({ rz: -0.42 * v, fl: 0.1, kfl: -0.2, h: 0.45 * v, hy: 0.4 * v })) },
  { id: 'dhstale', led: true, icon: '🐾', name: 'Stalefish', daska: 's', f: hvat((v) => ({ rz: 0.6 * v, ry: 0.35 * v, br: 0.5 * v, h: 0.2, hy: -0.7 * v })) },
  { id: 'dhnos', led: true, icon: '🐾', name: 'Nosegrab', daska: 's', f: hvat((v) => ({ rx: 0.5 * v, h: 0.65 * v, repx: 1, bl: 0.2 * v, br: 0.2 * v })) },
  { id: 'dhmethod', led: true, icon: '🐾', name: 'Method', daska: 's', f: hvat((v) => ({ rx: -0.75 * v, rz: 0.25 * v, h: -0.4 * v, repx: 0.7 })) },
  // salta (snijeg): cijeli pas i daska oko sredine tijela
  { id: 'dsnatrag', led: true, zrak: true, icon: '🌀', name: 'Salto natrag', traje: 0.72, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rx: -PI2 * od(t, 0, 0.68), h: 0.3, rep: 10 }) },
  { id: 'dsnaprijed', led: true, zrak: true, icon: '🌀', name: 'Salto naprijed', traje: 0.72, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rx: PI2 * od(t, 0, 0.68), h: 0.3, rep: 10 }) },
  { id: 'dsbacva', led: true, zrak: true, icon: '🌀', name: 'Bačva', traje: 0.72, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rz: PI2 * od(t, 0, 0.68), rep: 10 }) },
  { id: 'dscorkl', led: true, zrak: true, icon: '🌀', name: 'Cork lijevo', traje: 0.78, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rx: -PI2 * od(t, 0, 0.74), rz: -0.7 * luk(t, 0.76), rep: 10 }) },
  { id: 'dscorkd', led: true, zrak: true, icon: '🌀', name: 'Cork desno', traje: 0.78, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rx: -PI2 * od(t, 0, 0.74), rz: 0.7 * luk(t, 0.76), rep: 10 }) },
  // okreti skateboarda ispod šapa
  okret('dfkick', 'Kickflip', 0.42, (u) => ({ z: PI2 * u })),
  okret('dfheel', 'Heelflip', 0.42, (u) => ({ z: -PI2 * u })),
  okret('dfshove', 'Shove-it', 0.38, (u) => ({ y: Math.PI * u })),
  okret('dfimp', 'Impossible', 0.5, (u) => ({ x: -PI2 * u })),
  okret('dftri', '360 flip', 0.55, (u) => ({ y: PI2 * u, z: PI2 * u })),
  // posebni potezi
  { id: 'dplovac', led: true, icon: '⭐', name: 'Lovac na rep', traje: 0.95, daska: 's', f: (t) => cuc(0.5, { piv: 'sred', tlo: false, ry: 2 * PI2 * od(t, 0, 0.9), rz: -0.35 * luk(t, 0.92), hy: 0.85 * luk(t, 0.92), rep: 14 }) },
  { id: 'dpvihor', led: true, zrak: true, icon: '⭐', name: 'Vihor', traje: 1.05, daska: 's', f: (t) => cuc(0.6, { piv: 'sred', tlo: false, rz: 2 * PI2 * od(t, 0, 1), rx: -0.5 * luk(t, 1.02), rep: 14 }) },
  { id: 'dpsapa', led: true, icon: '⭐', name: 'Leteća šapa', traje: 0.95, daska: (t) => ({ y: 2 * PI2 * od(t, 0.05, 0.9), vis: -0.12 * luk(t, 0.95) }), f: (t) => { const v = od(t, 0, 0.18) * (1 - od(t, 0.75, 0.93)); return { rx: 0.12 * v, y: 0.45 * v, fl: -1.5 * v, fr: -1.5 * v, bl: 1.4 * v, br: 1.4 * v, h: -0.35 * v, rep: 14, repx: 0.6 * v, jezik: true }; } },
  { id: 'dpdvostruki', led: true, zrak: true, icon: '⭐', name: 'Dvostruki salto', traje: 1.1, daska: 's', f: (t) => cuc(0.7, { piv: 'sred', tlo: false, rx: -2 * PI2 * od(t, 0, 1.05), rz: 0.3 * luk(t, 1.08), rep: 14 }) },
  // pad: prevrne se, sjedne i otrese; daska odskoči u stranu
  { id: 'dpad', led: true, icon: '❄️', name: 'Pad', daska: (t) => ({ px: 1.1 * od(t, 0, 0.4) * (1 - od(t, 0.85, 1.1)), vis: 0.7 * luk(t, 0.5), z: PI2 * od(t, 0, 0.5), y: 1.2 * od(t, 0, 0.5) * (1 - od(t, 0.85, 1.1)) }),
    f: (t) => { const v = od(t, 0, 0.12) * (1 - od(t, 0.7, 0.9)); const tr = od(t, 0.75, 0.85) * (1 - od(t, 1.05, 1.2)); return { piv: 'sred', rx: PI2 * od(t, 0, 0.65), y: 0.62 * luk(t, 0.65) - 0.12 * v, fl: -0.7 * v, fr: -0.5 * v, bl: 0.8 * v, br: 0.5 * v, hz: S(t * 34) * 0.4 * tr, rz: S(t * 34) * 0.2 * tr, h: 0.3 * v, rep: 5 }; } },
];
