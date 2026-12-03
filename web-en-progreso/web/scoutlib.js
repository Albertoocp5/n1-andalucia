import { fmtNum } from './frases.js';

const rec = (ps) => {
  const m = (k) => (ps.length ? ps.reduce((a, p) => a + p[k], 0) / ps.length : null);
  return { pj: ps.length, v: ps.filter((p) => p.pts > p.opp).length, off: m('off'), def: m('def'), net: m('net') };
};

export const casaFuera = (partidos) => ({
  casa: rec(partidos.filter((p) => p.local)),
  fuera: rec(partidos.filter((p) => !p.local)),
});

export function vsNivel(equipo, equipos) {
  const grupo = (equipos || []).filter((e) => e.grupo === equipo?.grupo && e.rank?.net != null);
  const n = grupo.length;
  const rank = new Map(grupo.map((e) => [e.equipo, e.rank.net]));
  const cuenta = (ok) => {
    const ps = (equipo?.partidos || []).filter((p) => rank.has(p.rival) && ok(rank.get(p.rival)));
    return { pj: ps.length, v: ps.filter((p) => p.pts > p.opp).length };
  };
  return { top3: cuenta((r) => r <= 3), ultimos3: cuenta((r) => r > n - 3) };
}

export function dependencia(jugadores, nombreEquipo) {
  const js = (jugadores || []).filter((j) => j.equipo === nombreEquipo);
  const total = js.reduce((a, j) => a + j.pts, 0);
  if (!js.length || !total) return null;
  const top = js.reduce((a, j) => (j.pts > a.pts ? j : a));
  return { nombre: top.nombre, pct: Math.round((top.pts / total) * 100) };
}

const ok = (v) => v != null && Number.isFinite(v);

const MARGEN = 1; // puntos porcentuales sobre la media del grupo para llamarlo «clara» ventaja
const CF_MIN_DIF = 5; // diferencia neta mínima entre casa y fuera para hablar de vulnerabilidad
const CF_MIN_PJ = 2; // partidos mínimos en cada lado
const DEP_MIN_PCT = 30; // peso mínimo del máximo anotador para señalarlo
const DEP_MIN_PJ = 3; // partidos mínimos para fiarse de ese peso
const mediaRival = (equipo, equipos, k) => {
  const v = (equipos || []).filter((e) => e.grupo === equipo.grupo && e.pj > 0 && ok(e.rival?.[k])).map((e) => e.rival[k]);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

// Cada frase solo aparece si existen los datos que la sostienen.
export function comoGanarle(equipo, equipos, jugadores, nombre = (n) => n) {
  const ps = equipo?.partidos || [];
  if (!ps.length) return [];
  const r = equipo.rival || {};
  const { casa, fuera } = casaFuera(ps);
  const frases = [];
  const mEfg = mediaRival(equipo, equipos, 'efg'), mOrb = mediaRival(equipo, equipos, 'orb'), mTov = mediaRival(equipo, equipos, 'tov');
  if (ok(r.efg) && ok(mEfg) && r.efg >= mEfg + MARGEN) frases.push(`Concede un tiro efectivo del ${fmtNum(r.efg)} %, por encima de la media del grupo (${fmtNum(mEfg)} %): ataca con tiros abiertos.`);
  if (ok(r.orb) && ok(mOrb) && r.orb >= mOrb + MARGEN) frases.push(`Concede un ${fmtNum(r.orb)} % de rebote ofensivo, más que la media del grupo (${fmtNum(mOrb)} %): insiste en la segunda oportunidad.`);
  if (ok(casa.net) && ok(fuera.net) && casa.pj >= CF_MIN_PJ && fuera.pj >= CF_MIN_PJ && Math.abs(casa.net - fuera.net) >= CF_MIN_DIF) {
    frases.push(`Su diferencia neta es ${fmtNum(casa.net)} en casa y ${fmtNum(fuera.net)} fuera: ${casa.net > fuera.net ? 'es más vulnerable a domicilio' : 'es más vulnerable en su pista'}.`);
  }
  const dep = dependencia(jugadores, equipo.equipo);
  if (dep && dep.pct >= DEP_MIN_PCT && (equipo.pj ?? ps.length) >= DEP_MIN_PJ) frases.push(`${nombre(dep.nombre)} anota el ${dep.pct} % de sus puntos: limítalo a él.`);
  else if (ok(r.tov) && ok(mTov) && r.tov >= mTov + MARGEN) frases.push(`Fuerza un ${fmtNum(r.tov)} % de pérdidas rivales: cuida el balón.`);
  return frases;
}
