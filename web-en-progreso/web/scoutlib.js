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

// Cada frase solo aparece si existen los datos que la sostienen.
export function comoGanarle(equipo, equipos, jugadores, nombre = (n) => n) {
  const ps = equipo?.partidos || [];
  if (!ps.length) return [];
  const r = equipo.rival || {};
  const { casa, fuera } = casaFuera(ps);
  const frases = [];
  if (ok(r.efg)) frases.push(`Concede un tiro efectivo del ${fmtNum(r.efg)} %: ataca con tiros abiertos.`);
  if (ok(r.orb)) frases.push(`Concede un ${fmtNum(r.orb)} % de rebote ofensivo: ${r.orb >= 30 ? 'insiste en la segunda oportunidad' : 'no depende del rebote de ataque'}.`);
  if (ok(casa.net) && ok(fuera.net)) {
    frases.push(`Su diferencia neta es ${fmtNum(casa.net)} en casa y ${fmtNum(fuera.net)} fuera: ${casa.net > fuera.net ? 'es más vulnerable a domicilio' : 'es más vulnerable en su pista'}.`);
  }
  const dep = dependencia(jugadores, equipo.equipo);
  if (dep) frases.push(`${nombre(dep.nombre)} anota el ${dep.pct} % de sus puntos: limítalo a él.`);
  else if (ok(r.tov)) frases.push(`Fuerza un ${fmtNum(r.tov)} % de pérdidas rivales: cuida el balón.`);
  return frases;
}
