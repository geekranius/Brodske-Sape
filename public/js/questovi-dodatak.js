// Razrada starijih questova: dodatni koraci (zaplet, dostava na vrijeme, odluka s posljedicom)
// i rečenice kojima se likovi kasnije sjete što je pas odlučio. Koraci se umeću prije koraka
// `prije` (indeks u izvornom questu), pa već dovršeni questovi ostaju dovršeni.

export const DODATNI_KORACI = [
  { quest: 'naocale', prije: 1, koraci: [
    { type: 'bark', visual: 'birds', label: 'svrake', title: 'Otjeraj svrake koje kradu lančić', count: 1, targets: [{ x: 14, z: 29.5 }],
      how: 'Svrake vole sve što se sjaji i već kruže oko lančića! Priđi im i zalaj ([B]).' },
  ] },
  { quest: 'buhtle', prije: 1, koraci: [
    { type: 'izbor', title: 'Ostala je jedna buhtla. Odluči kod Mice', npc: 'mica',
      how: 'Mačka Mica na Korzu gleda u tvoju vrećicu. Razgovaraj s njom ([E]) i odluči.',
      lines: ['Osjećam buhtlu. Ne pitam. Samo kažem da je osjećam.', 'Ti je imaš, ja je gledam. Što sad?'],
      opcije: [
        { label: 'Daj je Mici', setFlag: 'izb_buhtla_mica', odgovor: ['...Hm. Nisam to očekivala od psa.', 'Mrrr. To nije predenje. To je... probava.'], nagrada: { xp: 25 } },
        { label: 'Vrati je Stjepanu', setFlag: 'izb_buhtla_vracena', odgovor: ['Pošten pas. Dosadno, ali pošteno.', 'Stjepan će brojati vrećice, znaš. Uvijek broji.'], nagrada: { bones: 25 } },
      ] },
  ] },
  { quest: 'mreza', prije: 1, koraci: [
    { type: 'dostava', title: 'Odnesi svježu ribu Mici na Korzo', label: 'svježa riba', icon: '🐟', od: { x: 25, z: 71 }, do: { x: 52, z: -5.5 }, r: 3, vrijeme: 23,
      propalo: 'Riba je omekšala!', how: 'U mreži je ostala riba za Micu. Uzmi je na rivi blizu Joze ([E]) i trči ([Shift]) do Korza dok je svježa.' },
  ] },
  { quest: 'kljucevi', prije: 1, koraci: [
    { type: 'izbor', title: 'Odaberi pravi ključ s Ivanom', npc: 'ivan',
      how: 'Razgovaraj s čuvarom Ivanom ([E]) i razmisli koji ključ otvara blagovaonicu.',
      lines: ['Sva tri! Ali samo jedan otvara staru blagovaonicu, a brava voli da je se prvo upita.', 'Na prvom je ugraviran top, na drugom žlica, na trećem konj. Koji otvara vrata tamo gdje su vojnici jeli?'],
      opcije: [
        { label: 'Ključ s topom', krivo: 'Klik... ništa. Topom se ne jede juha. Taj je za oružarnicu.' },
        { label: 'Ključ sa žlicom', tocno: true, odgovor: ['Klik-klak! Žlica za blagovaonicu, naravno. Tristo godina, a brava kao nova.', 'Osjećaš li to? Miris kruha. Neki zidovi ga nikad ne zaborave.'] },
        { label: 'Ključ s konjem', krivo: 'Klik... ništa. Taj je za konjušnicu. Gdje se jelo, tu treba druga slika.' },
      ] },
  ] },
  { quest: 'mrkve', prije: 1, koraci: [
    { type: 'izbor', title: 'Iskopala se i šesta mrkva. Reci Zeki', npc: 'zeko',
      how: 'Zeko je tražio točno pet mrkvi, a u rupi je bila još jedna. Razgovaraj s njim ([E]).',
      lines: ['Jedan, dva, tri, četiri, pet... šest?! Rekao sam pet! Šest je pohlepa!', 'Što ćemo sad s njom? Ja ne mogu ni gledati.'],
      opcije: [
        { label: 'Posadimo je natrag', setFlag: 'izb_mrkva_posadena', odgovor: ['Genijalno! Procvjetat će i dati sjeme. Iz jedne mrkve bit će ih sto.', '...Sto je jako puno pohlepe. Ali lijepe.'], nagrada: { xp: 30 } },
        { label: 'Dajmo je konju Šarcu', setFlag: 'izb_mrkva_sarac', odgovor: ['Konju? On je jako velik. Hoće li reći hvala?', 'Neće? Dobro. Reći ću ja umjesto njega: hvala.'], nagrada: { bones: 30 } },
      ] },
  ] },
  { quest: 'sjenke', prije: 1, koraci: [
    { type: 'hiddenSpots', title: 'Nanjuši što je sjene privuklo u park', count: 3,
      how: 'Sjene su pobjegle, ali nešto su tražile. Pritisni [F] u parku i kod plavih krugova pritisni [E].',
      spots: [{ x: -34.5, z: 56, label: 'ugašena svjetiljka' }, { x: -26, z: 46, label: 'razbijeno staklo' }, { x: -43, z: 50, label: 'stara fotografija parka' }] },
    { type: 'izbor', title: 'Odluči s djedom Lukom što dalje', npc: 'luka',
      how: 'Razgovaraj s djedom Lukom ([E]). Tvoja odluka mijenja park.',
      lines: ['Ugašena svjetiljka i stara fotografija? Čekaj... tu je nekad gorjelo svjetlo cijelu noć.', 'Možda se sjene nisu šuljale. Možda su samo tražile svjetlo koje se ugasilo. Što ćemo?'],
      opcije: [
        { label: 'Upalimo svjetiljku opet', setFlag: 'izb_park_svjetlo', odgovor: ['Eto... gori. Vidiš one dvije sjene ispod nje? Mirne su kao mačke.', 'Nisam ih se trebao bojati. Trebao sam samo pitati.'], nagrada: { xp: 50 } },
        { label: 'Čuvajmo park zajedno', setFlag: 'izb_park_straza', odgovor: ['Ti i ja, i stari Bundaš. Prava noćna straža!', 'Donijet ću deku i čaj. Ti donesi lavež.'], nagrada: { bones: 50 } },
      ] },
  ] },
  { quest: 'jabuke', prije: 1, koraci: [
    { type: 'izbor', title: 'Pokaži Šarcu jabuke', npc: 'sarac',
      how: 'U jednoj jabuci je crvić. Razgovaraj sa Šarcem ([E]) i odluči što ćeš mu reći.',
      lines: ['Hmph. Četiri jabuke. Ova četvrta... miče se.'],
      opcije: [
        { label: 'Unutra je crvić. Daj tri, crviću jedna', setFlag: 'izb_crvic', odgovor: ['Dijelim jabuku s crvom. Do čega sam došao.', '...Pozdravi ga. Reci mu da stanuje kod dobrog konja.'], nagrada: { xp: 25 } },
        { label: 'Ta je posebna, plesačica', setFlag: 'izb_plesacica', odgovor: ['Plesačica. Aha. Ja sam konj, a ne ždrijebe.', 'Ali to je bila najbolja šala ove godine. Hmph-hmph. To je smijeh.'], nagrada: { bones: 25 } },
      ] },
  ] },
  { quest: 'kitica', prije: 1, koraci: [
    { type: 'dostava', title: 'Pusti zmaja: trči s njim preko polja', label: 'popravljeni zmaj', icon: '🪁', od: { x: 22, z: 33 }, do: { x: 2, z: 4 }, r: 3, vrijeme: 12,
      propalo: 'Zmaj je pao!', how: 'Zmaj poleti samo ako trčiš. Uzmi ga kod Petra ([E]) i bez stajanja trči ([Shift]) do zelenog svjetla.' },
  ] },
  { quest: 'splav', prije: 2, koraci: [
    { type: 'izbor', title: 'Pomozi Roki dati ime splavu', npc: 'roko',
      how: 'Razgovaraj s Rokom ([E]) i odaberi ime. Roko će ga zapamtiti.',
      lines: ['Splav bez imena donosi nesreću. Tako kažu stari ribari, a ja sam sad stari ribar.', 'Ti si ga {gradio|gradila} sa mnom. Kako da ga nazovemo?'],
      opcije: [
        { label: '„Pas”', setFlag: 'izb_splav_pas', odgovor: ['Kratko i pošteno. „Pas” plovi, „Pas” lovi, „Pas” se uvijek vrati doma.'], nagrada: { xp: 30 } },
        { label: '„Savska vila”', setFlag: 'izb_splav_vila', odgovor: ['Otmjeno! Morat ću se obrijati. Možda.'], nagrada: { xp: 30 } },
        { label: '„Tonem”', setFlag: 'izb_splav_tonem', odgovor: ['Ha! Kad me zovu preko radija: „Ovdje Roko, Tonem!” Cijela Sava će trčati.'], nagrada: { xp: 30 } },
      ] },
  ] },
  { quest: 'konji', prije: 1, koraci: [
    { type: 'dostava', title: 'Odnesi zob ždrebetu u arenu', label: 'vrećica zobi', icon: '🌾', od: { x: -26, z: -21.5 }, do: { x: -57, z: -40 }, r: 3.4, vrijeme: 14,
      propalo: 'Zob se prosula!', how: 'Ždrijebe u areni je najgladnije. Uzmi vrećicu zobi ispred staje ([E]) i trči ([Shift]) na zapad do arene.' },
  ] },
];

// Lik se sjeti odluke: rečenica u običnom razgovoru kad pas ima zastavicu.
export const PAMTI = {
  mica: [['izb_buhtla_mica', 'Ona buhtla... bila je prihvatljiva. Smiješ sjesti metar bliže klupi.'], ['izb_buhtla_vracena', 'Stjepan se hvali kako si {vratio|vratila} buhtlu. Meni nisi ni mrvicu.']],
  stjepan: [['izb_buhtla_vracena', 'Vratiti toplu buhtlu, a ne zagristi! Takvog radnika još nisam imao.']],
  zeko: [['izb_mrkva_posadena', 'Šesta mrkva je pustila listove! Svaki dan joj pričam priče.'], ['izb_mrkva_sarac', 'Konj je pojeo mrkvu i rekao „hmph”. Mislim da smo prijatelji.']],
  sarac: [['izb_mrkva_sarac', 'Hmph. Zec mi je poslao mrkvu. Mali je, ali ima ukusa.'], ['izb_crvic', 'Crvić se preselio. Kaže da mu fale moje priče.'], ['izb_plesacica', 'Pitao sam drugu jabuku pleše li. Ništa. Hmph.']],
  luka: [['izb_park_svjetlo', 'Svjetiljka gori svaku noć. Sjene i ja pijemo čaj. Oni ne piju, ali su pristojni.'], ['izb_park_straza', 'Naša noćna straža drži park. Bundaš je noćas uhvatio jedan list.']],
  roko: [['izb_splav_pas', '„Pas” plovi kao san. Kad ga pozovem, skoro da zamaše repom.'], ['izb_splav_vila', '„Savska vila” traži svježu boju. Vile su zahtjevne.'], ['izb_splav_tonem', 'Jučer sam opet javio „Tonem!” i došla su tri čamca. Ostali su na ručku.']],
  dragica: [['izb_srce_dragica', 'Ljubica mi je poslala licitarsko srce. Visi iznad kokošinjca, i kokoši su ponosne.']],
  vesna: [['izb_sir_azil', 'Iz Ramarina nam je stigao kozji sir! Repovi su mahali cijelo popodne.']],
  trz_ljubica: [['izb_srce_duro', 'Đuro je srce objesio u traktor. Od tada vozi sporije, da se ne trese.']],
  trz_evica: [['izb_gnijezdo', 'Pačići su se izlegli! Najmanji stalno trči za psima. Znaš po kome je dobio ime.'], ['izb_zamjena', 'Patke su zadovoljne starom košarom. A ja svojom najljepšom!']],
  trz_pavo: [['izb_sir_piknik', 'Ponekad se sjetim našeg piknika. Korica je bila tvoja, sjećaš se?']],
  trz_adam: [['izb_vaga_postena', 'Otkad sam priznao za vagu, imam dvostruko više kupaca. Tko bi rekao?'], ['izb_vaga_tiho', 'Znaš što? Ipak sam objesio cedulju o vagi. Tvoj pogled me proganjao.']],
  trz_nevenka: [['izb_sal_pahulje', 'Spasitelji nose šal s pahuljama. Kažu da se na njemu snijeg ne otapa.'], ['izb_sal_sapice', 'Tvoja šapica je na šalu spasitelja. Vidi se s pola staze!']],
  trz_iskra: [['izb_put_suma', 'Kroz šumu smo prošli tiho kao magla. Sjene su nas tražile na livadi!'], ['izb_put_livada', 'Pjevali smo cijelim putem. Jedna sjena je, kunem se, pjevušila s nama.']],
  trz_manda: [['izb_sajam_glazba', 'Tambure još zvone po Trgu. Luka je plesao tri kola!'], ['izb_sajam_igre', 'Djeca još pitaju kad će opet utrke. Sajam je uspio!'], ['izb_sajam_torta', 'Od one torte ostala je samo svijeća. Čuvam je za sljedeći sajam.']],
};

/** Sjećanja likova iz drugih datoteka (npr. priča „Izgubljene stranice”). */
export function dodajPamti(popis) {
  for (const [id, l] of Object.entries(popis)) PAMTI[id] = [...(PAMTI[id] || []), ...l];
}

/** Zahvala za baš taj posao, kad lik daje više questova ili inače nema svoju rečenicu. */
export const ZAHVALE = {
  izazov_trk: ['Uh, vjetar mi je odnio kapu kad si {projurio|projurila}! Riva je tvoja.', 'Bronca je početak. Srebro čeka kad malo potreniraš.'],
  izazov_skok: ['Čula sam zvono do Trga! Tko se popne na toranj, taj zna gledati prije skoka.', 'Iznad brončanog su još dva zvona. Kad god poželiš.'],
  izazov_plivanje: ['Tri bove, a jedva si {mokar|mokra} iza ušiju! Dobro, malo više od toga.', 'Otresi se, ali molim te, ne pokraj mene.'],
  trojac: ['Trk, skok i plivanje, i to sve srebrno. To u Brodu nije napravio nitko prije tebe!', 'Ova ogrlica je stajala u vitrini i čekala. Danas je tvoja.'],
  loznica: ['Čuješ li je? Od 1922. čeka da joj netko opet kaže: kreni!', 'U ložionici uvijek ima mjesta za {strojovođu|strojovotkinju} s četiri šape.'],
  marsonija: ['CAVE CANEM, čuvaj se psa! A meni je baš pas otvorio riznicu.', 'U knjizi o Marsoniji prvo poglavlje počinje tvojom šapom.'],
  jelas: ['Zapisala sam sve do zadnje čaplje, i nijedna nije poletjela od straha.', 'Tako tiho može hodati samo netko tko ptice stvarno voli.'],
  dv_sape: ['Pruće na šapama i prva breza! Moj djed je počeo isto tako.', 'Drvo čuvaj. Od njega se u Divljini gradi sve, i dom.'],
  dv_lopovi: ['Lisac, svraka i vepar, a ti nemaš ni ogrebotine? {Majstore|Majstorice}!', 'Zapamti: tko podijeli užinu, dobije prijatelja. Čak i među lopovima.'],
  dv_krajevi: ['Svih osam tabora! Karta mi je prvi put bez ijedne bijele mrlje.', 'A na svakoj stanici ista priča: Munja je bila ovdje. Njezina zadnja poruka još čeka.'],
  dv_munja: ['Pročitaj mi još jednom, polako… „Nikad više nije {izgubljen|izgubljena}.”', 'Munjina priča je sad ispričana do kraja. A {završio|završila} si je ti.'],
  sk_setnja_q: ['Gledala sam vas s vrata. Taj rep nije prestao mahati cijelom alejom!', 'Šetnja i loptica nama su sitnica, a njemu najbolji dio dana.'],
  zb_q_prvak: ['Dvanaest zvjezdica! Od diska do krtica, svi pričaju samo o tebi.', 'Titula prvaka svih igara je tvoja. Boje biraš ti!'],
  copor_oblaci: ['Netko drži most, netko prelazi, pa se zamijenite. To je čopor!', 'I Grmelju ste izmamili smijeh. Čula sam ga čak ovamo.'],
  copor_vrt: ['Mali kao mravi, a kamen ste gurali kao medvjedi!', 'Grga mi je poslao gomolj na dar. Veći je od moje kućice.'],
  copor_izazov: ['Treći izazov, dvije mijene i tri zvjezdice. Stanite mirno da vas pogledam.', 'Da. Ovako izgleda pravi čopor.'],
};

/** Umetni dodatne korake u questove (poziva se jednom, na kraju content.js). */
export function razradiQuestove(byId) {
  for (const d of [...DODATNI_KORACI].sort((a, b) => b.prije - a.prije)) {
    const q = byId[d.quest];
    if (q && !q.razradjen) {
      q.steps.splice(d.prije, 0, ...d.koraci);
      q.razradjen = true;
    }
  }
  for (const [id, l] of Object.entries(ZAHVALE)) byId[id].thanks = l;
}
