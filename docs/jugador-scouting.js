import { tipped } from './comun.js';
import { fmtNum, por40 } from './frases.js';
import { fraseZonas } from './scoutlib.js';

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };

/** Pestaña Scouting: cada métrica con su explicación en una línea. */
export function renderScouting(root, p, pocos, zonas) {
  const c = p.clutch || { pts: 0, fgm: 0, fga: 0, tov: 0 };
  const x40 = v => por40(v, p.min);
  const items = [
    ['Minutos por partido', 'MIN', fmtNum(p.mpp), 'Lo que juega de media cada partido.'],
    ['Titular', 'Titular', p.pj ? `${p.tit} de ${p.pj}` : '—', 'Partidos en que salió en el quinteto inicial.'],
    ['Faltas cometidas por 40 min', 'FC', fmtNum(x40(p.pf)), 'Faltas que hace en 40 minutos de juego.'],
    ['Faltas recibidas por 40 min', 'FR', fmtNum(x40(p.fr)), 'Faltas que le hacen en 40 minutos de juego.'],
    ['Tiros libres por 40 min', null, fmtNum(x40(p.fta)), 'Tiros libres que lanza en 40 minutos: mide cuánto fuerza la falta.'],
    ['Dobles-dobles', null, p.dd == null ? '—' : String(p.dd), 'Partidos con 10 o más puntos y, además, 10 o más en rebotes, asistencias, robos o tapones.'],
    ['Puntos por partido en casa', null, p.casa?.pj ? fmtNum(p.casa.ppp) : '—', p.casa?.pj ? `En ${p.casa.pj} partidos jugados en casa.` : p.casa?.pj === 0 ? 'Aún no ha jugado en casa.' : 'Sin dato.'],
    ['Puntos por partido fuera', null, p.fuera?.pj ? fmtNum(p.fuera.ppp) : '—', p.fuera?.pj ? `En ${p.fuera.pj} partidos jugados fuera.` : p.fuera?.pj === 0 ? 'Aún no ha jugado fuera.' : 'Sin dato.'],
    ['Puntos en victoria', null, p.vic?.pj ? fmtNum(p.vic.ppp) : '—', p.vic?.pj ? `Media en los ${p.vic.pj} partidos que ganó su equipo.` : p.vic ? 'Su equipo aún no ha ganado con él en pista.' : 'Sin dato.', 1],
    ['Puntos en derrota', null, p.der?.pj ? fmtNum(p.der.ppp) : '—', p.der?.pj ? `Media en los ${p.der.pj} partidos que perdió su equipo.` : p.der ? 'Su equipo aún no ha perdido con él en pista.' : 'Sin dato.', 1],
    ['Asistencias por pérdida', null, p.astTov == null ? '—' : fmtNum(p.astTov, 2), p.astTov == null ? 'Sin pérdidas o sin dato.' : 'Pases de canasta por cada balón perdido: más de 1 es buena señal.', 1],
    ['Final apretado', 'Clutch', c.fga || c.pts ? `${c.pts} pts` : '—',
      c.fga || c.pts ? `${c.fgm}/${c.fga} en tiros de campo y ${c.tov} pérdidas en los últimos 5 minutos con 5 puntos o menos de diferencia.` : 'Sin acciones de tiro en finales apretados.'],
  ];
  root.replaceChildren(...items.map(([t, k, v, sub, ana]) => {
    const a = el('article', null, 'adv-card' + (ana ? ' solo-ana' : ''));
    a.append(k ? tipped(t, k) : el('span', t), el('strong', v), el('em', sub));
    return a;
  }));
  const zf = fraseZonas(zonas);
  if (zf) root.append(el('p', zf, 'adv-note solo-ana'));
  if (pocos) root.prepend(el('p', 'Pocos partidos: las comparaciones aún no son fiables', 'adv-note'));
}
