// Gradilišta u Divljini: koliko ih pas smije imati i koliko koštaju. Dijele ih igra i server.

export const NAJVISE_GRADILISTA = 5; // po psu, zajedno s prvim
export const CIJENE_GRADILISTA = [500, 1500, 3500, 7000]; // drugo, treće, četvrto i peto (prvo je besplatno)
// Zadnjih nekoliko slobodnih mjesta na serveru čeka pse koji još nemaju dom.
export const REZERVA_ZA_PRVE = 12;
// Vlasnik koji se mjesec dana nije pojavio na serveru oslobađa mjesto (gradnja mu ostaje u napretku).
export const NAPUSTENO_MS = 30 * 24 * 3600 * 1000;

/** Cijena sljedećeg gradilišta za psa koji je već kupio `kupljeno` dodatnih; null = više ih ne može imati. */
export const cijenaSljedeceg = (kupljeno) => CIJENE_GRADILISTA[Math.max(0, kupljeno | 0)] ?? null;
