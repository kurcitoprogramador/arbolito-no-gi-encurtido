/**
 * Genera las animaciones que GrappleMap no trae y las guarda en data/anim.json.
 *   npm run animaciones             calcula, valida y escribe
 *   npm run animaciones -- --ver    sólo calcula y muestra las medidas
 * Es determinista: con los mismos datos sale siempre lo mismo. Si una animación no cumple los límites, no se publica nada.
 */
import { renameSync, writeFileSync } from 'node:fs'
import { americana } from './procedural/americana.ts'
import { anaconda } from './procedural/anaconda.ts'
import { bellyDown } from './procedural/belly-down.ts'
import { escribirCuadro, evaluar, faltas, leerAnim, leerCuadro, medir, type Clip } from './procedural/cuerpo.ts'

const anim = leerAnim(), medidas = medir(anim)
const METODO = 'Animación procedural validada sobre pose GrappleMap'
const RECETAS = [
  { id: 'bota__fin_pierna', hacer: bellyDown, src: anim.aristas.enredo_piernas__fin_pierna_3.src, detalle: 'el giro boca abajo y el arqueo se calcularon desde el final del straight ankle lock. No es una captura.' },
  { id: 'front_headlock__fin_cuello_3', hacer: anaconda, src: anim.aristas.front_headlock__fin_cuello_2.src.slice(0, 1), detalle: 'animación sintetizada desde el sprawl con el que empieza el D\'arce; la entrada del brazo, el gator roll y las piernas se calcularon. No es una captura.' },
  { id: 'control_lateral__fin_brazo_2', hacer: americana, src: anim.nodos.control_lateral.src, detalle: 'el figure-four y la palanca se calcularon desde side control. No es una captura.' },
]
console.log(`Referencia: ${medidas.poses} poses reales de GrappleMap; choque p95 ${(medidas.choque95 * 100).toFixed(1)} cm`)
let malas = 0
for (const r of RECETAS) {
  const poses = r.hacer(anim, medidas), clip: Clip = { f: poses.map(escribirCuadro), yo: 0, src: r.src, nota: `${METODO}: ${r.detalle}` }
  // Se mide lo que queda guardado, con su redondeo a milímetros
  const i = evaluar(clip.f.map((f) => leerCuadro(f, 0)), poses[0], medidas), mal = faltas(i)
  console.log(`${mal.length ? 'NO PASA' : 'OK'}  ${r.id}: ${clip.f.length} cuadros | hueso ${(i.hueso * 100).toFixed(1)}% | entre cuadros ${(i.huesoEntre * 100).toFixed(1)}% | piso ${(i.piso * 100).toFixed(1)} cm | choque ${(i.choque * 100).toFixed(1)} cm | pecho ${(i.pechoMin * 100).toFixed(0)}% | giro ${i.giroMax.toFixed(0)}°${mal.length ? '\n   ' + mal.join('; ') : ''}`)
  malas += mal.length ? 1 : 0
  anim.aristas[r.id] = clip
}
if (malas) { console.error('No se escribió nada.'); process.exit(1) }
if (!process.argv.includes('--ver')) {
  const ruta = new URL('../data/anim.json', import.meta.url), tmp = new URL('../data/anim.json.tmp', import.meta.url)
  writeFileSync(tmp, JSON.stringify(anim)); renameSync(tmp, ruta)
  console.log('data/anim.json actualizado')
}
