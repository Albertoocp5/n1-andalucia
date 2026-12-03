import { modo } from './comun.js';

/** Pinta vistas[modo()] en root (vaciándolo antes) y vuelve a pintar al cambiar de modo. */
export function montarVistas(root, vistas, ctx) {
  const pinta = () => { root.replaceChildren(); vistas[modo()](root, ctx); };
  const alCambiar = () => { if (root.isConnected) pinta(); else window.removeEventListener('n1-modo', alCambiar); }; // se suelta al cerrarse el diálogo
  window.addEventListener('n1-modo', alCambiar);
  pinta();
  return pinta;
}
