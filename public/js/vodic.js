// „Što sada?”: igra ima desetke krajeva i 150-ak questova, a novi igrač treba jedan jasan sljedeći korak.
// Prijedlog se bira među questovima koje pas već smije uzeti: lakši i bliži prvi, a novosti (tržnica,
// mini igre, Divljina…) dolaze jedna po jedna, kako pas raste. Čista logika, bez DOM-a i Three.js.

// Prvi quest svake velike cjeline i razina od koje ga vodič predlaže (uzeti se može i prije).
export const NOVOSTI = [
  { quest: 'zb_q_disk', od: 2, icon: '🎮', name: 'Mini igre', opis: 'Kratke igre za zvjezdice i nagrade.' },
  { quest: 'trz_prvi', od: 2, icon: '🧺', name: 'Tržnica', opis: 'Kupuj, prodaj i cjenkaj se na štandovima.' },
  { quest: 'kn_vjetar', od: 3, icon: '📖', name: 'Priča „Izgubljene stranice”', opis: 'Duga priča koja vodi do Gajne i Šume Striborove.' },
  { quest: 'bs_dolazak', od: 3, icon: '🚌', name: 'Dolina basni', opis: 'Bibliobusom među životinje iz basni: kurjaka, kopuna, ždrala i Satira.' },
  { quest: 'vino_dobrodoslica', od: 3, icon: '🍇', name: 'Vinogorje', opis: 'Brežuljci iznad Broda i put prema Dilju i Papuku.' },
  { quest: 'dv_sape', od: 4, icon: '🌲', name: 'Divljina', opis: 'Skupljaj, izrađuj i sagradi svoj dom.' },
  { quest: 'dv_cuda', od: 4, icon: '🎪', name: 'Osam čuda Divljine', opis: 'Klavir za šape, top, dinosaur, leteći tanjur…' },
  { quest: 'dv_dog_druzina', od: 4, icon: '📯', name: 'Zajednička događanja', opis: 'Ugasite vatru, vratite ovce i zaplešite s drugim psima u Divljini.' },
  { quest: 'dv_vlak', od: 4, icon: '🚂', name: 'Vlakić kroz Divljinu', opis: 'Vozi vlakić do svih osam krajeva, sam ili s prijateljima.' },
  { quest: 'dv_pilot', od: 5, icon: '✈️', name: 'Letenje', opis: 'Poleti avionom ili zmajem iznad cijele Divljine.' },
  { quest: 'sk_prijatelj', od: 4, icon: '🏠', name: 'Dolina skloništa', opis: 'Upoznaj prave pse koji traže dom.' },
  { quest: 'zv_mirzam', od: 28, icon: '🌠', name: 'Priča „Zvijezde Velikog Psa”', opis: 'Velika priča za iskusne pse, od 28. do 50. razine.' },
  { quest: 'copor_zov', od: 5, icon: '🌀', name: 'Pohodi čopora', opis: 'Zajedničke pustolovine s prijateljima.' },
];

/**
 * Do tri prijedloga: [{ q, npc, novost }]. Prvi je najbolji sljedeći korak, drugi je novost (ako koja čeka).
 * smije(q): quest se već može uzeti; npc(id): lik; pos: pas u kraju `region`; sam: nema drugih igrača.
 */
export function prijedlozi(questovi, progress, { razina = 1, region = 'brod', pos = { x: 0, z: 0 }, sam = true, smije, npc }) {
  const slobodni = [];
  for (const q of questovi) {
    if (progress.quests?.[q.id] || q.story || !smije(q)) continue;
    const n = npc(q.giver);
    if (!n) continue;
    const kraj = n.region || 'brod';
    const ovdje = kraj === region;
    const novost = NOVOSTI.find((x) => x.quest === q.id) || null;
    // metri do lika i XP kao mjera težine; kad igra sam, zajednički questovi čekaju
    let ocjena = (ovdje ? Math.hypot(n.x - pos.x, n.z - pos.z) : 400) + (q.reward?.xp || 0) * 0.6;
    if (q.coop && sam) ocjena += 250;
    // brod za Poloj otvara nastavak glavne priče, pa čim smije ide prije svih (sam pas ima Bundaša)
    if (q.id === 'brodska_noc') ocjena = -1;
    slobodni.push({ q, npc: n, kraj, ovdje, novost, ocjena, rano: !!novost && razina < novost.od });
  }
  slobodni.sort((a, b) => a.ocjena - b.ocjena);
  const out = [];
  const dodaj = (x) => x && !out.includes(x) && out.length < 3 && out.push(x);
  const spremni = slobodni.filter((x) => !x.rano);
  dodaj(spremni.find((x) => x.ovdje) || spremni[0]);
  dodaj(NOVOSTI.map((n) => spremni.find((x) => x.novost === n)).find((x) => x && !out.includes(x)));
  for (const x of spremni) dodaj(x);
  return out;
}
