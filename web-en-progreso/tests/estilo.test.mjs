import test from 'node:test';
import assert from 'node:assert/strict';
import { ESTILOS, estiloPorDefecto, normalizarEstilo, esOscuro, contraste, paletaMiEquipo, getEstilo, setEstilo } from '../web/estilo.js';

test('hay 7 estilos con id, nombre y color', () => {
  assert.deepEqual(ESTILOS.map(e => e.id), ['clasico', 'oscuro', 'parquet', 'neon', 'verde', 'minimal', 'mi-equipo']);
  for (const e of ESTILOS) assert.ok(e.nombre && /^#[0-9a-f]{6}$/i.test(e.color));
});
test('estilo por defecto según prefers-color-scheme', () => {
  assert.equal(estiloPorDefecto(true), 'oscuro');
  assert.equal(estiloPorDefecto(false), 'clasico');
});
test('ids desconocidos caen en clasico', () => {
  for (const x of ['neon', 'mi-equipo']) assert.equal(normalizarEstilo(x), x);
  for (const x of ['rosa', '', null, undefined, 3, '__proto__']) assert.equal(normalizarEstilo(x), 'clasico');
});
test('oscuros', () => {
  assert.deepEqual(ESTILOS.filter(e => esOscuro(e.id)).map(e => e.id), ['oscuro', 'neon']);
});
test('contraste', () => {
  assert.equal(contraste('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contraste('#fff', '#fff'), 1);
});
test('paleta mi-equipo cumple AA con cualquier color de escudo', () => {
  for (const c of ['#FFD400', '#FFFFFF', '#000000', '#C8102E', '#0033A0', '#00A650', '#FFF200', '#7A7A7A', '#F5E6A8', '#FFD700']) {
    const p = paletaMiEquipo(c);
    assert.ok(contraste(p['--accent-ink'], p['--accent']) >= 4.5, 'tinta sobre acento ' + c);
    assert.ok(contraste(p['--hd-ink'], p['--accent-hd']) >= 4.5, 'tinta sobre insignia ' + c);
    for (const f of ['#E9ECF5', '#FFFFFF']) assert.ok(contraste(p['--hd-text'], f) >= 4.5, 'texto de insignia ' + c);
    for (const f of ['#E9ECF5', '#FFFFFF']) assert.ok(contraste(p['--accent-text'], f) >= 4.5, 'texto de acento ' + c);
    assert.ok(contraste('#FFFFFF', p['--brand']) >= 4.5, 'cabecera ' + c);
    assert.ok(contraste(p['--brand-2'], p['--brand']) >= 4.5, 'enlaces de cabecera ' + c);
    assert.ok(contraste(p['--brand-2'], p['--brand-hi']) >= 4.5, 'selector de modo ' + c);
  }
});
test('sin navegador ni localStorage no lanza', () => {
  assert.equal(getEstilo(), 'clasico');
  assert.doesNotThrow(() => setEstilo('neon'));
});

import { opcionesEstilo, siguienteOpcion } from '../web/estilo.js';
test('opcionesEstilo: mi-equipo desactivado sin favorito, con pista', () => {
  const sin = opcionesEstilo(false), con = opcionesEstilo(true);
  assert.equal(sin.length, 7);
  assert.deepEqual(sin.filter(o => o.desactivado).map(o => o.id), ['mi-equipo']);
  assert.equal(sin.find(o => o.id === 'mi-equipo').pista, 'Elige primero tu equipo');
  assert.equal(con.some(o => o.desactivado), false);
  for (const o of sin) assert.ok(o.bg && o.surface && o.acento && o.nombre);
});
test('siguienteOpcion: flechas con vuelta, saltando desactivadas, Inicio/Fin', () => {
  const o = opcionesEstilo(false); // índice 6 desactivado
  assert.equal(siguienteOpcion(o, 0, 'ArrowRight'), 1);
  assert.equal(siguienteOpcion(o, 0, 'ArrowLeft'), 5);
  assert.equal(siguienteOpcion(o, 5, 'ArrowDown'), 0);
  assert.equal(siguienteOpcion(o, 3, 'ArrowUp'), 2);
  assert.equal(siguienteOpcion(o, 3, 'Home'), 0);
  assert.equal(siguienteOpcion(o, 3, 'End'), 5);
  assert.equal(siguienteOpcion(opcionesEstilo(true), 6, 'ArrowRight'), 0);
  assert.equal(siguienteOpcion(o, 3, 'a'), 3);
});
