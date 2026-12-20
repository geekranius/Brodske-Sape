// Podaci za glasine i skrivene tajne (bez Three.js, da ih mogu čitati i server i testovi).

// polumjer u kojem njuh otkrije tajnu i polumjer kruga na karti nakon glasine
export const TAJNA_NJUH = 14;
export const TAJNA_KRUG = 12;

export const TAJNE = [
  // ---------------------------------------------------------------- Brod
  { id: 'tj_most', region: 'brod', x: 58, z: 62, icon: '⚓', name: 'Lađarska kutija',
    glasina: 'Kažu da su stari lađari skrivali kutiju na obali, odmah lijevo od Brodskog mosta, kad gledaš prema Savi.',
    nalaz: 'Limena kutija lađara: stari kompas, uže i 3 kovanice iz 1910.', fact: 'Sava je bila glavna prometnica: lađe su vukli konji i ljudi uz obalu.', bones: 70, xp: 60 },
  { id: 'tj_tvrdjava', region: 'brod', x: -92.5, z: -73.8, icon: '🗝️', name: 'Ključ topničara',
    glasina: 'Moj djed je govorio da je topničar izgubio ključ u kutu Tvrđave, onom najdaljem, sjeverozapadnom. Nitko ga nikad nije našao.',
    nalaz: 'Hrđavi ključ s urezanim brojem 1715.', fact: 'Tvrđava Brod građena je od 1715. i bila je dio obrane od Osmanlija.', bones: 80, xp: 70 },
  { id: 'tj_vrt', region: 'brod', x: 20, z: -62, icon: '🌰', name: 'Vjeveričina ostava',
    glasina: 'Vjeverica iz Vrta zakapa lješnjake uvijek na istom mjestu, na istočnom kraju Vrta. Pas bi to lako nanjušio!',
    nalaz: 'Hrpa lješnjaka i jedna zaboravljena dječja kliker-kuglica.', fact: 'Vjeverice zaborave gdje su zakopale dio plodova, pa iz njih izraste novo drveće.', bones: 60, xp: 60 },
  // ---------------------------------------------------------------- Poloj
  { id: 'tj_mlin', region: 'poloj', x: -12, z: -40, icon: '⚙️', name: 'Mlinarov zupčanik',
    glasina: 'Kod Starog mlina, s južne strane prema selu, mlinar je zakopao rezervni zupčanik. Mlin od tada škripi.',
    nalaz: 'Drveni zupčanik od hrastovine, još čvrst.', fact: 'Vodenice na Savi i potocima mljele su žito za cijela sela.', bones: 70, xp: 70 },
  { id: 'tj_vrba', region: 'poloj', x: -56, z: 4, icon: '🪺', name: 'Ribareva kutija',
    glasina: 'Ribar Stipe kaže da je izgubio kutiju s udicama na rubu Vrbove šume, tamo gdje šuma gleda prema selu.',
    nalaz: 'Kutija s udicama, plovcima i slikom ogromnog soma.', fact: 'Bijele vrbe vole vodu i rastu uz rijeke, a korijenjem čuvaju obalu.', bones: 70, xp: 60 },
  { id: 'tj_toranj', region: 'poloj', x: 38, z: 30, icon: '🔭', name: 'Stari dalekozor',
    glasina: 'Čuvar tornja na obali ispustio je dalekozor. Pao je na zapadnu stranu, prema pet shopu.',
    nalaz: 'Mjedeni dalekozor, leća još čitava.', fact: 'Na polojima uz Savu gnijezde se rode, čaplje i vodomari.', bones: 80, xp: 70 },
  // ---------------------------------------------------------------- Ramarin
  { id: 'tj_kukuruz', region: 'ramarin', x: -62, z: -20, icon: '🎩', name: 'Šešir strašila',
    glasina: 'Vjetar je odnio šešir strašilu iz Kukuruzišta. Kažu da je pao na istočni rub polja, prema stajama.',
    nalaz: 'Slamnati šešir s pačjim perom.', fact: 'Strašila plaše ptice, ali vrane brzo shvate da se ne miču.', bones: 60, xp: 60 },
  { id: 'tj_hangar', region: 'ramarin', x: 25.2, z: 60.2, icon: '🪶', name: 'Pilotska značka',
    glasina: 'Pilot je izgubio značku iza hangara, na zapadnoj strani, kod puta prema jezeru.',
    nalaz: 'Srebrna pilotska značka s krilima.', fact: 'Mali avioni slijeću uz vjetar: zato pista ima dva smjera.', bones: 90, xp: 80 },
  { id: 'tj_jezero', region: 'ramarin', x: -20, z: 40, icon: '🍾', name: 'Poruka u boci',
    glasina: 'Netko je vidio bocu s porukom na zapadnoj obali jezera, kod restorana. Možda je zakopana u pijesak.',
    nalaz: 'Boca s porukom: „Tko ovo nađe, neka pomiluje psa.” Gotovo!', fact: 'Poruke u bocama nekad su preplovile cijele oceane.', bones: 70, xp: 70 },
  // ---------------------------------------------------------------- Vinogorje
  { id: 'tj_vidikovac', region: 'vinogorje', x: 18, z: -58, icon: '🍶', name: 'Vinarova čuturica',
    glasina: 'Vinar je zaboravio čuturicu kod Vidikovca, s istočne strane, dok je gledao zalazak sunca.',
    nalaz: 'Drvena čuturica s urezanim grozdom.', fact: 'Na brodskom vinogorju sade se graševina i druge sorte već stoljećima.', bones: 70, xp: 60 },
  { id: 'tj_hrast', region: 'vinogorje', x: -30, z: -20, icon: '🍄', name: 'Tartufarov nož',
    glasina: 'Tartufar je izgubio nožić na istočnom rubu Hrastove šume, prema staroj klijeti.',
    nalaz: 'Mali nožić za tartufe s drškom od jelenjeg roga.', fact: 'Tartufi rastu pod zemljom, a psi ih nanjuše bolje od ljudi.', bones: 80, xp: 70 },
  // ---------------------------------------------------------------- Dilj gora
  { id: 'tj_slap', region: 'dilj', x: 36, z: -84, icon: '💎', name: 'Kristal iza slapića',
    glasina: 'Planinari pričaju o svjetlucavom kamenu južno od Slapića na grebenu. Vidi se samo kad pas zanjuši.',
    nalaz: 'Prozirni kristal kvarca veličine šape.', fact: 'Kvarc je jedan od najčešćih minerala na Zemlji.', bones: 90, xp: 80 },
  { id: 'tj_cistina', region: 'dilj', x: 98, z: 48, icon: '🦌', name: 'Odbačeni rog',
    glasina: 'Lugar kaže da jelen svake godine odbaci rogove. Jedan leži na južnom rubu Srneće čistine.',
    nalaz: 'Jelenji rog s osam vrhova.', fact: 'Jeleni odbace rogove svake zime i do ljeta im izrastu novi.', bones: 80, xp: 80 },
  { id: 'tj_paprat', region: 'dilj', x: -60, z: 46, icon: '🏺', name: 'Hajdučki vrč',
    glasina: 'Hajduci su, kažu, sakrili vrč na istočnom kraju Paprat doline, ispod velikih listova paprati.',
    nalaz: 'Glineni vrč pun starih gumbi i jedna zlatna kost.', fact: 'Paprati su stare više od 350 milijuna godina, starije od dinosaura.', bones: 120, xp: 90 },
];
export const TAJNA_BY_ID = Object.fromEntries(TAJNE.map((t) => [t.id, t]));

export const TAJNE_ACHIEVEMENTS = [
  { id: 'glasine', icon: '👂', name: 'Uho do zemlje', desc: 'Čuj prvu glasinu od nekog lika.' },
  { id: 'tajne_pola', icon: '🗝️', name: 'Čuvar tajni', desc: 'Pronađi 7 skrivenih tajni.' },
  { id: 'tajne_sve', icon: '🏆', name: 'Sve tajne krajeva', desc: 'Pronađi sve skrivene tajne.' },
];

// središte kruga traženja: malo pomaknuto od prave tajne, da je pas mora nanjušiti
export function tajnaKrug(t) {
  let h = 0;
  for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const a = (h % 360) * (Math.PI / 180);
  const r = 4 + (h % 5);
  return { x: Math.round((t.x + Math.cos(a) * r) * 10) / 10, z: Math.round((t.z + Math.sin(a) * r) * 10) / 10 };
}

