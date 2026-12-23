// Bitácora de tatami, Plan A y sincronización del avance.
// - Siempre se guarda en el navegador (localStorage).
// - Con «Abrir BJJ.cmd» se sincroniza además con data/usuario_estado.json a través de /api/estado, así que el avance
//   ya no depende del puerto ni del navegador. Al abrir el HTML como archivo, se pasa de un lado a otro con un .json.
// Dos copias nunca se pisan: se mezclan registro por registro y gana lo más reciente.
import { useSyncExternalStore } from 'react'
import { absorber, alCambiar, incorporar, leer as leerMemoria, limpiarMemoria, mezclarMemoria, type Memoria } from './aprendizaje'

/** Un intento en el tatami: [momento en ms, 1 si salió o 0 si lo frenaron]. El momento es también su identificador. */
type Intento = [number, 0 | 1]
interface Entrada { intentos: Intento[]; /** Momentos de los intentos deshechos, para que otra copia no los reviva. */ quitados: number[]; nota: string; notaT: number }
interface Propio { bitacora: Record<string, Entrada>; plan: Record<string, { en: boolean; t: number }> }
export interface EstadoUsuario extends Propio { v: 1; actualizado: number; memoria: Memoria }

const CLAVE = 'bjj-bitacora-v1', NOTA_MAX = 280
const vacia = (): Entrada => ({ intentos: [], quitados: [], nota: '', notaT: 0 })
const esObjeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const numero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0

function limpiarPropio(x: unknown): Propio {
  const o = esObjeto(x) ? x : {}, r: Propio = { bitacora: {}, plan: {} }
  for (const [k, e] of Object.entries(esObjeto(o.bitacora) ? o.bitacora : {})) if (esObjeto(e)) r.bitacora[k] = {
    intentos: (Array.isArray(e.intentos) ? e.intentos : []).filter((i): i is Intento => Array.isArray(i) && numero(i[0]) && (i[1] === 0 || i[1] === 1)).map(([t, ok]): Intento => [t, ok]),
    quitados: (Array.isArray(e.quitados) ? e.quitados : []).filter(numero), nota: typeof e.nota === 'string' ? e.nota.slice(0, NOTA_MAX) : '', notaT: numero(e.notaT) ? e.notaT : 0,
  }
  for (const [k, p] of Object.entries(esObjeto(o.plan) ? o.plan : {})) if (esObjeto(p) && numero(p.t)) r.plan[k] = { en: p.en === true, t: p.t }
  return r
}
function mezclarPropio(a: Propio, b: Propio): Propio {
  const r: Propio = { bitacora: {}, plan: { ...a.plan } }
  for (const k of new Set([...Object.keys(a.bitacora), ...Object.keys(b.bitacora)])) {
    const x = a.bitacora[k] ?? vacia(), y = b.bitacora[k] ?? vacia(), quitados = new Set([...x.quitados, ...y.quitados])
    const intentos = new Map([...x.intentos, ...y.intentos].filter(([t]) => !quitados.has(t))), nota = y.notaT > x.notaT ? y : x
    r.bitacora[k] = { intentos: [...intentos].sort((p, q) => p[0] - q[0]), quitados: [...quitados].sort((p, q) => p - q), nota: nota.nota, notaT: nota.notaT }
  }
  for (const [k, p] of Object.entries(b.plan)) if (!r.plan[k] || p.t > r.plan[k].t) r.plan[k] = p
  return r
}
const limpiar = (x: unknown): EstadoUsuario => {
  const o = esObjeto(x) ? x : {}
  return { v: 1, actualizado: numero(o.actualizado) ? o.actualizado : 0, memoria: limpiarMemoria(o.memoria), ...limpiarPropio(o) }
}
export const mezclarEstados = (a: EstadoUsuario, b: EstadoUsuario): EstadoUsuario =>
  ({ v: 1, actualizado: Math.max(a.actualizado, b.actualizado), memoria: mezclarMemoria(a.memoria, b.memoria), ...mezclarPropio(a, b) })

// --- Copia en memoria y en el navegador
const guardado = () => limpiarPropio(JSON.parse(localStorage.getItem(CLAVE) ?? 'null'))
let propio: Propio = (() => { try { return guardado() } catch { return limpiarPropio(null) } })()
let version = 0
const oyentes = new Set<() => void>()
const avisar = () => { version++; for (const f of oyentes) f() }
function guardarPropio(p: Propio) {
  propio = p
  try { propio = mezclarPropio(p, guardado()) } catch { /* sin copia que mezclar */ }
  try { localStorage.setItem(CLAVE, JSON.stringify(propio)) } catch { /* sin almacenamiento */ }
  avisar()
}
/** Vuelve a dibujar el componente cuando cambia la bitácora, el Plan A, el test o el estado de la sincronización. */
export const useBitacora = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f) } }, () => version)

// --- Bitácora
export function registrosDe(id: string) {
  const e = propio.bitacora[id] ?? vacia()
  return { k: e.intentos.filter((i) => i[1]).length, n: e.intentos.length, ultimo: e.intentos.at(-1), nota: e.nota }
}
function cambiar(id: string, f: (e: Entrada) => Entrada) {
  guardarPropio({ ...propio, bitacora: { ...propio.bitacora, [id]: f(propio.bitacora[id] ?? vacia()) } }); programar()
}
export const anotarIntento = (id: string, salio: boolean) => cambiar(id, (e) => ({ ...e, intentos: [...e.intentos, [Math.max(Date.now(), (e.intentos.at(-1)?.[0] ?? 0) + 1), salio ? 1 : 0]] }))
export const deshacerIntento = (id: string) => cambiar(id, (e) => (e.intentos.length ? { ...e, intentos: e.intentos.slice(0, -1), quitados: [...e.quitados, e.intentos.at(-1)![0]] } : e))
export const guardarNota = (id: string, nota: string) => { if (nota !== registrosDe(id).nota) cambiar(id, (e) => ({ ...e, nota: nota.slice(0, NOTA_MAX), notaT: Date.now() })) }
export const NOTA_MAXIMA = NOTA_MAX

// --- Plan A: «nodo:<id>» para posiciones y el id de la acción para acciones
export const enPlan = (clave: string) => !!propio.plan[clave]?.en
export const clavesPlan = () => Object.keys(propio.plan).filter(enPlan)
export function alternarPlan(clave: string) { guardarPropio({ ...propio, plan: { ...propio.plan, [clave]: { en: !enPlan(clave), t: Date.now() } } }); programar() }

// --- Sincronización con el servidor local
export type Sincronia = 'navegador' | 'pc' | 'error'
let sincronia: Sincronia = 'navegador'
export const estadoSincronia = () => sincronia
const ponerSincronia = (s: Sincronia) => { if (s !== sincronia) { sincronia = s; avisar() } }
const hayServidor = typeof location !== 'undefined' && location.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)
const local = (): EstadoUsuario => ({ v: 1, actualizado: Date.now(), memoria: leerMemoria(), ...propio })
/** Texto con las claves en orden, para saber si dos copias dicen lo mismo. */
const canon = (x: unknown): string => JSON.stringify(x, (_, v) => (esObjeto(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v))
const igual = (a: EstadoUsuario, b: EstadoUsuario) => canon({ ...a, actualizado: 0 }) === canon({ ...b, actualizado: 0 })

let aplicando = false
function aplicar(e: EstadoUsuario) { aplicando = true; try { incorporar(e.memoria); guardarPropio(mezclarPropio(propio, e)) } finally { aplicando = false } }

async function pasada(): Promise<void> {
  for (let intento = 0; intento < 4; intento++) {
    const r = await fetch('/api/estado', { cache: 'no-store' })
    // Un servidor de desarrollo contesta otra cosa: ahí el avance queda sólo en el navegador
    if (r.status === 404 || !/json/.test(r.headers.get('content-type') ?? '')) return ponerSincronia('navegador')
    if (!r.ok) throw new Error(String(r.status))
    const remoto = limpiar(await r.json()), junto = mezclarEstados(local(), remoto)
    if (!igual(junto, local())) aplicar(junto)
    if (igual(junto, remoto)) return ponerSincronia('pc')
    const w = await fetch('/api/estado', { method: 'POST', headers: { 'content-type': 'application/json', 'if-match': r.headers.get('etag') ?? '' }, body: JSON.stringify(junto) })
    if (w.ok) return ponerSincronia('pc')
    if (w.status !== 409) throw new Error(String(w.status))
  }
  throw new Error('conflicto')
}
let enCurso: Promise<void> | null = null, otraVez = false, reloj: ReturnType<typeof setTimeout> | undefined
export function sincronizar(): Promise<void> {
  if (!hayServidor) return Promise.resolve()
  if (enCurso) { otraVez = true; return enCurso }
  enCurso = pasada().catch(() => ponerSincronia('error')).finally(() => { enCurso = null; if (otraVez) { otraVez = false; void sincronizar() } })
  return enCurso
}
function programar() { if (!hayServidor || aplicando) return; clearTimeout(reloj); reloj = setTimeout(() => void sincronizar(), 500) }

/** Trae el avance guardado antes de dibujar la app; si el servidor tarda, la app abre igual y se pone al día después. */
export async function iniciar(): Promise<void> {
  alCambiar(() => { avisar(); programar() })
  window.addEventListener('storage', (e) => {
    try { if (e.key === CLAVE) { propio = mezclarPropio(propio, guardado()); avisar() } else if (e.key === 'bjj-test-v1' && e.newValue) { absorber(limpiarMemoria(JSON.parse(e.newValue))); avisar() } } catch { /* copia ilegible */ }
  })
  if (!hayServidor) return
  window.addEventListener('focus', () => void sincronizar())
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(reloj); void sincronizar() } })
  await Promise.race([sincronizar(), new Promise((r) => setTimeout(r, 800))])
}

// --- Exportar e importar
export function exportar() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(local(), null, 1)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `arbolito-progreso-${new Date().toLocaleDateString('sv')}.json` })
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000)
}
/** Suma un archivo exportado a lo que ya hay. Devuelve qué trae, o lanza un error si no es un archivo de progreso. */
export async function importar(archivo: File): Promise<string> {
  if (archivo.size > 2 * 1024 * 1024) throw new Error('El archivo pesa demasiado para ser un progreso del arbolito.')
  let x: unknown
  try { x = JSON.parse(await archivo.text()) } catch { throw new Error('El archivo no es un JSON válido.') }
  if (!esObjeto(x) || x.v !== 1 || !esObjeto(x.memoria) || !esObjeto(x.bitacora)) throw new Error('Ese archivo no es un progreso exportado desde el arbolito.')
  const e = limpiar(x)
  aplicar(e); programar()
  const intentos = Object.values(e.bitacora).reduce((s, b) => s + b.intentos.length, 0)
  const marcas = Object.values(e.plan).filter((p) => p.en).length, de = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
  return `Importado: ${de(Object.keys(e.memoria.fichas).length, 'pregunta', 'preguntas')} del test, ${de(intentos, 'intento', 'intentos')} de tatami y ${de(marcas, 'marca', 'marcas')} del Plan A.`
}
