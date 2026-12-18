// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { boxCollider, circleCollider, segmentCollider, blockedAt, supportAt, depenetrate } from '../public/js/physics.js';

test('kosa ograda blokira samo uz svoju liniju, ne cijeli pravokutnik', () => {
  const fence = segmentCollider(0, 0, 10, 10, 0.26, 1.1);
  assert.ok(blockedAt([fence], 5, 5, 0.42, 0), 'na liniji je blokirano');
  assert.equal(blockedAt([fence], 8, 2, 0.42, 0), null, 'daleko od linije je slobodno (stari kod je tu imao nevidljiv zid)');
});

test('ograda se preskače kad su šape dovoljno visoko', () => {
  const fence = segmentCollider(-5, 0, 5, 0, 0.26, 1.1);
  assert.ok(blockedAt([fence], 0, 0, 0.42, 0.3));
  assert.equal(blockedAt([fence], 0, 0, 0.42, 0.85), null);
});

test('okrenuta kutija (auto) koristi stvarni oblik', () => {
  const car = boxCollider(0, 0, 2, 4, Math.PI / 4, 1.5, { top: true });
  assert.ok(blockedAt([car], 0, 0, 0.4, 0));
  // kut AABB-a koji stari kod blokira, a auto ga ne pokriva
  assert.equal(blockedAt([car], 1.9, 1.9, 0.3, 0), null);
});

test('na klupu se može stati, a s visine se ne propada', () => {
  const bench = boxCollider(0, 0, 2.2, 0.85, 0, 0.58, { top: true });
  assert.equal(supportAt([bench], 0, 0, 0.7), 0.58);
  assert.equal(supportAt([bench], 0, 0, 0.1), -Infinity, 's tla se ne "teleportira" gore bez skoka');
  assert.equal(supportAt([bench], 3, 0, 0.7), -Infinity);
});

test('izguravanje iz prepreke', () => {
  const wall = boxCollider(0, 0, 4, 4, 0.3, 6);
  const [x, z] = depenetrate([wall], 0.2, 0.1, 0.42, 0);
  assert.equal(blockedAt([wall], x, z, 0.42, 0), null);
  const post = circleCollider(10, 10, 1, 6);
  const [a, b] = depenetrate([post], 10.2, 10, 0.42, 0);
  assert.ok(Math.hypot(a - 10, b - 10) >= 1.42 - 1e-6);
});
