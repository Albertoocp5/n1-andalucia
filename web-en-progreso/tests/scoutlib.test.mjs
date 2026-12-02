import test from 'node:test';
import assert from 'node:assert/strict';
import { casaFuera, vsNivel, dependencia, comoGanarle } from '../web/scoutlib.js';

test('casaFuera', () => {
  const { casa, fuera } = casaFuera([
    { local: true, pts: 80, opp: 70, off: 100, def: 90, net: 10 },
    { local: false, pts: 60, opp: 70, off: 90, def: 100, net: -10 },
  ]);
  assert.equal(casa.pj, 1); assert.equal(casa.v, 1);
  assert.equal(fuera.pj, 1); assert.equal(fuera.v, 0);
  assert.equal(casa.net, 10);
  assert.equal(casaFuera([]).casa.pj, 0);
  assert.equal(casaFuera([]).casa.net, null);
});

test('dependencia', () => {
  const j = [{ equipo: 'A', nombre: 'X', pts: 300 }, { equipo: 'A', nombre: 'Y', pts: 100 }, { equipo: 'B', nombre: 'Z', pts: 50 }];
  assert.deepEqual(dependencia(j, 'A'), { nombre: 'X', pct: 75 });
  assert.equal(dependencia(j, 'C'), null);
});

const eq = (equipo, net, partidos = [], grupo = 'A') => ({ equipo, grupo, rank: { net }, partidos, rival: { efg: 55, tov: 15, orb: 30, ftr: 0.3 } });
const grupo = [eq('T1', 1), eq('T2', 2), eq('T3', 3), eq('T4', 4), eq('T5', 5), eq('T6', 6), eq('T7', 7), eq('T8', 8)];

test('vsNivel', () => {
  const e = eq('Yo', 4, [{ rival: 'T1', pts: 70, opp: 60 }, { rival: 'T8', pts: 60, opp: 65 }]);
  const r = vsNivel(e, [...grupo, e]);
  assert.deepEqual(r.top3, { pj: 1, v: 1 });
  assert.deepEqual(r.ultimos3, { pj: 1, v: 0 });
});

test('comoGanarle', () => {
  assert.deepEqual(comoGanarle(eq('Yo', 4), grupo, []), []);
  const e = eq('Yo', 4, [{ rival: 'T1', local: true, pts: 70, opp: 60, net: 5, off: 90, def: 80 }]);
  const f = comoGanarle(e, [...grupo, e], [{ equipo: 'Yo', nombre: 'X', pts: 80 }]);
  assert.ok(f.length >= 3 && f.length <= 4);
});
