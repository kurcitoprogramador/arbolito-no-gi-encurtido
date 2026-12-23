<div align="center">

<img src="docs/img/banner.svg" alt="Arbolito No-Gi Encurtido: un árbol de decisiones dentro de un frasco de encurtidos" width="100%">

# Arbolito No-Gi Encurtido

**¿Y ahoraa?** Árbol de decisiones para grappling No-Gi, con 3D, videos, nombres en inglés y japonés, y lo que sea; y números de ADCC y todo lo que encontré para demostrar que estoy haciendo un máster :DDDD

[**Abrir la app**](https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/) &nbsp;·&nbsp; [El modelo, explicado](docs/metodos-estadisticos.md) &nbsp;·&nbsp; [Glosario](docs/glossary.md) &nbsp;·&nbsp; [English](README.en.md)

<a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/presentacion.mp4"><img src="docs/img/presentacion.webp" alt="Video de 15 segundos: el árbol, las técnicas en 3D, los números de ADCC, la práctica de nombres y las rolas con seguimiento" width="100%"></a>

<a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/"><img src="docs/img/derribos.png" alt="Capítulo de derribos: la ruta al bodylock encendida en el árbol, junto a su animación 3D" width="100%"></a>

</div>

## quesun arbol de decisiones no gi??????????

Seguro te ha pasado: aprendes una técnica en clase, la intentas en el sparring, el otro reacciona distinto y te quedas en blanco. esto es justo para eso, para no pensar. recién me vi un podcast, spanish jiujitsu con un brasileño, donde comentaban que la diferencia entre uno de allá y un gringo, es que el nivel del gringo radica sobretodo en un sistema mas no tanto en la improvisaciónm, y pues, yo tan talentoso no soy, así que me centro sobretodo en hiperalgoritmizar lo que sea hiperalgoritmizable.

Es un árbol. Eliges dónde estás, ves qué puedes hacer, cómo te suele responder el rival y a dónde llegas. *decision graph*: cada posición es un punto y cada acción es una flecha que te lleva a otro.

Está pensada para gente con fundamentos a medio pelo (como yo), sigue las reglas ADCC y se abre en el navegador. No instalas nada.,

| Posiciones | Acciones | Videos con apuntes | Fotos | Fuentes |
|:---:|:---:|:---:|:---:|:---:|
| <!-- m:nodos -->29<!-- /m --> | <!-- m:acciones -->124<!-- /m --> | <!-- m:videos -->73<!-- /m --> | <!-- m:fotos -->23<!-- /m --> | <!-- m:fuentes -->61<!-- /m --> |

**Por dónde ir:** si vienes a entrenar, la [parte 1](#1-manual-de-uso-y-estudio-táctico) es todo lo que necesitas. Si vienes a ver cómo está hecha o a cambiarle algo, salta a la [parte 2](#2-arquitectura-datos-y-mantenimiento).

---

## 1. Manual de uso y estudio táctico

### Abrirla

| Cómo | Qué necesitas | Videos | Dónde queda tu avance |
|---|---|---|---|
| [En la web](https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/) | Nada | Dentro de la app | En ese navegador |
| `Abrir BJJ.cmd` (Windows) | Node y haber corrido `npm install` y `npm run build` una vez | Dentro de la app, en el minuto exacto | En un archivo de tu PC |
| `BJJ-Arbol-Tactico.html`, doble clic | Nada, es un solo archivo | Se abren en YouTube | En ese navegador |

- `Abrir BJJ.cmd` deja una ventana minimizada que sirve la app en `http://127.0.0.1:4173`, sólo para esa PC. Ciérrala al terminar.
- Con el HTML suelto todo funciona igual, salvo que YouTube no deja incrustar su reproductor en una página abierta como archivo (error 153).

#### Si quieres correrla tú mismo:

Necesitas una versión reciente de [Node.js](https://nodejs.org) (la probé con la 24).
o me contactas y te guío

```bash
git clone https://github.com/kurcitoprogramador/arbolito-no-gi-encurtido.git
cd arbolito-no-gi-encurtido
npm install
npm run dev
```

acá puedes mover a tu antojo: la [segunda parte](#2-arquitectura-datos-y-mantenimiento) cuenta cómo está armada y cómo agregar posiciones, videos o fotos. usando React, TypeScript, three.js, React Flow, Recharts, Tailwind CSS y Vite. pero tú puedes meter lo que quieras la verdad.

<p align="center"><a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/#12-gancho-y-derribo"><img src="docs/img/rolas/12-gancho-y-derribo.webp" alt="Inside trip + Sacrifice throw, con flechas y seguimiento del cuerpo" width="440"></a><br><b>Inside trip + Sacrifice throw</b></p>

### Mi juego, en corto

Soy Kurt y este es el árbol con el que entreno. En los muñecos, el claro soy yo y el rojo es el rival (votante promedio del psoe).

- **De pie:** busco el *underhook*, cierro el *bodylock* y derribo. Si se abre su espalda, *duck under* y *mat return*.
- **Mi llave favorita:** el *straight ankle lock*, que tiene su propia pestaña.
- **Si me frenan:** para eso están las otras ramas.

### Rolas encurtidas

Técnicas sacadas de sparring, repartidas por esta página, con flechas y seguimiento del cuerpo. El verde hace la técnica y el rosado es el rival. Toca cualquiera para verla en grande y en cámara lenta.

<p align="center"><a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/#02-duck-under-mat-return"><img src="docs/img/rolas/02-duck-under-mat-return.webp" alt="Duck under + Mat return, con flechas y seguimiento del cuerpo" width="440"></a><br><b>Duck under + Mat return</b></p>

### El árbol

Elige una posición o una acción para ver la animación 3D, el video real, la explicación, la tasa de éxito, la reacción del rival y las siguientes ramas. Las líneas punteadas son acciones del rival.

El árbol se lee de izquierda a derecha en siete fases con su encabezado: de pie, agarre, entrada al derribo, reacción y control, en el suelo, posición dominante y finalización. Dentro de cada columna, lo que ataca cuello y espalda queda arriba y el juego de piernas abajo. Cada posición muestra cuántas opciones tiene Kurt y cuántas son sumisiones. «Ver todo» enciende el mapa completo; al tocar una posición se vuelve al modo enfocado. Las posiciones salen de `data/nodes.json` (columnas cada 350 px, filas cada 150 px).

- **Filtro "Cinturón blanco":** viene activo y oculta heel hook, kneebar y toe hold (`"blanco": false`). En ADCC son legales para adultos desde principiante; se ocultan porque la base es la llave recta.
- **Fotos reales:** <!-- m:fotos -->23<!-- /m --> fotos de Wikimedia Commons con licencia libre, autor y enlace.

#### Seguir una jugada de principio a fin

Elige una sumisión y mira el camino completo, desde que están de pie, en una sola animación 3D. Puedes girar la cámara, acercarte y ponerla en cámara lenta para ver bien los agarres.

<img src="docs/img/arbol.png" alt="Árbol centrado en ashi garami, con el visor 3D y la explicación" width="100%">

El camino te dice en qué paso vas y te deja saltar a cualquiera. La línea de tiempo marca con una raya cada cambio de paso y pinta de otro color lo que no es captura real: el fundido entre dos pasos, lo interpolado, lo adaptado a mano y lo calculado.

#### El visor 3D, con teclado

| Tecla | Qué hace |
|---|---|
| `Espacio` | Pausa o sigue |
| `←` `→` | Cuadro anterior o siguiente |
| `Shift` + `←` `→` | Paso anterior o siguiente, en el camino completo |
| `S` | Cámara lenta |
| `R` | Gira la cámara 180° para ver el otro lado |

Con el mouse arrastras para girar la cámara, y hay botones para acercar, alejar, pausar y mover la barra de avance. Si hay varios visores en pantalla, manda el último que tocaste. El botón **Piel** cambia los maniquíes por cuerpos con anatomía y ropa de No-Gi, con manos, pies y cara, para ver agarres, ganchos y hacia dónde mira cada uno. Tu elección se recuerda.

### Derribos

Es la primera pestaña: un árbol animado del sistema de derribos de Kurt, con base en el underhook, en dos partes unidas por puentes: "De pie" (agarres, entradas, reacciones del rival, barridas y remates) y "Desde abajo: barridos" (guardia, barridos, wrestle-up y recta de pierna). Al tocar una posición o una rama se enciende el recorrido y el visor 3D lo reproduce completo, también cuando cruza de un árbol al otro. Las barridas de pie (de ashi barai, kouchi gari, osoto gari, ouchi gari y kosoto gari) son ramas del árbol; las animaciones de de ashi barai y kouchi gari son adaptaciones hechas a mano sobre una captura real de osoto gari, y lo dicen. El capítulo usa una paleta de rosas suaves. Debajo: barridas de pie, tabla de derribos por datos de ADCC, estudios, errores y juegos.

El capítulo también trae combinaciones, la tabla con intervalo y tasa ajustada, y un glosario técnico inglés/japonés.

### Las guías

**Straight ankle lock** y **High single leg** tienen pestaña propia: setup, seguridad, conceptos en corto, la secuencia completa animada, qué hacer ante cada reacción del rival y cómo practicarlo.

- **Sistemas y reglas ADCC:** puntos, tiempos y técnicas legales de los ADCC Open, el canal Spanish Jiujitsu, los sistemas No-Gi modernos, juegos para entrenar cada posición y cifras de lesiones y fatiga con sus estudios.

### Mi Tatami, tu bitácora

En cada acción tuya hay un panel **Mi Tatami**. Después de rodar tocas **+ Éxito** o **+ Fallo / Frenado** y, si quieres, dejas una nota corta. Si te equivocaste, deshaces el último.

<p align="center"><img src="docs/img/tatami.png" alt="Panel Mi Tatami con 3 de 5 intentos anotados, comparado con la élite de ADCC" width="440"><br>Con intentos de ejemplo, no son los míos</p>

Con eso la app compara **Élite ADCC vs. Mi Tatami**: cuántas te salieron de cuántas intentaste (k/n), cuánto estima el modelo que te sale de verdad y su rango. Con dos o tres intentos no te va a decir que eres un crack ni que no sirves: parte del dato de ADCC y se va moviendo hacia lo tuyo conforme anotas. Los números de por dentro están [más abajo](#el-modelo-por-dentro).

### Mi Plan A

Marca con **+ Plan A** las posiciones y acciones que son tu juego. En el árbol, el botón **Mi Plan A** apaga lo demás y deja encendido tu plan junto con lo que el rival puede hacerte desde ahí.

Lo útil es la lista de **sin respuesta**: reacciones del rival que te dejan en una posición donde tu plan no tiene nada marcado. O sea, justo donde te vas a quedar en blanco. Cada una trae hasta tres respuestas del árbol para agregarlas con un toque.

<img src="docs/img/plan-a.png" alt="Modo Mi Plan A: el plan encendido en el árbol y la lista de reacciones del rival sin respuesta" width="100%">

### testearte

El test te muestra un movimiento y te pregunta cómo se llama o qué harías ahí. Lo que ya sabes te lo pregunta cada vez menos; lo que fallas vuelve pronto. Eso es *spaced repetition*, repaso espaciado. Hay una categoría sólo para emparejar el nombre en japonés con el inglés. También se fija en qué técnicas confundes entre sí y te las vuelve a poner juntas.

<img src="docs/img/test.png" alt="Pregunta del test con una animación 3D y cuatro alternativas" width="100%">

La pestaña **Test** hace preguntas con alternativas sobre lo que está en el árbol, cada una con su animación:

- **Nombres de técnicas**: ves el movimiento y eliges cómo se llama. Sólo entran los movimientos que muestran esa técnica (no los interpolados ni los que muestran una variante distinta).
- **Nombres de posiciones**: ves la posición y eliges su nombre.
- **¿Qué hago ahora?**: el rival reacciona y eliges la respuesta. Salen de las acciones del rival en el árbol y de las tablas de respuestas de las guías de straight ankle lock y high single leg. Se toma como correcta la opción más básica que existe desde esa posición, y al contestar se listan las demás válidas.
- **Japonés e inglés**: emparejas los dos nombres de la misma técnica.

Por defecto sólo pregunta lo apto para cinturón blanco. Las preguntas se generan a partir de los datos (`src/Test.tsx`), así que crecen solas cuando se agregan acciones.

<details>
<summary><b>Cómo aprende el test de tus errores</b></summary>

`src/aprendizaje.ts` guarda (en `localStorage`, clave `bjj-test-v1`, y en tu PC si abres con `Abrir BJJ.cmd`) una ficha por pregunta y un registro de confusiones:

- **Repetición espaciada por cajas**: acierto rápido sube de caja y la pregunta vuelve en 1, 3, 7, 16 y 35 días. Un fallo la baja dos cajas y la repite en la misma sesión, tres preguntas después, hasta que sale bien. Un acierto de más de 12 segundos no sube de caja.
- **Confusiones**: cada fallo anota qué alternativa se eligió en vez de la correcta. La próxima vez esa alternativa aparece otra vez junto a la correcta, y las preguntas nuevas sobre ese mismo punto débil entran antes.
- **Sesiones de 12**: primero lo que toca repasar hoy (lo más débil delante), luego material nuevo.
- **Mi progreso**: dominadas, aprendiendo y por ver; pares que más confundes, con botón para practicar sólo ese par; acierto por tipo de pregunta y por zona del combate.

Al fallar se puede alternar la animación entre la correcta y la que se eligió.

</details>

### Tu avance es tuyo

El test, la bitácora y el Plan A se guardan solos. Con `Abrir BJJ.cmd` van a un archivo de tu PC; en la web o con el HTML suelto, a ese navegador. Para pasarlos de un lado a otro usa **Exportar progreso (.json)** e **Importar progreso**: importar suma, no borra lo que ya tenías. Nada de eso se sube a ningún lado, y git ignora esos archivos.

### Ver qué funciona de verdad

Cuántas veces se intentó cada técnica en ADCC y cuántas salió, siempre con su fuente. También están IBJJF No-Gi y UFC para comparar.

<img src="docs/img/estadisticas.png" alt="Gráficos de derribos con mejor tasa de éxito y más intentados en ADCC" width="100%">

Un clic en una barra o en el nombre de una técnica abre su ejemplo: animación, videos y dónde aparece en el árbol.

### Estudiar con video por si te gustan mucho los tiktoks, y estás fatal de dopamina.

Cada video trae apuntes en español por minuto (lo que pasa es que mi inglés tabajito). Tocas uno y salta justo a esa parte, y el reproductor se queda fijo arriba mientras lees. Cada posición y cada acción tiene uno o dos videos, en el minuto exacto cuando lo hay.

<p align="center"><a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/#06-rotacion-espalda"><img src="docs/img/rolas/06-rotacion-espalda.webp" alt="Rolling back take, con flechas y seguimiento del cuerpo" width="440"></a><br><b>Rolling back take</b></p>

### Cómo sonar como un pro

En el tatami se mezclan nombres en inglés y en japonés, y a veces dos personas hablan de lo mismo sin saberlo. Aquí van los principales:

| En español | En inglés | En japonés |
|---|---|---|
| Derribo a una pierna | Single leg | *Kuchiki taoshi* (朽木倒), el más parecido |
| Derribo a dos piernas | Double leg | *Morote gari* (双手刈), el más parecido |
| Barrida al pie que avanza | Advancing foot sweep | *De ashi barai* (出足払) |
| Proyección con el muslo por dentro | Inner thigh throw | *Uchi mata* (内股) |
| Montada | Mount | *Tate shiho gatame* (縦四方固), el más parecido |
| Control lateral | Side control | *Yoko shiho gatame* (横四方固), el más parecido |
| Mataleón | Rear naked choke | *Hadaka jime* (裸絞) |
| Guillotina | Guillotine | *Mae hadaka jime* (前裸絞) |
| Triángulo | Triangle choke | *Sankaku jime* (三角絞) |
| Llave recta de codo | Armbar | *Ude hishigi juji gatame* (腕挫十字固) |
| Kimura | Kimura | *Gyaku ude garami* (逆腕緘) |
| Llave recta de tobillo | Straight ankle lock | *Akiresu ken gatame* (アキレス腱固め) |

Y para ubicarte rápido: *tachi-waza* (立技) es lo que pasa de pie, *ne-waza* (寝技) lo que pasa en el suelo, *ashi-waza* (足技) las técnicas con los pies, *shime-waza* (絞技) las estrangulaciones y *kansetsu-waza* (関節技) las llaves. La lista completa está en el [glosario](docs/glossary.md).

<p align="center"><a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/#07-single-leg"><img src="docs/img/rolas/07-single-leg.webp" alt="Single leg, con flechas y seguimiento del cuerpo" width="440"></a><br><b>Single leg</b></p>

### Los números, sin que te engañen, que estoy estudiando para esto, tómame en serio.

Mira esto: en ADCC, el duck under salió el 42.9% de las veces. Igualito que el bodylock. Son igual de buenos? No tan rápido: el duck under se intentó 7 veces y el bodylock, 49. Con 7 intentos, un poco de suerte te cambia todo.ojito.

Para no caer en eso hay un modelo bayesiano, un *beta-binomial model*. La idea es simple: si una técnica tiene pocos intentos, no le crees del todo a su porcentaje y lo acercas al promedio de los demás derribos. Si tiene muchos, casi no lo tocas.

<img src="docs/img/modelo-bayes-es.svg" alt="Tasas de derribo: valor observado, media del modelo e intervalo de credibilidad del 95%" width="100%">

El gráfico trae todos los derribos con datos. La tabla, una selección.

| Derribo | Intentos | Lo que se vio (*raw rate*) | Lo que estima el modelo (*posterior mean*) | Rango probable (*95% credible interval*) |
|---|---:|---:|---:|---:|
| Mat return | 42 | 59.5% | **52.3%** | 38.8% a 65.5% |
| Bodylock | 49 | 42.9% | **39.4%** | 27.4% a 52.0% |
| Duck under | 7 | 42.9% | **30.9%** | 12.2% a 53.7% |
| Double leg | 183 | 24.0% | **24.0%** | 18.2% a 30.2% |
| Uchi mata | 54 | 22.2% | **22.3%** | 13.1% a 33.2% |
| Single leg | 382 | 14.9% | **15.1%** | 11.8% a 18.8% |
| De ashi barai (foot sweep) | 81 | 7.4% | **9.2%** | 4.2% a 15.8% |

Lo que se saca de ahí:

- **El bodylock termina más que el single leg**, y el modelo está casi seguro: más de 99.9% de probabilidad. Lo curioso es que el single leg se intenta casi ocho veces más.
- **El duck under promete, pero falta verlo más.** El modelo lo baja a 30.9% y deja un rango enorme.
- **Las combinaciones cuentan.** El capítulo de derribos tiene una sección de *renraku waza* (連絡技): amenazas con una técnica y rematas con otra según cómo reaccione. Esas son criterio propio, no salen de conteos.

Ojo: son números de gente de élite. No te dicen cuánto te va a salir a ti el martes en la academia. Si quieres ver cómo funciona por dentro, está [explicado aquí](docs/metodos-estadisticos.md). hay que ser bastante inteligentes la verdad, ngl, pero, si yo pude...

<p align="center"><a href="https://kurcitoprogramador.github.io/arbolito-no-gi-encurtido/rolas/#08-barrido-por-dentro"><img src="docs/img/rolas/08-barrido-por-dentro.webp" alt="Barrido por dentro, con flechas y seguimiento del cuerpo" width="440"></a><br><b>Barrido por dentro</b></p>

### Antes de probar esto con alguien

<picture>
  <source media="(max-width: 640px)" srcset="docs/img/antes-de-probar-celular.webp">
  <img src="docs/img/antes-de-probar.webp" alt="La app ayuda a estudiar, pero no reemplaza a tu profesor, porque los profes son lo mejor, soy todo lo que soy gracias a ellos y a mi mami, aunque, hay un montón de taraos, de todos se aprende. Entrena con supervisión que si no te rompes (como sho), mete las llaves despacio y suelta apenas tu compañero dé tap, no seas imbécil. Las de pierna, con más cuidado todavía:esas no avisan." width="100%">
</picture>

---

## 2. Arquitectura, datos y mantenimiento

Todo sale de unos JSON en `data/`. El build los revisa, compila y deja un solo HTML con todo adentro: código, datos, animaciones y fotos.

### Comandos

Con una versión reciente de Node.js (probado con la 24), después de `npm install`:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor local con recarga en vivo |
| `npm run datos` | Revisa que los JSON sean coherentes, que las animaciones calculadas cumplan sus límites y que las cifras de este README estén al día |
| `npm run build` | Revisa datos y tipos, compila y actualiza `BJJ-Arbol-Tactico.html` |
| `npm run animaciones` | Vuelve a calcular las animaciones procedurales. Con `-- --ver`, sólo muestra las medidas |
| `npm run videos:check` | Pregunta a YouTube si cada video existe y se deja incrustar, y revisa los tiempos. Necesita internet, por eso no va en el build |
| `npm run docs:check` | Compara las cifras de los README con los datos. `npm run docs:sync` las corrige |
| `python scripts/modelo_bayes.py` | Rehace el modelo bayesiano y sus gráficos |
| `python scripts/probar-notebook.py` | Ejecuta el notebook completo sin Jupyter y avisa si sus salidas guardadas quedaron viejas. Con `--guardar`, las actualiza |

Los cambios en datos o código llegan al HTML sólo después de `npm run build`.

<details>
<summary><b>Qué hay en cada carpeta</b></summary>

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
data/derribos.json       Capítulo de derribos: mapas, combinaciones, modelo y glosario
data/usuario_estado.json Tu avance y tu bitácora. Personal: git lo ignora
docs/fuentes_estadisticas.md  Métodos, fuentes y límites
notebooks/               El mismo recorrido, en Python
scripts/validar-datos.mjs     Revisa los JSON antes de cada build
scripts/migrar-evidencia.mjs  Quita de edges.json las cifras que ya están en la técnica
scripts/generar-animaciones.ts y scripts/procedural/  Animaciones calculadas
scripts/check-videos.mjs      Revisa los videos contra YouTube
scripts/probar-notebook.py    Ejecuta el notebook sin Jupyter
scripts/metricas-docs.mjs     Compara las cifras de este README con los datos
scripts/servir.mjs            Servidor local de Abrir BJJ.cmd y API del avance
src/datos.ts, src/evidencia.ts  Carga, herencia de cifras y modelo estadístico
src/aprendizaje.ts, src/bitacora.ts  Test, bitácora, Plan A y sincronización
src/Tatami.tsx, src/plan.ts   Mi Tatami y la red del Plan A
src/camino.ts            Une varias acciones en una sola animación
src/Grafo.tsx            Grafo
src/Detalle.tsx          Panel lateral
src/Visual.tsx           Reúne animación, videos y foto de una posición o acción
src/Escena3D.tsx         Visor 3D (three.js)
src/Video.tsx            Tarjetas de video
src/Ejemplo.tsx          Ventana de ejemplo real que abren las estadísticas
src/Guia.tsx             Guías, sistemas y reglas ADCC
src/Estadisticas.tsx     Gráficos
```

</details>

### Los datos: cada cifra vive en un solo lugar

Las posiciones están en `nodes.json` y las acciones en `edges.json`. Las cifras de competencia están sólo en `tecnicas`, dentro de `stats_summary.json`. Una acción dice `"tecnica": "single_leg"` y hereda de ahí la tasa, los `exitos`, los `intentos`, el `nivel`, las `fuentes` y el `alcance` de ADCC e IBJJF. La herencia ocurre al cargar (`src/evidencia.ts`) y la usan igual la app y el validador; el notebook hace lo mismo en Python.

Así no hay dos copias que se puedan contradecir. Si alguna vez una acción necesita cifras propias, lleva `"override_evidencia": true`; sin eso, el validador rechaza la copia. `node scripts/migrar-evidencia.mjs` limpia archivos del formato anterior.

<details>
<summary><b>Agregar una posición</b></summary>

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

</details>

<details>
<summary><b>Agregar una acción</b></summary>

Añade un objeto a `data/edges.json`. No lleva cifras: si le pones `tecnica`, las hereda.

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
  "notas": "Explicación táctica.",
  "visual_ref": "svg:snapdown"
}
```

- `tipo`: `derribo`, `transicion`, `defensa` o `sumision`.
- `dificultad`: 1 básica, 2 intermedia, 3 avanzada.
- `actor`: `tu` o `rival`.
- `tecnica`: clave de `tecnicas` en `stats_summary.json`. De ahí salen la tasa, los conteos, el nivel, las fuentes y el alcance. Con `null`, la acción dice que no hay dato.
- `override_evidencia` (opcional): `true` permite que la acción lleve cifras propias (`tasa_exito_adcc`, `evidencia_adcc` y las de IBJJF). Sin ese permiso, el validador rechaza cualquier cifra copiada.
- `desgaste` (opcional): `{ "tu": 2, "rival": 4, "motivo": "..." }`, de 1 a 5. La app lo marca como estimación.
- `blanco` (opcional): `false` la oculta con el filtro de cinturón blanco; agrega `blanco_nota` con el motivo.

Sin entrada en `anim.json`, la acción muestra la posición de partida y la de llegada.

</details>

<details>
<summary><b>Actualizar estadísticas</b></summary>

1. Registra la fuente en `fuentes` de `stats_summary.json` (`id`, `nombre`, `urls`, `nivel`, `nota`).
2. Actualiza la técnica en `tecnicas`: `exitos`, `intentos`, `tasa` (porcentaje con un decimal), `nivel`, `fuentes` y `alcance`.
3. Cambia `actualizado` y anota el método en `docs/fuentes_estadisticas.md`.
4. Ejecuta `npm run build`. Se detiene si una tasa no coincide con sus conteos, si falta la fuente o si una acción trae cifras propias sin permiso.

Si algún día usas un valor supuesto, márcalo como `estimacion` para que la app lo avise.

No hay que tocar `edges.json`: las acciones toman el dato nuevo solas.

</details>

<details>
<summary><b>Cambiar las guías, los sistemas o las reglas</b></summary>

Edita `data/sistemas.json`. En `respuestas`, `arista` es el `id` de una acción; en `sistemas`, `cadena` es una lista de posiciones. El bloque `adcc` tiene puntos, tiempos y técnicas legales. El build avisa si alguna referencia no existe.

El capítulo de derribos vive en `data/derribos.json`: `sistema.mapas` tiene los árboles, `combos` las combinaciones (criterio propio), `modelo` la explicación y `glosario` los términos. Los nombres en japonés e inglés de cada técnica son `ja` y `en` en `stats_summary.json`.

</details>

<details>
<summary><b>Agregar una foto</b></summary>

1. Copia la imagen a `fotos/` (unos 720 px de ancho bastan). Usa sólo fotos con licencia libre y de personas adultas.
2. En `data/fotos.json`, agrega la entrada en `fotos` con `archivo`, `pie`, `autor`, `licencia` y `pagina`.
3. En `mapa`, apunta a esa entrada desde `nodo:<id>`, desde el id de una acción o desde una etiqueta `svg:<nombre>`. Gana la clave más específica.
4. `npm run build` valida que el archivo exista y que cada clave del mapa apunte a algo real.

</details>

### El motor 3D

El movimiento viene de [GrappleMap](https://github.com/Eelis/GrappleMap), una base de dominio público con 601 posiciones y 1485 transiciones de grappling, cada una con dos personas de 23 articulaciones.

- La app indica qué movimiento de GrappleMap se usó y avisa que puede ser una variante distinta a la descrita.
- Quién es "tú" se revisó con geometría en cada animación: quién queda arriba, quién queda detrás, quién tira a las piernas y quién aprieta la sumisión. Tres clips empiezan con los papeles distintos a los de su posición de partida y lo dicen en su nota.
- En el modo "Piel" la orientación de las palmas y de la cara es deducida: GrappleMap no la trae. La palma mira a lo que tiene más cerca del rival y la cara mira hacia donde apunta el pecho.
- `data/anim.json` guarda, por posición y por acción, los cuadros (`f`), quién eres tú (`yo`, 0 o 1), los nombres de GrappleMap usados (`src`) y una `nota` opcional. Cada cuadro son 276 caracteres en base 62: 2 personas, 23 articulaciones, 3 coordenadas.

De las <!-- m:acciones -->124<!-- /m --> acciones, <!-- m:animaciones -->124<!-- /m --> tienen movimiento:

| Origen | Acciones | Qué es |
|---|---:|---|
| Real | <!-- m:reales -->103<!-- /m --> | Recorrido de GrappleMap, a veces al revés o de una variante cercana, y entonces lo dice |
| Interpolada | <!-- m:interpoladas -->15<!-- /m --> | Transición calculada entre dos posiciones reales |
| Adaptada a mano | <!-- m:adaptadas -->3<!-- /m --> | Una captura o posición real retocada: straight ankle lock, de ashi barai y kouchi gari |
| Procedural | <!-- m:procedurales -->3<!-- /m --> | Calculada por código desde una pose real: belly-down, anaconda y americana |

Todo lo que no es captura lleva su aviso en la ficha. Además, <!-- m:poses -->29<!-- /m --> posiciones tienen su pose fija.

#### Animaciones procedurales

GrappleMap no trae el final boca abajo del ankle lock, la anaconda ni la americana. `scripts/generar-animaciones.ts` las calcula y siempre da el mismo resultado:

1. Parte de una pose de GrappleMap, o del straight ankle lock adaptado en el caso del belly-down.
2. Gira y mueve partes del cuerpo con cuaterniones y les pone metas: la mano a la muñeca, el tobillo en la axila, la cadera al tatami.
3. Un solucionador de restricciones ajusta cada cuadro para que los huesos no cambien de largo, nadie baje del piso, los cuerpos no se atraviesen y las articulaciones no salgan del rango que se ve en las poses reales.
4. Alisa el movimiento, elige los cuadros clave y mide todo otra vez, ya redondeado como se guarda. Si algo no cumple, no escribe nada.

`npm run datos` repite esas medidas en cada build. Que cumpla no la vuelve una captura: es una reconstrucción que respeta el cuerpo, no el registro de alguien haciéndola.

#### Camino completo

Al tocar una finalización, el panel abre **Camino completo**: una sola animación desde de pie hasta esa finalización, con la barra "Paso n de N" y botones para saltar a cada paso. `src/camino.ts` reconstruye las acciones que recorriste (lo que no recorriste lo completa con el camino más corto), decodifica los cuadros de cada una y alinea cada tramo con el final del anterior. El empalme entre acciones es un fundido calculado, no una captura real, y la app lo dice.

<details>
<summary><b>Aspecto de las figuras y modo Piel</b></summary>

En el modo "Piel", que viene activado, Kurt lleva su conjunto negro, dibujado por código (`src/conjunto.ts`): rashguard de manga corta con mangas de escamas grises, líneas rojas y grises, un loto en el pecho izquierdo y un dragón en la espalda; short negro con paneles de escamas en los costados, bordes rojos y pretina con loto; y leggings negros debajo. Los tatuajes de estilo tradicional americano (`src/tatuajes.ts`) siguen en la piel que queda a la vista, que son los dos brazos del codo hacia abajo; los del pecho y el abdomen quedan tapados por el rashguard. El dragón y el loto son dibujos propios y no se copian las letras ni el logotipo de la marca: en la pierna del short dice "KURT".

Tu figura lleva la etiqueta "Kurt"; el nombre se cambia en `NOMBRE`, dentro de `src/anim.ts`.

</details>

<details>
<summary><b>Anaconda y D'arce</b></summary>

Las acciones con técnica `anaconda` o `darce` muestran una tabla que las compara: por dónde entra el brazo, por dónde sale, dónde cierra, cómo se termina y cuándo aparece. El texto está en `GEMELAS`, dentro de `src/Detalle.tsx`. GrappleMap no trae la anaconda; la animación es una de las procedurales.

</details>

### El modelo, por dentro

La tasa sola engaña cuando hay pocos intentos. La app muestra tres cosas (`src/datos.ts`):

- **Intervalo de Wilson al 95%** (`wilson`): qué tasas son compatibles con lo que se contó.
- **Beta-binomial con *empirical Bayes*** (`contraccion`): cada grupo (derribos, barridos, pases, sumisiones) estima de sus propios datos una distribución Beta común, y cada técnica se acerca a ella según cuántos intentos tenga.
- **Duelos** (`probMayor`): probabilidad posterior de que una técnica rinda más que otra.

`src/Modelo.tsx` dibuja las dos últimas en Estadísticas. Supuestos, límites y código en [métodos estadísticos](docs/metodos-estadisticos.md) y [resultados completos](docs/modelo-bayes.md).

**Mi Tatami** usa el mismo modelo con un prior débil, de peso n₀ = 4 intentos:

```
prior      Beta(4·p, 4·(1 − p))      p = tasa ajustada de ADCC
sin dato   Beta(2, 2)                p = 50%, también pesa 4
posterior  Beta(4·p + k, 4·(1 − p) + n − k)
media      (4·p + k) / (4 + n)
```

Con n₀ = 4, la élite pesa como cuatro intentos: con 4 tuyos ya mandan mitad y mitad, y con 20 lo tuyo es más del 80%. El rango es el intervalo de credibilidad del 95% de esa posterior.

### Dónde se guarda el avance

`scripts/servir.mjs` sirve el HTML y una API mínima, sin dependencias:

- `GET /api/estado` devuelve `data/usuario_estado.json`, o `{}` si todavía no existe.
- `POST /api/estado` lo reemplaza. Sólo escucha en `127.0.0.1`, revisa `Host` y `Origin`, acepta JSON de hasta 2 MB con la forma esperada y escribe primero en un archivo temporal que luego renombra, para que un corte no lo deje a medias.

El cliente guarda en `localStorage` y sincroniza medio segundo después de cada cambio. Al juntar dos copias, los intentos se unen por su fecha (con los deshechos anotados aparte) y en notas, fichas del test y Plan A gana la versión más reciente. Si otra pestaña escribió antes, el servidor contesta 409 y el cliente vuelve a juntar, así que un avance viejo no pisa uno nuevo. Si el archivo está dañado, el servidor avisa y no lo toca.

### Videos

`data/videos.json` tiene tres mapas: `videos` (grupo → lista), `nodos` (posición → grupo) y `aristas` (acción → grupo). Cada video lleva `id` de YouTube, título, canal, duración y, si aplica, `s` con el segundo de inicio.

Los videos se eligieron por título, canal y duración. El 22 de diciembre de 2026 se leyeron los subtítulos de todos para confirmar que tratan la técnica y que son No-Gi, y se cambiaron cuatro que no correspondían (50/50, sprawl, half guard desde arriba y duck under). No se vieron completos: se leyó lo que se dice, no la imagen. Para cambiar uno, edita su `id` y ejecuta `npm run build`.

#### Consejos minuto a minuto

`data/videos.json` tiene además `claves`: por `id` de video, quién explica, idioma y `puntos` como pares `[segundo, texto]` en orden. Son un resumen propio, en español, hecho leyendo los subtítulos automáticos del video el 21 y 22 de diciembre de 2026. Los 73 videos enlazados tienen su lista. No son transcripción: cada punto es más corto que lo que se dice y su minuto sirve para comprobarlo. Los subtítulos automáticos tienen errores, y el video de Imanari los tiene especialmente malos, así que ahí vale más la imagen. Un video puede llevar `s` y `hasta` (segundos) para acotar el tramo que corresponde a la técnica; la lista muestra sólo los puntos de ese tramo.

Para agregar consejos a otro video: añade su entrada en `claves` y corre `npm run build`. El validador revisa que el video esté enlazado, que los minutos vayan en orden y que cada texto tenga entre 12 y 240 caracteres.

#### Reproductor dentro de la app

`scripts/servir.mjs` sirve el HTML en `127.0.0.1` (puerto 4173, o el siguiente libre) sin dependencias. `src/anim.ts` activa el reproductor (`puedeIncrustar`) sólo cuando la página viene de `localhost`, `127.0.0.1` o GitHub Pages. No se descarga ningún video: es el reproductor oficial de YouTube, con `start` y `end`.

`npm run videos:check` revisa los <!-- m:videos -->73<!-- /m --> videos, seis a la vez, y marca cada uno como OK, CAÍDO o BLOQUEADO EMBED. También comprueba que los tramos y los minutos caigan dentro de la duración registrada.

### Notebook para entender cómo funciona

`notebooks/como-funciona.ipynb` se abre en Visual Studio Code. Lee los mismos archivos de `data/` que la app y repite en Python, paso a paso, lo que la app hace: armar el árbol, filtrar para cinturón blanco, buscar caminos hacia el straight ankle lock, calcular las tasas, listar los consejos de los videos y dibujar posiciones 3D. Las salidas están guardadas, así que se puede leer sin ejecutar nada. Para ejecutar celdas hacen falta la extensión Jupyter de VS Code y el paquete `ipykernel`; no usa pandas ni matplotlib. No modifica la app.

### Hasta dónde llegan los datos

- No existen estadísticas de cinturón blanco. Las cifras son de competidores de élite.
- Tu bitácora la llenas tú: si sólo anotas lo que salió, el número sale inflado. Mide tu sparring, no tu nivel.
- Las animaciones interpoladas, adaptadas y procedurales sirven para entender la mecánica. No son evidencia de cómo se hace en competencia.
- El desgaste es una estimación de criterio, no una medición. La dificultad y los textos tácticos son criterio editorial.
- Las tasas de IBJJF No-Gi cubren sólo finales de cinturón negro.
- Las reglas ADCC se leyeron de la tabla oficial de los ADCC Open (revisión 12.26) y del reglamento 2026. Confirma la versión vigente de tu evento.
- El build se detiene si algún texto de los datos menciona el kimono: la app es sólo No-Gi.

El detalle está en [docs/fuentes_estadisticas.md](docs/fuentes_estadisticas.md).

### Idioma

Los conceptos (nombres de técnicas y posiciones) van en inglés, que es como se buscan en video: `Snapdown`, `Ashi garami`, `Straight ankle lock`. Las indicaciones que conectan el flujo van en español, con el concepto en inglés dentro: "Tira al single leg", "El rival se para", "Sube el agarre y termina boca abajo". Las explicaciones también van en español.

### Publicación

`main` tiene el código. La rama `gh-pages` tiene sólo el resultado del build, que es lo que sirve GitHub Pages.

---

## Licencia

El código y los textos propios van con [licencia MIT](LICENSE): úsalos, cámbialos y compártelos, sólo conserva el aviso de autoría.

Lo que es de otros sigue siendo de otros. Las fotos son de Wikimedia Commons, las animaciones salen de [GrappleMap](https://github.com/Eelis/GrappleMap) y los videos son de sus canales. Los detalles están en [CREDITOS.md](CREDITOS.md).

Proyecto independiente, sin relación con ADCC, IBJJF, UFC ni los canales enlazados.
