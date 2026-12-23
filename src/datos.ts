import nodosJson from '../data/nodes.json'
import aristasJson from '../data/edges.json'
import statsJson from '../data/stats_summary.json'
import sistemasJson from '../data/sistemas.json'
import { heredar, type AristaCruda, type CamposEvidencia, type Evidencia, type Nivel } from './evidencia'

export type { Evidencia, Nivel }

export type Modalidad = 'nogi'
export type Tipo = 'derribo' | 'transicion' | 'defensa' | 'sumision'
export type Serie = 'adcc' | 'ibjjf_nogi'

export interface Nodo {
  id: string; nombre: string; categoria: string; descripcion: string; clave: string
  modalidad: Modalidad; posicion: { x: number; y: number }; visual_ref: string
}
/** Una acción ya completa: la tasa y la evidencia se heredan de su técnica (src/evidencia.ts). */
export interface Arista extends CamposEvidencia {
  id: string; source: string; target: string; nombre: string; tipo: Tipo; dificultad: number
  modalidad: Modalidad; actor: 'tu' | 'rival'; tecnica: string | null; reaccion_oponente: string
  notas: string; visual_ref: string
  /** true: la acción trae su propio conteo, distinto al de su técnica. */
  override_evidencia?: boolean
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
  alterno?: string; ruta?: string[]; ruta_texto?: string; conceptos?: [string, string][]
}
export interface Tecnica {
  nombre: string; grupo: string; zona?: string; ja?: string; en?: string
  adcc: Evidencia & { tasa: number | null }; ibjjf: Evidencia & { tasa: number | null }
}
export interface Fuente { id: string; nombre: string; urls: string[]; nivel: string; nota: string }

export const nodos = nodosJson as Nodo[]
export const stats = statsJson
export const sistemas = sistemasJson
export const guias = { ankle_lock: sistemasJson.ankle_lock, single_alto: sistemasJson.single_alto } as unknown as Record<string, GuiaDatos>
export const tecnicas = statsJson.tecnicas as unknown as Record<string, Tecnica>
export const fuentes = statsJson.fuentes as Fuente[]
export const aristas = (aristasJson as (AristaCruda & Omit<Arista, keyof CamposEvidencia>)[]).map((a): Arista => heredar(a, tecnicas))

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

/** Intervalo de confianza de Wilson al 95% para una proporción, en porcentaje. */
export function wilson(x: number, n: number): [number, number] {
  const z = 1.96, p = x / n, den = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / den, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den
  return [100 * Math.max(0, c - h), 100 * Math.min(1, c + h)]
}
const lgamma = (x: number): number => {
  if (x < 7) return lgamma(x + 1) - Math.log(x)
  return (x - 0.5) * Math.log(x) - x + 0.9189385332046727 + 1 / (12 * x) - 1 / (360 * x ** 3) + 1 / (1260 * x ** 5)
}
/**
 * Modelo beta-binomial con empirical Bayes: k ~ Binomial(n, p), p ~ Beta(mu·kappa, (1−mu)·kappa).
 * mu y kappa se ajustan por máxima verosimilitud marginal; la tasa ajustada es la media posterior.
 */
export function contraccion(lista: { x: number; n: number }[]) {
  const ll = (mu: number, k: number) => { const a = mu * k, b = (1 - mu) * k; return lista.reduce((s, { x, n }) => s + lgamma(a + x) + lgamma(b + n - x) - lgamma(k + n) - lgamma(a) - lgamma(b) + lgamma(k), 0) }
  let mu = 0.2, lk = Math.log(10), paso = 1, mejor = ll(mu, Math.exp(lk))
  while (paso > 1e-5) {
    let movio = false
    for (const [dm, dk] of [[paso * 0.2, 0], [-paso * 0.2, 0], [0, paso], [0, -paso]]) {
      const m2 = mu + dm, k2 = lk + dk
      if (m2 <= 0.001 || m2 >= 0.999 || k2 > 9) continue
      const v = ll(m2, Math.exp(k2)); if (v > mejor) { mejor = v; mu = m2; lk = k2; movio = true }
    }
    if (!movio) paso /= 2
  }
  const m = Math.exp(lk)
  return { base: 100 * mu, m, ajustada: (x: number, n: number) => (100 * (x + m * mu)) / (n + m), posterior: (x: number, n: number): [number, number] => [x + m * mu, n - x + m * (1 - mu)] }
}
/** Probabilidad de que la tasa real de A sea mayor que la de B, con posteriores Beta independientes (integración en rejilla). */
export function probMayor([a1, b1]: [number, number], [a2, b2]: [number, number]): number {
  const N = 4000, dens = (x: number, a: number, b: number) => Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + lgamma(a + b) - lgamma(a) - lgamma(b))
  let cdfB = 0, total = 0, norma = 0
  for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N, fa = dens(x, a1, b1), fb = dens(x, a2, b2)
    total += fa * (cdfB + fb / 2); cdfB += fb; norma += fa
  }
  return total / (norma * cdfB)
}

/** Fracción continua de la función beta incompleta (Lentz). */
function fraccionBeta(x: number, a: number, b: number) {
  const min = 1e-300, fijo = (v: number) => (Math.abs(v) < min ? min : v)
  let c = 1, d = 1 / fijo(1 - ((a + b) * x) / (a + 1)), h = d
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m
    let t = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2))
    d = 1 / fijo(1 + t * d); c = fijo(1 + t / c); h *= d * c
    t = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1))
    d = 1 / fijo(1 + t * d); c = fijo(1 + t / c)
    const paso = d * c; h *= paso
    if (Math.abs(paso - 1) < 1e-12) break
  }
  return h
}
/** Probabilidad de que una Beta(a, b) quede por debajo de x. */
export function betaAcumulada(x: number, a: number, b: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const f = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x))
  return x < (a + 1) / (a + b + 2) ? (f * fraccionBeta(x, a, b)) / a : 1 - (f * fraccionBeta(1 - x, b, a)) / b
}
/** Cuantil de una Beta(a, b), por bisección. */
export function betaCuantil(p: number, a: number, b: number): number {
  let lo = 0, hi = 1
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (betaAcumulada(m, a, b) < p) lo = m; else hi = m }
  return (lo + hi) / 2
}
/** Peso del prior de la bitácora: lo que ya se sabe de la técnica vale como 4 intentos propios. */
export const N0 = 4
/**
 * Tasa personal: k ~ Binomial(n, p), con prior p ~ Beta(m0·n0, (1 − m0)·n0) y n0 = 4.
 * m0 es la tasa ajustada de ADCC de la técnica; sin dato, m0 = 0.5, que es Beta(2, 2).
 * Posterior: Beta(m0·n0 + k, (1 − m0)·n0 + n − k). Con n = 4 intentos propios, tus datos y el prior pesan igual.
 */
export function tasaPersonal(k: number, n: number, elite: number | null) {
  const m0 = elite === null ? 0.5 : elite / 100, a = m0 * N0 + k, b = (1 - m0) * N0 + n - k
  return {
    prior: 100 * m0, media: (100 * a) / (a + b), pesoPropio: n / (n + N0),
    creible: [100 * betaCuantil(0.025, a, b), 100 * betaCuantil(0.975, a, b)] as [number, number],
    observada: n ? (100 * k) / n : null, wilson: n ? wilson(k, n) : null,
  }
}
