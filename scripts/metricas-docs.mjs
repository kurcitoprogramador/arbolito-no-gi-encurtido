/**
 * Cifras de la documentación contra los datos reales.
 *   npm run docs:check    avisa si alguna cifra quedó vieja (código 1)
 *   npm run docs:sync     las corrige
 * En los .md cada cifra va entre marcas: <!-- m:acciones -->124<!-- /m -->
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { origenDe } from '../src/origen.ts'

const raiz = new URL('../', import.meta.url), leer = (f) => JSON.parse(readFileSync(new URL(`data/${f}`, raiz), 'utf8'))
export const DOCS = ['README.md', 'README.en.md']
const MARCA = /<!-- m:(\w+) -->([\s\S]*?)<!-- \/m -->/g

export function metricas() {
  const anim = leer('anim.json'), vid = leer('videos.json'), edges = leer('edges.json')
  const de = (o) => Object.values(anim.aristas).filter((c) => origenDe(c) === o).length
  return {
    nodos: leer('nodes.json').length, acciones: edges.length, delrival: edges.filter((a) => a.actor === 'rival').length,
    fuentes: leer('stats_summary.json').fuentes.length,
    animaciones: Object.keys(anim.aristas).length, poses: Object.keys(anim.nodos).length,
    reales: de('captura'), interpoladas: de('interpolado'), adaptadas: de('adaptado'), procedurales: de('procedural'),
    videos: new Set([...Object.values(vid.videos).flat(), ...vid.canal.videos].map((v) => v.id)).size, apuntes: Object.keys(vid.claves).length,
    fotos: Object.keys(leer('fotos.json').fotos).length,
  }
}
/** Diferencias entre lo escrito y lo real. Con «corregir», además reescribe los archivos. */
export function revisarDocs(corregir = false) {
  const m = metricas(), malas = []
  for (const f of DOCS) {
    const ruta = new URL(f, raiz), texto = readFileSync(ruta, 'utf8'), usadas = new Set()
    const nuevo = texto.replace(MARCA, (todo, k, v) => {
      usadas.add(k)
      if (!(k in m)) { malas.push(`${f}: no existe la métrica «${k}»`); return todo }
      if (v.trim() !== String(m[k])) malas.push(`${f}: ${k} dice ${v.trim()} y son ${m[k]}`)
      return `<!-- m:${k} -->${m[k]}<!-- /m -->`
    })
    for (const k of ['nodos', 'acciones', 'reales', 'interpoladas', 'procedurales', 'videos', 'fotos']) if (!usadas.has(k)) malas.push(`${f}: falta la métrica «${k}»`)
    if (corregir && nuevo !== texto) writeFileSync(ruta, nuevo)
  }
  return malas
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const corregir = process.argv.includes('--corregir')
  if (corregir) for (const x of revisarDocs(true)) console.log(`Corregido o pendiente: ${x}`)
  const malas = revisarDocs()
  console.log(Object.entries(metricas()).map(([k, v]) => `${k} ${v}`).join(' | '))
  if (malas.length) { console.error('La documentación no coincide con los datos:\n- ' + malas.join('\n- ') + '\nCorrige con: npm run docs:sync'); process.exit(1) }
  console.log(`${DOCS.join(' y ')} coinciden con los datos`)
}
