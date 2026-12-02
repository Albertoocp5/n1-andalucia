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
  const grupo = equipos.filter((e) => e.grupo === equipo.grupo);
  const n = grupo.length;
  const rank = new Map(grupo.map((e) => [e.equipo, e.rank.net]));
  const cuenta = (ok) => {
    const ps = equipo.partidos.filter((p) => rank.has(p.rival) && ok(rank.get(p.rival)));
    return { pj: ps.length, v: ps.filter((p) => p.pts > p.opp).length };
  };
  return { top3: cuenta((r) => r <= 3), ultimos3: cuenta((r) => r > n - 3) };
}

export function dependencia(jugadores, nombreEquipo) {
  const js = jugadores.filter((j) => j.equipo === nombreEquipo);
  const total = js.reduce((a, j) => a + j.pts, 0);
  if (!js.length || !total) return null;
  const top = js.reduce((a, j) => (j.pts > a.pts ? j : a));
  return { nombre: top.nombre, pct: Math.round((top.pts / total) * 100) };
}

export function comoGanarle(equipo, equipos, jugadores) {
  const ps = equipo.partidos || [];
  if (!ps.length) return [];
  const r = equipo.rival || {};
  const { casa, fuera } = casaFuera(ps);
  const frases = [
    `Concede un ${fmtNum(r.efg)} % de eFG: ataca en lanzamiento abierto.`,
    `Concede un ${fmtNum(r.orb)} % de rebote ofensivo: ${r.orb >= 30 ? 'insiste en la segunda oportunidad' : 'no depende del rebote de ataque'}.`,
  ];
  if (casa.pj && fuera.pj) {
    frases.push(`Tiene un neto de ${fmtNum(casa.net)} en casa y ${fmtNum(fuera.net)} fuera: ${casa.net > fuera.net ? 'es más vulnerable a domicilio' : 'rinde mejor fuera'}.`);
  } else {
    frases.push(`Solo ha jugado ${casa.pj ? 'en casa' : 'fuera'}: hay poca muestra de su otro campo.`);
  }
  const dep = dependencia(jugadores, equipo.equipo);
  frases.push(dep
    ? `${dep.nombre} anota el ${dep.pct} % de sus puntos: limita a ese jugador.`
    : `Fuerza un ${fmtNum(r.tov)} % de pérdidas rivales: cuida el balón.`);
  return frases;
}
