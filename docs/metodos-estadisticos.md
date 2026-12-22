# El modelo, explicado

Cómo se pasa de contar intentos a decir "esto funciona", y hasta dónde se le puede creer. La versión formal, en inglés, está en [statistical-methods.md](statistical-methods.md).

## De dónde salen los datos

De los mundiales ADCC 2022 y 2024: 111 y 124 combates. Los contó The Grappling Conjecture, un blog independiente, porque ni ADCC ni IBJJF publican tasas por técnica. Todas las fuentes están en [fuentes_estadisticas.md](fuentes_estadisticas.md).

## 1. Lo básico: tasa y margen

La *raw rate* es dividir: las que salieron entre las que se intentaron. El problema es que 3 de 7 y 21 de 49 dan lo mismo, 42.9%, y no valen lo mismo.

Por eso la app muestra también el *Wilson interval*, un rango del 95%. Con pocos intentos el rango es muy ancho, que es una forma de decir "no lo sé bien". Si hay menos de 20 intentos, la app avisa.

## 2. El modelo bayesiano

Piénsalo así. Llega alguien nuevo a la academia y te gana su primera pelea. ¿Es un crack? Quizá, pero no lo dirías todavía. Primero supones que es más o menos como los demás, y cambias de opinión conforme lo ves pelear. El modelo hace eso con cada técnica:

1. Mira todos los derribos juntos y saca el promedio del grupo: 22.8%. Eso es el *prior*, lo que supone antes de mirar una técnica en particular.
2. Mira los intentos de esa técnica.
3. Mezcla las dos cosas. El resultado es el *posterior*.

Acercar al promedio lo que tiene pocos datos se llama *shrinkage* o *partial pooling*. Se ve claro con dos ejemplos:

| Derribo | Intentos | Antes | Después | Qué pasó |
|---|---:|---:|---:|---|
| Duck under | 7 | 42.9% | 30.9% | Pocos intentos: el modelo lo baja bastante |
| Single leg | 382 | 14.9% | 15.1% | Muchísimos intentos: casi no lo toca |

En fórmula, para una técnica con `k` aciertos en `n` intentos:

```
estimación = (k + mu * kappa) / (n + kappa)
```

`mu` es el promedio del grupo y `kappa` dice cuánto pesa ese promedio. En derribos `kappa` sale 10.4, como si cada técnica empezara con unos diez intentos prestados. Los dos números los calcula el modelo con los datos (*empirical Bayes*), por separado para derribos y sumisiones.

Con eso también se comparan técnicas de frente: que el bodylock termine más que el single leg tiene más de 99.9% de probabilidad. Las tablas completas están en [modelo-bayes.md](modelo-bayes.md) y las puedes rehacer tú:

```bash
python scripts/modelo_bayes.py
```

En sumisiones el promedio del grupo sale 17.3% y `kappa` 20.5.

En la app lo ves en dos sitios. El capítulo de derribos enseña la tasa ajustada de cada derribo. La pestaña Estadísticas trae dos tablas, una de derribos y otra de sumisiones, con la tasa, su rango y la tasa ajustada. Ahí mismo están los "duelos", que dicen qué tan seguro es que una técnica rinda más que otra: por ejemplo, que el rear naked choke (*hadaka jime*) termine más que la guillotine sale con más de 99%, y que el kouchi gari supere al de ashi barai se queda en 73%, o sea, no se puede decir.

## 3. El árbol

Cuando pides el camino hasta una sumisión, la app busca el que tiene menos pasos y, si hay empate, prefiere lo básico (*breadth-first search*). No te dice qué tan probable es pasar de una posición a otra, porque nadie ha publicado esos conteos para estas posiciones.

## 4. El test

Usa cajas de *Leitner*. Si aciertas rápido, la pregunta vuelve en 1, 3, 7, 16 y 35 días. Si fallas, baja dos cajas y te la repite en la misma sesión. Además apunta con qué la confundiste. Son reglas fijas, no inteligencia artificial.

## Hasta dónde creerle

- **Es gente de élite.** No existen datos públicos de cinturones blancos, así que no predice cómo te va a ir a ti.
- **Los intentos no son independientes.** Un mismo atleta suma varios, y el modelo no distingue quién ataca, contra quién ni en qué peso. La duda real es mayor que la que marcan los rangos.
- **No todo se compara con todo.** El mat return empieza cuando ya tienes la espalda; un tiro a las piernas empieza de lejos.
- **Los rangos salen un poco angostos**, porque el modelo da por seguros `mu` y `kappa`.
- **Alguien decidió qué era un intento.** Otra persona podría contar un poco distinto.
