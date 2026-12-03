import test from 'node:test';
import assert from 'node:assert/strict';
import { fraseForma } from '../web/frases.js';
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

test('vsNivel tolera datos ausentes', () => {
  const vacio = { top3: { pj: 0, v: 0 }, ultimos3: { pj: 0, v: 0 } };
  assert.deepEqual(vsNivel(null, grupo), vacio);
  assert.deepEqual(vsNivel(eq('Yo', 4), null), vacio);
  assert.deepEqual(vsNivel({ equipo: 'Yo', grupo: 'A' }, [{ equipo: 'T1', grupo: 'A' }]), vacio);
});

test('fraseForma tolera null y valores no numéricos', () => {
  assert.equal(fraseForma(null), '');
  assert.equal(fraseForma(undefined), '');
  assert.equal(fraseForma([null, undefined]), '');
});

const base = { rival: 'T1', local: true, pts: 70, opp: 60, net: 5, off: 90, def: 80 };
const gente = [{ equipo: 'Yo', nombre: 'PEREZ, X', pts: 80 }, { equipo: 'Yo', nombre: 'Y', pts: 20 }];
const e0 = () => eq('Yo', 4, [base]);

test('comoGanarle: contenido', () => {
  assert.deepEqual(comoGanarle(eq('Yo', 4), grupo, []), []);
  assert.deepEqual(comoGanarle({ ...eq('Yo', 4), partidos: undefined }, grupo, []), []);
  assert.deepEqual(comoGanarle(null, grupo, []), []);
  const e = eq('Yo', 4, [base, { ...base, local: false, net: 9 }]);
  assert.deepEqual(comoGanarle(e, [...grupo, e], gente), [
    'Concede un tiro efectivo del 55,0 %: ataca con tiros abiertos.',
    'Concede un 30,0 % de rebote ofensivo: insiste en la segunda oportunidad.',
    'Su diferencia neta es 5,0 en casa y 9,0 fuera: es más vulnerable en su pista.',
    'PEREZ, X anota el 80 % de sus puntos: limítalo a él.',
  ]);
  assert.ok(comoGanarle(e0(), grupo, gente, () => 'Xavi').join(' ').includes('Xavi anota'));
});

test('comoGanarle: sin dato no hay frase, ni «—», ni siglas', () => {
  const e = { ...e0(), rival: { efg: null, tov: 17 } };
  assert.deepEqual(comoGanarle(e, grupo, null), ['Fuerza un 17,0 % de pérdidas rivales: cuida el balón.']);
  assert.ok(!/—|NaN|undefined|eFG/.test(comoGanarle(e0(), grupo, gente).join(' ')));
  assert.deepEqual(comoGanarle({ ...e0(), rival: undefined }, grupo, []), []);
});
