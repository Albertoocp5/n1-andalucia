# Escritorio, temas y datos extra — Plan de implementación

> **Para quien lo ejecute:** superpowers:subagent-driven-development, tarea a tarea.

**Goal:** (1) rediseño propio para ordenador (menú superior, rejilla de paneles), (2) sistema de temas elegibles por el visitante, (3) recuperar «puntos tras pérdida» y «segunda oportunidad» con cálculo completo y añadir extras útiles, y publicar.

**Architecture:** misma web (JS plano en `web-en-progreso/web/`, sin framework). Los temas son conjuntos de variables CSS en `web/temas.css` aplicados con `data-estilo` en `<html>`; el escritorio se resuelve con media query `min-width: 900px` en `web/escritorio.css`; `avanzadas.py` calcula las métricas nuevas.

**Spec:** conversación del 2026-12-03 + `diseno/2026-12-02-rediseno-interfaz.md` (la interfaz de móvil ya está publicada y no debe empeorar).

## Decisiones del usuario (vinculantes)
- Escritorio: menú SUPERIOR (no lateral) con paneles en rejilla; la barra inferior solo en móvil (≤ 899 px).
- Temas: el usuario delega la elección en nosotros, con el criterio «que llegue a más gente»; el selector va donde mejor funcione; maqueta de referencia: `.superpowers/brainstorm/45279-1796293257/content/escritorio-y-temas.html`.
- Recuperar «puntos tras pérdida» y «segunda oportunidad» con un cálculo más completo; si no cuadra, descartar y avisar.
- Añadir extras interesantes. Se autoriza publicar directamente (merge a `main` + push).

## Global Constraints
- JS plano; sin framework ni paso de compilación en la web; `docs/` solo lo regenera GitHub Actions (no commitear `docs/`, `datos-fab-vivo/`, `salidas/`, `registros/`).
- No tocar `captura-app/`, `.github/workflows/actualizar.yml`, `sw.js`.
- Móvil no debe empeorar: 390 px sin scroll horizontal, objetivos ≥ 44 px.
- Accesibilidad: contraste AA en TODOS los temas (texto/fondo ≥ 4,5:1; probar los 7 temas), `aria-*`, foco visible.
- Datos ausentes: `—`, nunca `NaN`/`undefined`; DOM con `textContent`.
- Por defecto el tema respeta `prefers-color-scheme` (claro/oscuro) hasta que el visitante elija uno; la elección se guarda en `localStorage` (`n1-estilo`) y se aplica ANTES del primer pintado (sin parpadeo).
- JSON de temporada de `avanzadas.py` < 1,6 MB.

## Temas (7) — el que llega a más gente es el predeterminado
`clasico` (azul, actual; por defecto claro), `oscuro` (por defecto si el sistema es oscuro), `parquet` (naranja y madera), `neon` (negro y verde azulado), `verde` (Verde Andalucía), `minimal` (blanco/negro), `mi-equipo` (acento = color del escudo del equipo favorito, calculado con canvas del escudo; si no hay favorito o falla, cae a `clasico`). Los temas cambian colores, tipografía del sistema y radio de esquinas; no el contenido.

---

### Task 1: Sistema de temas (variables CSS) y aplicación sin parpadeo

**Files:** Create `web/temas.css`, `web/estilo.js`; Modify `web/tema.css`/`portal.css`/`avanzada.css`/`ui.css` (sustituir colores fijos por variables donde haga falta), todos los `*.html` (script inline mínimo en `<head>` que lee `n1-estilo` y pone `data-estilo`; enlazar `temas.css`), `web/comun.js` (compatibilidad con el interruptor claro/oscuro existente: `data-theme` debe seguir funcionando y mapearse a `clasico`/`oscuro`).
**Interfaces:** Produces `estilo.js`: `ESTILOS: [{id,nombre,color}]`, `getEstilo(): string`, `setEstilo(id: string): void` (guarda en localStorage y emite evento `n1-estilo`), `aplicarMiEquipo(): Promise<void>`. Tests puros en `tests/estilo.test.mjs` para la elección por defecto (`prefers-color-scheme`) y la validación de ids desconocidos → `clasico`.
- [ ] TDD de la lógica pura (`estiloPorDefecto(prefiereOscuro)`, `normalizarEstilo(id)`), luego CSS de los 7 temas y verificación de contraste AA con un script (`node` que calcule el ratio de las parejas texto/fondo/acento de cada tema desde `temas.css`) incluido como test.
- [ ] Verificar en el navegador con datos reales (receta en `.superpowers/sdd/<plan>/data-recipe.md`): cada tema en portada, tablas, ficha de jugador y de equipo a 390 px; sin parpadeo al recargar.
- [ ] Commit.

### Task 2: Selector de estilo (bienvenida + botón 🎨)

**Files:** Modify `web/comun.js` (paso «Elige tu estilo» en la pantalla de entrada tras modo y equipo, con miniaturas de los temas; botón 🎨 en la cabecera con un panel/diálogo accesible para cambiarlo cuando quiera), `web/ui.css`.
- [ ] Reutilizar el patrón de la entrada existente; el paso es omitible («Más tarde», usa el estilo por defecto). Teclado y lector de pantalla funcionando (`role=radiogroup`).
- [ ] Verificar: primera visita (localStorage vacío) → los tres pasos; visitante recurrente no ve la entrada; el botón 🎨 cambia el tema en vivo en todas las páginas.
- [ ] Commit.

### Task 3: Diseño de escritorio (≥ 900 px)

**Files:** Create `web/escritorio.css` (enlazar en todas las páginas con `media="(min-width: 900px)"`); Modify HTML/JS mínimos donde la estructura lo impida.
- [ ] Cabecera superior: logo, enlaces (Inicio · Partidos · Tablas · Explorar · Comparar · Glosario), buscador ancho, interruptor de modo, 🎨, tema claro/oscuro; sin barra inferior ni menú lateral. Contenido en contenedor de máx. 1200 px.
- [ ] Portada: rejilla de 2–3 columnas (Mi equipo + directo + últimos resultados + puertas). Partidos: tarjetas en rejilla. Tablas: todas las columnas visibles sin scroll interno. Jugador/Equipo: dos columnas (cifras y gráficos a la izquierda, pestañas y detalle a la derecha o pestañas a ancho completo). Comparar y Explorar en rejilla.
- [ ] Verificar a 1280 px y 1920 px (y 900 px) todas las páginas con datos reales, 7 temas × claro/oscuro donde aplique, consola limpia, sin solapes.
- [ ] Commit.

### Task 4: Recuperar «puntos tras pérdida» y «segunda oportunidad» (+ extras de datos)

**Files:** Modify `scripts/avanzadas.py`, `scripts/test_avanzadas.py`, `web/equipo-scouting.js` (y jugador si procede).
- [ ] Cálculo completo con seguimiento de posesión en `Game.run()` (la posesión cambia tras canasta anotada, rebote defensivo, pérdida, robo; los puntos del rival hasta que cambia la posesión tras una pérdida/robo = «puntos tras pérdida»; puntos desde un tiro tras rebote ofensivo hasta fin de posesión = «segunda oportunidad»). Campos por equipo: `pxp:{pf,pc}` y `sop:{pf,pc}`, más `contraataque` solo si los eventos lo permiten.
- [ ] Criterio de descarte (liga): validar contra el total de puntos (pf ≤ puntos del equipo; media de liga de puntos tras pérdida ≈ 15–25 % y de segunda oportunidad ≈ 8–15 %); si no cuadra tras revisar la lógica, DESCARTAR y decirlo en el informe. Tests con un partido real y comprobación de que `sum` no supera los puntos.
- [ ] Extras en el mismo script (solo si salen limpios): `forma5` (net de los últimos 5 partidos), «Jugador y Equipo de la jornada» (mayor valoración / mayor diferencia de la jornada, en un archivo `jornadas` dentro de la salida de temporada).
- [ ] Mostrar en el Scouting del equipo (Analista) con explicación corta; `—` si falta.
- [ ] Commit.

### Task 5: Extras de interfaz y cierre

**Files:** Modify según necesidad (`portal.js`, `equipo.js`, `explorar.html`).
- [ ] «Jugador de la jornada» y «Equipo de la jornada» en la portada (Aficionado y Analista), si Task 4 los generó; forma reciente (5 partidos) en la ficha de equipo.
- [ ] Barrido final con datos reales: todas las páginas × 390/1280 px × 7 temas (muestreo razonable) × modos; consola; `undefined`/`NaN`; contraste; enlaces. `npm test` y `python3 -m unittest scripts/test_avanzadas.py`.
- [ ] Commit.

## Review Focus
1. Contraste insuficiente en algún tema (texto sobre acento en `neon`, `minimal`, `mi-equipo` con colores de escudo claros): test automático de ratio.
2. Parpadeo o tema incorrecto al cargar y con `localStorage` bloqueado (navegación privada): debe funcionar sin lanzar.
3. Escudo sin CORS (el canvas se «contamina»): `mi-equipo` debe caer a `clasico` sin errores.
4. Cambio de tema/escritorio rompe algo del móvil o del directo: recorrido a 390 px tras cada tarea.
5. Métricas de posesión con eventos desordenados o partidos con anomalías de quinteto: no deben dar negativos ni superar los puntos.
