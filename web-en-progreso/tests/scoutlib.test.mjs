import test from 'node:test';
import assert from 'node:assert/strict';
import { fraseForma } from '../web/frases.js';
import { casaFuera, vsNivel, dependencia, comoGanarle, fraseZonas } from '../web/scoutlib.js';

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

const eq = (equipo, net, partidos = [], grupo = 'A') => ({ equipo, grupo, pj: 8, rank: { net }, partidos, rival: { efg: 55, tov: 15, orb: 30, ftr: 0.3 } });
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
  const e = { ...eq('Yo', 4, [base, base, { ...base, local: false, net: 12 }, { ...base, local: false, net: 12 }]), rival: { efg: 58, tov: 15, orb: 33 } };
  assert.deepEqual(comoGanarle(e, [...grupo, e], gente), [
    'Concede un tiro efectivo del 58,0 %, por encima de la media del grupo (55,3 %): ataca con tiros abiertos.',
    'Concede un 33,0 % de rebote ofensivo, más que la media del grupo (30,3 %): insiste en la segunda oportunidad.',
    'Su diferencia neta es 5,0 en casa y 12,0 fuera: es más vulnerable en su pista.',
    'PEREZ, X anota el 80 % de sus puntos: limítalo a él.',
  ]);
  assert.ok(comoGanarle(e, [...grupo, e], gente, () => 'Xavi').join(' ').includes('Xavi anota'));
});

test('comoGanarle: tiro efectivo y rebote solo si superan la media del grupo', () => {
  const bajo = { ...e0(), rival: { efg: 55.5, orb: 30.5, tov: 15 } };
  const f = comoGanarle(bajo, [...grupo, bajo], []).join(' ');
  assert.ok(!/tiro efectivo|rebote ofensivo/.test(f));
});

test('comoGanarle: máximo anotador solo con peso y muestra suficientes', () => {
  const rep = [{ equipo: 'Yo', nombre: 'A', pts: 25 }, { equipo: 'Yo', nombre: 'B', pts: 25 }, { equipo: 'Yo', nombre: 'C', pts: 25 }, { equipo: 'Yo', nombre: 'D', pts: 25 }];
  assert.ok(!/anota el/.test(comoGanarle(e0(), grupo, rep).join(' ')));
  const pr = { ...e0(), rival: { efg: 55, orb: 30, tov: 17 } };
  assert.ok(/Fuerza un 17,0 % de pérdidas/.test(comoGanarle(pr, [...grupo, pr], rep).join(' ')));
  const poco = { ...e0(), pj: 2 };
  assert.ok(!/anota el/.test(comoGanarle(poco, grupo, gente).join(' ')));
  const justo = [{ equipo: 'Yo', nombre: 'A', pts: 30 }, { equipo: 'Yo', nombre: 'B', pts: 70 }];
  assert.ok(/B anota el 70 %/.test(comoGanarle(e0(), grupo, justo).join(' ')));
});

test('comoGanarle: sin dato no hay frase, ni «—», ni siglas', () => {
  const e = { ...e0(), rival: { efg: null, tov: 17 } };
  const gente = [{ equipo: 'Yo', nombre: 'A', pts: 25 }, { equipo: 'Yo', nombre: 'B', pts: 25 }, { equipo: 'Yo', nombre: 'C', pts: 25 }, { equipo: 'Yo', nombre: 'D', pts: 25 }];
  assert.deepEqual(comoGanarle(e, grupo, gente), ['Fuerza un 17,0 % de pérdidas rivales: cuida el balón.']);
  assert.ok(!/—|NaN|undefined|eFG/.test(comoGanarle(e0(), grupo, gente).join(' ')));
  assert.deepEqual(comoGanarle({ ...e0(), rival: undefined }, grupo, []), []);
});

test('comoGanarle: pérdidas solo si superan la media; casa/fuera con diferencia y muestra mínimas', () => {
  const rep = [{ equipo: 'Yo', nombre: 'A', pts: 25 }, { equipo: 'Yo', nombre: 'B', pts: 25 }, { equipo: 'Yo', nombre: 'C', pts: 25 }, { equipo: 'Yo', nombre: 'D', pts: 25 }];
  assert.ok(!/pérdidas/.test(comoGanarle(e0(), grupo, rep).join(' ')));
  const dos = (a, b) => ({ ...eq('Yo', 4, [{ ...base, net: a }, { ...base, net: a }, { ...base, local: false, net: b }, { ...base, local: false, net: b }]) });
  assert.ok(!/diferencia neta/.test(comoGanarle(dos(5, 8), grupo, []).join(' ')));
  assert.ok(/diferencia neta/.test(comoGanarle(dos(5, 10), grupo, []).join(' ')));
  assert.ok(!/diferencia neta/.test(comoGanarle(eq('Yo', 4, [base, { ...base, local: false, net: 20 }]), grupo, []).join(' ')));
});

test('fraseZonas: solo con 15 tiros o más y con zona mejor solo si hay muestra', () => {
  const z = { Aro: { int: 20, anot: 12 }, Pintura: { int: 10, anot: 3 }, 'Triple frontal': { int: 2, anot: 2 } };
  assert.equal(fraseZonas(z), 'Tira sobre todo en el aro (63 % de sus tiros). Donde más acierta: el aro (60 %).');
  assert.equal(fraseZonas({ Aro: { int: 14, anot: 7 } }), '');
  assert.equal(fraseZonas(undefined), '');
  assert.equal(fraseZonas({ Aro: { int: 10, anot: 5 }, Pintura: { int: 6, anot: 1 } }), 'Tira sobre todo en el aro (63 % de sus tiros). Donde más acierta: el aro (50 %).');
  assert.equal(fraseZonas({ Aro: { int: 10, anot: 5 }, Pintura: { int: 4, anot: 1 }, 'Triple lateral': { int: 3, anot: 3 } }), 'Tira sobre todo en el aro (59 % de sus tiros). Donde más acierta: el aro (50 %).');
});
