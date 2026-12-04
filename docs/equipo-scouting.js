import { tipped, puesto, jugador as pn } from './comun.js';
import { fmtNum } from './frases.js';
import { casaFuera, vsNivel, dependencia, comoGanarle } from './scoutlib.js';

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const ok = v => v != null && Number.isFinite(v);
const signed = (v, d = 1) => ok(v) ? (v > 0 ? '+' : '') + fmtNum(v, d) : '—';
const pct = (a, b) => ok(a) && ok(b) && b > 0 ? fmtNum(100 * a / b, 0) + ' %' : '—';
const card = (title, big, sub, key) => {
  const c = el('article', null, 'adv-card');
  c.append(key ? tipped(title, key) : el('span', title), el('strong', big), el('em', sub));
  return c;
};
const record = r => r.pj ? `${r.v} de ${r.pj}` : '—';
const wins = r => r.pj ? record(r) + ' victorias' : 'Sin datos';

/** Pestaña Scouting del equipo. Solo escribe con textContent. */
export function renderScouting(root, team, adv) {
  const ps = team.partidos || [];
  if (!team.pj || !ps.length) { root.replaceChildren(el('p', 'Aún no hay partidos: el scouting aparecerá cuando juegue.', 'adv-note')); return; }
  const { casa, fuera } = casaFuera(ps);
  const nivel = vsNivel(team, adv.equipos);
  const cuarto = n => (team.cuartos || []).find(c => c.per === n);
  const dif = c => c && c.pj > 0 && ok(c.pf) && ok(c.pc) ? (c.pf - c.pc) / c.pj : null;
  const roster = adv.jugadores.filter(p => p.equipo === team.equipo);
  const minTotal = roster.reduce((a, p) => a + (p.min || 0), 0);
  const dep = dependencia(adv.jugadores, team.equipo);
  const grupo = adv.equipos.filter(t => t.grupo === team.grupo);
  const rit = puesto(grupo.map(t => t.ritmo), team.ritmo, true);
  const cards = [
    card('En casa', wins(casa), `Diferencia neta ${signed(casa.net)} por 100 posesiones`, 'Net'),
    card('Fuera', wins(fuera), `Diferencia neta ${signed(fuera.net)} por 100 posesiones`, 'Net'),
    card('Arranque', signed(dif(cuarto(1))), 'puntos de diferencia por partido en el primer cuarto'),
    card('Cierre', signed(dif(cuarto(4))), 'puntos de diferencia por partido en el cuarto cuarto'),
    card('Peso del banquillo', team.banquillo ? pct(team.banquillo.pts, team.pts) : '—', team.banquillo ? `de sus puntos; juega el ${pct(team.banquillo.min, minTotal)} de los minutos` : 'Sin datos de banquillo'),
    card('Máximo anotador', dep ? dep.pct + ' %' : '—', dep ? `de los puntos del equipo son de ${pn(dep.nombre)}` : 'Sin datos de anotación'),
    card('Contra los 3 mejores', wins(nivel.top3), nivel.top3.pj ? 'frente a los 3 mejores equipos de su grupo' : 'Aún no ha jugado contra ellos'),
    card('Contra los 3 últimos', wins(nivel.ultimos3), nivel.ultimos3.pj ? 'frente a los 3 últimos de su grupo' : 'Aún no ha jugado contra ellos'),
    card('Ritmo', fmtNum(team.ritmo), rit ? `posesiones por 40 min · ${rit.pos}.º de ${rit.n} en su grupo` : 'posesiones por 40 min', 'Ritmo'),
  ];
  const grid = el('div', null, 'adv-cards'); grid.append(...cards);

  const filas = [1, 2, 3, 4, 5].map(n => cuarto(n)).filter(Boolean);
  const t = el('table', null, 'adv-table');
  const head = el('tr'); ['Cuarto', 'A favor', 'En contra', 'Diferencia'].forEach((h, i) => head.append(el('th', h, i ? 'num' : null)));
  const th = el('thead'); th.append(head);
  const body = el('tbody');
  for (const c of filas) {
    const g = c.pj > 0 ? v => fmtNum(v / c.pj) : () => '—';
    const tr = el('tr'); tr.append(el('td', c.per === 5 ? 'Prórrogas' : c.per + '.º cuarto'), el('td', g(c.pf), 'num'), el('td', g(c.pc), 'num'), el('td', signed(dif(c)), 'num'));
    body.append(tr);
  }
  t.append(th, body);
  const wrap = el('div', null, 'table-wrap'); wrap.append(filas.length ? t : el('p', 'Puntos por cuarto: —', 'adv-note'));

  const frases = comoGanarle(team, adv.equipos, adv.jugadores, pn);
  const gana = el('section', null, 'pl-section');
  gana.append(el('h2', 'Cómo ganarle'));
  if (frases.length) { const ul = el('ul', null, 'afi-ultimos'); frases.forEach(f => ul.append(el('li', f, 'tarjeta'))); gana.append(ul); }
  else gana.append(el('p', 'No hay datos suficientes para dar consejos.', 'adv-note'));
  // Solo Analista: de dónde vienen los puntos, parciales de temporada y mejores quintetos.
  const o = team.origen, pa = team.parciales;
  const pp = (x, tot, t2) => x && ok(x.pf) && ok(x.pc) ? `${pct(x.pf, tot)} a favor · ${pct(x.pc, t2)} en contra` : '—';
  const run = v => ok(v) && v > 0 ? `${fmtNum(v, 0)} puntos` : '—';
  const extra = el('div', null, 'solo-ana');
  const g2 = el('div', null, 'adv-cards');
  g2.append(
    card('Puntos de triples', o ? fmtNum(o.t3, 0) + ' %' : '—', 'de los puntos del equipo vienen de triples'),
    card('Puntos de tiros libres', o ? fmtNum(o.tl, 0) + ' %' : '—', 'de los puntos vienen de la línea de tiros libres'),
    card('Puntos de canastas de 2', o ? fmtNum(o.t2, 0) + ' %' : '—', 'de los puntos vienen de canastas de dos'),
    card('Puntos tras pérdida rival', pp(team.pxp, team.pts, team.opp), 'de sus puntos llegan justo tras una pérdida o robo; y de los que recibe, tras pérdidas propias'),
    card('Segunda oportunidad', pp(team.sop, team.pts, team.opp), 'de sus puntos llegan tras un rebote ofensivo; y de los que recibe, tras rebotes ofensivos rivales. Una canasta de segunda oportunidad tras pérdida cuenta en ambas tarjetas'),
    card('Forma reciente', Array.isArray(team.forma5) && team.forma5.length ? team.forma5.map(v => signed(v, 0)).join(' · ') : '—', 'diferencia neta por 100 posesiones en sus últimos 5 partidos (el más reciente, a la derecha)'),
    card('Mayor parcial a favor', pa ? run(pa.mayorFavor) : '—', 'seguidos sin que el rival anote (solo se cuentan rachas de 8 o más)'),
    card('Mayor parcial en contra', pa ? run(pa.mayorContra) : '—', 'seguidos del rival sin que anote el equipo'),
    card('Máxima ventaja', pa ? fmtNum(pa.ventajaMax, 0) + ' puntos' : '—', pa ? `y su mayor desventaja fue de ${fmtNum(pa.desventajaMax, 0)}` : 'en un partido de la temporada'),
    card('Remontadas', pa ? fmtNum(pa.remontadas, 0) : '—', 'partidos ganados tras ir perdiendo por 10 o más'),
  );
  extra.append(el('h3', 'Cómo anota y cómo se mueve el marcador'), g2);
  const top = (adv.quintetos || []).filter(l => l.equipo === team.equipo && l.min >= 20 && ok(l.net)).sort((a, b) => b.net - a.net).slice(0, 3);
  extra.append(el('h3', 'Mejores quintetos (20 minutos o más juntos)'));
  if (top.length) { const ul = el('ul', null, 'afi-ultimos'); top.forEach(l => ul.append(el('li', `${l.jug.map(n => pn(n)).join(', ')}: ${signed(l.net)} por 100 posesiones en ${fmtNum(l.min, 0)} minutos`, 'tarjeta'))); extra.append(ul); }
  else extra.append(el('p', 'Ningún quinteto suma aún 20 minutos juntos.', 'adv-note'));
  root.replaceChildren(gana, grid, el('h3', 'Puntos por cuarto (media por partido)'), wrap, extra);
}
