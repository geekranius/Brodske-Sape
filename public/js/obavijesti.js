// Red obavijesti: da dijete na mobitelu ne dobije šest poruka u istoj sekundi.
// Važno (quest) i odgovor na radnju ide odmah ili čim se oslobodi mjesto, a sitnice
// (`usput`: postignuća, lige, ukrasi, dnevni zadaci) pričekaju mir i dođu zajedno, kao jedna poruka.

export const NAJMANJE = 3000; // toliko se svaka poruka sigurno vidi, i kad druge čekaju
const STRPLJENJE = 25000; // sitnica ni u gužvi ne čeka dulje od ovoga
const NAJVISE_U_REDU = 5;

/** Više sitnica u jednu poruku; jedna ostaje kakva jest. */
export function spojiUsput(popis) {
  if (popis.length < 2) return popis[0] || null;
  const naslovi = popis.map((o) => `${o.icon || '✨'} ${o.title}`);
  const visak = naslovi.length - 4;
  return { icon: '✨', title: 'Usput, još novoga', text: naslovi.slice(0, 4).join(' · ') + (visak > 0 ? ` · i još ${visak}` : ''), kind: 'ach', ms: 7000 };
}

export class RedObavijesti {
  /**
   * @param pokazi (o) => element; ukloni (element) => void; najvise () => koliko ih stane
   * @param skriveno () => true dok se obavijesti ne vide (razgovor na mobitelu)
   */
  constructor({ pokazi, ukloni, najvise, skriveno = () => false }) {
    Object.assign(this, { pokazi, ukloni, najvise, skriveno });
    this.vidljive = [];
    this.red = [];
    this.usput = [];
  }

  get prazno() {
    return !this.vidljive.length && !this.red.length && !this.usput.length;
  }

  dodaj(o, sad) {
    if (this.prazno) this.zadnjiSat = sad; // dok je prazno, nitko ne otkucava
    if (o.usput) {
      this.usput.push({ o, od: sad });
      return;
    }
    // novi cilj ili brojač zamijeni stari koji još čeka: zastarjela uputa samo zbunjuje
    if (o.tema) this.red = this.red.filter((r) => r.o.tema !== o.tema);
    if (!this.skriveno() && !this.red.length && this.oslobodi(o, sad)) this.stavi(o, sad);
    else {
      this.red.push({ o, od: sad });
      // u dugoj gužvi otpadne najstarija koja nije ni o questu ni novi cilj
      if (this.red.length > NAJVISE_U_REDU) {
        const manjeVazna = this.red.findIndex((r) => r.o.kind !== 'quest' && r.o.tema !== 'cilj');
        this.red.splice(Math.max(0, manjeVazna), 1);
      }
    }
  }

  /** Ima li mjesta za `o`? Obična poruka odmah ustupi mjesto, quest tek kad se stigne pročitati. */
  oslobodi(o, sad) {
    while (this.vidljive.length >= this.najvise()) {
      const i = this.vidljive.findIndex((v) => v.o.kind !== 'quest' || sad - v.od >= NAJMANJE);
      if (i < 0) return false;
      this.makni(i);
    }
    return true;
  }

  stavi(o, sad) {
    this.vidljive.push({ o, od: sad, do: sad + (o.ms || 4800), el: this.pokazi(o) });
  }

  makni(i) {
    const [v] = this.vidljive.splice(i, 1);
    this.ukloni(v.el);
  }

  otkucaj(sad) {
    // dok je razgovor preko njih, porukama vrijeme stoji: inače isteknu prije nego što ih itko vidi
    const proslo = sad - (this.zadnjiSat ?? sad);
    this.zadnjiSat = sad;
    if (this.skriveno()) {
      for (const v of this.vidljive) {
        v.od += proslo;
        v.do += proslo;
      }
      return;
    }
    for (let i = this.vidljive.length - 1; i >= 0; i--) if (sad >= this.vidljive[i].do) this.makni(i);
    // jedna po jedna: tko čeka, dobije mjesto tek kad je prethodna bila dovoljno dugo na ekranu
    if (this.red.length) {
      const zadnja = this.vidljive[this.vidljive.length - 1];
      const puno = this.vidljive.length >= this.najvise();
      if ((!puno || sad - zadnja.od >= NAJMANJE) && this.oslobodi(this.red[0].o, sad)) this.stavi(this.red.shift().o, sad);
      return;
    }
    if (!this.usput.length) return;
    const cekala = sad - this.usput[0].od;
    if ((this.vidljive.length || cekala < 400) && cekala < STRPLJENJE) return;
    const o = spojiUsput(this.usput.map((u) => u.o));
    if (!this.oslobodi(o, sad)) return;
    this.usput = [];
    this.stavi(o, sad);
  }
}
