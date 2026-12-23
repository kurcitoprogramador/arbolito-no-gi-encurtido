/**
 * Cinemática para las animaciones procedurales: lee y escribe los cuadros de anim.json, gira grupos de articulaciones
 * con cuaterniones y resuelve restricciones (dinámica basada en posiciones) para que el resultado siga siendo un cuerpo:
 * huesos de largo constante, articulaciones dentro del rango que se ve en GrappleMap, nadie bajo el tatami y dos
 * cuerpos que se tocan sin atravesarse.
 *
 * Una pose son 46 puntos: 0 a 22 Kurt, 23 a 45 el rival.
 */
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { origenDe } from '../../src/origen.ts'

export const J = 23, N = 46, R = 23 // R: primer punto del rival
/** Índices de las articulaciones (I izquierda, D derecha). Para el rival, suma R. */
export const A = {
  puntaI: 0, puntaD: 1, talonI: 2, talonD: 3, tobI: 4, tobD: 5, rodI: 6, rodD: 7, cadI: 8, cadD: 9, homI: 10, homD: 11,
  codI: 12, codD: 13, munI: 14, munD: 15, manI: 16, manD: 17, dedI: 18, dedD: 19, centro: 20, cuello: 21, cabeza: 22,
} as const
export type Pose = Float64Array
export type V = [number, number, number]
export interface Clip { f: string[]; yo: number; src: string[]; nota?: string }
export interface Anim { nodos: Record<string, Clip>; aristas: Record<string, Clip> }

const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
/** Lee un cuadro de 276 caracteres y pone a Kurt primero. */
export function leerCuadro(s: string, yo: number): Pose {
  const v = new Float64Array(N * 3)
  for (let p = 0; p < 2; p++) for (let j = 0; j < J; j++) for (let c = 0; c < 3; c++) {
    const i = (p * J + j) * 6 + c * 2, n = (ABC.indexOf(s[i]) * 62 + ABC.indexOf(s[i + 1])) / 1000
    v[((p === yo ? 0 : 1) * J + j) * 3 + c] = c === 1 ? n : n - 2
  }
  return v
}
/** Escribe un cuadro con Kurt como persona 0. */
export function escribirCuadro(p: Pose): string {
  let s = ''
  for (let i = 0; i < N * 3; i++) {
    const n = Math.round((i % 3 === 1 ? p[i] : p[i] + 2) * 1000)
    if (n < 0 || n >= 62 * 62) throw new Error(`Coordenada fuera de rango: ${p[i]}`)
    s += ABC[Math.floor(n / 62)] + ABC[n % 62]
  }
  return s
}
export const leerAnim = (): Anim => JSON.parse(readFileSync(new URL('../../data/anim.json', import.meta.url), 'utf8'))

export const en = (p: Pose, i: number): Vector3 => new Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])
export const poner = (p: Pose, i: number, v: Vector3) => { p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z }
export const dist = (p: Pose, i: number, j: number) => Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2])
export const suave = (x: number, a = 0, b = 1) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (6 * t - 15) + 10) }
/** Gira los puntos dados alrededor de un eje que pasa por «centro» (cuaternión unitario). */
export function girar(p: Pose, puntos: readonly number[], centro: Vector3, eje: Vector3, angulo: number) {
  const q = new Quaternion().setFromAxisAngle(eje.clone().normalize(), angulo)
  for (const i of puntos) poner(p, i, en(p, i).sub(centro).applyQuaternion(q).add(centro))
}
export const mover = (p: Pose, puntos: readonly number[], d: Vector3) => { for (const i of puntos) poner(p, i, en(p, i).add(d)) }
export const rango = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)
export const KURT = rango(0, R), RIVAL = rango(R, N)

/** Pares con largo fijo: huesos, pelvis y caja torácica. */
export const HUESOS: [number, number][] = [
  [0, 2], [1, 3], [0, 4], [1, 5], [2, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 9], [8, 20], [9, 20],
  [10, 11], [10, 20], [11, 20], [10, 21], [11, 21], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17], [16, 18], [17, 19], [21, 22],
]
/** Tubos del cuerpo para el choque entre personas: [desde, hasta, radio]. Radios del visor (Escena3D), en su parte angosta. */
const TUBOS: [number, number, number][] = [
  [2, 0, 0.026], [3, 1, 0.026], [4, 6, 0.045], [5, 7, 0.045], [6, 8, 0.07], [7, 9, 0.07], [8, 9, 0.09], [8, 20, 0.095], [9, 20, 0.095],
  [20, 10, 0.085], [20, 11, 0.085], [20, 21, 0.09], [10, 12, 0.048], [11, 13, 0.048], [12, 14, 0.034], [13, 15, 0.034], [14, 18, 0.024], [15, 19, 0.024], [21, 22, 0.05], [22, 22, 0.095],
]
/** Altura mínima de cada articulación sobre el tatami: la que tienen las poses reales apoyadas. */
const PISO = [0.02, 0.02, 0.03, 0.03, 0.035, 0.035, 0.045, 0.045, 0.085, 0.085, 0.07, 0.07, 0.035, 0.035, 0.025, 0.025, 0.02, 0.02, 0.015, 0.015, 0.095, 0.06, 0.09]
export const pisoDe = (i: number) => PISO[i % J]

/** Distancia mínima entre dos segmentos y dónde ocurre. */
function segmentos(p1: Vector3, q1: Vector3, p2: Vector3, q2: Vector3) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2)
  const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), lim = (x: number) => Math.min(1, Math.max(0, x))
  let s = 0, t = 0
  if (a < 1e-9 && e < 1e-9) { /* dos puntos */ } else if (a < 1e-9) t = lim(f / e)
  else {
    const c = d1.dot(r)
    if (e < 1e-9) s = lim(-c / a)
    else { const b = d1.dot(d2), den = a * e - b * b; s = den > 1e-9 ? lim((b * f - c * e) / den) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = lim(-c / a) } else if (t > 1) { t = 1; s = lim((b - c) / a) } }
  }
  const n = p1.clone().addScaledVector(d1, s).sub(p2.clone().addScaledVector(d2, t))
  return { s, t, n, d: n.length() }
}
/** Cuánto se meten los tubos de una persona en los de la otra, en metros. */
export function choques(p: Pose): { k: [number, number, number]; r: [number, number, number]; hondo: number }[] {
  const out = []
  for (const k of TUBOS) for (const r of TUBOS) {
    const { d } = segmentos(en(p, k[0]), en(p, k[1]), en(p, r[0] + R), en(p, r[1] + R)), hondo = k[2] + r[2] - d
    if (hondo > 0) out.push({ k, r, hondo })
  }
  return out
}

/** Lo que miden las poses reales de GrappleMap: largo de cada hueso y rango de distancia entre cada par de articulaciones. */
export interface Medidas { min: Float64Array; max: Float64Array; choque95: number; poses: number }
export const esReal = (c: Clip) => origenDe(c) === 'captura'
export function medir(anim: Anim): Medidas {
  const listas: number[][] = Array.from({ length: J * J }, () => []), hondos: number[] = []
  let poses = 0
  for (const c of [...Object.values(anim.nodos), ...Object.values(anim.aristas)].filter(esReal)) for (const f of c.f) {
    const p = leerCuadro(f, c.yo); poses++
    for (const o of [0, R]) for (let i = 0; i < J; i++) for (let j = i + 1; j < J; j++) listas[i * J + j].push(dist(p, i + o, j + o))
    hondos.push(Math.max(0, ...choques(p).map((x) => x.hondo)))
  }
  const min = new Float64Array(J * J), max = new Float64Array(J * J)
  listas.forEach((l, k) => { if (!l.length) return; l.sort((a, b) => a - b); min[k] = l[Math.floor(l.length * 0.002)]; max[k] = l[Math.ceil(l.length * 0.998) - 1] })
  hondos.sort((a, b) => a - b)
  return { min, max, choque95: hondos[Math.floor(hondos.length * 0.95)], poses }
}

/** Una meta tira de un punto hacia un lugar con cierta fuerza (0 a 1). El lugar puede depender de la pose. */
export interface Meta { i: number; a: (p: Pose) => Vector3; w: number }
/** Mantiene dos puntos a una distancia (un agarre, un gancho). */
export interface Union { i: number; j: number; d: number; w: number }
export interface Opciones { medidas: Medidas; largos: Pose; metas?: Meta[]; uniones?: Union[]; vueltas?: number; hondo?: number; libres?: (k: number, r: number) => boolean }

function acercar(p: Pose, i: number, j: number, d: number, w: number, pi = 0.5) {
  const x = p[j * 3] - p[i * 3], y = p[j * 3 + 1] - p[i * 3 + 1], z = p[j * 3 + 2] - p[i * 3 + 2], l = Math.hypot(x, y, z) || 1e-9, k = (w * (l - d)) / l
  p[i * 3] += x * k * pi; p[i * 3 + 1] += y * k * pi; p[i * 3 + 2] += z * k * pi
  p[j * 3] -= x * k * (1 - pi); p[j * 3 + 1] -= y * k * (1 - pi); p[j * 3 + 2] -= z * k * (1 - pi)
}
const huesos = (p: Pose, ref: Pose, veces = 1) => { for (let v = 0; v < veces; v++) for (const o of [0, R]) for (const [a, b] of HUESOS) acercar(p, a + o, b + o, dist(ref, a + o, b + o), 1) }
const piso = (p: Pose) => { for (let i = 0; i < N; i++) if (p[i * 3 + 1] < pisoDe(i)) p[i * 3 + 1] = pisoDe(i) }

/** Ajusta la pose a sus metas sin romper el cuerpo. «largos» es la pose real de la que se toman los huesos. */
export function resolver(inicio: Pose, o: Opciones): Pose {
  const p = Float64Array.from(inicio), { min, max } = o.medidas, tolera = o.hondo ?? 0.025
  const vueltas = o.vueltas ?? 120
  for (let v = 0; v < vueltas; v++) {
    for (const m of o.metas ?? []) { const x = en(p, m.i); poner(p, m.i, x.lerp(m.a(p), m.w)) }
    for (const u of o.uniones ?? []) acercar(p, u.i, u.j, u.d, u.w)
    for (const q of [0, R]) for (let i = 0; i < J; i++) for (let j = i + 1; j < J; j++) {
      const d = dist(p, i + q, j + q), k = i * J + j
      if (d < min[k]) acercar(p, i + q, j + q, min[k], 0.5); else if (d > max[k]) acercar(p, i + q, j + q, max[k], 0.5)
    }
    for (const k of TUBOS) for (const r of TUBOS) {
      if (o.libres?.(k[0], r[0])) continue
      const s = segmentos(en(p, k[0]), en(p, k[1]), en(p, r[0] + R), en(p, r[1] + R)), falta = k[2] + r[2] - tolera - s.d
      if (falta <= 0 || s.d < 1e-6) continue
      const n = s.n.multiplyScalar((falta * 0.25) / s.d)
      for (const [i, w] of [[k[0], 1 - s.s], [k[1], s.s]] as const) poner(p, i, en(p, i).addScaledVector(n, w))
      for (const [i, w] of [[r[0], 1 - s.t], [r[1], s.t]] as const) poner(p, i + R, en(p, i + R).addScaledVector(n, -w))
    }
    piso(p); huesos(p, o.largos, 3)
  }
  for (let v = 0; v < 60; v++) { piso(p); huesos(p, o.largos, 2) }
  return p
}

/** Hacia dónde mira el pecho: (hombro izquierdo − derecho) × (cuello − centro), igual que en el visor. */
export function pecho(p: Pose, o = 0): { frente: Vector3; area: number } {
  const v = en(p, 10 + o).sub(en(p, 11 + o)).cross(en(p, 21 + o).sub(en(p, 20 + o))), area = v.length()
  return { frente: v.divideScalar(area || 1), area }
}
/** Cuadro intermedio como lo dibuja el visor (Catmull-Rom con extremos fijos). */
export function intermedio(c: Pose[], t: number): Pose {
  const n = c.length, i = Math.min(n - 2, Math.max(0, Math.floor(t))), u = t - i, [a, b, d, e] = [c[Math.max(0, i - 1)], c[i], c[i + 1], c[Math.min(n - 1, i + 2)]]
  return b.map((_, k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * u ** 3))
}

export interface Informe { hueso: number; huesoEntre: number; piso: number; choque: number; pechoMin: number; giroMax: number; rangoMax: number; pasoMax: number }
/** Mide un movimiento completo: cuadros clave y puntos intermedios. */
export function evaluar(cuadros: Pose[], ref: Pose, m: Medidas): Informe {
  const r: Informe = { hueso: 0, huesoEntre: 0, piso: Infinity, choque: 0, pechoMin: Infinity, giroMax: 0, rangoMax: 0, pasoMax: 0 }
  const base = [0, R].map((o) => pecho(ref, o).area)
  const hueso = (p: Pose) => Math.max(...[0, R].flatMap((o) => HUESOS.map(([a, b]) => Math.abs(dist(p, a + o, b + o) / dist(ref, a + o, b + o) - 1))))
  cuadros.forEach((p, i) => {
    r.hueso = Math.max(r.hueso, hueso(p))
    for (let k = 0; k < N; k++) r.piso = Math.min(r.piso, p[k * 3 + 1])
    r.choque = Math.max(r.choque, ...choques(p).map((x) => x.hondo));
    [0, R].forEach((o, q) => {
      const c = pecho(p, o); r.pechoMin = Math.min(r.pechoMin, c.area / base[q])
      if (i) r.giroMax = Math.max(r.giroMax, (c.frente.angleTo(pecho(cuadros[i - 1], o).frente) * 180) / Math.PI)
      for (let a = 0; a < J; a++) for (let b = a + 1; b < J; b++) { const d = dist(p, a + o, b + o), k = a * J + b; r.rangoMax = Math.max(r.rangoMax, m.min[k] - d, d - m.max[k]) }
    })
    if (i) for (let k = 0; k < N; k++) r.pasoMax = Math.max(r.pasoMax, en(p, k).distanceTo(en(cuadros[i - 1], k)))
    if (i) for (const u of [0.25, 0.5, 0.75]) { const x = intermedio(cuadros, i - 1 + u); r.huesoEntre = Math.max(r.huesoEntre, hueso(x)); for (let k = 0; k < N; k++) r.piso = Math.min(r.piso, x[k * 3 + 1]) }
  })
  return r
}

/** Alisa el movimiento en el tiempo y vuelve a resolver cada cuadro, para que ninguna meta dé tirones. La primera pose no se toca. */
export function alisar(t: Pose[], o: Opciones, radio = 4, pasadas = 2): Pose[] {
  let r = t
  for (let k = 0; k < pasadas; k++) r = r.map((p, i) => {
    if (!i) return p
    const m = new Float64Array(p.length); let s = 0
    for (let d = -radio; d <= radio; d++) { const w = Math.exp(-((d / radio) ** 2) * 2), q = r[Math.min(r.length - 1, Math.max(0, i + d))]; s += w; for (let c = 0; c < m.length; c++) m[c] += q[c] * w }
    return resolver(m.map((x) => x / s), { ...o, vueltas: 12 })
  })
  return r
}
/** Elige n cuadros clave repartidos por cuánto se mueve el cuerpo (y su punto más rápido), no por el reloj: así la velocidad queda pareja. */
export function repartir(t: Pose[], n: number): Pose[] {
  const s = [0]
  for (let i = 1; i < t.length; i++) { const d = rango(0, N).map((k) => en(t[i], k).distanceTo(en(t[i - 1], k))); s.push(s[i - 1] + Math.sqrt(d.reduce((a, x) => a + x * x, 0) / N) + Math.max(...d) / 2 + 0.002) }
  return Array.from({ length: n }, (_, j) => { const x = (s[s.length - 1] * j) / (n - 1); return t[j === n - 1 ? t.length - 1 : s.findIndex((y) => y >= x - 1e-9)] })
}
/** Camino por puntos de paso [momento, x, y, z], con arranque y frenada suaves en cada tramo. */
export const ruta = (puntos: [number, number, number, number][]) => (u: number): Vector3 => {
  const k = Math.max(0, puntos.findIndex((p) => p[0] >= u)), b = u >= puntos[puntos.length - 1][0] ? puntos[puntos.length - 1] : puntos[k], a = b === puntos[k] ? puntos[Math.max(0, k - 1)] : b
  const t = b[0] === a[0] ? 1 : suave(u, a[0], b[0])
  return new Vector3(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t)
}
/** La espalda de cada persona conserva su largo (no hay hueso entre centro y cuello, pero la columna no se encoge). */
export const troncos = (p: Pose): Union[] => [0, R].map((o) => ({ i: A.centro + o, j: A.cuello + o, d: dist(p, A.centro + o, A.cuello + o), w: 0.8 }))

/** Lo que debe cumplir una animación procedural para publicarse. Los topes de choque y rango salen de lo que ya tienen las poses reales. */
export const LIMITES = { hueso: 0.03, huesoEntre: 0.35, piso: 0, choque: 0.098, pechoMin: 0.82, giroMax: 56, rangoMax: 0.116 }
export const faltas = (i: Informe): string[] => [
  i.hueso > LIMITES.hueso && `un hueso cambia ${(i.hueso * 100).toFixed(1)}% de largo`,
  i.huesoEntre > LIMITES.huesoEntre && `un hueso cambia ${(i.huesoEntre * 100).toFixed(1)}% entre cuadros`,
  i.piso < LIMITES.piso && `alguien se mete ${(-i.piso * 100).toFixed(1)} cm en el tatami`,
  i.choque > LIMITES.choque && `los cuerpos se atraviesan ${(i.choque * 100).toFixed(1)} cm`,
  i.pechoMin < LIMITES.pechoMin && `el pecho se encoge a ${(i.pechoMin * 100).toFixed(0)}%`,
  i.giroMax > LIMITES.giroMax && `el pecho gira ${i.giroMax.toFixed(0)}° de un cuadro a otro`,
  i.rangoMax > LIMITES.rangoMax && `una articulación sale ${(i.rangoMax * 100).toFixed(1)} cm de su rango`,
].filter((x): x is string => !!x)
