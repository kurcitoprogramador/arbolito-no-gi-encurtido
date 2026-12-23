import { clipArista, clipNodo, type Clip } from './anim'
import { origenDe, type Origen } from './origen'
import { aristaPorId, aristas, cumple, nodoPorId, type Arista, type Filtros } from './datos'

/** Camino completo: une los movimientos de varias acciones seguidas en una sola animación continua. */
type Sel = { clase: 'nodo' | 'arista'; id: string }
const INICIO = 'pie_neutral'
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const N = 46 // 2 personas x 23 articulaciones

/** Camino más corto entre dos posiciones, prefiriendo acciones básicas. */
function masCorto(desde: string, hasta: string, filtros: Filtros): Arista[] | null {
  if (desde === hasta) return []
  const previo = new Map<string, Arista>(), cola = [desde], visto = new Set([desde])
  while (cola.length) {
    const n = cola.shift()!
    for (const a of aristas.filter((x) => x.source === n && cumple(x, filtros)).sort((x, y) => x.dificultad - y.dificultad)) {
      if (visto.has(a.target)) continue
      visto.add(a.target); previo.set(a.target, a)
      if (a.target === hasta) { const r: Arista[] = []; for (let k = hasta; k !== desde;) { const e = previo.get(k)!; r.unshift(e); k = e.source } return r }
      cola.push(a.target)
    }
  }
  return null
}

/**
 * Acciones desde «De pie, neutral» hasta lo seleccionado, siguiendo lo que se fue tocando en el árbol.
 * Lo que no se recorrió (el principio, o un salto) se completa con el camino más corto; «completados» dice cuántos pasos.
 */
export function caminoHasta(ruta: Sel[], filtros: Filtros): { pasos: Arista[]; completados: number } {
  const fin = ruta[ruta.length - 1]
  const pasos: Arista[] = []
  let falta = fin.id
  if (fin.clase === 'arista') { const a = aristaPorId.get(fin.id)!; pasos.push(a); falta = a.source }
  const usados = new Set([falta, ...pasos.map((a) => a.target)])
  for (let i = ruta.length - 2; i >= 0 && falta !== INICIO; i--) {
    const s = ruta[i]
    let a: Arista | undefined
    if (s.clase === 'arista') { a = aristaPorId.get(s.id); if (a === pasos[0]) continue; if (!a || a.target !== falta) break }
    else { if (s.id === falta) continue; a = aristas.filter((x) => x.source === s.id && x.target === falta && cumple(x, filtros)).sort((x, y) => x.dificultad - y.dificultad)[0]; if (!a) break }
    if (usados.has(a.source)) break // no dar vueltas
    pasos.unshift(a); falta = a.source; usados.add(falta)
  }
  const inicio = masCorto(INICIO, falta, filtros) ?? []
  return { pasos: [...inicio, ...pasos], completados: inicio.length }
}

type Pose = Float32Array // 46 x 3, Kurt primero
function leer(s: string, yo: number): Pose {
  const v = new Float32Array(N * 3)
  for (let p = 0; p < 2; p++) for (let j = 0; j < 23; j++) for (let c = 0; c < 3; c++) {
    const i = (p * 23 + j) * 6 + c * 2, n = (ABC.indexOf(s[i]) * 62 + ABC.indexOf(s[i + 1])) / 1000
    v[((p === yo ? 0 : 1) * 23 + j) * 3 + c] = c === 1 ? n : n - 2
  }
  return v
}
/** Espejo: refleja en x e intercambia izquierda y derecha (las articulaciones 0 a 19 van en pares). */
function espejo(v: Pose): Pose {
  const o = new Float32Array(v.length)
  for (let p = 0; p < 2; p++) for (let j = 0; j < 23; j++) {
    const k = j < 20 ? j ^ 1 : j
    o[(p * 23 + j) * 3] = -v[(p * 23 + k) * 3]; o[(p * 23 + j) * 3 + 1] = v[(p * 23 + k) * 3 + 1]; o[(p * 23 + j) * 3 + 2] = v[(p * 23 + k) * 3 + 2]
  }
  return o
}
/** Giro sobre el eje vertical y traslado en el piso que mejor llevan «a» sobre «b» (mínimos cuadrados). */
function ajuste(a: Pose, b: Pose) {
  let ax = 0, az = 0, bx = 0, bz = 0
  for (let i = 0; i < N; i++) { ax += a[i * 3]; az += a[i * 3 + 2]; bx += b[i * 3]; bz += b[i * 3 + 2] }
  ax /= N; az /= N; bx /= N; bz /= N
  let sen = 0, cos = 0
  for (let i = 0; i < N; i++) { const x = a[i * 3] - ax, z = a[i * 3 + 2] - az, u = b[i * 3] - bx, w = b[i * 3 + 2] - bz; cos += x * u + z * w; sen += x * w - z * u }
  const ang = Math.atan2(sen, cos), c = Math.cos(ang), s = Math.sin(ang)
  const mover = (v: Pose) => { const o = new Float32Array(v.length); for (let i = 0; i < N; i++) { const x = v[i * 3] - ax, z = v[i * 3 + 2] - az; o[i * 3] = x * c - z * s + bx; o[i * 3 + 1] = v[i * 3 + 1]; o[i * 3 + 2] = x * s + z * c + bz } return o }
  const m = mover(a); let error = 0
  for (let i = 0; i < m.length; i++) error += (m[i] - b[i]) ** 2
  return { mover, error: Math.sqrt(error / N) }
}

const cuadrosDe = (a: Arista): Pose[] => {
  const c = clipArista(a.id)
  if (c) return c.f.map((s) => leer(s, c.yo))
  // Sin movimiento propio: la posición de partida y la de llegada
  return [clipNodo(a.source), clipNodo(a.target)].filter((x): x is Clip => !!x).map((x) => leer(x.f[0], x.yo))
}

/** Trozo de la línea de tiempo y de dónde sale: un clip (captura, interpolado, adaptado o calculado) o el fundido que une dos clips. */
export interface Tramo { desde: number; hasta: number; tipo: Origen | 'empalme' }
export interface Marca { t: number; nombre: string; id: string; rival: boolean }

export function encadenar(pasos: Arista[]): (Clip & { crudo: Float32Array[]; marcas: Marca[]; tramos: Tramo[] }) | null {
  const todo: Pose[] = [], marcas: Marca[] = [], tramos: Tramo[] = []
  for (const a of pasos) {
    let cuadros = cuadrosDe(a)
    if (!cuadros.length) continue
    const antes = todo.length - 1 // último cuadro del paso anterior
    let funde = false
    if (todo.length) {
      const fin = todo[todo.length - 1]
      const directo = ajuste(cuadros[0], fin), reflejado = ajuste(espejo(cuadros[0]), fin)
      if (reflejado.error < directo.error) cuadros = cuadros.map((q) => reflejado.mover(espejo(q)))
      else cuadros = cuadros.map(directo.mover)
      // Si el empalme es casi idéntico sobra un cuadro; si es distinto, se deja para que una pose funda en la otra
      if (Math.min(directo.error, reflejado.error) < 0.06) cuadros = cuadros.slice(1)
      else funde = true
    }
    marcas.push({ t: todo.length ? todo.length - 0.5 : 0, nombre: a.nombre, id: a.id, rival: a.actor === 'rival' })
    todo.push(...cuadros)
    if (funde) tramos.push({ desde: antes, hasta: antes + 1, tipo: 'empalme' })
    const desde = Math.max(0, funde ? antes + 1 : antes), c = clipArista(a.id)
    // Sin clip propio sólo se conocen la partida y la llegada: lo de en medio es interpolado
    if (todo.length - 1 > desde) tramos.push({ desde, hasta: todo.length - 1, tipo: c ? origenDe(c) : 'interpolado' })
  }
  if (todo.length < 2) return null
  // Centra todo el recorrido sobre el tatami
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const q of todo) for (let i = 0; i < N; i++) { x0 = Math.min(x0, q[i * 3]); x1 = Math.max(x1, q[i * 3]); z0 = Math.min(z0, q[i * 3 + 2]); z1 = Math.max(z1, q[i * 3 + 2]) }
  for (const q of todo) for (let i = 0; i < N; i++) { q[i * 3] -= (x0 + x1) / 2; q[i * 3 + 2] -= (z0 + z1) / 2 }
  return { f: [], yo: 0, src: ['GrappleMap, movimientos unidos uno tras otro'], crudo: todo, marcas, tramos, ancho: Math.max(x1 - x0, z1 - z0) }
}

export const nombreNodo = (id: string) => nodoPorId.get(id)?.nombre ?? id
