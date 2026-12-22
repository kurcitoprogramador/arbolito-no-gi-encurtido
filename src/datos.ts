import nodosJson from '../data/nodes.json'
import aristasJson from '../data/edges.json'
import statsJson from '../data/stats_summary.json'
import sistemasJson from '../data/sistemas.json'

export type Modalidad = 'nogi'
export type Tipo = 'derribo' | 'transicion' | 'defensa' | 'sumision'
export type Nivel = 'confirmado' | 'secundario' | 'estimacion' | 'sin_dato'
export type Serie = 'adcc' | 'ibjjf_nogi'

export interface Nodo {
  id: string; nombre: string; categoria: string; descripcion: string; clave: string
  modalidad: Modalidad; posicion: { x: number; y: number }; visual_ref: string
}
export interface Evidencia {
  exitos: number | null; intentos: number | null; nivel: Nivel; fuentes: string[]; alcance: string
}
export interface Arista {
  id: string; source: string; target: string; nombre: string; tipo: Tipo; dificultad: number
  modalidad: Modalidad; actor: 'tu' | 'rival'; tecnica: string | null; reaccion_oponente: string
  tasa_exito_adcc: number | null; tasa_exito_ibjjf: number | null
  evidencia_adcc: Evidencia; evidencia_ibjjf: Evidencia; notas: string; visual_ref: string
  /** Escala 1 a 5, criterio editorial. */
  desgaste?: { tu: number; rival: number; motivo: string }
  /** false: queda fuera del filtro de cinturón blanco (heel hook, kneebar, toe hold). */
  blanco?: boolean; blanco_nota?: string
}
export interface GuiaDatos {
  titulo: string; resumen: string; lectura_titulo: string; lectura: string; boton_nodo: string; visual: string
  pasos: { titulo: string; texto: string; error: string; tu: number; rival: number }[]
  respuestas: { reaccion: string; respuesta: string; porque: string; arista: string | null; tu: number }[]
  desgaste: { nombre: string; tu: number; rival: number }[]; desgaste_nota: string
  medido: { valor: string; texto: string; fuente: string }[]
  tasas_titulo: string; tasas_texto: string; tasas_pie: string; tasas: [string, 'adcc' | 'ibjjf', string][]
  reglas?: { org: string; estado: string; texto: string; fuente: string }[]; reglas_nota?: string; seguridad?: string[]
  practica: { titulo: string; texto: string }[]; fuentes: string[]
}
export interface Tecnica {
  nombre: string; grupo: string; zona?: string
  adcc: Evidencia & { tasa: number | null }; ibjjf: Evidencia & { tasa: number | null }
}
export interface Fuente { id: string; nombre: string; urls: string[]; nivel: string; nota: string }

export const nodos = nodosJson as Nodo[]
export const aristas = aristasJson as Arista[]
export const stats = statsJson
export const sistemas = sistemasJson
export const guias = { ankle_lock: sistemasJson.ankle_lock, single_alto: sistemasJson.single_alto } as unknown as Record<string, GuiaDatos>
export const tecnicas = statsJson.tecnicas as unknown as Record<string, Tecnica>
export const fuentes = statsJson.fuentes as Fuente[]

export const nodoPorId = new Map(nodos.map((n) => [n.id, n]))
export const aristaPorId = new Map(aristas.map((a) => [a.id, a]))
export const fuentePorId = new Map(fuentes.map((f) => [f.id, f]))

export const TIPOS: Record<Tipo, { nombre: string; color: string }> = {
  derribo: { nombre: 'Derribo', color: '#d9a01f' },
  transicion: { nombre: 'Transición', color: '#94a3a5' },
  defensa: { nombre: 'Defensa', color: '#9887ef' },
  sumision: { nombre: 'Sumisión', color: '#e24d8b' },
}
export const DIFICULTAD: Record<number, string> = { 1: 'Básica', 2: 'Intermedia', 3: 'Avanzada' }
export const SERIES: Record<Serie, { nombre: string; color: string }> = {
  adcc: { nombre: 'ADCC', color: '#338ced' },
  ibjjf_nogi: { nombre: 'IBJJF No-Gi', color: '#00a888' },
}
export const NIVELES: Record<Nivel, string> = {
  confirmado: 'Dato publicado', secundario: 'Fuente secundaria', estimacion: 'Estimación', sin_dato: 'Sin dato',
}

export interface Filtros { tipos: Set<Tipo>; dificultad: Set<number>; blanco: boolean }

export const cumple = (a: Arista, f: Filtros) => (!f.blanco || a.blanco !== false) && f.tipos.has(a.tipo) && f.dificultad.has(a.dificultad)

const nf = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 })
export const pct = (v: number) => `${nf.format(v)}%`
export const num = (v: number) => nf.format(v)

export const muestraBaja = (n: number | null) => n !== null && n < stats.umbral_muestra_baja

/** Intervalo de confianza de Wilson al 95%, en porcentaje. */
export function intervalo(exitos: number, n: number): [number, number] {
  const z = 1.96, p = exitos / n, d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const m = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [Math.max(0, (c - m) * 100), Math.min(100, (c + m) * 100)]
}
