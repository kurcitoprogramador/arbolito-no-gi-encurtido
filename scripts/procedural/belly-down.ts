/**
 * Straight ankle lock terminado boca abajo (belly-down).
 * Parte del cuadro final del straight ankle lock, que a su vez sale de la posición «ashi» de GrappleMap.
 * Kurt y la pierna atrapada giran juntos sobre el eje de esa pierna (rodilla → tobillo del rival); el rival acompaña
 * menos con la cadera y menos aún con el pecho. Al final Kurt baja la cadera y arquea la espalda.
 */
import { Vector3 } from 'three'
import { A, alisar, repartir, KURT, N, R, dist, en, girar, leerCuadro, mover, pisoDe, rango, resolver, suave, troncos, type Anim, type Medidas, type Meta, type Pose, type Union } from './cuerpo.ts'

const r = (i: number) => i + R
const PIERNA = [A.puntaI, A.talonI, A.tobI, A.rodI].map(r) // la pierna atrapada es la izquierda del rival

export function bellyDown(anim: Anim, medidas: Medidas, pasos = 90): Pose[] {
  const c = anim.aristas.enredo_piernas__fin_pierna_3, base = leerCuadro(c.f[c.f.length - 1], c.yo)
  // El eje va del tobillo a la rodilla, sin componente vertical: así el giro no levanta a nadie
  const tob = en(base, r(A.tobI)), eje = new Vector3(1, 0, 0), centro = new Vector3(tob.x, 0.16, tob.z)
  const agarre: Union[] = [A.homD, A.homI, A.codD, A.munD, A.centro].flatMap((k) => [A.tobI, A.talonI, A.puntaI].map((p) => ({ i: k, j: r(p), d: dist(base, k, r(p)), w: 0.35 })))
  const espalda = troncos(base)
  const out: Pose[] = [base]
  let p = base
  for (let s = 1; s <= pasos; s++) {
    const u = s / pasos, giro = suave(u, 0, 0.75), arco = suave(u, 0.5, 0.95), rad = Math.PI / 180
    // Guía: la pose base con cada grupo girado lo que le toca
    const g = Float64Array.from(base)
    girar(g, [...KURT, ...PIERNA], centro, eje, giro * 100 * rad)
    girar(g, [A.cadI, A.cadD, A.centro, A.rodD, A.tobD, A.talonD, A.puntaD].map(r), en(base, r(A.cadI)), eje, giro * 62 * rad)
    girar(g, [A.homI, A.homD, A.cuello, A.cabeza, A.codI, A.codD, A.munI, A.munD, A.manI, A.manD, A.dedI, A.dedD].map(r), en(base, r(A.centro)), eje, giro * 48 * rad)
    // Nadie bajo el tatami: cada cuerpo sube lo que haga falta
    for (const quien of [KURT, rango(R, N)]) mover(g, quien, new Vector3(0, Math.max(0, ...quien.map((i) => pisoDe(i) - g[i * 3 + 1])) * 0.5, 0))
    const meta = (i: number, a: Vector3, w: number): Meta => ({ i, w, a: () => a })
    const SUELTOS: number[] = [A.codI, A.munI, A.manI, A.dedI], PIERNAS: number[] = rango(0, 8)
    const metas: Meta[] = rango(0, N).map((i) => meta(i, en(g, i), SUELTOS.includes(i) || PIERNAS.includes(i) ? 0.05 * (1 - suave(u, 0.2, 0.7)) : i < R ? 0.05 : 0.04))
    const sobre = (i: number, j: number, d: [number, number, number], w: number) => metas.push({ i, w, a: (q) => en(q, j).add(new Vector3(...d)) })
    // Brazo izquierdo: sale de detrás y va bajo el pecho a cerrar el agarre
    const b = suave(u, 0.05, 0.6)
    sobre(A.codI, A.homI, [0.13, -0.2, 0.1], 0.3 * b)
    sobre(A.manI, A.munD, [0.0, 0.02, 0.05], 0.3 * b)
    // Muslos en línea con el tronco, a los lados del muslo del rival, y los pies cruzados delante de su cadera, empujándola
    const h = suave(u, 0.42, 0.95)
    sobre(A.rodI, A.cadI, [0.4, -0.05, 0.1], 0.25 * h); sobre(A.rodD, A.cadD, [0.4, -0.05, -0.08], 0.25 * h)
    sobre(A.talonD, r(A.centro), [-0.02, -0.02, 0.19], 0.2 * h); sobre(A.talonI, A.puntaD, [0.02, -0.02, 0.09], 0.12 * h)
    // Arqueo: cadera contra el tatami, pecho y cabeza arriba
    if (arco > 0) {
      for (const [i, y] of [[A.cadI, 0.1], [A.cadD, 0.1], [A.centro, 0.16], [A.homI, 0.33], [A.homD, 0.27], [A.cuello, 0.38], [A.cabeza, 0.53]] as const) metas.push({ i, w: 0.3 * arco, a: (q) => new Vector3(q[i * 3], y, q[i * 3 + 2]) })
    }
    p = resolver(p, { medidas, largos: base, metas, uniones: [...agarre, ...espalda], vueltas: 60 })
    out.push(p)
  }
  return repartir(alisar(out, { medidas, largos: base, uniones: espalda }, 5), 14)
}
