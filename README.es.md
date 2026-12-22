<div align="center">

# No-Gi Decision Tree

**Un grafo de decisiones interactivo para grappling No-Gi, con movimiento 3D, estudio en video y estadísticas de competencia ADCC.**

[**Abrir la app**](https://kurcitoprogramador.github.io/bjj/) &nbsp;·&nbsp; [Métodos estadísticos](docs/statistical-methods.md) &nbsp;·&nbsp; [Glosario](docs/glossary.md) &nbsp;·&nbsp; [English](README.md)

<a href="https://kurcitoprogramador.github.io/bjj/"><img src="docs/img/derribos.png" alt="Capítulo de derribos: la ruta al bodylock encendida en el árbol, junto a su animación 3D" width="100%"></a>

</div>

## Qué es

El grappling es una secuencia de decisiones con alguien que se resiste. Este proyecto lo representa como un **directed graph** (grafo dirigido: puntos unidos por flechas): cada punto es una posición, cada flecha es una acción, y las reacciones del rival también son flechas. Eliges una posición y ves qué ataques hay, qué respuestas son probables y a dónde lleva cada una.

Está hecho para cinturón blanco, toma las reglas ADCC como referencia y funciona en el navegador.

| Posiciones | Acciones | Videos con notas | Fuentes |
|:---:|:---:|:---:|:---:|
| 29 | 124 | 73 | 61 |

## Qué técnicas cubre

Cada técnica lleva su nombre en inglés y, cuando existe uno establecido, en japonés. La lista completa está en el [glosario](docs/glossary.md).

| Fase | Ejemplos |
|---|---|
| **Standing**, de pie (*tachi-waza*, 立技) | Single leg (*kuchiki taoshi*), double leg (*morote gari*), inner thigh throw (*uchi mata*) |
| **Foot sweeps**, barridas (*ashi-waza*, 足技) | Foot sweep (*de ashi barai*), small inner reap (*kouchi gari*), small outer reap (*kosoto gari*) |
| **Ground**, suelo (*ne-waza*, 寝技) | Side control (*yoko shiho gatame*), mount (*tate shiho gatame*), turtle (*kame*) |
| **Chokes**, estrangulaciones (*shime-waza*, 絞技) | Rear naked choke (*hadaka jime*), guillotine (*mae hadaka jime*), triangle (*sankaku jime*) |
| **Joint locks**, llaves (*kansetsu-waza*, 関節技) | Armbar (*juji gatame*), kimura (*gyaku ude garami*), straight ankle lock (*akiresu ken gatame*) |

## Qué puedes hacer

- **Decision graph:** seguir una ruta desde de pie hasta la sumisión y verla como una sola animación 3D.
- **Adaptive test** (test que se adapta a ti): usa *spaced repetition*, es decir, repasos cada vez más separados, y repite los pares que más confundes.
- **Competition statistics:** ver la tasa de éxito de cada técnica con su fuente y su *sample size* (cuántos intentos se contaron).

<img src="docs/img/arbol.png" alt="Árbol centrado en ashi garami, con el visor 3D y la explicación" width="100%">

## El modelo estadístico

Un porcentaje engaña cuando la técnica se intentó pocas veces. Para corregirlo se usa un **beta-binomial model** con *empirical Bayes*: combina los datos de cada técnica con el promedio de su grupo.

<img src="docs/img/modelo-bayes.svg" alt="Tasas de derribo: valor observado, media del modelo e intervalo de credibilidad del 95%" width="100%">

| Takedown | Intentos | Raw rate | Modelled rate | 95% credible interval |
|---|---:|---:|---:|---:|
| Mat return | 42 | 59.5% | **52.3%** | 38.8% to 65.5% |
| Bodylock | 49 | 42.9% | **39.4%** | 27.4% to 52.0% |
| Duck under | 7 | 42.9% | **30.9%** | 12.2% to 53.7% |
| Double leg | 183 | 24.0% | **24.0%** | 18.2% to 30.2% |
| Uchi mata | 54 | 22.2% | **22.3%** | 13.1% to 33.2% |
| Single leg | 382 | 14.9% | **15.1%** | 11.8% to 18.8% |
| De ashi barai (foot sweep) | 81 | 7.4% | **9.2%** | 4.2% to 15.8% |

| Término | Qué significa |
|---|---|
| *Raw rate* | Lo observado: logrados entre intentos |
| *Modelled rate* | La estimación del modelo después de corregir por muestra pequeña |
| *Partial pooling* o *shrinkage* | Acercar al promedio del grupo las técnicas con pocos intentos |
| *95% credible interval* | Rango donde está la tasa real con 95% de probabilidad, si el modelo es correcto |
| *Prior* y *posterior* | Lo que se supone antes de ver los datos de una técnica, y lo que queda después |

- **El bodylock se completa más que el single leg** con probabilidad mayor a 0.999, aunque el single leg se intenta casi ocho veces más.
- **El duck under parece tan bueno como el bodylock**, pero sólo tiene 7 intentos. El modelo lo baja a 30.9% y deja un rango amplio.

Las cifras son de competidores de élite y no predicen los resultados de un principiante. Supuestos, límites y código: [métodos estadísticos](docs/statistical-methods.md).

## Ejecutarla en tu computadora

Requiere una versión reciente de [Node.js](https://nodejs.org) (probado con la 24).

```bash
git clone https://github.com/kurcitoprogramador/bjj.git
cd bjj
npm install
npm run dev
```

La estructura y el formato de los datos están en la [guía técnica](docs/guia-tecnica.md).

## Seguridad

Es una ayuda para estudiar y no reemplaza a un profesor. Practica con supervisión, aplica las llaves despacio y suelta en cuanto tu compañero avise.

## Licencia

El código y los textos propios usan la [licencia MIT](LICENSE). Las fotos, animaciones y videos de terceros mantienen sus propias condiciones, detalladas en [CREDITOS.md](CREDITOS.md).
