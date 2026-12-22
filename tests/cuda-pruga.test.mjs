// Velike igračke, pruga i mostovi u Divljini ne smiju zauzeti isto mjesto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const { CUDA, METE, CISTO } = await js('divljina-krajevi.js');
const { prugaUdaljenost } = await js('vlak-pruga.js');
const { mostUdaljenost, MOST_SIRINA } = await js('mostovi.js');

test('igračke Divljine ne stoje na pruzi ni na mostovima', () => {
  const lose = [];
  for (const c of [...CUDA, ...METE, ...CISTO]) {
    let pruga = Infinity;
    let most = Infinity;
    for (let r = 0; r <= c.r; r += 1) for (let k = 0; k < 48; k++) {
      const x = c.x + Math.cos((k * Math.PI) / 24) * r;
      const z = c.z + Math.sin((k * Math.PI) / 24) * r;
      pruga = Math.min(pruga, prugaUdaljenost(x, z));
      most = Math.min(most, mostUdaljenost(x, z));
    }
    if (pruga < 2.5) lose.push(`${c.id || 'jezero'}: pruga na ${pruga.toFixed(1)} m od ruba`);
    if (most < MOST_SIRINA / 2) lose.push(`${c.id || 'jezero'}: most na ${most.toFixed(1)} m od ruba`);
  }
  assert.deepEqual(lose, []);
});

test('igračke su slobodne dok pas ne sjedi u vlakiću', async () => {
  const { Cuda } = await js('cuda.js');
  const { Vlak } = await js('vlak.js');
  const vlak = Object.create(Vlak.prototype);
  const smeta = () => Cuda.prototype.smeta.call({ g: { vlak } });
  assert.equal(smeta(), '');
  vlak.sjedim = { v: 0, m: 1 };
  assert.match(smeta(), /siđi s vlaka/);
});
