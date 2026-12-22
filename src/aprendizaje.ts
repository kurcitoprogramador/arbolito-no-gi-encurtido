// Memoria del test: repetición espaciada por cajas (Leitner) y registro de confusiones.
// Se guarda en el navegador; si no hay almacenamiento disponible, vive sólo mientras la página esté abierta.

export interface Ficha { caja: number; vence: number; vistas: number; fallos: number; ultimo: number }
export interface Memoria { fichas: Record<string, Ficha>; confusiones: Record<string, number> }

const CLAVE = 'bjj-test-v1'
const DIA = 86_400_000
/** Días hasta el próximo repaso según la caja. La caja 0 vuelve en la misma sesión. */
export const INTERVALOS = [0, 1, 3, 7, 16, 35]
export const CAJA_DOMINADA = 3
/** Una respuesta correcta pero lenta no sube de caja: todavía no sale sola. */
export const LENTA_MS = 12_000

let memoria: Memoria | null = null
export let persistente = true

export function leer(): Memoria {
  if (memoria) return memoria
  try {
    const m = JSON.parse(localStorage.getItem(CLAVE) ?? 'null')
    memoria = m && typeof m === 'object' && m.fichas && m.confusiones ? (m as Memoria) : { fichas: {}, confusiones: {} }
  } catch { memoria = { fichas: {}, confusiones: {} }; persistente = false }
  return memoria
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(memoria)) } catch { persistente = false }
}
export function borrar() {
  memoria = { fichas: {}, confusiones: {} }
  guardar()
}

const claveConf = (clase: string, correcta: string, elegida: string) => `${clase}|${correcta}|${elegida}`

/**
 * Registra una respuesta.
 * - Fallo: la ficha baja dos cajas y vuelve en la misma sesión. Se anota con qué se confundió.
 * - Acierto rápido: sube una caja (una ficha nueva acertada a la primera salta a la caja 2).
 * - Acierto lento, o acierto después de fallar en esta sesión: queda para mañana, sin subir.
 */
export function registrar(id: string, clase: string, correcta: string, elegida: string, ms: number, falloEnSesion: boolean, ahora = Date.now()): Ficha {
  const m = leer()
  const f = m.fichas[id] ?? { caja: 0, vence: 0, vistas: 0, fallos: 0, ultimo: 0 }
  const nueva = f.vistas === 0
  const ok = correcta === elegida
  f.vistas++; f.ultimo = ahora
  if (!ok) {
    f.fallos++; f.caja = Math.max(0, f.caja - 2)
    const k = claveConf(clase, correcta, elegida)
    m.confusiones[k] = (m.confusiones[k] ?? 0) + 1
  } else if (falloEnSesion) f.caja = 1
  else if (ms > LENTA_MS) f.caja = Math.max(1, f.caja)
  else f.caja = Math.min(INTERVALOS.length - 1, nueva ? 2 : f.caja + 1)
  f.vence = ahora + INTERVALOS[f.caja] * DIA
  m.fichas[id] = f
  guardar()
  return f
}

/** Con qué se ha confundido esta respuesta, de más a menos veces. */
export function confundidaCon(clase: string, correcta: string): string[] {
  const pre = `${clase}|${correcta}|`
  return Object.entries(leer().confusiones).filter(([k]) => k.startsWith(pre)).sort((a, b) => b[1] - a[1]).map(([k]) => k.slice(pre.length))
}

export interface Par { clase: string; a: string; b: string; veces: number }
/** Pares confundidos, sumando los dos sentidos (A por B y B por A). */
export function pares(): Par[] {
  const suma = new Map<string, Par>()
  for (const [k, veces] of Object.entries(leer().confusiones)) {
    const [clase, x, y] = k.split('|')
    const [a, b] = [x, y].sort()
    const id = `${clase}|${a}|${b}`
    const p = suma.get(id) ?? { clase, a, b, veces: 0 }
    p.veces += veces
    suma.set(id, p)
  }
  return [...suma.values()].sort((p, q) => q.veces - p.veces)
}

export type Estado = 'nueva' | 'aprendiendo' | 'dominada'
export const estadoDe = (f?: Ficha): Estado => (!f || f.vistas === 0 ? 'nueva' : f.caja >= CAJA_DOMINADA ? 'dominada' : 'aprendiendo')

function mezclar<T>(lista: T[]): T[] {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/**
 * Arma una sesión: primero lo que toca repasar hoy (lo más débil delante), luego material nuevo,
 * y si falta, repaso adelantado de lo menos firme. Las fichas nuevas cuya respuesta ya aparece
 * en una confusión entran antes, para atacar el mismo punto débil desde otra pregunta.
 */
export function sesion<T extends { id: string; correcta: string }>(pool: T[], tam: number, ahora = Date.now()): T[] {
  const m = leer()
  const debiles = new Set(Object.keys(m.confusiones).flatMap((k) => k.split('|').slice(1)))
  const vistas = pool.filter((p) => m.fichas[p.id]?.vistas)
  const tocan = mezclar(vistas.filter((p) => m.fichas[p.id].vence <= ahora)).sort((a, b) => m.fichas[a.id].caja - m.fichas[b.id].caja || m.fichas[b.id].fallos - m.fichas[a.id].fallos)
  const nuevas = mezclar(pool.filter((p) => !m.fichas[p.id]?.vistas)).sort((a, b) => Number(debiles.has(b.correcta)) - Number(debiles.has(a.correcta)))
  const adelantadas = mezclar(vistas.filter((p) => m.fichas[p.id].vence > ahora)).sort((a, b) => m.fichas[a.id].caja - m.fichas[b.id].caja)
  const minNuevas = Math.min(nuevas.length, Math.max(3, tam - tocan.length))
  const elegidas = [...tocan.slice(0, tam - minNuevas), ...nuevas.slice(0, minNuevas)]
  for (const p of [...tocan.slice(tam - minNuevas), ...nuevas.slice(minNuevas), ...adelantadas]) { if (elegidas.length >= tam) break; elegidas.push(p) }
  return mezclar(elegidas.slice(0, tam))
}
