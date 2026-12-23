// Quita de edges.json las tasas y evidencias que ya están en stats_summary.json. Se puede correr las veces que haga falta.
// Antes de escribir comprueba que, al heredar, cada acción queda idéntica a como estaba. Si un valor propio no coincide
// con el de su técnica no lo borra: se detiene y pide decidir (corregirlo o marcarlo con "override_evidencia": true).
import { readFileSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { CAMPOS_EVIDENCIA, heredar } from '../src/evidencia.ts'

const ruta = new URL('../data/edges.json', import.meta.url)
const aristas = JSON.parse(readFileSync(ruta, 'utf8'))
const { tecnicas } = JSON.parse(readFileSync(new URL('../data/stats_summary.json', import.meta.url), 'utf8'))
const distintas = []
let quitados = 0
const limpias = aristas.map((a) => {
  if (a.override_evidencia) return a
  const limpia = Object.fromEntries(Object.entries(a).filter(([c]) => !CAMPOS_EVIDENCIA.includes(c)))
  const completa = heredar(limpia, tecnicas)
  for (const c of CAMPOS_EVIDENCIA) if (c in a) { quitados++; if (!isDeepStrictEqual(a[c], completa[c])) distintas.push(`${a.id}: ${c}`) }
  return limpia
})
if (distintas.length) { console.error('No se cambió nada. Estos valores no coinciden con su técnica:\n- ' + distintas.join('\n- ')); process.exit(1) }
if (quitados) writeFileSync(ruta, JSON.stringify(limpias, null, 1))
console.log(quitados ? `Listo: ${quitados} campos repetidos fuera de edges.json, sin cambiar ningún valor de la app.` : 'edges.json ya está limpio.')
