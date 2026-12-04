// Estilos visuales (temas): el visitante elige uno y se guarda en el navegador (n1-estilo).
// Se aplica con data-estilo en <html>; el script inline de cada página lo pone antes del primer pintado.
// Import seguro en Node: nada toca document/window al cargar.
export const ESTILOS = [
  { id: 'clasico', nombre: 'Clásico', color: '#101A3A' },
  { id: 'oscuro', nombre: 'Oscuro', color: '#0A1128' },
  { id: 'parquet', nombre: 'Parquet', color: '#B34A0B' },
  { id: 'neon', nombre: 'Neón', color: '#19E6C1' },
  { id: 'verde', nombre: 'Verde Andalucía', color: '#0B6B2F' },
  { id: 'minimal', nombre: 'Minimal', color: '#111111' },
  { id: 'mi-equipo', nombre: 'Mi equipo', color: '#8FA6FF' },
];
// bg/surface/acento: solo para las miniaturas del selector (no son las variables del tema)
const MINI = { clasico: ['#E9ECF5', '#FFFFFF', '#FF6B2C'], oscuro: ['#0A1128', '#101A3A', '#FF6B2C'], parquet: ['#F3E7D3', '#FFFAF0', '#B34A0B'],
  neon: ['#05080A', '#0C1317', '#19E6C1'], verde: ['#E8F1EA', '#FFFFFF', '#0B6B2F'], minimal: ['#FFFFFF', '#F5F5F5', '#111111'], 'mi-equipo': ['#E9ECF5', '#FFFFFF', '#8FA6FF'] };
for (const e of ESTILOS) [e.bg, e.surface, e.acento] = MINI[e.id];
/** Opciones del selector; «Mi equipo» no se puede elegir sin equipo favorito. */
export const opcionesEstilo = hayFavorito => ESTILOS.map(e => e.id === 'mi-equipo' && !hayFavorito ? { ...e, desactivado: true, pista: 'Elige primero tu equipo' } : { ...e });
/** Índice al que mueve el foco una tecla de flecha/Inicio/Fin (cíclico, salta desactivadas); `i` si la tecla no navega. */
export function siguienteOpcion(opciones, i, tecla) {
  const ok = opciones.map((o, k) => o.desactivado ? -1 : k).filter(k => k >= 0), n = opciones.length;
  if (tecla === 'Home') return ok[0];
  if (tecla === 'End') return ok.at(-1);
  const d = ['ArrowRight', 'ArrowDown'].includes(tecla) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(tecla) ? -1 : 0;
  if (!d) return i;
  for (let k = 1; k <= n; k++) { const j = (i + d * k + n * k) % n; if (!opciones[j].desactivado) return j; }
  return i;
}
const OSCUROS = ['oscuro', 'neon'];
export const normalizarEstilo = id => ESTILOS.some(e => e.id === id) ? id : 'clasico';
export const estiloPorDefecto = prefiereOscuro => prefiereOscuro ? 'oscuro' : 'clasico';
export const esOscuro = id => OSCUROS.includes(id);

// ---------- Color ----------
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const hex = v => '#' + v.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = rgb(c).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Razón de contraste WCAG entre dos colores #rrggbb. */
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mezcla = (a, b, t) => hex(rgb(a).map((x, i) => x + (rgb(b)[i] - x) * t));
/** Acerca `c` a `hacia` hasta que contraste ≥ 4,5 con todos los fondos. */
const ajusta = (c, fondos, hacia) => { for (let t = 0; t <= 1.001; t += 0.05) { const x = mezcla(c, hacia, t); if (fondos.every(f => contraste(x, f) >= 4.5)) return x; } return hacia; };
/** Variables CSS del tema «mi equipo» a partir del color del escudo (#rrggbb). */
export function paletaMiEquipo(c) {
  const brand = mezcla(c, '#000000', 0.72);
  // siempre alcanzable: blanco o negro sobre cualquier color dan ≥ 4,58; el texto se oscurece hasta 4,5 sobre fondo claro
  const tinta = contraste('#FFFFFF', c) >= contraste('#000000', c) ? '#FFFFFF' : '#000000', texto = ajusta(c, ['#E9ECF5', '#FFFFFF'], '#000000');
  return {
    '--accent': c, '--accent-hd': c, '--accent-ink': tinta, '--hd-ink': tinta, '--accent-text': texto, '--hd-text': texto,
    '--brand': brand, '--brand-hi': mezcla(c, '#000000', 0.6), '--brand-line': mezcla(c, '#000000', 0.45),
    '--brand-2': ajusta(mezcla(c, '#FFFFFF', 0.6), [brand, mezcla(c, '#000000', 0.6)], '#FFFFFF'),
  };
}

// ---------- Guardado ----------
const leer = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const quitar = k => { try { localStorage.removeItem(k); } catch {} };
export function getEstilo() {
  const g = leer('n1-estilo');
  if (ESTILOS.some(e => e.id === g)) return g;
  const t = leer('n1-tema'); // interruptor claro/oscuro anterior
  if (t === 'dark' || t === 'light') return estiloPorDefecto(t === 'dark');
  let oscuro = false; try { oscuro = matchMedia('(prefers-color-scheme: dark)').matches; } catch {}
  return estiloPorDefecto(oscuro);
}
const VARS_MI_EQUIPO = Object.keys(paletaMiEquipo('#000000'));
function pinta(id, vars) {
  const d = document.documentElement;
  d.dataset.estilo = id; d.dataset.theme = esOscuro(id) ? 'dark' : 'light';
  for (const k of VARS_MI_EQUIPO) vars?.[k] ? d.style.setProperty(k, vars[k]) : d.style.removeProperty(k);
  colorBarra();
}
/** La barra del navegador sigue el color de la cabecera del tema activo. */
function colorBarra() {
  const m = document.querySelector('meta[name=theme-color]'), c = getComputedStyle(document.documentElement).getPropertyValue('--brand').trim();
  if (m && /^#[0-9a-f]{6}$/i.test(c)) m.content = c;
}
export function setEstilo(id) {
  id = normalizarEstilo(id);
  guardar('n1-estilo', id);
  if (typeof document !== 'undefined') {
    if (id === 'mi-equipo') aplicarMiEquipo(); else pinta(id);
    window.dispatchEvent(new CustomEvent('n1-estilo', { detail: id }));
  }
}
const clave = s => String(s ?? '').normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Color del escudo del equipo favorito (canvas). Cualquier fallo → estilo clásico, sin ruido. */
export async function aplicarMiEquipo() {
  try {
    const fav = leer('n1-equipo'); if (!fav) throw 0;
    const ruta = (await fetch('./medios.json').then(r => r.json())).escudos?.[clave(fav)]; if (!ruta) throw 0;
    const img = new Image(); img.crossOrigin = 'anonymous';
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = new URL(ruta, document.baseURI).href; });
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 32, 32);
    const px = cx.getImageData(0, 0, 32, 32).data; // lanza si el canvas está contaminado
    let s = [0, 0, 0], n = 0;
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (px[i + 3] < 200 || mx - mn < 50 || mx < 40) continue; // transparente, gris, negro o blanco
      s[0] += r; s[1] += g; s[2] += b; n++;
    }
    if (!n) throw 0;
    const vars = paletaMiEquipo(hex(s.map(x => x / n)));
    guardar('n1-mi-vars', vars); pinta('mi-equipo', vars);
  } catch { quitar('n1-mi-vars'); pinta('clasico'); }
}
if (typeof document !== 'undefined') {
  window.addEventListener('n1-equipo', () => { if (getEstilo() === 'mi-equipo') aplicarMiEquipo(); });
  const e = getEstilo();
  if (!document.documentElement.dataset.estilo) pinta(e); // por si el script inline no corrió
  if (e === 'mi-equipo') aplicarMiEquipo();
  addEventListener('load', colorBarra); // las hojas de estilo ya están aplicadas
}
