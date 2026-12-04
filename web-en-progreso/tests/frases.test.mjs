import test from 'node:test';
import assert from 'node:assert/strict';
import { frasePuesto, fraseForma, fmtNum, por40, fraseRacha } from '../web/frases.js';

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

test('fraseRacha: singular, plural y dato inválido', () => {
  assert.equal(fraseRacha('G1'), '1 victoria');
  assert.equal(fraseRacha('G3'), '3 victorias');
  assert.equal(fraseRacha('P1'), '1 derrota');
  assert.equal(fraseRacha('P2'), '2 derrotas');
  for (const x of [null, undefined, '', 'G', 'Gx']) assert.equal(fraseRacha(x), '—');
});

test('jornadaCompleta: salta jornadas a medias y devuelve null sin ninguna', async () => {
  const { jornadaCompleta } = await import('../web/frases.js');
  const j = (n, g) => ({ jornada: n, grupo: g, jugador: {}, equipo: {} });
  const gm = (r, group, status) => ({ round: 'Jornada ' + r, group, status });
  const games = [gm(9, 'B', 'Final'), gm(9, 'B', 'Final'), gm(10, 'B', 'Final'), gm(10, 'B', 'Programado'), gm(10, 'A', 'Final'), gm(3, 'D', 'Programado')];
  const js = [j(9, 'B'), j(10, 'B'), j(10, 'A'), j(3, 'D')];
  assert.equal(jornadaCompleta(js, games, 'B').jornada, 9);
  assert.equal(jornadaCompleta(js, games, 'A').jornada, 10);
  assert.equal(jornadaCompleta(js, games, 'D'), null);
  assert.equal(jornadaCompleta(undefined, games, 'B'), null);
});
