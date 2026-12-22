# Guía técnica

App para estudiar grappling No-Gi como un árbol de decisiones, pensada para cinturón blanco y con reglas ADCC como referencia. La llave principal es el straight ankle lock.

## Usarla

En la web: **https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/**. No hay que instalar nada y los videos se reproducen dentro de la app.

En una PC con Windows, sin la web: descarga el proyecto, ejecuta `npm install` y `npm run build`, y abre **`Abrir BJJ.cmd`** con doble clic. Se abre la app en tu navegador y los videos de YouTube se reproducen dentro de la app, en el minuto exacto. Queda una ventana minimizada que sirve la app en `http://127.0.0.1:4173`, sólo para esta PC; ciérrala al terminar. Necesita Node instalado.

También puedes abrir **`BJJ-Arbol-Tactico.html`**, que genera el build, directamente con doble clic, sin instalación ni servidor. Todo funciona igual, salvo que YouTube no deja incrustar su reproductor en una página abierta como archivo (error 153), así que cada video y cada minuto se abren en YouTube.

- **Árbol de decisiones:** elige una posición o una acción para ver la animación 3D, el video real, la explicación, la tasa de éxito, la reacción del rival y las siguientes ramas. Las líneas punteadas son acciones del rival.
- **Animación 3D:** dos cuerpos sobre un tatami. Arrastra para girar la cámara. Tiene pausa, barra de avance, cámara lenta y botones para acercar y alejar. Tu figura lleva la etiqueta "Kurt"; el nombre se cambia en `NOMBRE`, dentro de `src/anim.ts`.
- **Botón "Piel":** cambia los maniquíes por cuerpos con anatomía y ropa de No-Gi (rashguard, shorts y spats), manos con palma y pulgar, pies y cara, para ver agarres, ganchos y hacia dónde mira cada uno. La elección se recuerda.
- **Ejemplo real en video:** cada posición y acción trae uno o dos videos de YouTube, en el minuto exacto cuando lo hay. Con `Abrir BJJ.cmd` se ven ahí mismo.
- **Conceptos y consejos, minuto a minuto:** los videos enlazados traen la lista de lo que se explica, con su minuto. Toca un minuto y el video salta a ese momento; el reproductor queda fijo arriba mientras lees.
- **Estadísticas:** ADCC primero, con IBJJF No-Gi y UFC como comparación. Un clic en una barra o en el nombre de una técnica abre su ejemplo real: animación, videos y dónde aparece en el árbol.
- **Straight ankle lock** y **High single leg:** guías con setup, seguridad, respuestas al rival y práctica.
- **1 · Derribos (se abre primero):** un árbol animado del sistema de derribos de Kurt, con base en el underhook, en dos partes unidas por puentes: "De pie" (agarres, entradas, reacciones del rival, barridas y remates) y "Desde abajo: barridos" (guardia, barridos, wrestle-up y recta de pierna). Al tocar una posición o una rama se enciende el recorrido y el visor 3D lo reproduce completo, también cuando cruza de un árbol al otro. Las barridas de pie (de ashi barai, kouchi gari, osoto gari, ouchi gari y kosoto gari) son ramas del árbol; las animaciones de de ashi barai y kouchi gari son adaptaciones hechas a mano sobre una captura real de osoto gari, y lo dicen. El capítulo usa una paleta de rosas suaves. Debajo: barridas de pie, tabla de derribos por datos de ADCC, estudios, errores y juegos. Todo vive en `data/derribos.json` (`sistema.mapas`).
- **Sistemas y reglas ADCC:** puntos, tiempos y técnicas legales de los ADCC Open, el canal Spanish Jiujitsu, los sistemas No-Gi modernos, juegos para entrenar cada posición y cifras de lesiones y fatiga con sus estudios.
- **Filtro "Cinturón blanco":** viene activo y oculta heel hook, kneebar y toe hold (`"blanco": false`). En ADCC son legales para adultos desde principiante; se ocultan porque la base es la llave recta.
- **Fotos reales:** 23 fotos de Wikimedia Commons con licencia libre, autor y enlace.

## Notebook para entender cómo funciona

`notebooks/como-funciona.ipynb` se abre en Visual Studio Code. Lee los mismos archivos de `data/` que la app y repite en Python, paso a paso, lo que la app hace: armar el árbol, filtrar para cinturón blanco, buscar caminos hacia el straight ankle lock, calcular las tasas, listar los consejos de los videos y dibujar posiciones 3D. Las salidas están guardadas, así que se puede leer sin ejecutar nada. Para ejecutar celdas hacen falta la extensión Jupyter de VS Code y el paquete `ipykernel`; no usa pandas ni matplotlib. No modifica la app.

## Desarrollo

Requiere una versión reciente de Node.js (probado con la 24).

```powershell
npm install
```

```powershell
npm run dev
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local con recarga en vivo |
| `npm run datos` | Revisa que los JSON sean coherentes |
| `npm run build` | Revisa datos y tipos, compila y actualiza `BJJ-Arbol-Tactico.html` |

Los cambios en datos o código llegan al HTML sólo después de `npm run build`.

## Estructura

```
BJJ-Arbol-Tactico.html   Entregable, se genera con el build
data/nodes.json          Posiciones
data/edges.json          Acciones que conectan posiciones
data/anim.json           Cuadros clave de las animaciones 3D (derivados de GrappleMap)
data/videos.json         Videos de YouTube por técnica, posición y acción, y el canal Spanish Jiujitsu
data/stats_summary.json  Estadísticas, fuentes y niveles de evidencia
data/sistemas.json       Guías, sistemas No-Gi y reglas ADCC
data/fotos.json          Fotos: pie, autor, licencia y a qué corresponden
fotos/                   Las imágenes; el build las incrusta en el HTML
docs/fuentes_estadisticas.md  Métodos, fuentes y límites
scripts/                 Validación de datos y copia del HTML
src/Grafo.tsx            Grafo
src/Detalle.tsx          Panel lateral
src/Visual.tsx           Reúne animación, videos y foto de una posición o acción
src/Escena3D.tsx         Visor 3D (three.js)
src/Video.tsx            Tarjetas de video
src/Ejemplo.tsx          Ventana de ejemplo real que abren las estadísticas
src/Guia.tsx             Guías, sistemas y reglas ADCC
src/Estadisticas.tsx     Gráficos
```

## Animaciones 3D

El movimiento viene de [GrappleMap](https://github.com/Eelis/GrappleMap), una base de dominio público con 601 posiciones y 1485 transiciones de grappling, cada una con dos personas de 23 articulaciones.

- El detalle de qué acciones tienen movimiento está en "Movimiento de las acciones", más abajo. La app indica cuál se usó y avisa que puede ser una variante distinta a la descrita.
- Quién es "tú" se revisó con geometría en cada animación: quién queda arriba, quién queda detrás, quién tira a las piernas y quién aprieta la sumisión. Tres clips empiezan con los papeles distintos a los de su posición de partida y lo dicen en su nota.
- En el modo "Piel" la orientación de las palmas y de la cara es deducida: GrappleMap no la trae. La palma mira a lo que tiene más cerca del rival y la cara mira hacia donde apunta el pecho.
- `data/anim.json` guarda, por posición y por acción, los cuadros (`f`), quién eres tú (`yo`, 0 o 1), los nombres de GrappleMap usados (`src`) y una `nota` opcional. Cada cuadro son 276 caracteres en base 62: 2 personas, 23 articulaciones, 3 coordenadas.

## Videos

`data/videos.json` tiene tres mapas: `videos` (grupo → lista), `nodos` (posición → grupo) y `aristas` (acción → grupo). Cada video lleva `id` de YouTube, título, canal, duración y, si aplica, `s` con el segundo de inicio.

Los videos se eligieron por título, canal y duración. El 22 de diciembre de 2026 se leyeron los subtítulos de todos para confirmar que tratan la técnica y que son No-Gi, y se cambiaron cuatro que no correspondían (50/50, sprawl, half guard desde arriba y duck under). No se vieron completos: se leyó lo que se dice, no la imagen. Para cambiar uno, edita su `id` y ejecuta `npm run build`.

### Consejos minuto a minuto

`data/videos.json` tiene además `claves`: por `id` de video, quién explica, idioma y `puntos` como pares `[segundo, texto]` en orden. Son un resumen propio, en español, hecho leyendo los subtítulos automáticos del video el 21 y 22 de diciembre de 2026. Los 73 videos enlazados tienen su lista. No son transcripción: cada punto es más corto que lo que se dice y su minuto sirve para comprobarlo. Los subtítulos automáticos tienen errores, y el video de Imanari los tiene especialmente malos, así que ahí vale más la imagen. Un video puede llevar `s` y `hasta` (segundos) para acotar el tramo que corresponde a la técnica; la lista muestra sólo los puntos de ese tramo.

Para agregar consejos a otro video: añade su entrada en `claves` y corre `npm run build`. El validador revisa que el video esté enlazado, que los minutos vayan en orden y que cada texto tenga entre 12 y 240 caracteres.

### Reproductor dentro de la app

`scripts/servir.mjs` sirve el HTML en `127.0.0.1` (puerto 4173, o el siguiente libre) sin dependencias. `src/anim.ts` activa el reproductor (`puedeIncrustar`) sólo cuando la página viene de `localhost`, `127.0.0.1` o GitHub Pages. No se descarga ningún video: es el reproductor oficial de YouTube, con `start` y `end`.

## Agregar una posición

Añade un objeto a `data/nodes.json`:

```json
{
  "id": "half_nelson",
  "nombre": "Half nelson",
  "categoria": "agarre",
  "descripcion": "Qué es la posición.",
  "clave": "El detalle que más importa.",
  "modalidad": "nogi",
  "posicion": { "x": 320, "y": 980 },
  "visual_ref": "svg:agarre"
}
```

- `categoria`: `pie`, `agarre`, `entrada`, `reaccion`, `control`, `suelo`, `guardia`, `dominante` o `final`.
- `posicion`: lugar en el grafo. Cada tarjeta mide 184 x 66.
- `visual_ref`: etiqueta que usa `data/fotos.json` para asignar una foto.

Toda posición necesita al menos una acción conectada; si no, el build se detiene. Una posición sin entrada en `anim.json` se muestra sin vista 3D.

## Agregar una acción

Añade un objeto a `data/edges.json`. Si no tienes dato publicado, déjalo así:

```json
{
  "id": "half_nelson__rival_tortuga",
  "source": "half_nelson",
  "target": "ID_DE_LA_POSICION_DESTINO",
  "nombre": "Lleva a turtle con half nelson",
  "tipo": "transicion",
  "dificultad": 2,
  "modalidad": "nogi",
  "actor": "tu",
  "tecnica": null,
  "reaccion_oponente": "Cómo responde el rival.",
  "tasa_exito_adcc": null,
  "tasa_exito_ibjjf": null,
  "evidencia_adcc": { "exitos": null, "intentos": null, "nivel": "sin_dato", "fuentes": [], "alcance": "No hay dato público por técnica" },
  "evidencia_ibjjf": { "exitos": null, "intentos": null, "nivel": "sin_dato", "fuentes": [], "alcance": "No hay dato público por técnica" },
  "notas": "Explicación táctica.",
  "visual_ref": "svg:snapdown"
}
```

- `tipo`: `derribo`, `transicion`, `defensa` o `sumision`.
- `dificultad`: 1 básica, 2 intermedia, 3 avanzada.
- `actor`: `tu` o `rival`.
- `tecnica`: clave de `tecnicas` en `stats_summary.json`. La tasa sólo se muestra si este campo tiene valor.
- `desgaste` (opcional): `{ "tu": 2, "rival": 4, "motivo": "..." }`, de 1 a 5. La app lo marca como estimación.
- `blanco` (opcional): `false` la oculta con el filtro de cinturón blanco; agrega `blanco_nota` con el motivo.

Sin entrada en `anim.json`, la acción muestra la posición de partida y la de llegada.

## Cambiar las guías, los sistemas o las reglas

Edita `data/sistemas.json`. En `respuestas`, `arista` es el `id` de una acción; en `sistemas`, `cadena` es una lista de posiciones. El bloque `adcc` tiene puntos, tiempos y técnicas legales. El build avisa si alguna referencia no existe.

## Actualizar estadísticas

1. Registra la fuente en `fuentes` de `stats_summary.json` (`id`, `nombre`, `urls`, `nivel`, `nota`).
2. Actualiza la técnica en `tecnicas`: `exitos`, `intentos`, `tasa` (porcentaje con un decimal), `nivel`, `fuentes` y `alcance`.
3. Copia la misma tasa y evidencia a las acciones de `edges.json` que usan esa técnica.
4. Cambia `actualizado` y anota el método en `docs/fuentes_estadisticas.md`.
5. Ejecuta `npm run build`. Se detiene si una tasa no coincide con sus conteos, si falta la fuente o si los dos archivos difieren.

Si algún día usas un valor supuesto, márcalo como `estimacion` para que la app lo avise.

## Agregar una foto

1. Copia la imagen a `fotos/` (unos 720 px de ancho bastan). Usa sólo fotos con licencia libre y de personas adultas.
2. En `data/fotos.json`, agrega la entrada en `fotos` con `archivo`, `pie`, `autor`, `licencia` y `pagina`.
3. En `mapa`, apunta a esa entrada desde `nodo:<id>`, desde el id de una acción o desde una etiqueta `svg:<nombre>`. Gana la clave más específica.
4. `npm run build` valida que el archivo exista y que cada clave del mapa apunte a algo real.

## Límites de los datos

- No existen estadísticas de cinturón blanco. Las cifras son de competidores de élite.
- El desgaste es una estimación de criterio, no una medición. La dificultad y los textos tácticos son criterio editorial.
- Las tasas de IBJJF No-Gi cubren sólo finales de cinturón negro.
- Las reglas ADCC se leyeron de la tabla oficial de los ADCC Open (revisión 12.26) y del reglamento 2026. Confirma la versión vigente de tu evento.
- El build se detiene si algún texto de los datos menciona el kimono: la app es sólo No-Gi.

El detalle está en [docs/fuentes_estadisticas.md](fuentes_estadisticas.md).

## Idioma

Los conceptos (nombres de técnicas y posiciones) van en inglés, que es como se buscan en video: `Snapdown`, `Ashi garami`, `Straight ankle lock`. Las indicaciones que conectan el flujo van en español, con el concepto en inglés dentro: "Tira al single leg", "El rival se para", "Sube el agarre y termina boca abajo". Las explicaciones también van en español.

## Test

La pestaña **Test** hace preguntas con alternativas sobre lo que está en el árbol, cada una con su animación:

- **Nombres de técnicas**: ves el movimiento y eliges cómo se llama. Sólo entran los movimientos que muestran esa técnica (no los interpolados ni los que muestran una variante distinta).
- **Nombres de posiciones**: ves la posición y eliges su nombre.
- **¿Qué hago ahora?**: el rival reacciona y eliges la respuesta. Salen de las acciones del rival en el árbol y de las tablas de respuestas de las guías de straight ankle lock y high single leg. Se toma como correcta la opción más básica que existe desde esa posición, y al contestar se listan las demás válidas.

Las preguntas se generan en `src/Test.tsx` a partir de `data/`, así que crecen solas cuando se agregan acciones. Por defecto sólo pregunta lo apto para cinturón blanco.

## Movimiento de las acciones

117 de las 120 acciones tienen movimiento. 101 son recorridos reales de GrappleMap, 15 son una transición interpolada entre dos posiciones reales (la app lo dice en cada una) y el straight ankle lock está hecho a mano sobre la posición de ashi garami, porque GrappleMap no lo trae. Quedan sin movimiento el anaconda choke, la americana y el final boca abajo del ankle lock: lo que se pudo construir se veía mal y se prefirió no mostrarlo.

### Cómo aprende el test de tus errores

`src/aprendizaje.ts` guarda en el navegador (`localStorage`, clave `bjj-test-v1`) una ficha por pregunta y un registro de confusiones:

- **Repetición espaciada por cajas**: acierto rápido sube de caja y la pregunta vuelve en 1, 3, 7, 16 y 35 días. Un fallo la baja dos cajas y la repite en la misma sesión, tres preguntas después, hasta que sale bien. Un acierto de más de 12 segundos no sube de caja.
- **Confusiones**: cada fallo anota qué alternativa se eligió en vez de la correcta. La próxima vez esa alternativa aparece otra vez junto a la correcta, y las preguntas nuevas sobre ese mismo punto débil entran antes.
- **Sesiones de 12**: primero lo que toca repasar hoy (lo más débil delante), luego material nuevo.
- **Mi progreso**: dominadas, aprendiendo y por ver; pares que más confundes, con botón para practicar sólo ese par; acierto por tipo de pregunta y por zona del combate.

Al fallar se puede alternar la animación entre la correcta y la que se eligió. El avance se conserva al abrir la app siempre desde el mismo sitio (`Abrir BJJ.cmd` o el mismo archivo).

## Mapa por fases

El árbol se lee de izquierda a derecha en siete fases con su encabezado: de pie, agarre, entrada al derribo, reacción y control, en el suelo, posición dominante y finalización. Dentro de cada columna, lo que ataca cuello y espalda queda arriba y el juego de piernas abajo. Cada posición muestra cuántas opciones tiene Kurt y cuántas son sumisiones. «Ver todo» enciende el mapa completo; al tocar una posición se vuelve al modo enfocado. Las posiciones salen de `data/nodes.json` (columnas cada 350 px, filas cada 150 px).

## Camino completo hasta la finalización

Al tocar una finalización, el panel abre **Camino completo**: una sola animación desde de pie hasta esa finalización, con la barra "Paso n de N" y botones para saltar a cada paso. `src/camino.ts` reconstruye las acciones que recorriste (lo que no recorriste lo completa con el camino más corto), decodifica los cuadros de cada una y alinea cada tramo con el final del anterior. El empalme entre acciones es un fundido calculado, no una captura real, y la app lo dice.

## Aspecto de las figuras

En el modo "Piel", que viene activado, Kurt lleva su conjunto negro, dibujado por código (`src/conjunto.ts`): rashguard de manga corta con mangas de escamas grises, líneas rojas y grises, un loto en el pecho izquierdo y un dragón en la espalda; short negro con paneles de escamas en los costados, bordes rojos y pretina con loto; y leggings negros debajo. Los tatuajes de estilo tradicional americano (`src/tatuajes.ts`) siguen en la piel que queda a la vista, que son los dos brazos del codo hacia abajo; los del pecho y el abdomen quedan tapados por el rashguard. El dragón y el loto son dibujos propios y no se copian las letras ni el logotipo de la marca: en la pierna del short dice "KURT".

## Anaconda y D'arce

Las acciones con técnica `anaconda` o `darce` muestran una tabla que las compara: por dónde entra el brazo, por dónde sale, dónde cierra, cómo se termina y cuándo aparece. El texto está en `GEMELAS`, dentro de `src/Detalle.tsx`. La anaconda no tiene animación propia en GrappleMap.

## Publicación

`main` tiene el código. La rama `gh-pages` tiene sólo el resultado del build, que es lo que sirve GitHub Pages.
