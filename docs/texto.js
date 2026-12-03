export const normalizar = (s) =>
  String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

export function coincide(consulta, texto) {
  const q = normalizar(consulta);
  if (!q) return false;
  const t = normalizar(texto);
  return q.split(' ').every((p) => t.includes(p));
}
