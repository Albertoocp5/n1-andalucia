const nf = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function fmtNum(v, d = 1) {
  if (v == null || !Number.isFinite(v)) return '—';
  return new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
}

export const frasePuesto = (pos, n, que) => (pos == null ? '' : `${pos}.º de ${n} en ${que}`);

export function fraseForma(ult) {
  ult = (ult || []).filter((v) => v != null && Number.isFinite(v));
  if (!ult.length) return '';
  const media = ult.reduce((a, b) => a + b, 0) / ult.length;
  return `Último partido: ${ult[ult.length - 1]}; media de los últimos ${ult.length}: ${nf.format(media)}`;
}

/** Valor por 40 minutos; null si no hay minutos o el dato falta (evita dividir por cero). */
export const por40 = (v, min) => (v == null || !Number.isFinite(v) || !min ? null : 40 * v / min);

/** «G3» → «3 victorias»; «P1» → «1 derrota»; dato inválido → «—». */
export function fraseRacha(r) {
  const n = Number(String(r ?? '').slice(1));
  if (!Number.isInteger(n) || n < 1 || (r[0] !== 'G' && r[0] !== 'P')) return '—';
  return `${n} ${r[0] === 'G' ? (n === 1 ? 'victoria' : 'victorias') : (n === 1 ? 'derrota' : 'derrotas')}`;
}

/** Última jornada de un grupo con todos sus partidos Final y entrada en `jornadas`; null si no hay ninguna. */
export function jornadaCompleta(jornadas, games, grupo) {
  const num = r => Number(String(r || '').match(/\d+/)?.[0]) || 0;
  return (jornadas || []).filter(j => j && j.grupo === grupo && j.jugador && j.equipo).sort((a, b) => b.jornada - a.jornada)
    .find(j => { const gs = games.filter(g => g.group === grupo && num(g.round) === j.jornada); return gs.length && gs.every(g => g.status === 'Final'); }) || null;
}
