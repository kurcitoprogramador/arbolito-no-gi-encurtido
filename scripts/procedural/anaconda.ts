/**
 * Anaconda desde el front headlock.
 * Parte del sprawl sobre la tortuga con el que GrappleMap empieza el D'arce. El brazo izquierdo de Kurt ya está junto al
 * cuello: sale por la axila izquierda del rival y cierra el figure-four en el bíceps derecho. Después los dos ruedan
 * hacia el brazo atrapado (gator roll) y Kurt camina con las piernas hacia las del rival.
 */
import { Vector3 } from 'three'
import { A, alisar, en, girar, KURT, leerCuadro, mover, N, pisoDe, R, rango, repartir, resolver, RIVAL, suave, troncos, type Anim, type Medidas, type Meta, type Pose } from './cuerpo.ts'

const r = (i: number) => i + R, RAD = Math.PI / 180, Z = new Vector3(0, 0, 1), Y = new Vector3(0, 1, 0)

export function anaconda(anim: Anim, medidas: Medidas, pasos = 110): Pose[] {
  const c = anim.aristas.front_headlock__fin_cuello_2, base = leerCuadro(c.f[0], c.yo), espalda = troncos(base)
  const BRAZOS: number[] = [A.codI, A.munI, A.manI, A.dedI, A.codD, A.munD, A.manD, A.dedD], PIERNAS = rango(0, 8)
  const TRONCO = [A.cadI, A.cadD, A.homI, A.homD, A.centro, A.cuello, A.cabeza].flatMap((i) => [i, r(i)]) // lo que apoya en el tatami
  const out: Pose[] = [base]
  let p = base
  for (let s = 1; s <= pasos; s++) {
    const u = s / pasos, entra = suave(u, 0, 0.2), cierra = suave(u, 0.16, 0.34), giro = suave(u, 0.32, 0.72), camina = suave(u, 0.62, 0.95)
    // Guía: todo el bloque rueda sobre el eje largo del rival y avanza como un tronco; luego Kurt pivota sobre el cuello
    const g = Float64Array.from(base), eje = new Vector3(-0.02, 0.22, 0)
    girar(g, [...KURT, ...RIVAL], eje, Z, -92 * RAD * giro)
    mover(g, [...KURT, ...RIVAL], new Vector3(0.22 * giro, 0, 0))
    girar(g, KURT, en(g, r(A.cuello)), Y, -58 * RAD * camina)
    for (const quien of [KURT, RIVAL]) mover(g, quien, new Vector3(0, Math.max(...TRONCO.filter((i) => quien.includes(i)).map((i) => pisoDe(i) - g[i * 3 + 1]), -0.6) * giro, 0)) // cada cuerpo baja o sube hasta apoyar el tronco
    const metas: Meta[] = rango(0, N).map((i) => ({ i, w: i < R ? (BRAZOS.includes(i) ? 0.02 * (1 - entra) : PIERNAS.includes(i) ? 0.06 * (1 - 0.7 * camina) : 0.06) : BRAZOS.includes(i - R) ? 0.03 : PIERNAS.includes(i - R) ? 0.07 - 0.05 * giro : 0.07, a: () => en(g, i) }))
    // Los agarres se describen en el sistema del bloque sin rodar y se giran con él
    const con = (v: [number, number, number]) => new Vector3(...v).applyAxisAngle(Z, -92 * RAD * giro)
    const sobre = (i: number, j: number, d: [number, number, number], w: number) => metas.push({ i, w, a: (q) => en(q, j).add(con(d)) })
    // Brazo izquierdo: codo pegado al cuello, antebrazo bajo la garganta, la mano sale por la axila
    sobre(A.codI, r(A.cuello), [-0.1, -0.12, 0.06], 0.2 * entra)
    sobre(A.manI, r(A.homI), [0.09, -0.06, -0.09], 0.25 * entra * (1 - cierra))
    // Brazo derecho: codo por fuera y mano sobre la espalda; el bíceps recibe la mano izquierda
    sobre(A.codD, r(A.homI), [0.17, 0.0, -0.13], 0.2 * entra)
    sobre(A.manD, r(A.homI), [-0.06, 0.13, -0.2], 0.25 * entra)
    metas.push({ i: A.manI, w: 0.3 * cierra, a: (q) => en(q, A.homD).lerp(en(q, A.codD), 0.72).add(con([-0.02, -0.03, 0])) })
    // La pierna de arriba del rival cae sobre la de abajo
    const cae = suave(u, 0.42, 0.75)
    for (const [i, j] of [[A.rodD, A.rodI], [A.tobD, A.tobI], [A.talonD, A.talonI], [A.puntaD, A.puntaI]] as const) metas.push({ i: r(i), w: 0.12 * cae, a: (q) => en(q, r(j)).add(new Vector3(-0.06, 0.15, 0.03)) })
    // Piernas: de lado, rodillas hacia las rodillas del rival
    metas.push({ i: A.rodI, w: 0.15 * camina, a: (q) => en(q, r(A.rodD)).add(new Vector3(-0.08, 0.13, 0.08)) })
    metas.push({ i: A.rodD, w: 0.12 * camina, a: (q) => en(q, A.cadD).add(new Vector3(-0.2, -0.03, -0.32)) })
    metas.push({ i: A.tobI, w: 0.1 * camina, a: (q) => en(q, A.rodI).add(new Vector3(0.1, -0.1, -0.33)) })
    metas.push({ i: A.tobD, w: 0.1 * camina, a: (q) => en(q, A.rodD).add(new Vector3(-0.3, 0, 0.2)) })
    p = resolver(p, { medidas, largos: base, metas, uniones: espalda, vueltas: 60 })
    out.push(p)
  }
  return repartir(alisar(out, { medidas, largos: base, uniones: espalda }, 5), 16)
}
