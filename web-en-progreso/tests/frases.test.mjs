import test from 'node:test';
import assert from 'node:assert/strict';
import { frasePuesto, fraseForma, fmtNum, por40 } from '../web/frases.js';

test('frasePuesto', () => {
  assert.equal(frasePuesto(3, 62, 'puntos'), '3.º de 62 en puntos');
  assert.equal(frasePuesto(null, 62, 'puntos'), '');
});
test('fmtNum', () => {
  assert.equal(fmtNum(83.99999999999999, 0), '84');
  assert.equal(fmtNum(null), '—');
  assert.equal(fmtNum(NaN), '—');
});
test('fraseForma', () => {
  assert.ok(fraseForma([22, 15, 19, 14, 21]).includes('21'));
  assert.equal(fraseForma([]), '');
});
test('por40', () => {
  assert.equal(por40(5, 20), 10);
  assert.equal(por40(5, 0), null);
  assert.equal(por40(null, 20), null);
});
