/**
 * Americana desde el control lateral.
 * Parte de la posición «side ctrl w/ near open elbow and crossface» de GrappleMap. Kurt lleva la muñeca izquierda del
 * rival al tatami con el codo a 90°, pasa su brazo derecho bajo el brazo del rival, cierra el figure-four en su propia
 * muñeca y termina arrastrando la muñeca hacia la cadera mientras el codo sube.
 */
import { Vector3 } from 'three'
import { A, alisar, repartir, N, R, en, leerCuadro, rango, resolver, ruta, suave, troncos, type Anim, type Medidas, type Meta, type Pose } from './cuerpo.ts'

const r = (i: number) => i + R

export function americana(anim: Anim, medidas: Medidas, pasos = 90): Pose[] {
  const c = anim.nodos.control_lateral, base = leerCuadro(c.f[0], c.yo), espalda = troncos(base)
  const v = (i: number, u = 0): [number, number, number, number] => [u, base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]
  // Brazo del rival: el codo se abre a la altura del hombro, la muñeca baja al tatami; al final la muñeca va a la cadera y el codo sube
  const codo = ruta([v(r(A.codI)), [0.25, 0.02, 0.09, 0.52], [0.45, 0.12, 0.09, 0.55], [0.72, 0.12, 0.1, 0.55], [1, 0.12, 0.22, 0.53]])
  const muneca = ruta([v(r(A.munI)), [0.2, 0.08, 0.24, 0.5], [0.32, 0.24, 0.2, 0.62], [0.45, 0.37, 0.045, 0.6], [0.72, 0.37, 0.045, 0.6], [1, 0.24, 0.04, 0.68]])
  // Mano izquierda de Kurt: sale de la nuca, pasa por encima de la cabeza y clava la muñeca
  const mano = ruta([v(A.manI), [0.13, 0.45, 0.2, -0.05], [0.28, 0.46, 0.4, 0.24], [0.38, 0.38, 0.26, 0.55], [0.45, 0.38, 0.1, 0.6]])
  const codoK = ruta([v(A.codI), [0.12, 0.52, 0.2, 0.0], [0.24, 0.55, 0.36, 0.14], [0.45, 0.5, 0.12, 0.42], [0.72, 0.5, 0.08, 0.42], [1, 0.42, 0.08, 0.46]])
  const metas = (u: number): Meta[] => {
    const LIBRES: number[] = [A.codI, A.munI, A.manI, A.dedI, A.codD, A.munD, A.manD, A.dedD, r(A.codI), r(A.munI), r(A.manI), r(A.dedI)]
    const m: Meta[] = rango(0, N).filter((i) => !LIBRES.includes(i)).map((i) => ({ i, w: i < 8 || i >= R ? 0.2 : 0.06, a: () => en(base, i) }))
    const a = (i: number, p: Vector3, w: number) => m.push({ i, w, a: () => p })
    const junto = (i: number, j: number, d: [number, number, number], w: number) => m.push({ i, w, a: (q) => en(q, j).add(new Vector3(...d)) })
    a(r(A.codI), codo(u), 0.35); a(r(A.munI), muneca(u), 0.35)
    const agarra = suave(u, 0.36, 0.46), cierra = suave(u, 0.46, 0.68), fin = suave(u, 0.72, 1)
    a(A.manI, mano(u), 0.3 * (1 - agarra)); a(A.codI, codoK(u), 0.15)
    junto(A.manI, r(A.munI), [0, 0.05, -0.01], 0.35 * agarra)
    // Su mano queda plana, con la palma arriba y los dedos hacia la cabeza
    junto(r(A.dedI), r(A.munI), [0.12 - 0.05 * fin, 0, 0.02 + 0.06 * fin], 0.15 * agarra)
    // Brazo derecho de Kurt: por debajo del brazo del rival hasta su propia muñeca
    a(A.codD, new Vector3(-0.1, 0.07 + 0.09 * fin, 0.42), 0.12 + 0.1 * cierra)
    a(A.munD, new Vector3(0.13, 0.03, 0.4), 0.2 * (1 - cierra))
    junto(A.manD, A.munI, [-0.02, -0.025, 0.02], 0.35 * cierra)
    // El pecho carga hacia el hombro del rival
    m.push({ i: A.cuello, w: 0.12 * cierra, a: () => new Vector3(0.16, 0.3, 0.27) })
    return m
  }
  const out: Pose[] = [base]
  let p = base
  for (let s = 1; s <= pasos; s++) out.push((p = resolver(p, { medidas, largos: base, metas: metas(s / pasos), uniones: espalda, vueltas: 60 })))
  return repartir(alisar(out, { medidas, largos: base, uniones: espalda }, 4), 16)
}
