// Vlakići Divljine: strojovođa Franjo, zadatak za početak i postignuća.
import { POSTAJA } from './vlak-pruga.js';

export const VLAK_NPCS = [
  {
    id: 'dv_franjo', name: 'Strojovođa Franjo', role: 'brine se za vlakiće', kind: 'human', emoji: '🚂',
    x: 9.4, z: 48, ry: -Math.PI / 2, region: 'divljina', quest: 'dv_vlak',
    look: { shirt: 0x2f4f7a, pants: 0x2a3140, skin: 0xe0b48c, hair: 0xb8b2a8, hat: 0x26364e, scarf: 0xd8362f },
    idle: [
      'Pruga prolazi kroz svih osam krajeva. Vlakićem si začas ondje kamo bi pješice {hodao|hodala} pola sata!',
      'Ako vlakića nema, pozvoni zvonom na peronu i jedan će doći.',
      'Na skretnici pogledaj zelenu ploču: piše kamo vodi lijevo, ravno i desno.',
      'Sretnu li se dva vlakića, jedan preskoči drugoga. Ne pitaj kako. Tajna struke!',
    ],
    intro: [
      '{Dobrodošao|Dobrodošla} na postaju Vatrište! Ja sam Franjo, a ovo su moji vlakići. Voziti ih smije svaki pas.',
      'Popni se u lokomotivu, zatrubi i odvezi se u neki drugi kraj. A ja ću ovdje slušati kako tutnji.',
    ],
    thanks: ['Čuo sam te sve do ovdje! Od danas si {pravi strojovođa|prava strojovotkinja}.'],
    busy: ['Lokomotiva ima upravljač, vagoni imaju mjesta za prijatelje. Samo naprijed!'],
  },
];

export const VLAK_QUESTS = [
  {
    id: 'dv_vlak', region: 'divljina', title: 'Mali strojovođa', giver: 'dv_franjo',
    text: 'Provozaj se vlakićem kroz Divljinu.',
    steps: [
      { type: 'flag', title: 'Sjedni za upravljač vlakića', flag: 'vlak_vozio', region: 'divljina', x: POSTAJA.vatriste.mjestoPerona.x, z: POSTAJA.vatriste.mjestoPerona.z,
        how: 'Vlakić stoji uz peron postaje Vatrište, južno od kamenih vrata. Stani uz lokomotivu i pritisni [E]. Ako ga nema, pozvoni zvonom na peronu ([E]).' },
      { type: 'flag', title: 'Zatrubi', flag: 'vlak_trubio', region: 'divljina', x: POSTAJA.vatriste.mjestoPerona.x, z: POSTAJA.vatriste.mjestoPerona.z,
        how: 'Dok sjediš u vlakiću, dodirni 📯 ili pritisni razmaknicu.' },
      { type: 'flag', title: 'Stani na postaji u nekom drugom kraju', flag: 'vlak_stigao', region: 'divljina', x: POSTAJA.more.mjestoPerona.x, z: POSTAJA.more.mjestoPerona.z,
        how: 'Dodirni ▲ i vlakić krene. Na skretnici odaberi lijevo, ravno ili desno: na gumbu piše u koji kraj vodi. Uspori s ▼ i stani uz peron. Ne da ti se voziti? Dodirni 🤖 i odaberi postaju, a vlakić vozi sam.' },
      { type: 'talk', title: 'Ispričaj Franji kako je bilo', npc: 'dv_franjo', how: 'Franjo čeka kod postaje Vatrište. Najbrže je, naravno, vlakićem.' },
    ],
    reward: { bones: 120, xp: 150 },
    done: 'Vlakići su sada i tvoji. Sjedni u bilo koji i vozi kamo želiš!',
  },
];

export const VLAK_ACHIEVEMENTS = [
  { id: 'vlak_prvi', icon: '🚂', name: 'Tu-tuuu!', desc: 'Prvi put sjedni za upravljač vlakića u Divljini.' },
  { id: 'vlak_putnik', icon: '🎫', name: 'Putnik u vagonu', desc: 'Provozaj se 500 m u vagonu dok vlakić vozi drugi pas.' },
  { id: 'vlak_prijatelj', icon: '🐕‍🦺', name: 'Svi u vlak!', desc: 'Provozaj prijatelja u svom vlakiću 500 m.' },
  { id: 'vlak_5km', icon: '🛤️', name: 'Mali strojovođa', desc: 'Odvezi 5 km vlakićem.' },
  { id: 'vlak_25km', icon: '🏅', name: 'Veliki strojovođa', desc: 'Odvezi 25 km vlakićem.' },
  { id: 'vlak_postaje', icon: '🚉', name: 'Vozni red u glavi', desc: 'Stani vlakićem na svih 17 postaja Divljine.' },
  { id: 'vlak_truba', icon: '📯', name: 'Budilica Divljine', desc: 'Zatrubi 20 puta.' },
  { id: 'vlak_natrag', icon: '⏪', name: 'Rikverc', desc: 'Vozi 200 m unatrag bez stajanja.' },
  { id: 'vlak_jezero', icon: '🌉', name: 'Preko velike vode', desc: 'Prijeđi vlakićem vijadukt preko Velikog jezera.' },
  { id: 'vlak_noc', icon: '🌙', name: 'Noćni vlak', desc: 'Odvezi 1 km po mraku.' },
  { id: 'vlak_hop', icon: '🐸', name: 'Hop, preko!', desc: 'Neka tvoj vlakić preskoči drugi ili drugi preskoči njega.' },
];
