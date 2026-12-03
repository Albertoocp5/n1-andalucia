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
