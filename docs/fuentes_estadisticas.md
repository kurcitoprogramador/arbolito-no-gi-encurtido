# Fuentes y metodología

Revisión: 21 de diciembre de 2026. Los datos están en `data/stats_summary.json`; las acciones del grafo toman de ahí sus tasas al cargar, sin copiarlas.

## Lo esencial

- Ni ADCC ni IBJJF publican tasas de éxito por técnica. Las que usa la app salen de conteos independientes, hechos viendo los combates.
- **Ninguna tasa ni porcentaje es estimado.** Donde no se encontró dato, el valor es `null` y la app dice "Sin dato".
- **La única estimación es el desgaste** (escala de 1 a 5, "Qué tanto cansa"). Es criterio editorial y la app lo marca así.
- El campo `tasa_exito_ibjjf` corresponde sólo a finales de No-Gi Worlds 2024 a 2026, con muestras pequeñas. Va como comparación: la referencia de la app es ADCC.
- Los textos tácticos, las conexiones del grafo y la dificultad (1 a 3) son criterio editorial de este proyecto, no una medición. Conviene revisarlos con tu profesor.

## Niveles de evidencia

| Nivel en el JSON | En la app | Significado | ¿Se usa hoy? |
|---|---|---|---|
| `confirmado` | Dato publicado | La cifra se leyó en la fuente que la publica. No implica que ADCC o IBJJF la avalen. | Sí |
| `secundario` | Fuente secundaria | La cifra se leyó sólo en un extracto o resumen de terceros. | Sí |
| `estimacion` | Estimación | Valor supuesto, sin medición. | No en tasas; el desgaste lleva su propia marca |
| `sin_dato` | Sin dato | No se encontró cifra pública. | Sí |

## Cómo se calcula

- **Tasa de éxito** = intentos logrados / intentos. En ADCC se suman los conteos de 2022 y 2024.
- **Rango probable** = intervalo de Wilson al 95%. Con pocos intentos el rango es muy ancho.
- **Muestra baja** = menos de 20 intentos.
- La tasa es de la técnica en general, no de la ruta. Dos ramas que rematan con single leg muestran la misma cifra.
- Qué cuenta como "intento" lo decide quien hizo el conteo. Otra persona podría obtener números algo distintos.

## Fuentes

### Conteos de combates (`confirmado`)

| Fuente | Cobertura | Se usa para |
|---|---|---|
| The Grappling Conjecture, ADCC 2022, [parte 1](https://thegrapplingconjecture.blogspot.com/2022/12/adcc-2022-meta-pt1-submission-city.html) y [parte 2](https://thegrapplingconjecture.blogspot.com/2022/12/adcc-2022-meta-pt2-top-scores.html) | 111 combates | Tasas, resultados |
| The Grappling Conjecture, [ADCC 2024](https://thegrapplingconjecture.blogspot.com/2024/08/what-we-learned-from-adcc-2024.html) | 124 combates | Tasas, resultados |
| The Grappling Conjecture, No-Gi Worlds [2024](https://thegrapplingconjecture.blogspot.com/2024/12/what-we-learned-from-ibjjf-nogi-worlds.html), [2025](https://thegrapplingconjecture.blogspot.com/2025/12/what-we-learned-from-ibjj-nogi-worlds.html) y [2026](https://thegrapplingconjecture.blogspot.com/2026/12/what-we-learned-from-nogi-worlds-2026.html) | Sólo finales de cinturón negro | Tasas IBJJF No-Gi |
| Digitsu, [ADCC 2026](https://digitsu.com/events/2026-adcc-world-championship) | 109 combates | Resultados |
| Digitsu, [Mundial No-Gi 2025](https://digitsu.com/events/2025-ibjjf-world-no-gi-championship) | 257 combates, 125 con detalle | Resultados, tipos de sumisión |

Los valores por técnica de The Grappling Conjecture se transcribieron de sus gráficos.

### Artículos académicos (`confirmado`, se leyó sólo el resumen)

- Lamas et al. 2023, [No-gi Brazilian jiu-jitsu: A Markovian analysis](https://consensus.app/papers/details/w:c296daa3-cea6-4cd0-9179-fd95bf1b3223/): ADCC 2019, 93 combates. La probabilidad de pasar de la toma de espalda a la sumisión fue 0.45.

### UFC

- FightAlpha, [Most Common UFC Submissions](https://fightalpha.com/articles/most-common-ufc-submissions): conteo independiente, no oficial. 8,745 peleas y 1,695 sumisiones hasta el 20 de junio de 2026. Desde 2011 terminan en sumisión el 17.8% de las peleas; antes, el 27%.
- Ma et al. 2026, [Takedown density in 8,461 UFC bouts](https://consensus.app/papers/details/w:20c0158e-c242-4c1d-a5c2-468b3f58aec9/). Se leyó el resumen. La mediana de acierto en derribos fue 50% en ganadores y 20% en perdedores. Es una asociación, no prueba causa.
- Según PubMed, Fares et al. 2025, [DOI 10.23736/S0022-4707.25.16585-7](https://doi.org/10.23736/S0022-4707.25.16585-7), 3,123 peleas de pago por evento: 19.8% terminaron en sumisión y el rear naked choke fue el 32.7% de ellas. FightAlpha da 38.9% porque cubre más eventos y agrupa distinto.

**No se usaron tasas de UFC por tipo de derribo.** Los blogs consultados se contradicen (el single leg aparece con 35 a 42%, 45% y 65%) y no muestran cómo contaron.

### Sistemas No-Gi modernos (`secundario`)

No se vieron los cursos de pago. Se leyeron índices públicos de capítulos, dos entrevistas transcritas por un tercero y un artículo. Los textos de la app son un resumen propio.

- John Danaher: [The Fastest Way, Standing Position](https://letsbjj.com/en/instructionals/the-fastest-way-to-becoming-effective-in-standing-position-by-john-danaher/), [Standing2Ground](https://letsbjj.com/en/instructionals/standing2ground-takedowns-standing-skills-for-jiu-jitsu-by-john-danaher/), [Positional Dominance](https://letsbjj.com/en/instructionals/standing2ground-positional-dominance-scrimmage-wrestling-by-john-danaher/), [índice de cursos](https://fractal-bjj.com/instructionals/john-danaher), [Thigh pry](https://www.bjjee.com/articles/cant-finish-a-single-leg-use-this-method-the-thigh-pry-by-john-danaher/).
- Craig Jones: [Just Stand Up](https://letsbjj.com/en/instructionals/just-stand-up-by-craig-jones/), sólo el índice.

### Costo físico y contexto No-Gi (se leyó el resumen)

- Andreato et al. 2013, [análisis fisiológico](https://consensus.app/papers/details/w:130c4b6d-d46e-43af-9a5a-6cd7f80ed971/): 35 atletas de blanco a marrón. Lactato de 4.4 a 10.1 mmol/L; fuerza de agarre de 45.9 a 40.1 kgf (derecha) y de 44.2 a 37.0 (izquierda).
- Spanias et al. 2022, [No-Gi de sólo sumisión](https://consensus.app/papers/details/w:3e38d682-0bfe-4593-9e1e-090c39cd3a53/): relación de pie a suelo de 1 a 2.
- Correa et al. 2026, [legalización del heel hook](https://consensus.app/papers/details/w:bc7e4de2-4301-49ba-b7ef-78d77223c6e6/): finalizaciones a las piernas de 6 a 19.
- Piekarski et al. 2026, [lesiones de rodilla](https://consensus.app/papers/details/w:283be422-2e3f-4c04-bd48-9386858440e2/): riesgo relativo 12, con intervalo de 1.5 a 96.1.
- Ohar et al. 2025, [lucha libre en París 2024](https://consensus.app/papers/details/w:175bef80-1c62-4549-a986-b4853c44e865/).

## Single alto con la cabeza en el cuello

- **Lectura usada:** single leg alto, de pie, cabeza por dentro y arriba contra el cuello o la mandíbula.
- **Qué respaldan las fuentes:** el single alto es la base del sistema de pie de Danaher; pide control previo, espalda recta, cabeza arriba empujando y no cargar el peso del rival. Si falla, propone pasar a la cintura o al underhook.
- **Qué es criterio propio:** el punto exacto de contacto en el cuello, la redacción de los pasos, la escala de desgaste y el plan de entrenamiento.
- **Qué no existe:** una tasa de éxito separada para esta variante, o una medición del gasto de cada derribo. El 14.9% de ADCC mezcla todas las variantes del single leg.

## Reglas ADCC, cinturón blanco y straight ankle lock

La app se usa para entrenar con reglas ADCC, así que ADCC es la referencia de toda la app. La app es sólo No-Gi.

- **Tabla oficial de técnicas (`confirmado`):** ADCC, *Legal/Illegal Techniques*, revisión 12.26, enlazada desde [adcc-official.com/pages/adcc-rules](https://adcc-official.com/pages/adcc-rules). Leída el 21 de diciembre de 2026. Para adultos (15+) en principiante e intermedio marca como legales el straight ankle lock, los twisting leglocks (toe hold, Aoki, Estima), el heel hook y el kneebar. Para masters (30+) en principiante e intermedio el heel hook está prohibido. El scissor takedown está prohibido a adultos en principiante e intermedio y a todos los masters; los slams, en todos los Open; el jumping guard, a los masters.
- **Menores:** el straight ankle lock sólo es legal de 15 a 17 años en avanzado, y no se puede terminar la variante cruzada. Heel hook y kneebar están prohibidos a todos los menores.
- **Puntos (`confirmado`):** +4 derribo o sweep a posición sin guardia, +3 pase de guardia y control de espalda, +2 derribo o sweep a posición con guardia, montada y rodilla en el abdomen, −1 jalar guardia en el periodo con puntos o en finales, o penalización. Mismo documento.
- **Tiempos (`confirmado`):** reglamento oficial 2026 en español, sección de los Opens: adultos 6 minutos, los primeros 3 sin puntos y los últimos 3 con puntos, prórroga de 3; masters 5 minutos, mitad y mitad.
- **Por qué el filtro de cinturón blanco oculta heel hook, kneebar y toe hold:** no es por reglamento. Es una decisión de enfoque de la app (la llave recta como base y pocos heel hooks) y el heel hook es la llave con más riesgo de rodilla (Piekarski et al. 2026).
- **IBJJF (`confirmado`, referencia secundaria):** desde el 1 de enero de 2027 prohíbe el straight foot lock a cinturones blancos adultos y máster. Fuente oficial: [ibjjf.com/rule-changes-2027](https://ibjjf.com/rule-changes-2027). No aplica bajo reglas ADCC.
- **Mecánica (`secundario`):** artículos de Stephan Kesting (Grapplearts), Jon Giles (BJJ Fanatics), Gold BJJ y Evolve MMA. Coinciden en agarre alto, antebrazo sobre el tendón de Aquiles, quedarse sobre el codo y terminar con la cadera.
- **Sin datos de cinturón blanco:** no encontré ninguna estadística de torneos de cinturón blanco. Las cifras de la app son de competidores de élite: straight ankle lock 3 de 50 intentos en ADCC y 2 de 59 finales de cinturón negro No-Gi de la IBJJF.
- **La lectura táctica de las reglas** ("Cómo lo leo para tu juego") es criterio propio, no una fuente.

## Animaciones 3D

- **Fuente:** [GrappleMap](https://github.com/Eelis/GrappleMap), de Eelis. Su README declara código y datos de dominio público. Trae 601 posiciones y 1485 transiciones, cada una con dos personas de 23 articulaciones en 3D.
- **Cómo se asignó:** para cada acción del árbol busqué una cadena de hasta tres transiciones entre las posiciones equivalentes, y luego revisé las 76 candidatas una por una en hojas de contacto. Corregí o descarté las que mostraban otra técnica y fijé a mano cuál de las dos personas es "tú".
- **Resultado:** 74 de 111 acciones tienen movimiento real. Las otras 37 muestran la posición de partida y la de llegada, sin recorrido inventado.
- **Límites:** la transición de GrappleMap puede ser una variante distinta a la que describe el texto; la app lo dice bajo cada animación y nombra la transición usada. GrappleMap no trae la finalización del straight ankle lock, ni de ashi barai o kouchi gari. La interpolación entre cuadros clave es mía (Catmull-Rom).
- **No es captura de movimiento de un atleta concreto.** Son poses dibujadas a mano por el autor de GrappleMap.

## Videos de YouTube y Spanish Jiujitsu

- **Canal:** [Spanish Jiujitsu](https://www.youtube.com/@SpanishJiuJitsu), 5.39 K suscriptores al 21 de diciembre de 2026.
- **Qué se leyó:** títulos, descripciones y marcas de capítulo. No pude ver los videos ni leer sus subtítulos, así que la app no afirma nada sobre su contenido más allá de esos títulos.
- **Seminario enlazado:** "Secretos para ROMPER PIERNAS y DERRIBAR al mundo entero", con capítulos de snatch single (9:30), llave recta (17:00), llave boca abajo (24:45) y cross ashi (32:13).
- **Resto de videos:** 50 búsquedas en YouTube, una por técnica o posición. Elegí por título, canal y duración, priorizando No-Gi. No se descargó ningún video: la app sólo enlaza a YouTube y carga su miniatura.

### Conceptos y consejos por minuto

Siete videos tienen lista de conceptos y consejos con su minuto: el seminario de Spanish Jiujitsu (`ekbCh2-WJGM`, capítulos de snatch single, llave recta, boca abajo y cross ashi) y los de Masakazu Imanari con Bernardo Faria (`0jr31Y7Ttds`), Gordon Ryan (`x6mkAn6N5zk`), Brian Glick (`OODhY1jlH3Q`, `pYnp2_gJIoM`, `bXhGj3ssCTk`) y Marcelo Garcia (`y0C8vIeCrc0`).

- Método: se leyeron los subtítulos automáticos desde la página pública de cada video el 21 de diciembre de 2026 y se resumió cada idea con palabras propias, en español, con el segundo donde empieza.
- No es una transcripción ni una traducción completa. No se descargó ningún video.
- Límite: los subtítulos automáticos se equivocan con nombres y términos técnicos. El de Imanari es muy impreciso; sus pasos están descritos con cautela y hay que confirmarlos en la imagen.
- En el seminario, lo que el instructor dice sobre lo prohibido en cross ashi y sobre seguir el giro hasta boca abajo se refiere a IBJJF. Tu academia usa ADCC: confirma siempre la regla del torneo.
- Los demás videos siguen elegidos por título y canal, sin lista de consejos.

## Fotos

Todas vienen de Wikimedia Commons, donde revisé unas 500. Elegí sólo fotos de adultos, con licencia libre, que mostraran de verdad la posición. Se redujeron a 720 px de ancho; no se retocó nada más.

Sin foto adecuada: high single leg con la cabeza en el cuello, ashi garami, single leg X (se usa una de X-guard y el pie de foto lo dice), collar tie, underhook, 2-on-1, whizzer, half guard y toe hold. En esos casos queda sólo la animación.

| Foto | Autor | Licencia | Origen |
|---|---|---|---|
| ankle_lock | autor no indicado | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Leglock_straight_ankle_lock.jpg) |
| heel_hook | Cpl. Joel A. Chaverri | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:040901-M-2789C-004heel_hook.jpg) |
| kneebar | MartialArtsNomad.com | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Kneebar_1-Neil_Melanson_Seminar_March_2012.jpg) |
| x_guard | Matthew Walsh | CC BY-SA 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:XGuard.jpg) |
| rnc | MartialArtsNomad.com | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Submission_Grappling_-_rear_naked_choke.jpg) |
| back_mount | MartialArtsNomad.com | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Back_mount_-_Submission_grappling_at_2010_Western_Canadian_Martial_Arts_Championships.jpg) |
| turtle | Lance Cpl. Lisa M. Tourtelot | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-110124-M-2306T-160.jpg) |
| guillotine | Cpl. Nicole A. LaVine | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-04165.jpg) |
| arm_triangle | MartialArtsNomad.com | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Neil_Melanson_Training_Day-Arm_triangle_choke.jpg) |
| triangle | Zoran.jerkovic | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Triangle_choke.jpeg) |
| armbar | Lance Corporal C. Warren Peace | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Submission_wrestling.jpg) |
| kimura | MartialArtsNomad.com | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Neil_Melanson_Kimura_armlock_02.jpg) |
| mount | Cpl. Nicole A. LaVine | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-04218.jpg) |
| side_control | Lance Cpl. Andrew D. Thorburn | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-110122-M-9595T-457.jpg) |
| closed_guard | Lance Cpl. Andrew D. Thorburn | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-110122-M-9595T-148.jpg) |
| open_guard | Lance Cpl. Andrew D. Thorburn | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC-110122-M-9595T-512.jpg) |
| guard_pass | The U.S. Army | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Flickr_-_The_U.S._Army_-_Wolfhounds_go_head_to_head.jpg) |
| single_leg | Jamie Cameron | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:FreestyleWrestling3.jpg) |
| neutral | Randy Stuperd | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:010622-sanford-cooper.jpg) |
| front_headlock | Chris Hunkeler | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Front_headlock_with_underhook_in_wrestling.jpg) |
| sprawl | Cpl. Thomas A. Bricker | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:USMC_grappling_sprawl.jpg) |
| rear_bodylock | Cpl. Sarah M. Maynard | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Clinching_getting_the_back.jpg) |
| shot | Spc. Erika Montano | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:2010_U.S._Army_Reserve_Best_Warrior_Competition_DVIDS305246.jpg) |

## Diferencias entre fuentes

| Caso | Qué pasa | Qué se usó |
|---|---|---|
| ADCC 2024, tasas globales | El texto dice 22% en derribos y 19% en sumisiones. Sus gráficos suman 117/645 (18.1%) y 53/330 (16.1%). | Los conteos de los gráficos |
| ADCC 2024, total de combates | The Grappling Conjecture cuenta 124, BJJ Heroes 125 y Digitsu 113. | 124, porque trae el detalle por técnica |
| ADCC 2026 | Digitsu cuenta 109 combates y 52 sumisiones. BJJ Heroes, 103 sin absoluto y 50. | Digitsu |
| No-Gi 2025, tipos de sumisión | La misma página da dos conteos y uno es exactamente el doble del otro (13/10/7 y 26/20/14). | El menor, coherente con 55 sumisiones |

Comprobación: las sumisiones por técnica de los gráficos suman 42 en 2022 y 53 en 2024, igual que los totales de combates terminados por sumisión.

## Límites al comparar ADCC con IBJJF

- **Reglamentos distintos.** Puntos, tiempos y jalada de guardia no se valoran igual. Una diferencia no indica que una técnica sea mejor en sí misma.
- **Muestras distintas.** ADCC cubre el torneo completo; las tasas IBJJF, sólo finales.
- **Nivel de élite.** Las cifras son de cinturón negro o equivalente y no se trasladan sin más a principiantes.
- **Contexto.** El mat return (59.5%) parte de tener ya la espalda. No se compara con un tiro desde lejos.

## Qué falta

2. Tasas por ruta: cuántas veces un collar tie lleva a un single logrado.
3. Conteo No-Gi del torneo completo, no sólo de finales.
