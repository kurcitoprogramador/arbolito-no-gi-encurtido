# Changelog técnico, 23 de diciembre de 2026

Seis mejoras, con datos, tipos y build revisados en cada paso.

## Resultado final

| Revisión | Resultado |
|---|---|
| `npm run datos` | 29 nodos, 124 acciones, 61 fuentes, 124 animaciones. 0 errores, 0 advertencias |
| `npm run build` | TypeScript y Vite sin errores. `BJJ-Arbol-Tactico.html` regenerado, 3.5 MB |
| `npm run videos:check` | 73 OK, 0 CAÍDO, 0 BLOQUEADO EMBED, 0 SIN RESPUESTA. 655 tiempos revisados, 0 con problemas |
| `npm run docs:check` | README en español e inglés coinciden con los datos |
| `python scripts/probar-notebook.py` | 17 celdas ejecutadas sin errores, salidas guardadas al día |
| Navegador | `file://` real y `Abrir BJJ.cmd` (puerto 4173): bitácora, nota, exportar, importar, test y Plan A, sin errores en consola |

## 1. Una sola fuente para las estadísticas

- **Archivos:** `src/evidencia.ts` y `scripts/migrar-evidencia.mjs` (nuevos), `src/datos.ts`, `scripts/validar-datos.mjs`, `data/edges.json`.
- Cada acción hereda tasa, `exitos`, `intentos`, `nivel`, `fuentes` y `alcance` de su `tecnica`. `"override_evidencia": true` es la única excepción.
- La migración quitó 496 campos repetidos; `edges.json` pasó de 112 a 60 KB. Las 124 acciones resueltas son idénticas a las originales, tanto en TypeScript como en Python.
- El validador rechaza cifras copiadas sin permiso.

## 2. Guardado en la PC y Mi Tatami

- **Archivos:** `src/bitacora.ts` y `src/Tatami.tsx` (nuevos), `scripts/servir.mjs`, `src/aprendizaje.ts`, `src/datos.ts`, `src/Modelo.tsx`, `src/Detalle.tsx`, `src/Test.tsx`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `.gitignore`.
- **API:** `GET` y `POST /api/estado`, sólo en `127.0.0.1`, con revisión de `Host` y `Origin`, forma del JSON y máximo de 2 MB. La escritura va a un temporal y luego se renombra. El archivo es `data/usuario_estado.json`, ignorado por git.
- **Fusión:** los intentos se unen por fecha y los deshechos se recuerdan; en notas, fichas y Plan A gana lo más reciente. Si otra pestaña escribió antes, el servidor responde 409 y el cliente vuelve a juntar.
- **Modelo:** prior Beta(4p, 4(1 − p)), con p igual a la tasa ajustada de ADCC y n₀ = 4. Sin dato, Beta(2, 2). Media posterior (4p + k) / (4 + n), con intervalo creíble del 95% y Wilson.

## 3. Belly-down, anaconda y americana

- **Archivos:** `scripts/generar-animaciones.ts`, `scripts/procedural/` y `src/origen.ts` (nuevos), `data/anim.json`, `scripts/validar-datos.mjs`, `src/Visual.tsx`, `src/Detalle.tsx`.
- **Método:** giros con cuaterniones sobre una pose de partida, metas de contacto y un solucionador de restricciones que mantiene el largo de los huesos, el piso, la separación entre cuerpos y el rango articular. Después alisa, reparte los cuadros según el movimiento y vuelve a medir lo ya codificado. Da siempre el mismo archivo.
- **Movimiento:**
  - *Belly-down:* giro de 100° sobre el eje del tobillo atrapado; la cadera del rival acompaña 62° y su tronco 48°.
  - *Anaconda:* parte de la pose de D'arce, el brazo entra por el cuello y sale por la axila, giro de 92° hacia el brazo atrapado y caminata de 58°.
  - *Americana:* parte de side control, figura de cuatro sobre el brazo lejano, la muñeca baja hacia la cadera mientras sube el codo.

| Clip | Cuadros | Cambio de hueso en el cuadro | Cambio entre cuadros | Bajo el piso | Cruce entre cuerpos |
|---|---:|---:|---:|---:|---:|
| Belly-down | 14 | 1.3% | 11.2% | 0.0 cm | 9.2 cm |
| Anaconda | 16 | 1.4% | 30.1% (mano) | 1.4 cm | 3.1 cm |
| Americana | 16 | 1.3% | 22.1% (mano) | 1.7 cm | 4.6 cm |

- **Cómo leerla:** los huesos no son perfectamente constantes, sobre todo los de la mano entre un cuadro clave y el siguiente. Como referencia, en los clips reales ese cambio tiene una mediana de 44%. El cruce se mide con volúmenes aproximados; en 778 poses reales, el percentil 95 es 7.9 cm, así que el belly-down queda algo por encima.
- **Límite:** son reconstrucciones coherentes, no capturas. No las revisó un instructor.
- **Origen de las 124 animaciones:** 103 reales, 15 interpoladas, 3 adaptadas a mano y 3 procedurales.

## 4. Revisor de videos

- **Archivos:** `scripts/check-videos.mjs` (nuevo), `package.json`, `data/videos.json`.
- Consulta oEmbed con seis videos a la vez, 12 s de espera y tres intentos. No forma parte del build.
- Se añadió la duración que faltaba en cuatro videos del canal.
- oEmbed no detecta bloqueos por país ni por edad.

## 5. Plan A y visor 3D

- **Archivos:** `src/plan.ts` (nuevo), `src/Grafo.tsx`, `src/Escena3D.tsx`, `src/camino.ts`, `src/anim.ts`, `src/Test.tsx`, `src/index.css`.
- Una reacción del rival está **sin respuesta** cuando deja en una posición donde el plan no tiene ninguna acción propia. El panel propone hasta tres.
- La línea de tiempo marca cada cambio de paso y distingue captura, interpolación, adaptación, cálculo y empalme.
- Atajos: `Espacio`, `←` `→` (cuadro), `Shift` + `←` `→` (paso), `S` y `R`.

## 6. Documentación y notebook

- **Archivos:** `scripts/metricas-docs.mjs` y `scripts/probar-notebook.py` (nuevos), `README.md`, `README.en.md`, `docs/guia-tecnica.md`, `docs/fuentes_estadisticas.md`, `notebooks/como-funciona.ipynb`, `package.json`.
- `README.md` queda en dos partes: manual y arquitectura. La guía técnica se integró ahí y su archivo ahora sólo enlaza.
- Las cifras se comparan con los datos en `npm run datos`; `npm run docs:sync` las corrige.
- El notebook leía las tasas desde `edges.json`, así que se habría roto. Ahora hereda igual que la app.
- La carpeta local estaba atrasada respecto al repo publicado. Se trajeron de ahí el README, la licencia, los créditos, los documentos, `index.html` y `scripts/modelo_bayes.py`.
- Las capturas de pantalla del README son anteriores a estos cambios y no muestran Mi Tatami ni el Plan A.
