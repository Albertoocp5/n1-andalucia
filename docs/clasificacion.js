import { standings, formaNode } from './clasif.js';
import { equipo as eq, botonComparar, escudo, equipoFavorito } from './comun.js';
import { fmtNum } from './frases.js';
import { montarVistas } from './vista.js';
import { pintaLideres } from './lideres.js';

const $ = s => document.querySelector(s);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const signed = v => v == null || !Number.isFinite(v) ? '—' : (v > 0 ? '+' : '') + (Number.isInteger(v) ? v : fmtNum(v));
const get = u => fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);

const [season, adv] = await Promise.all([get('./season.json'), get('./api/avanzadas')]);
const vista = $('#vista');
if (!season?.games?.length || !season.groups) {
  vista.append(el('p', 'Todavía no hay datos.', 'adv-note'));
  throw Error('sin datos');
}
const advTeam = new Map((adv?.equipos || []).map(t => [t.equipo, t]));
const params = new URLSearchParams(location.search);
let tab = params.get('tab') === 'lideres' ? 'lideres' : 'clasificacion';
let escala = 'pp';
let orden = ['pos', 1];
// Grupo: URL, si no el último elegido, si no el del equipo favorito, si no el A.
let grupo = params.get('grupo');
try { grupo ??= localStorage.getItem('n1-grupo'); } catch {}
if (grupo !== '' && !'ABCD'.includes(grupo || 'x')) grupo = Object.keys(season.groups).find(g => season.groups[g].includes(equipoFavorito())) || 'A';

const finals = season.games.filter(g => g.status === 'Final');
const last = finals.map(g => g.date).sort().at(-1);
$('#stamp').textContent = 'Fuente: actas oficiales de Afición FAB · ' + finals.length + ' partidos jugados' + (last ? ' · último el ' + new Date(last + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : '');

const rachaTexto = r => { const n = Number(r.slice(1)); return r === '—' || !n ? '—' : n + (r[0] === 'G' ? (n === 1 ? ' victoria' : ' victorias seguidas') : (n === 1 ? ' derrota' : ' derrotas seguidas')); };
const rachaNum = r => r === '—' ? 0 : (r[0] === 'G' ? 1 : -1) * Number(r.slice(1));
const cuenta = (c, w) => c[0] + '–' + c[1];

// [cabecera, clase, valor para ordenar, celda(r, a), solo analista, ascendente primero]
const COLS = [
  ['#', 'pos', r => r.pos, r => String(r.pos), 0, 1],
  ['Equipo', 'l', r => r.equipo, null, 0, 1],
  ['Balance', 'num', r => r.g, r => r.g + '–' + r.p, 0],
  ['Racha', 'num', r => rachaNum(r.racha), r => rachaTexto(r.racha), 0],
  ['PJ', 'num', r => r.pj, r => String(r.pj), 1],
  ['PF', 'num', r => r.pf, r => String(r.pf), 1],
  ['PC', 'num', r => r.pc, r => String(r.pc), 1, 1],
  ['Dif.', 'num', r => r.dif, r => signed(r.dif), 1],
  ['Casa', 'num', r => r.casa[0], r => cuenta(r.casa), 1],
  ['Fuera', 'num', r => r.fuera[0], r => cuenta(r.fuera), 1],
  ['Últimos 5', '', null, null, 1],
  ['Ataque', 'num', (r, a) => a?.off, (r, a) => fmtNum(a?.off), 1],
  ['Defensa', 'num', (r, a) => a?.def, (r, a) => fmtNum(a?.def), 1, 1],
  ['Net', 'num', (r, a) => a?.net, (r, a) => signed(a?.net), 1],
  ['Ritmo', 'num', (r, a) => a?.ritmo, (r, a) => fmtNum(a?.ritmo), 1],
  ['eFG%', 'num', (r, a) => a?.efg, (r, a) => fmtNum(a?.efg), 1],
  ['TOV%', 'num', (r, a) => a?.tov, (r, a) => fmtNum(a?.tov), 1, 1],
  ['ORB%', 'num', (r, a) => a?.orb, (r, a) => fmtNum(a?.orb), 1],
  ['FTr', 'num', (r, a) => a?.ftr, (r, a) => fmtNum(a?.ftr, 2), 1],
];
const TIPS = { Balance: 'Victorias y derrotas', Net: 'Diferencia entre puntos anotados y recibidos por cada 100 posesiones', Ritmo: 'Posesiones por partido', 'eFG%': 'Acierto de tiro con el triple valorado', 'TOV%': 'Pérdidas por cada 100 posesiones', 'ORB%': 'Rebotes ofensivos capturados', FTr: 'Tiros libres por tiro de campo' };

function tablaGrupo(root, ana) {
  const g = grupo || 'A';
  const games = season.games.filter(x => x.group === g);
  let rows = standings(games, season.groups[g] || []);
  const [k, dir] = orden, col = COLS.find(c => c[0] === k && (ana || !c[4])) || COLS[0];
  if (col !== COLS[0]) rows = [...rows].sort((p, q) => {
    const a = col[2](p, advTeam.get(p.equipo)), b = col[2](q, advTeam.get(q.equipo));
    if (a == null || a !== a) return 1; if (b == null || b !== b) return -1;
    return (typeof a === 'string' ? a.localeCompare(b, 'es') : a - b) * dir;
  });
  else if (dir < 0) rows = [...rows].reverse();
  const wrap = el('div', null, 'table-wrap tabla-in'), t = el('table', null, 'adv-table std-table');
  const tr = el('tr');
  for (const c of COLS.filter(c => ana || !c[4])) {
    const th = el('th', null, c[1]);
    if (c[2]) {
      th.setAttribute('aria-sort', c[0] === col[0] ? (dir > 0 ? 'ascending' : 'descending') : 'none');
      if (ana) { const b = el('button', c[0]); b.type = 'button'; if (TIPS[c[0]]) b.title = TIPS[c[0]]; b.onclick = () => { orden = [c[0], c[0] === col[0] ? -dir : c[5] ? 1 : -1]; pinta(); }; th.append(b); } else th.textContent = c[0];
    } else th.textContent = c[0];
    tr.append(th);
  }
  const thead = el('thead'); thead.append(tr);
  const body = el('tbody');
  for (const r of rows) {
    const a = advTeam.get(r.equipo);
    const x = el('tr', null, r.equipo === equipoFavorito() ? 'fav' : '');
    for (const c of COLS.filter(c => ana || !c[4])) {
      const td = el('td', null, c[1]);
      if (c[0] === 'Equipo') { const link = el('a', eq(r.equipo)); link.href = './equipo.html?n=' + encodeURIComponent(r.equipo); td.append(escudo(r.equipo), link, ...(ana ? [botonComparar({ t: 'e', id: r.equipo, nombre: eq(r.equipo) })] : [])); }
      else if (c[0] === 'Últimos 5') td.append(formaNode(r));
      else td.textContent = c[3](r, a);
      if (c[0] === 'Dif.') td.classList.add(r.dif > 0 ? 'good' : r.dif < 0 ? 'bad' : 'x');
      x.append(td);
    }
    body.append(x);
  }
  t.append(thead, body); wrap.append(t);
  root.append(el('h2', 'Grupo ' + g), wrap);
  const next = games.filter(x => x.status !== 'Final').sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time));
  if (next.length) {
    const rnd = next[0].round || '', list = next.filter(x => x.round === rnd);
    const p = el('p', null, 'adv-note'); const a = el('a', 'Ver la ' + rnd.toLowerCase() + ' →'); a.href = './index.html?jornada=' + encodeURIComponent(rnd) + '&grupo=' + g;
    p.append(document.createTextNode('Próxima: ' + (rnd || 'jornada') + ' · ' + list.length + ' partidos. '));
    if (rnd) p.append(a);
    root.append(p);
  }
  root.append(el('p', 'Desempate: victorias; si hay empate, victorias y diferencia de puntos en los partidos entre los equipos empatados; después, diferencia general y puntos a favor.', 'adv-note'));
}

function lideres(root, ana) {
  if (!adv?.jugadores) { root.append(el('p', 'Todavía no hay datos.', 'adv-note')); return; }
  pintaLideres(root, adv, grupo, ana ? escala : 'pp', ana);
}

const pinta = montarVistas(vista, {
  aficionado: root => (tab === 'lideres' ? lideres : tablaGrupo)(root, false),
  analista: root => (tab === 'lideres' ? lideres : tablaGrupo)(root, true),
});

function chips(box, items, actual, alElegir) {
  box.replaceChildren(...items.map(([v, txt]) => {
    const b = el('button', txt, 'chip'); b.type = 'button'; b.setAttribute('aria-pressed', String(v === actual)); b.onclick = () => alElegir(v); return b;
  }));
}
function cabecera() {
  chips($('#pestanas'), [['clasificacion', 'Clasificación'], ['lideres', 'Líderes']], tab, v => { tab = v; sync(); });
  chips($('#grupos'), [...(tab === 'lideres' ? [['', 'Toda la N1']] : []), ...['A', 'B', 'C', 'D'].map(g => [g, 'Grupo ' + g])], tab === 'lideres' ? grupo : grupo || 'A', v => { grupo = v; try { if (v) localStorage.setItem('n1-grupo', v); } catch {} sync(); });
  chips($('#escalas'), [['pp', 'Por partido'], ['tot', 'Totales'], ['p40', 'Por 40 minutos']], escala, v => { escala = v; sync(); });
  $('#escalas').hidden = tab !== 'lideres' || document.documentElement.dataset.modo !== 'analista';
}
function sync() {
  const q = new URLSearchParams(); if (tab === 'lideres') q.set('tab', 'lideres'); if (grupo) q.set('grupo', grupo);
  history.replaceState(null, '', location.pathname + (q.size ? '?' + q : ''));
  cabecera(); pinta();
}
window.addEventListener('n1-modo', cabecera);
cabecera();
