# Rediseño de la interfaz de N1 Andalucía — diseño

Fecha: 2026-12-02. Estado: pendiente de aprobación.

## Intención y porqué
La interfaz actual se siente «rara, muy cargada» y hay datos difíciles de encontrar. Se quiere una web minimalista, pensada para el móvil (la mayoría de visitas), que cualquiera encuentre lo que busca rápido y que permita llegar a todo el detalle sin agobiar.

Públicos: aficionados y familias (lo básico, sin siglas), aficionados curiosos, entrenadores y gente del club (scouting y análisis).

## Objetivos
- Navegación simple en móvil: barra inferior fija (Inicio · Partidos · Tablas · Explorar) y buscador global (jugador, equipo, partido).
- Portada limpia: «Mi equipo» arriba, directo, últimos resultados y 4 accesos grandes.
- Aficionado y Analista como **dos vistas distintas** de cada página (jugador, equipo, partido, líderes, clasificación). Aficionado: 3–4 cifras grandes, frases claras, sin siglas. Analista: pestañas deslizables con todas las métricas. Un botón «Ver análisis completo» pasa de una a otra y el modo se recuerda.
- Cada dato lleva su explicación al tocarlo (se mantiene el glosario).
- Revisar y corregir errores durante la reescritura de cada página.
- Añadir datos de jugador y equipo útiles para scouting (ver abajo).

## No objetivos
- Cambiar la fuente de datos, el recolector o el flujo de GitHub Actions.
- Meter un framework ni un paso de compilación en la web.
- Cuentas de usuario o backend nuevo.

## Anti-objetivos (sería un fracaso aunque «funcione»)
- Perder alguna métrica o página que hoy existe: todo debe seguir alcanzable desde Analista.
- Que en el móvil haya que hacer zoom, scroll horizontal por página entera o que algo no se pueda tocar con el pulgar.
- Romper el directo, los avisos, la instalación como app o la actualización automática.

## Restricciones
- JS plano en `web-en-progreso/web/`; `docs/` se regenera con `dev/exportar.mjs` y no se edita a mano.
- Debe seguir funcionando como página estática en GitHub Pages.
- Modo claro/oscuro, accesibilidad (contraste, etiquetas) y `sw.js`/`manifest.json` se mantienen.
- Móvil primero; en ordenador se adapta a una columna centrada o a dos columnas.

## Enfoques considerados
1. **Rehacer las páginas por fases sobre el código actual (elegido).** Esqueleto común y luego una página cada vez. Pega: durante unos días conviven páginas nuevas y viejas.
2. Web nueva en paralelo (`/v2`). Más segura, pero duplica archivos y exportador.
3. Framework (Svelte/Preact). Cómodo a la larga, pero añade compilación a Actions y es excesivo.

Propuesta visual: híbrido de **A (buscador + 4 puertas)** y **B (barra inferior estilo app)**. «Mi equipo en el centro» (C) se incorpora como bloque de la portada, no como estructura. Esto es decisión mía a partir de sus respuestas (móvil, dos vistas separadas), no algo que haya dicho literalmente.

## Fases
1. Esqueleto: barra inferior, buscador, tema, tipografía y componentes (tarjeta, cifra grande, pestañas deslizables). Nuevo selector de modo.
2. Portada y Partidos (resultados, directo, ficha de partido).
3. Clasificación y Líderes.
4. Ficha de jugador (Aficionado y Analista).
5. Ficha de equipo, Comparar y Explorar (mapas de tiro, simulador, laboratorio, glosario).
6. Datos nuevos en `avanzadas.py` y su presentación.
Cada fase termina con revisión de errores, comprobación en móvil y publicación.

## Datos nuevos (todo lo útil que salga del acta y del jugada a jugada)
Cada métrica se comprueba antes contra los datos reales; las que el jugada a jugada no permita calcular bien se descartan y se avisa.

**Jugador**
- Minutos por partido, titular o suplente, partidos jugados.
- % de tiros libres, rendimiento por 40 minutos, dobles-dobles, relación asistencias/pérdidas.
- Faltas cometidas y recibidas por 40; tiros libres por 40.
- Zonas de tiro favoritas y mejores/peores (ya existe el mapa; se resume en una frase).
- Rendimiento en casa y fuera, y en victoria o derrota.
- Su rendimiento en los últimos 5 minutos de partidos apretados (ya existe «final apretado»; se muestra en la ficha).
- Con y sin él en pista (impacto, ya existe; se explica mejor).

**Equipo (scouting)**
- Rendimiento en casa y fuera.
- Puntos por cuarto y diferencial por cuarto (quién arranca o cierra mejor).
- Peso del banquillo (puntos y minutos) y dependencia del máximo anotador.
- Rendimiento contra los 3 mejores del grupo y contra los 3 últimos.
- Quintetos más usados y mejores, y ritmo de juego.
- Porcentaje de puntos de triples, de tiros libres y de pintura aproximado por zona.
- Puntos tras pérdida y puntos de segunda oportunidad (si el jugada a jugada lo permite).
- Parciales: mayor parcial a favor y en contra, ventaja máxima y remontadas.
- «Cómo ganarle»: resumen automático de 3–4 frases (puntos débiles y fuertes del rival) para preparar un partido.

## Qué queda para quien construya
Estilo visual exacto (colores, tipografía, iconos), textos de las frases del modo Aficionado, orden concreto de métricas en cada pestaña, y cómo hacer que el buscador sea rápido con 528 partidos y todos los jugadores.

## Decisiones que son mías (a revisar)
- El orden de las fases y el híbrido A+B.
- Que «Explorar» agrupe lo avanzado (mapas, simulador, laboratorio, glosario).
- Que las métricas dudosas se descarten en vez de aproximarlas.
