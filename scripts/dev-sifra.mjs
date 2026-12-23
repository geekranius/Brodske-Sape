// Nova šifra za developerski lik: ispiše SOL i PROVJERA za public/js/dev-provjera.js.
// Upotreba: node scripts/dev-sifra.mjs "nova šifra"
import { randomBytes } from 'node:crypto';
import { kljucIzSifre, provjeraKljuca } from '../public/js/dev-provjera.js';

const sifra = process.argv[2];
if (!sifra || sifra.trim().length < 8) {
  console.error('Upotreba: node scripts/dev-sifra.mjs "šifra od barem 8 znakova"');
  process.exit(1);
}
const sol = `brodske-sape/dev/${randomBytes(4).toString('hex')}`;
const provjera = provjeraKljuca(kljucIzSifre(sifra, sol));
console.log('U public/js/dev-provjera.js zamijeni:');
console.log(`const SOL = '${sol}';`);
console.log(`const PROVJERA = '${provjera}';`);
