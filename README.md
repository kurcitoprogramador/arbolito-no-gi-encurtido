<div align="center">

# Árbol táctico No-Gi

**¿Y ahora qué hago? Un mapa para responder eso en pleno sparring, con 3D, videos y números de ADCC.**

[**Abrir la app**](https://kurcitoprogramador.github.io/bjj/) &nbsp;·&nbsp; [El modelo, explicado](docs/metodos-estadisticos.md) &nbsp;·&nbsp; [Glosario](docs/glossary.md) &nbsp;·&nbsp; [English](README.en.md)

<a href="https://kurcitoprogramador.github.io/bjj/"><img src="docs/img/derribos.png" alt="Capítulo de derribos: la ruta al bodylock encendida en el árbol, junto a su animación 3D" width="100%"></a>

</div>

## De qué va esto

Seguro te ha pasado: aprendes una técnica en clase, la intentas en el sparring, el otro reacciona distinto y te quedas en blanco. Esta app es para ese momento.

Es un árbol. Eliges dónde estás, ves qué puedes hacer, cómo te suele responder el rival y a dónde llegas. En inglés técnico eso se llama *decision graph*: cada posición es un punto y cada acción es una flecha que te lleva a otro.

Está pensada para cinturón blanco, sigue las reglas ADCC y se abre en el navegador. No instalas nada.

| Posiciones | Acciones | Videos con apuntes | Fuentes |
|:---:|:---:|:---:|:---:|
| 29 | 124 | 73 | 61 |

## Lo que puedes hacer

### Seguir una jugada de principio a fin

Elige una sumisión y mira el camino completo, desde que están de pie, en una sola animación 3D. Puedes girar la cámara, acercarte y ponerla en cámara lenta para ver bien los agarres.

<img src="docs/img/arbol.png" alt="Árbol centrado en ashi garami, con el visor 3D y la explicación" width="100%">

### Ponerte a prueba

El test te muestra un movimiento y te pregunta cómo se llama o qué harías ahí. Lo que ya sabes te lo pregunta cada vez menos; lo que fallas vuelve pronto. Eso es *spaced repetition*, repaso espaciado. También se fija en qué técnicas confundes entre sí y te las vuelve a poner juntas.

<img src="docs/img/test.png" alt="Pregunta del test con una animación 3D y cuatro alternativas" width="100%">

### Ver qué funciona de verdad

Cuántas veces se intentó cada técnica en ADCC y cuántas salió, siempre con su fuente. También están IBJJF No-Gi y UFC para comparar.

<img src="docs/img/estadisticas.png" alt="Gráficos de derribos con mejor tasa de éxito y más intentados en ADCC" width="100%">

### Estudiar con video

Cada video trae apuntes en español por minuto. Tocas uno y salta justo a esa parte.

## Cómo se llama cada cosa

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

## Los números, sin que te engañen

Mira esto: en ADCC, el duck under salió el 42.9% de las veces. Igualito que el bodylock. ¿Son igual de buenos? No tan rápido: el duck under se intentó 7 veces y el bodylock, 49. Con 7 intentos, un poco de suerte te cambia todo.

Para no caer en eso hay un modelo bayesiano, un *beta-binomial model*. La idea es simple: si una técnica tiene pocos intentos, no le crees del todo a su porcentaje y lo acercas al promedio de los demás derribos. Si tiene muchos, casi no lo tocas.

<img src="docs/img/modelo-bayes.svg" alt="Tasas de derribo: valor observado, media del modelo e intervalo de credibilidad del 95%" width="100%">

| Derribo | Intentos | Lo que se vio (*raw rate*) | Lo que estima el modelo (*posterior mean*) | Rango probable (*95% credible interval*) |
|---|---:|---:|---:|---:|
| Mat return | 42 | 59.5% | **52.3%** | 38.8% to 65.5% |
| Bodylock | 49 | 42.9% | **39.4%** | 27.4% to 52.0% |
| Duck under | 7 | 42.9% | **30.9%** | 12.2% to 53.7% |
| Double leg | 183 | 24.0% | **24.0%** | 18.2% to 30.2% |
| Uchi mata | 54 | 22.2% | **22.3%** | 13.1% to 33.2% |
| Single leg | 382 | 14.9% | **15.1%** | 11.8% to 18.8% |
| De ashi barai (foot sweep) | 81 | 7.4% | **9.2%** | 4.2% to 15.8% |

Lo que se saca de ahí:

- **El bodylock termina más que el single leg**, y el modelo está casi seguro: más de 99.9% de probabilidad. Lo curioso es que el single leg se intenta casi ocho veces más.
- **El duck under promete, pero falta verlo más.** El modelo lo baja a 30.9% y deja un rango enorme.

Ojo: son números de gente de élite. No te dicen cuánto te va a salir a ti el martes en la academia. Si quieres ver cómo funciona por dentro, está [explicado aquí](docs/metodos-estadisticos.md).

## Si quieres correrla en tu compu

Necesitas una versión reciente de [Node.js](https://nodejs.org) (la probé con la 24).

```bash
git clone https://github.com/kurcitoprogramador/bjj.git
cd bjj
npm install
npm run dev
```

¿Quieres meterle mano? La [guía técnica](docs/guia-tecnica.md) cuenta cómo está armada y cómo agregar posiciones, videos o fotos. Usa React, TypeScript, three.js, React Flow, Recharts, Tailwind CSS y Vite.

## Antes de probar esto con alguien

La app ayuda a estudiar, pero no reemplaza a tu profesor. Entrena con supervisión, mete las llaves despacio y suelta apenas tu compañero dé tap. Las de pierna, con más cuidado todavía: a veces no duele hasta que ya es tarde.

## Licencia

El código y los textos propios van con [licencia MIT](LICENSE): úsalos, cámbialos y compártelos, sólo conserva el aviso de autoría.

Lo que es de otros sigue siendo de otros. Las fotos son de Wikimedia Commons, las animaciones salen de [GrappleMap](https://github.com/Eelis/GrappleMap) y los videos son de sus canales. Los detalles están en [CREDITOS.md](CREDITOS.md).

Proyecto independiente, sin relación con ADCC, IBJJF, UFC ni los canales enlazados.
