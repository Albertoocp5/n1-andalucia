# Rediseño de la interfaz de N1 Andalucía — Plan de implementación

> **Para quien lo ejecute:** usar superpowers:subagent-driven-development (recomendado) o superpowers:executing-plans, tarea a tarea. Los pasos usan casillas `- [ ]`.

**Objetivo:** web minimalista, móvil primero, con barra inferior, buscador, y las vistas Aficionado y Analista como pantallas distintas de cada página, más datos nuevos de scouting.

**Arquitectura:** se reescriben las páginas por fases sobre el JS plano actual (módulos ES, sin framework ni compilación de la web). Lógica pura nueva en dos módulos con tests (`frases.js`, `scoutlib.js`); estadísticas nuevas calculadas en `scripts/avanzadas.py`; piezas visuales comunes en `ui.css` y `vista.js`.

**Tech stack:** HTML/JS plano en `web-en-progreso/web/`, Python 3 (`avanzadas.py`), Node ≥ 22 (`node:test`, `dev/serve.mjs`, `dev/exportar.mjs`).

**Spec:** `diseno/2026-12-02-rediseno-interfaz.md`

## Global Constraints

- JS plano en `web-en-progreso/web/`; sin framework ni paso de compilación en la web.
- `docs/` se regenera con `node dev/exportar.mjs`; no se edita a mano.
- Debe seguir funcionando como página estática en GitHub Pages.
- No tocar el recolector (`captura-app/`) ni `.github/workflows/actualizar.yml`.
- Móvil primero: sin zoom, sin scroll horizontal de página, objetivos táctiles ≥ 44 px; en ordenador, una columna centrada (máx. ~720 px) o dos columnas.
- Modo claro/oscuro, accesibilidad (contraste, `aria-*`), `sw.js` y `manifest.json` se mantienen.
- Aficionado: 3–4 cifras grandes, frases claras, sin siglas. Analista: pestañas deslizables con todas las métricas.
- Ninguna métrica ni página actual se pierde: todo alcanzable desde Analista y Explorar.
- Cada dato lleva explicación al tocarlo (se reutiliza `tipped` de `comun.js` y `glosario.js`).
- Los datos que falten se muestran como `—`, nunca `NaN`, `undefined` ni decimales largos.
- Las métricas nuevas dudosas se descartan en vez de aproximarse, y se avisa.

## Review Focus

Entradas que el spec no menciona y que fallarían a un usuario (cada una tiene su test en la tarea indicada):

1. Equipo con 0 partidos jugados o jugador con muy pocos minutos: sin divisiones entre 0 ni percentiles falsos (Tareas 1 y 6).
2. Primera visita sin `n1-modo` ni equipo favorito en `localStorage`: debe abrir una vista válida (Tarea 3).
3. Datos `null` o ausentes (p. ej. `netSin`, `onoff`, partido sin informe avanzado, directo en juego): `—` y no error (Tareas 1, 4 y 7).
4. Buscador con acentos, mayúsculas y apellidos antes que nombre («MUÑOZ LUCENA, PABLO»): «munoz pablo» debe encontrarlo (Tarea 3).
5. `/api/avanzadas` del Worker rechaza documentos de más de 2.000.000 bytes (HTTP 413) y hoy `avanzadas.json` pesa ~805 KB: los campos nuevos no deben pasar de 1,6 MB en total (Tarea 2). (Verificado: `sw.js` no cachea nada, solo gestiona avisos, así que no hay riesgo de caché vieja.)

---

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `web/frases.js` (nuevo) | Frases en lenguaje llano para Aficionado. Funciones puras. |
| `web/scoutlib.js` (nuevo) | Cálculos de scouting a partir de `avanzadas.json`. Funciones puras. |
| `web/vista.js` (nuevo) | `montarVistas`: pinta la vista del modo activo y la repinta al cambiar. |
| `web/ui.css` (nuevo) | Componentes: `.tarjeta`, `.cifra`, `.pestanas`, `.barra-inf`, variables. |
| `web/explorar.html`, `explorar.js` (nuevos) | Puerta a lo avanzado: mapas, simulador, laboratorio, glosario, comparar. |
| `web/comun.js` | Navegación (`TOP`, `NAV`, `BOTTOM`), buscador global, selector de modo. |
| `web/index.html`, `portal.js` | Portada y Partidos. |
| `web/clasificacion.*`, `lideres.*` | Tablas. |
| `web/jugador.*`, `equipo.*`, `comparar.*` | Fichas. |
| `scripts/avanzadas.py` | Campos nuevos de jugador y equipo. |
| `scripts/test_avanzadas.py` (nuevo) | Comprobaciones de coherencia de la salida. |
| `tests/*.test.mjs` (nuevos) | Tests de `frases.js`, `scoutlib.js`, buscador. |

Orden de ejecución: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. La tarea 1 y la 2 no dependen de la interfaz.

---

### Tarea 1: Lógica pura (frases y scouting) con tests

**Files:**
- Create: `web-en-progreso/web/frases.js`, `web-en-progreso/web/scoutlib.js`
- Create: `web-en-progreso/tests/frases.test.mjs`, `web-en-progreso/tests/scoutlib.test.mjs`
- Modify: `web-en-progreso/package.json` (script `"test": "node --test"`; con Node 26 pasar la carpeta `tests/` como argumento falla, `node --test` descubre solo los `*.test.mjs`)

**Interfaces:**
- Produces (`frases.js`): `frasePuesto(pos: number, n: number, que: string): string`, `fraseForma(ult: number[]): string`, `fmtNum(v: number|null, d?: number): string`.
- Produces (`scoutlib.js`), con `Partido = {rival, local, pts, opp, net, off, def, fecha}` y `Rec = {pj, v, off, def, net}`:
  - `casaFuera(partidos: Partido[]): {casa: Rec, fuera: Rec}`
  - `vsNivel(equipo, equipos): {top3: {pj, v}, ultimos3: {pj, v}}` usando `rank.net` del mismo grupo y `partidos[].rival`.
  - `dependencia(jugadores, nombreEquipo): {nombre: string, pct: number}|null`
  - `comoGanarle(equipo, equipos, jugadores): string[]` (3–4 frases).

- [ ] **Step 1: Escribir tests que fallen**
  - `frasePuesto(3, 62, 'puntos') === '3.º de 62 en puntos'`; `frasePuesto(null, 62, 'puntos') === ''`.
  - `fmtNum(83.99999999999999, 0) === '84'`; `fmtNum(null) === '—'`; `fmtNum(NaN) === '—'`.
  - `fraseForma([22,15,19,14,21])` devuelve una cadena que contiene `'21'`; con `[]` devuelve `''`.
  - `casaFuera([{local:true,pts:80,opp:70,off:100,def:90,net:10},{local:false,pts:60,opp:70,off:90,def:100,net:-10}])` → `casa.pj === 1`, `casa.v === 1`, `fuera.pj === 1`, `fuera.v === 0`, `casa.net === 10`. Con `[]`: `casa.pj === 0` y `casa.net === null`.
  - `dependencia([{equipo:'A',nombre:'X',pts:300},{equipo:'A',nombre:'Y',pts:100},{equipo:'B',nombre:'Z',pts:50}], 'A')` → `{nombre:'X', pct:75}`; equipo sin jugadores → `null`.
  - `vsNivel` con un equipo del grupo «A» que jugó contra el 1.º y el último del grupo: cuenta 1 en `top3` y 1 en `ultimos3`.
  - `comoGanarle` con equipo sin partidos devuelve `[]`, no lanza.
- [ ] **Step 2: Ejecutar `cd web-en-progreso && npm test` y comprobar que falla** (módulos inexistentes).
- [ ] **Step 3: Implementar los módulos** con las firmas anteriores; módulos ES sin dependencias del DOM. `fmtNum` usa `Intl.NumberFormat('es-ES')` y devuelve `'—'` si el valor no es finito. `comoGanarle` compone frases a partir de `rank`, `rival` (cuatro factores del rival que concede), `casaFuera` y `dependencia`; cada frase empieza por un dato concreto («Concede un 55 % de eFG»).
- [ ] **Step 4: `npm test` pasa.**
- [ ] **Step 5: Commit** `feat: frases y cálculos de scouting con tests`

---

### Tarea 2: Estadísticas nuevas en `avanzadas.py`

**Files:**
- Modify: `web-en-progreso/scripts/avanzadas.py` (`main`: acumulación en `season_player`/`season_team` y construcción de `players_out`/`teams_out`)
- Create: `web-en-progreso/scripts/test_avanzadas.py`

**Interfaces:**
- Produces, en cada elemento de `jugadores`: `pf: int` (faltas cometidas), `fr: int` (faltas recibidas, campo `faltasrecibidas` del acta, verificado), `dd: int` (partidos con ≥10 en puntos y en otra de rebotes/asistencias/robos/tapones), `casa: {pj, ppp}` y `fuera: {pj, ppp}`.
- Produces, en cada elemento de `equipos`: `cuartos: [{per: 1|2|3|4|5, pf: int, pc: int, pj: int}]` (`per` 5 = todas las prórrogas) y `banquillo: {pts: int, min: float}` (puntos y minutos de quienes no fueron titulares: `quintetotitular` falso en la fila del acta).
- Produces (opcional, ver paso 5): `pxp: {pf: int, pc: int}` puntos tras pérdida a favor y en contra.

- [ ] **Step 1: Escribir `test_avanzadas.py`** (`unittest`): ejecuta `python3 scripts/avanzadas.py ../datos-fab-vivo <tmp>/out.json` con `subprocess` y comprueba, para toda la salida:
  - por equipo, `sum(c['pf'] for c in cuartos) == pts` y `sum(c['pc'] ...) == opp`;
  - por equipo, `banquillo.pts <= pts` y `banquillo.min <= 200 * pj`;
  - por jugador, `0 <= dd <= pj`, `casa.pj + fuera.pj == pj`, `pf >= 0`;
  - suma de `pf` de los jugadores de un equipo ≥ 0 y presente en todos.
- [ ] **Step 2: Ejecutar `python3 -m unittest scripts/test_avanzadas.py`** (desde `web-en-progreso`) y comprobar que falla por campos ausentes.
- [ ] **Step 3: Implementar** acumulando por partido: puntos por periodo desde `res["quarters"]` (ya existe), titulares desde `row.get("quintetotitular")`, local/visitante desde `s`. No cambiar ningún campo existente.
- [ ] **Step 4: El test pasa.** Comprobar que el `avanzadas.json` resultante (sin `partidos`) pesa menos de 1,6 MB. Comprobar además que `docs/api/avanzadas.json` regenerado sigue teniendo todos los campos antiguos (`python3 -c` que compare claves antes y después).
- [ ] **Step 5 (opcional, con criterio de descarte): puntos tras pérdida.** Recorriendo `game.events`, asignar al rival los puntos de su siguiente posesión tras cada pérdida o robo. Si la suma por equipo no queda entre el 8 % y el 30 % de sus puntos en la liga, **borrar el cálculo** y quitar «puntos tras pérdida» del spec, avisando al usuario.
- [ ] **Step 6: Commit** `feat: faltas, dobles-dobles, casa/fuera, cuartos y banquillo en estadística avanzada`

---

### Tarea 3: Esqueleto de interfaz (navegación, buscador, componentes)

**Files:**
- Create: `web/ui.css`, `web/vista.js`, `web/explorar.html`, `web/explorar.js`, `tests/buscador.test.mjs`
- Modify: `web/comun.js` (`TOP`, `NAV`, `BOTTOM`, `globalSearch`, selector de modo), todos los `*.html` (enlazar `/ui.css` y quitar el bloque `.mainnav` redundante), `web/sw.js` (versión de caché y lista de archivos)

**Interfaces:**
- Produces (`vista.js`): `montarVistas(root: HTMLElement, vistas: {aficionado: (root, ctx) => void, analista: (root, ctx) => void}, ctx: object): void`. Pinta `vistas[modo()]`, vacía `root` antes, y se vuelve a pintar al evento `n1-modo`.
- Produces (`comun.js`): `normalizar(s: string): string` (minúsculas, sin acentos, sin comas) exportada para el test; `BOTTOM` = Inicio · Partidos · Tablas · Explorar.
- Produces (`ui.css`): clases `.tarjeta`, `.cifra` (número grande + `.cifra small` etiqueta), `.pestanas` (fila con scroll horizontal interno, `scroll-snap`), `.barra-inf`, `.chip`.

- [ ] **Step 1: Escribir tests** en `buscador.test.mjs`: `normalizar('MUÑOZ LUCENA, PABLO') === 'munoz lucena pablo'`; la búsqueda «munoz pablo» (todas las palabras, cualquier orden) encuentra ese jugador y «xyz» no devuelve nada.
- [ ] **Step 2: `npm test` falla** (función no exportada).
- [ ] **Step 3: Implementar** `normalizar` y que `globalSearch` filtre por todas las palabras normalizadas. Reorganizar `BOTTOM` a las 4 pestañas, con «Tablas» agrupando Clasificación y Líderes en una sola página con pestañas, y «Explorar» apuntando a `explorar.html`. En móvil (≤ 720 px) ocultar la fila superior de enlaces y dejar logo, buscador, modo y tema.
- [ ] **Step 4: Primera visita:** con `localStorage` vacío, `modo()` debe devolver `'aficionado'` y mostrarse la pantalla de elección de modo existente sin errores en consola. Verificar en el navegador (Chrome a 390 px de ancho).
- [ ] **Step 5: `sw.js` no se toca** (no cachea archivos; solo gestiona los avisos). Comprobar que los avisos siguen abriendo la web.
- [ ] **Step 6: Verificar:** `npm test` pasa; `node scripts/build.mjs && node dev/serve.mjs --seed`; en `http://localhost:8787` a 390 px: barra inferior visible en todas las páginas, sin scroll horizontal, sin errores de consola.
- [ ] **Step 7: Commit** `feat: navegación inferior, buscador por palabras y componentes base`

---

### Tarea 4: Portada y Partidos

**Files:** Modify `web/index.html`, `web/portal.js`, `web/directo.js` (solo la parte de presentación), `web/portal.css`.

**Interfaces:** Consumes `montarVistas` (Tarea 3), `frasePuesto`, `fmtNum`.

- [ ] **Step 1: Portada** en este orden: buscador; tarjeta «Mi equipo» (próximo partido, puesto, racha) si hay favorito; «En directo» si hay partidos en juego; «Últimos resultados»; 4 puertas (Partidos, Tablas, Jugadores, Equipos). Eliminar la lista de 13 enlaces.
- [ ] **Step 2: Ficha de partido** (el diálogo `#matchBody`): Aficionado = marcador, cuartos y mejor del partido; Analista = las pestañas actuales (Resumen, Acta, Jugada a jugada, Avanzado) más los cuatro factores. Partido sin informe avanzado o en juego: pestaña «Avanzado» con «Disponible al terminar», sin error.
- [ ] **Step 3: Verificar** a 390 px con partido final, programado y (si no hay uno real) con `python3 dev/simular-directo.py`: no hay `undefined`, el directo se actualiza, los avisos siguen funcionando.
- [ ] **Step 4: Commit** `feat: portada y partidos rediseñados`

---

### Tarea 5: Tablas (Clasificación y Líderes)

**Files:** Modify `web/clasificacion.html/js`, `web/lideres.html/js`, `web/clasif.js`.

- [ ] **Step 1: Una página «Tablas»** con pestañas Clasificación · Líderes, selector de grupo A–D en chips y el grupo del equipo favorito preseleccionado. Aficionado: posición, equipo, victorias–derrotas y racha. Analista: añade net, ritmo, cuatro factores y columnas ordenables. Líderes Aficionado: top 5 de puntos, rebotes y asistencias; Analista: todos los líderes con totales, por partido y por 40.
- [ ] **Step 2: Verificar** a 390 px que la tabla no obliga a scroll de página (scroll interno con la primera columna fija) y que Líderes respeta la muestra mínima (`muestra` de `comun.js`).
- [ ] **Step 3: Commit** `feat: tablas de clasificación y líderes rediseñadas`

---

### Tarea 6: Ficha de jugador

**Files:** Modify `web/jugador.html/js`, `web/tiros.js` (solo presentación).

**Interfaces:** Consumes `frasePuesto`, `fraseForma`, `fmtNum`, campos nuevos `pf`, `dd`, `casa`, `fuera`.

- [ ] **Step 1: Vista Aficionado:** cabecera (nombre, dorsal, equipo), 3 cifras (puntos, rebotes, asistencias por partido), una frase `frasePuesto` por su mejor estadística, últimos 5 partidos con `fraseForma`, botón «Ver análisis completo».
- [ ] **Step 2: Vista Analista:** pestañas Resumen (percentiles actuales) · Tiro (mapa y % por zona) · Impacto (on/off) · Partidos · Parecidos · Scouting (minutos, titular, faltas por 40, dobles-dobles, casa/fuera, final apretado). Cada métrica con su explicación.
- [ ] **Step 3: Jugador con muestra mínima** (`pj < 3` o `min < 40`): cifras sin percentiles y con aviso «Pocos partidos»; verificar con un jugador real de esas características.
- [ ] **Step 4: Commit** `feat: ficha de jugador en vista Aficionado y Analista`

---

### Tarea 7: Ficha de equipo, Comparar y «Cómo ganarle»

**Files:** Modify `web/equipo.html/js`, `web/comparar.html/js`, `web/scouting.js`.

**Interfaces:** Consumes `casaFuera`, `vsNivel`, `dependencia`, `comoGanarle`, campos nuevos `cuartos`, `banquillo`, `pxp`.

- [ ] **Step 1: Aficionado:** nombre, puesto, récord, racha, próximo partido, jugadores clave (3), resultados.
- [ ] **Step 2: Analista:** pestañas Resumen · Plantilla · Quintetos · Scouting. Scouting incluye casa/fuera, puntos por cuarto, peso del banquillo, dependencia del máximo anotador, rendimiento contra top 3 y últimos 3, ritmo, y el bloque **«Cómo ganarle»** con `comoGanarle`.
- [ ] **Step 3: Comparar** (jugadores o equipos) con la misma pantalla en móvil: dos columnas, una métrica por fila.
- [ ] **Step 4: Verificar** un equipo con 0 partidos (`pj === 0`): sin divisiones por cero, sin «Cómo ganarle».
- [ ] **Step 5: Commit** `feat: ficha de equipo con scouting y comparador móvil`

---

### Tarea 8: Explorar, errores, publicación y comprobación final

**Files:** Modify `web/explorar.js`, `web/avanzada.html/js`, `web/liga.html/js`, `web/comun.js` (formato de números), `scripts/cargar-fab.py` o la fuente del dato `n1detail.json` según el hallazgo del paso 2.

- [ ] **Step 1: Explorar** lista con descripciones cortas: Mapas de tiro, Simulador, Laboratorio, Glosario, Comparar, Todos los jugadores, Todos los equipos. Todas las pestañas de `avanzada.html` y `liga.html` siguen accesibles.
- [ ] **Step 2: Error conocido (verificado):** 58 de 216 perfiles de `web/n1detail.json` traen decimales largos (p. ej. minutos `83.99999999999999`). Ese archivo es heredado, no lo genera ningún script, y solo lo leen `web/details.js` y `web/analisis.js` (página `andalucia.html`), no las fichas de jugador. Arreglo: formatear con `fmtNum` al mostrar en `details.js` (columna «Acumulado») y, además, redondear los valores en `web/n1detail.json` con un `python3 -c` de una línea. Comprobar que no queda ningún valor con `\d\.\d{6,}` en `docs/n1detail.json` tras regenerar.
- [ ] **Step 3: Barrido de errores:** abrir cada página a 390 px con la consola del navegador y anotar y arreglar errores de consola, `undefined`/`NaN` visibles, enlaces rotos entre páginas (redirección de `analisis.html` incluida) y textos cortados.
- [ ] **Step 4: Regenerar y publicar en local:** `./actualizar.sh` desde la raíz; comprobar que `docs/` tiene los archivos nuevos y que `npm test` y `python3 -m unittest scripts/test_avanzadas.py` pasan.
- [ ] **Step 5: Recorrido final** como Aficionado y como Analista con un jugador y un equipo reales: se llega a cualquier dato en ≤ 3 toques desde la portada.
- [ ] **Step 6: Commit** `feat: Explorar, correcciones y regeneración de docs`

---

## Autorrevisión

- **Cobertura del spec:** navegación y buscador (T3), portada (T4), dos vistas por página (T4–T7), explicaciones (T6–T7), errores (T8), datos de jugador (T2, T6) y de equipo (T2, T7, incluido «Cómo ganarle» y puntos tras pérdida con criterio de descarte).
- **Consistencia de tipos:** `Partido`, `Rec`, `montarVistas`, `frasePuesto`, `fmtNum` y los campos `pf, dd, casa, fuera, cuartos, banquillo, pxp` se usan con el mismo nombre en todas las tareas.
- **Verificado:** el Worker (`fab.mjs`, `fabAdvanced`) guarda cualquier objeto sin validar claves; su único límite es 2 MB por documento (ver Review Focus 5).
