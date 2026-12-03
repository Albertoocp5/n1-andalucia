import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESTILOS, esOscuro, contraste } from '../web/estilo.js';

// Variables de un bloque CSS cuyo selector contiene `sel` (p. ej. ':root{' o 'data-estilo=neon]').
const css = f => readFileSync(new URL('../web/' + f, import.meta.url), 'utf8');
const vars = (txt, sel) => {
  const i = txt.indexOf(sel); assert.ok(i >= 0, 'falta ' + sel);
  const cuerpo = txt.slice(txt.indexOf('{', i) + 1, txt.indexOf('\n}', i));
  return Object.fromEntries([...cuerpo.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6})\b/g)].map(m => [m[1], m[2]]));
};
const tema = css('tema.css'), temas = css('temas.css');
const base = vars(tema, ':root{'), oscuro = vars(tema, 'html[data-theme=dark]{');
const paleta = id => id === 'clasico' || id === 'mi-equipo' ? base
  : id === 'oscuro' ? { ...base, ...oscuro }
  : { ...base, ...(esOscuro(id) ? oscuro : {}), ...vars(temas, `data-estilo=${id}]`) };

for (const { id } of ESTILOS) test('contraste AA: ' + id, () => {
  const p = paleta(id), mal = [];
  const pide = (fg, bg, min) => { const r = contraste(p[fg], p[bg]); if (!(r >= min)) mal.push(`${fg} sobre ${bg} = ${r.toFixed(2)} (< ${min})`); };
  for (const fondo of ['--bg', '--surface', '--surface-2'])
    for (const t of ['--ink', '--ink-2', '--mute', '--th', '--title', '--accent-text', '--good', '--bad', '--warn']) pide(t, fondo, 4.5);
  pide('--accent-ink', '--accent', 4.5);
  pide('--brand-ink', '--brand', 4.5); pide('--brand-2', '--brand', 4.5); pide('--brand-ink', '--brand-hi', 4.5);
  pide('--ink', '--hl-bg', 4.5); pide('--good', '--good-bg', 4.5); pide('--bad', '--bad-bg', 4.5);
  pide('--ctl', '--surface', 3); // borde de los controles
  assert.deepEqual(mal, []);
});
