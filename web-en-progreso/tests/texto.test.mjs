import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizar, coincide } from '../web/texto.js';

test('normalizar', () => assert.equal(normalizar('MUÑOZ LUCENA, PABLO'), 'munoz lucena pablo'));
test('coincide', () => {
  assert.equal(coincide('munoz pablo', 'MUÑOZ LUCENA, PABLO'), true);
  assert.equal(coincide('xyz', 'MUÑOZ LUCENA, PABLO'), false);
  assert.equal(coincide('', 'abc'), false);
});
