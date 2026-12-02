import { modo } from '/comun.js';

/** Pinta vistas[modo()] en root (vaciándolo antes) y vuelve a pintar al cambiar de modo. */
export function montarVistas(root, vistas, ctx) {
  const pinta = () => { root.replaceChildren(); vistas[modo()](root, ctx); };
  window.addEventListener('n1-modo', pinta);
  pinta();
  return pinta;
}
