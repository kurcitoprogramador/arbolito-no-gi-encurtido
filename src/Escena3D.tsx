import { useEffect, useRef, useState } from 'react'
import {
  ACESFilmicToneMapping, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh,
  MeshStandardMaterial, PCFShadowMap, PMREMGenerator, PerspectiveCamera, Quaternion, RingGeometry, SRGBColorSpace, Scene, SphereGeometry, Sprite,
  SpriteMaterial, Vector3, WebGLRenderer, type BufferGeometry, type Material, type Texture,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { NOMBRE, type Clip } from './anim'
import { tatuajes } from './tatuajes'
import { conjunto } from './conjunto'

/**
 * Visor 3D de una posición o una transición.
 * El movimiento viene de GrappleMap (dominio público): 23 articulaciones por persona y cuadros clave.
 */
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const J = 23, CADERA = 23, PECHO = 24
export const COLOR_TU = '#ecebe6', COLOR_RIVAL = '#c9604f'

type Cuadro = Float32Array // 2 personas x 25 puntos x 3

function decodificar(s: string): Cuadro {
  const v = new Float32Array(2 * 25 * 3)
  for (let p = 0; p < 2; p++) {
    const o = p * 75
    for (let j = 0; j < J; j++) for (let c = 0; c < 3; c++) {
      const i = (p * J + j) * 6 + c * 2
      const n = (ABC.indexOf(s[i]) * 62 + ABC.indexOf(s[i + 1])) / 1000
      v[o + j * 3 + c] = c === 1 ? n : n - 2
    }
    // Puntos auxiliares para rellenar el torso: centro de cadera y centro de hombros
    for (let c = 0; c < 3; c++) {
      v[o + CADERA * 3 + c] = (v[o + 8 * 3 + c] + v[o + 9 * 3 + c]) / 2
      v[o + PECHO * 3 + c] = (v[o + 10 * 3 + c] + v[o + 11 * 3 + c]) / 2
    }
  }
  return v
}

/** Cuadro ya decodificado (2 x 23 x 3) al formato del visor, con los puntos auxiliares del torso. */
function completar(q: Float32Array): Cuadro {
  const v = new Float32Array(2 * 25 * 3)
  for (let p = 0; p < 2; p++) {
    const o = p * 75
    v.set(q.subarray(p * 69, p * 69 + 69), o)
    for (let c = 0; c < 3; c++) { v[o + CADERA * 3 + c] = (v[o + 8 * 3 + c] + v[o + 9 * 3 + c]) / 2; v[o + PECHO * 3 + c] = (v[o + 10 * 3 + c] + v[o + 11 * 3 + c]) / 2 }
  }
  return v
}

// Segmentos: [desde, hasta, radio en desde, radio en hasta]
const SEGMENTOS: [number, number, number, number][] = [
  [2, 0, 0.032, 0.026], [3, 1, 0.032, 0.026], [4, 2, 0.034, 0.032], [5, 3, 0.034, 0.032], [4, 0, 0.03, 0.024], [5, 1, 0.03, 0.024],
  [4, 6, 0.038, 0.056], [5, 7, 0.038, 0.056], [6, 8, 0.058, 0.088], [7, 9, 0.058, 0.088],
  [8, 9, 0.09, 0.09], [8, 20, 0.092, 0.112], [9, 20, 0.092, 0.112], [CADERA, 20, 0.11, 0.118], [20, PECHO, 0.118, 0.108],
  [20, 10, 0.112, 0.07], [20, 11, 0.112, 0.07], [10, 11, 0.072, 0.072], [PECHO, 21, 0.1, 0.052], [21, 22, 0.05, 0.05],
  [10, 12, 0.058, 0.044], [11, 13, 0.058, 0.044], [12, 14, 0.042, 0.03], [13, 15, 0.042, 0.03],
  [14, 16, 0.03, 0.032], [15, 17, 0.03, 0.032], [16, 18, 0.032, 0.022], [17, 19, 0.032, 0.022],
]
const RADIOS = (() => {
  const r = new Array<number>(25).fill(0)
  for (const [a, b, ra, rb] of SEGMENTOS) { r[a] = Math.max(r[a], ra); r[b] = Math.max(r[b], rb) }
  r[22] = 0.108
  return r
})()

const ARRIBA = new Vector3(0, 1, 0)

class Figura {
  grupo = new Group()
  private huesos: Mesh[] = []
  private nudos: Mesh[] = []
  private a = new Vector3(); private b = new Vector3(); private d = new Vector3(); private q = new Quaternion()
  constructor(material: Material) {
    for (const [, , ra, rb] of SEGMENTOS) {
      const m = new Mesh(new CylinderGeometry(rb, ra, 1, 18, 1, true), material)
      m.castShadow = true; m.receiveShadow = true
      this.huesos.push(m); this.grupo.add(m)
    }
    for (let j = 0; j < 25; j++) {
      const m = new Mesh(new SphereGeometry(RADIOS[j], j === 22 ? 32 : 18, j === 22 ? 24 : 12), material)
      m.castShadow = true; m.receiveShadow = true
      this.nudos.push(m); this.grupo.add(m)
    }
  }
  colocar(v: Float32Array, o: number) {
    for (let j = 0; j < 25; j++) this.nudos[j].position.set(v[o + j * 3], v[o + j * 3 + 1], v[o + j * 3 + 2])
    SEGMENTOS.forEach(([i, k], n) => {
      this.a.set(v[o + i * 3], v[o + i * 3 + 1], v[o + i * 3 + 2]); this.b.set(v[o + k * 3], v[o + k * 3 + 1], v[o + k * 3 + 2])
      this.d.subVectors(this.b, this.a)
      const largo = Math.max(this.d.length(), 1e-4)
      const h = this.huesos[n]
      h.position.addVectors(this.a, this.b).multiplyScalar(0.5)
      h.quaternion.copy(this.q.setFromUnitVectors(ARRIBA, this.d.divideScalar(largo)))
      h.scale.set(1, largo, 1)
    })
  }
  cabeza(v: Float32Array, o: number, destino: Vector3) { return destino.set(v[o + 66], v[o + 67], v[o + 68]) }
  liberar() { for (const m of [...this.huesos, ...this.nudos]) m.geometry.dispose() }
}

/**
 * Figura "con piel": la misma animación, con anatomía y ropa de No-Gi (rashguard, shorts y spats),
 * manos con palma y pulgar, pies con planta y cara, para ver agarres, ganchos y hacia dónde mira cada uno.
 */
/** Material por zona del cuerpo. Una zona sin material (la manga de quien va sin camiseta) no se dibuja. */
type Zona = 'piel' | 'torso' | 'abdomen' | 'pecho' | 'hombroI' | 'hombroD' | 'brazoI' | 'brazoD' | 'anteI' | 'anteD' | 'mangaI' | 'mangaD' | 'pierna' | 'shorts' | 'shortI' | 'shortD' | 'espalda' | 'pelo' | 'ojo'
type Ropa = Partial<Record<Zona, Material>> & { piel: Material }
// Tubos: [desde, hasta, tramo inicial, tramo final, radio inicial, radio final, zona, giro]
// giro: 'T' fija la textura al frente del torso; 'P', al frente de la cadera; 'I' y 'D', al brazo de ese lado; sin giro, da igual
const TUBOS: [number, number, number, number, number, number, Zona, ('T' | 'I' | 'D' | 'P')?][] = [
  [8, 6, 0, 1, 0.084, 0.058, 'pierna'], [9, 7, 0, 1, 0.084, 0.058, 'pierna'], [6, 8, 0.42, 1, 0.1, 0.099, 'shortI', 'P'], [7, 9, 0.42, 1, 0.1, 0.099, 'shortD', 'P'],
  [6, 4, 0, 1, 0.056, 0.037, 'pierna'], [7, 5, 0, 1, 0.056, 0.037, 'pierna'], [4, 2, 0, 1, 0.036, 0.033, 'piel'], [5, 3, 0, 1, 0.036, 0.033, 'piel'],
  [8, 9, 0, 1, 0.092, 0.092, 'shorts'], [8, 20, 0, 1, 0.092, 0.108, 'torso'], [9, 20, 0, 1, 0.092, 0.108, 'torso'], [CADERA, 20, 0, 1, 0.108, 0.114, 'abdomen', 'T'], [20, PECHO, 0, 1, 0.114, 0.104, 'torso'],
  [20, 10, 0, 1, 0.108, 0.066, 'torso'], [20, 11, 0, 1, 0.108, 0.066, 'torso'], [10, 11, 0, 1, 0.068, 0.068, 'torso'],
  [PECHO, 21, 0, 1, 0.062, 0.05, 'piel'], [21, 22, 0, 0.6, 0.05, 0.047, 'piel'],
  [10, 12, 0, 1, 0.05, 0.04, 'brazoI', 'I'], [11, 13, 0, 1, 0.05, 0.04, 'brazoD', 'D'], [10, 12, 0, 0.6, 0.071, 0.066, 'mangaI'], [11, 13, 0, 0.6, 0.071, 0.066, 'mangaD'],
  [12, 14, 0, 1, 0.041, 0.028, 'anteI', 'I'], [13, 15, 0, 1, 0.041, 0.028, 'anteD', 'D'],
]
// Esferas en las articulaciones: [punto, radio, zona]
const BOLAS: [number, number, Zona][] = [
  [6, 0.058, 'pierna'], [7, 0.058, 'pierna'], [4, 0.037, 'pierna'], [5, 0.037, 'pierna'], [2, 0.033, 'piel'], [3, 0.033, 'piel'], [8, 0.092, 'shorts'], [9, 0.092, 'shorts'],
  [10, 0.068, 'hombroI'], [11, 0.068, 'hombroD'], [12, 0.04, 'anteI'], [13, 0.04, 'anteD'], [14, 0.029, 'piel'], [15, 0.029, 'piel'], [20, 0.114, 'torso'], [CADERA, 0.1, 'shorts'], [PECHO, 0.1, 'torso'], [21, 0.05, 'piel'],
]

class FiguraPiel {
  grupo = new Group()
  private geos: BufferGeometry[] = []
  private tubos: Mesh[] = []; private bolas: Mesh[] = []
  private p = Array.from({ length: 25 }, () => new Vector3())
  // Vectores de trabajo, para no crear objetos en cada cuadro
  private s = Array.from({ length: 14 }, () => new Vector3())
  private q = new Quaternion(); private m4 = new Matrix4(); private x = new Vector3(); private y = new Vector3(); private z = new Vector3()
  private palma = [new Vector3(0, -1, 0), new Vector3(0, -1, 0)]
  private partes: Record<string, Mesh> = {}
  private nada = new MeshStandardMaterial({ visible: false })
  constructor(mat: Ropa) {
    const bola = new SphereGeometry(1, 36, 24); this.geos.push(bola)
    for (const [, , , , ra, rb, m] of TUBOS) { const g = new CylinderGeometry(rb, ra, 1, 28, 1, true); this.geos.push(g); this.tubos.push(this.malla(g, mat[m])) }
    for (const [, , m] of BOLAS) this.bolas.push(this.malla(bola, mat[m]))
    const piezas: [string, Zona][] = [
      ['pelvis', 'shorts'], ['gluteoI', 'shorts'], ['gluteoD', 'shorts'], ['pecho', 'pecho'], ['gemeloI', 'pierna'], ['gemeloD', 'pierna'], ['deltoI', 'hombroI'], ['deltoD', 'hombroD'], ['bicepI', 'brazoI'], ['bicepD', 'brazoD'], ['anteGI', 'anteI'], ['anteGD', 'anteD'], ['muslo I', 'pierna'], ['muslo D', 'pierna'], ['trapecio', 'torso'], ['espalda', 'espalda'],
      ['pieI', 'piel'], ['pieD', 'piel'], ['palmaI', 'piel'], ['palmaD', 'piel'], ['dedosI', 'piel'], ['dedosD', 'piel'], ['pulgarI', 'piel'], ['pulgarD', 'piel'],
      ['cabeza', 'piel'], ['mandibula', 'piel'], ['pelo', 'pelo'], ['nariz', 'piel'], ['orejaI', 'piel'], ['orejaD', 'piel'], ['ojoI', 'ojo'], ['ojoD', 'ojo'],
    ]
    for (const [n, m] of piezas) this.partes[n] = this.malla(bola, mat[m])
  }
  private malla(g: BufferGeometry, mat?: Material) { const m = mat ?? this.nada; const x = new Mesh(g, m); x.visible = !!mat; x.castShadow = true; x.receiveShadow = true; this.grupo.add(x); return x }
  /** Coloca un elipsoide. "ejeY" manda; "pistaX" sólo orienta; el tercer eje es x × y. Las medidas son semiejes en metros. */
  private poner(n: string, centro: Vector3, ejeY: Vector3, pistaX: Vector3, sx: number, sy: number, sz: number) {
    const m = this.partes[n], { x, y, z } = this
    y.copy(ejeY); if (y.lengthSq() < 1e-8) y.set(0, 1, 0); y.normalize()
    x.copy(pistaX).addScaledVector(y, -pistaX.dot(y))
    if (x.lengthSq() < 1e-8) { x.set(1, 0, 0).addScaledVector(y, -y.x); if (x.lengthSq() < 1e-8) x.set(0, 0, 1).addScaledVector(y, -y.z) }
    x.normalize(); z.crossVectors(x, y)
    m.position.copy(centro); m.quaternion.setFromRotationMatrix(this.m4.makeBasis(x, y, z)); m.scale.set(sx, sy, sz)
  }
  colocar(v: Float32Array, o: number, otro: number) {
    const p = this.p, [izq, arriba, frente, c, u, w, hacia, normal, ancho, t] = this.s
    for (let j = 0; j < 25; j++) p[j].set(v[o + j * 3], v[o + j * 3 + 1], v[o + j * 3 + 2])
    // Marco del torso, para que los tatuajes no resbalen al moverse
    izq.subVectors(p[10], p[11]).normalize(); arriba.subVectors(p[PECHO], p[CADERA]).normalize(); frente.crossVectors(izq, arriba).normalize()
    const cad = this.s[10].subVectors(p[8], p[9]).normalize()
    TUBOS.forEach(([i, k, t0, t1, , , , giro], n) => {
      u.lerpVectors(p[i], p[k], t0); w.lerpVectors(p[i], p[k], t1); c.subVectors(w, u)
      const largo = Math.max(c.length(), 1e-4), h = this.tubos[n]
      h.position.addVectors(u, w).multiplyScalar(0.5); c.divideScalar(largo); h.scale.set(1, largo, 1)
      if (!giro) { h.quaternion.copy(this.q.setFromUnitVectors(ARRIBA, c)); return }
      // Referencia: el lado del torso, o para un brazo una dirección a la que ese brazo casi nunca apunta
      const { x, y, z } = this
      if (giro === 'T') x.copy(izq); else if (giro === 'P') x.copy(cad); else x.copy(izq).multiplyScalar(giro === 'I' ? -1 : 1).addScaledVector(frente, -0.7).addScaledVector(arriba, 0.5)
      y.copy(c); x.addScaledVector(y, -x.dot(y)); if (x.lengthSq() < 1e-6) x.copy(frente); x.normalize(); z.crossVectors(x, y)
      h.quaternion.setFromRotationMatrix(this.m4.makeBasis(x, y, z))
    })
    BOLAS.forEach(([j, r], n) => { this.bolas[n].position.copy(p[j]); this.bolas[n].scale.setScalar(r) })

    // Cadera. El frente del cuerpo es (izquierda − derecha) × arriba.
    izq.subVectors(p[8], p[9]); arriba.subVectors(p[20], p[CADERA]).normalize(); frente.crossVectors(izq, arriba).normalize()
    this.poner('pelvis', c.copy(p[CADERA]).addScaledVector(arriba, 0.015), arriba, izq, izq.length() / 2 + 0.085, 0.112, 0.104)
    this.poner('gluteoI', c.copy(p[8]).addScaledVector(frente, -0.04), arriba, izq, 0.088, 0.096, 0.086)
    this.poner('gluteoD', c.copy(p[9]).addScaledVector(frente, -0.04), arriba, izq, 0.088, 0.096, 0.086)
    // Gemelos: detrás de la tibia, del lado contrario a donde apunta la rodilla
    for (const [n, cad, rod, tob] of [['gemeloI', 8, 6, 4], ['gemeloD', 9, 7, 5]] as const) {
      u.subVectors(p[tob], p[rod]); const largo2 = u.lengthSq() || 1
      w.addVectors(p[cad], p[tob]).multiplyScalar(-0.5).add(p[rod]); w.addScaledVector(u, -w.dot(u) / largo2)
      const dobla = w.length(); if (dobla > 1e-4) w.divideScalar(dobla)
      this.poner(n, c.lerpVectors(p[rod], p[tob], 0.3).addScaledVector(w, -0.02 * Math.min(1, dobla * 8)), u, izq, 0.051, 0.13, 0.057)
    }
    // Pies: planta de talón a punta, con el empeine hacia el tobillo
    for (const [n, tob, tal, pun] of [['pieI', 4, 2, 0], ['pieD', 5, 3, 1]] as const) {
      u.subVectors(p[pun], p[tal]); w.subVectors(p[tob], p[tal]); w.addScaledVector(u, -w.dot(u) / (u.lengthSq() || 1))
      this.poner(n, c.lerpVectors(p[tal], p[pun], 0.56).addScaledVector(w, 0.08), w, u, u.length() * 0.5 + 0.012, 0.03, 0.044)
    }
    // Pecho
    izq.subVectors(p[10], p[11]); arriba.subVectors(p[21], p[20]); const alto = arriba.length(); arriba.normalize(); frente.crossVectors(izq, arriba).normalize()
    // La espalda es una pieza aparte, algo más salida que los tubos del tronco, para que su dibujo se vea entero
    this.poner('espalda', c.lerpVectors(p[20], p[PECHO], 0.45).addScaledVector(frente, -0.032), arriba, izq, izq.length() / 2 + 0.016, alto * 0.5 + 0.035, 0.105)
    this.poner('pecho', c.lerpVectors(p[20], p[PECHO], 0.62).addScaledVector(frente, 0.012), arriba, izq, izq.length() / 2 + 0.03, alto * 0.42 + 0.03, 0.118)
    // Volumen muscular: hombro, bíceps, antebrazo, muslo y trapecio
    for (const [L, hom, cod, mun, s] of [['I', 10, 12, 14, 1], ['D', 11, 13, 15, -1]] as const) {
      u.subVectors(p[cod], p[hom]); w.subVectors(p[mun], p[cod])
      this.poner('delto' + L, c.copy(p[hom]).addScaledVector(izq, s * 0.012 / (izq.length() || 1)).addScaledVector(u, 0.1), u, frente, 0.066, 0.092, 0.07)
      // el bíceps queda del lado hacia el que dobla el codo
      t.crossVectors(u, w); normal.crossVectors(t, u); if (normal.lengthSq() > 1e-8) normal.normalize(); else normal.copy(frente)
      this.poner('bicep' + L, c.lerpVectors(p[hom], p[cod], 0.52).addScaledVector(normal, 0.012), u, normal, 0.05, u.length() * 0.36, 0.055)
      this.poner('anteG' + L, c.lerpVectors(p[cod], p[mun], 0.3), w, normal, 0.044, w.length() * 0.34, 0.046)
    }
    for (const [n, cad, rod] of [['muslo I', 8, 6], ['muslo D', 9, 7]] as const) {
      u.subVectors(p[rod], p[cad]); this.poner(n, c.lerpVectors(p[cad], p[rod], 0.55).addScaledVector(frente, 0.014), u, izq, 0.072, u.length() * 0.4, 0.08)
    }
    this.poner('trapecio', c.lerpVectors(p[PECHO], p[21], 0.35).addScaledVector(frente, -0.03), arriba, izq, izq.length() / 2 * 0.72, 0.062, 0.07)
    // Manos: la palma mira a lo que agarra (el punto más cercano del rival) o, si no hay nada cerca, al propio cuerpo
    for (const [lado, cod, mun, man, ded] of [[0, 12, 14, 16, 18], [1, 13, 15, 17, 19]] as const) {
      hacia.subVectors(p[man], p[mun]).normalize()
      let mejor = 0.09, hay = false
      for (let j = 0; j < 25; j++) { t.set(v[otro + j * 3], v[otro + j * 3 + 1], v[otro + j * 3 + 2]); const dd = t.distanceToSquared(p[man]); if (dd < mejor) { mejor = dd; c.copy(t); hay = true } }
      if (!hay) c.copy(p[20])
      normal.subVectors(c, p[man]); normal.addScaledVector(hacia, -normal.dot(hacia))
      if (normal.lengthSq() < 1e-6) normal.subVectors(p[cod], p[mun]).cross(hacia)
      if (normal.lengthSq() < 1e-6) normal.set(0, -1, 0)
      const palma = this.palma[lado].lerp(normal.normalize(), 0.35)
      palma.addScaledVector(hacia, -palma.dot(hacia)); if (palma.lengthSq() < 1e-6) palma.copy(normal); palma.normalize()
      ancho.crossVectors(palma, hacia).normalize()
      const I = lado === 0 ? 'I' : 'D', s = lado === 0 ? 1 : -1
      this.poner('palma' + I, c.lerpVectors(p[mun], p[man], 0.58), palma, ancho, 0.041, 0.017, 0.052)
      this.poner('pulgar' + I, c.lerpVectors(p[mun], p[man], 0.62).addScaledVector(ancho, s * 0.046).addScaledVector(hacia, 0.012), palma, ancho, 0.027, 0.0135, 0.017)
      u.subVectors(p[ded], p[man]); w.crossVectors(palma, u)
      this.poner('dedos' + I, c.lerpVectors(p[man], p[ded], 0.5), palma, w, 0.037, 0.0135, u.length() * 0.5 + 0.012)
    }
    // Cabeza y cara: mira hacia donde apunta el pecho
    arriba.subVectors(p[22], p[21]).normalize(); izq.addScaledVector(arriba, -izq.dot(arriba))
    if (izq.lengthSq() < 1e-6) izq.set(1, 0, 0); izq.normalize(); frente.crossVectors(izq, arriba).normalize()
    this.poner('cabeza', p[22], arriba, izq, 0.086, 0.11, 0.099)
    this.poner('mandibula', c.copy(p[22]).addScaledVector(arriba, -0.055).addScaledVector(frente, 0.022), arriba, izq, 0.066, 0.062, 0.078)
    this.poner('pelo', c.copy(p[22]).addScaledVector(arriba, 0.024).addScaledVector(frente, -0.02), arriba, izq, 0.09, 0.098, 0.1)
    this.poner('nariz', c.copy(p[22]).addScaledVector(frente, 0.1).addScaledVector(arriba, -0.012), arriba, izq, 0.014, 0.024, 0.018)
    this.poner('orejaI', c.copy(p[22]).addScaledVector(izq, 0.087).addScaledVector(arriba, -0.006), arriba, izq, 0.011, 0.026, 0.017)
    this.poner('orejaD', c.copy(p[22]).addScaledVector(izq, -0.087).addScaledVector(arriba, -0.006), arriba, izq, 0.011, 0.026, 0.017)
    this.poner('ojoI', c.copy(p[22]).addScaledVector(frente, 0.087).addScaledVector(izq, 0.033).addScaledVector(arriba, 0.014), arriba, izq, 0.013, 0.008, 0.008)
    this.poner('ojoD', c.copy(p[22]).addScaledVector(frente, 0.087).addScaledVector(izq, -0.033).addScaledVector(arriba, 0.014), arriba, izq, 0.013, 0.008, 0.008)
  }
  liberar() { for (const g of this.geos) g.dispose(); this.nada.dispose() }
}

function tatami() {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const g = c.getContext('2d')!
  g.fillStyle = '#2a3435'; g.fillRect(0, 0, 1024, 1024)
  // Colchonetas de 1 x 2 metros (8 m de lado en total)
  g.strokeStyle = '#1a2122'; g.lineWidth = 3
  for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x += 2) {
    const px = (x + (y % 2)) * 128
    g.fillStyle = (x + y) % 4 < 2 ? '#2f3a3b' : '#283233'
    g.fillRect(px, y * 128, 256, 128); g.strokeRect(px, y * 128, 256, 128)
  }
  // Desvanecer hacia el borde para que el piso no termine en una línea dura
  const r = g.createRadialGradient(512, 512, 250, 512, 512, 512)
  r.addColorStop(0, 'rgba(14,17,18,0)'); r.addColorStop(1, 'rgba(14,17,18,1)')
  g.fillStyle = r; g.fillRect(0, 0, 1024, 1024)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return t
}

function etiqueta(texto: string) {
  const c = document.createElement('canvas'); c.width = 224; c.height = 84
  const g = c.getContext('2d')!
  g.font = '700 30px system-ui, sans-serif'; const ancho = Math.min(200, Math.max(84, g.measureText(texto).width + 44))
  // Píldora clara, del color de tu figura, para que se lea como tuya aunque quede delante del rival
  g.fillStyle = 'rgba(236,235,230,0.94)'; g.beginPath(); g.roundRect(112 - ancho / 2, 4, ancho, 44, 22); g.fill()
  // Punta hacia abajo: señala la cabeza de tu figura
  g.beginPath(); g.moveTo(101, 46); g.lineTo(123, 46); g.lineTo(112, 66); g.closePath(); g.fill()
  g.fillStyle = '#14181a'; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 112, 27)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
  const s = new Sprite(new SpriteMaterial({ map: t, depthTest: false, transparent: true }))
  s.scale.set(0.56, 0.21, 1); s.center.set(0.5, 0.2); s.renderOrder = 10
  return s
}

// Interpolación suave entre cuadros clave (Catmull-Rom con extremos fijos)
function mezclar(cuadros: Cuadro[], t: number, salida: Float32Array) {
  const n = cuadros.length
  if (n === 1) { salida.set(cuadros[0]); return }
  const i = Math.min(n - 2, Math.max(0, Math.floor(t))), u = Math.min(1, Math.max(0, t - i))
  const p0 = cuadros[Math.max(0, i - 1)], p1 = cuadros[i], p2 = cuadros[i + 1], p3 = cuadros[Math.min(n - 1, i + 2)]
  const u2 = u * u, u3 = u2 * u
  for (let k = 0; k < salida.length; k++) {
    salida[k] = 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u3)
  }
  // El piso manda: ningún punto baja de su propio radio
  for (let p = 0; p < 2; p++) for (let j = 0; j < 25; j++) { const y = p * 75 + j * 3 + 1; if (salida[y] < RADIOS[j] * 0.6) salida[y] = RADIOS[j] * 0.6 }
}

const POR_CUADRO = 0.55, PAUSA_INICIO = 0.7, PAUSA_FINAL = 1.3

// La elección de "Piel" se recuerda entre posiciones y, si el navegador lo permite, entre visitas
let pielElegida: boolean | null = null
function preferenciaPiel() {
  if (pielElegida === null) { try { pielElegida = localStorage.getItem('bjj-figura') !== '0' } catch { pielElegida = true } }
  return pielElegida
}
function guardarPiel(v: boolean) { pielElegida = v; try { localStorage.setItem('bjj-figura', v ? '1' : '0') } catch { /* sin almacenamiento */ } }

// Atajos de teclado: actúan sobre un solo visor, el último que tocaste o el primero que se ve en pantalla
const visores: HTMLElement[] = []
let preferido: HTMLElement | null = null
const seVe = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 40 && r.top < window.innerHeight - 40 }
/** Sólo girar la cámara sirve en una posición fija; los demás atajos buscan un visor con movimiento. */
const visorActivo = (girar: boolean) => { const sirve = (el: HTMLElement) => seVe(el) && (girar || el.dataset.animado === 'si'); return preferido && sirve(preferido) ? preferido : visores.find(sirve) }
/** Lo que se escribe o se elige con el teclado no es un atajo. */
function escribiendo(e: KeyboardEvent, visor: HTMLElement) {
  const t = e.target instanceof Element ? e.target : null
  if (!t) return false
  if (t.closest('textarea, select, [contenteditable], input:not([type="range"])')) return true
  if (t.matches('input[type="range"]') && !visor.contains(t)) return true
  // Espacio ya sirve para pulsar botones y elegir en el mapa
  return e.key === ' ' && !!t.closest('button, a, summary, [role="button"], .react-flow__node, .react-flow__edge')
}

const TRAMOS = { captura: 'captura de GrappleMap', adaptado: 'captura adaptada a mano', interpolado: 'interpolado entre dos posiciones', procedural: 'calculado sobre una pose real', empalme: 'fundido entre dos pasos' } as const

export default function Escena3D({ clip, alto = 320 }: { clip: Clip; alto?: number }) {
  const caja = useRef<HTMLDivElement>(null), marco = useRef<HTMLDivElement>(null)
  const estado = useRef({ t: 0, corre: true, velocidad: 1, espera: PAUSA_INICIO, fin: 0, piel: preferenciaPiel(), giro: 0, reiniciar: () => {}, girar: () => {}, acercar: (_f: number) => {} })
  const quieto = useRef(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [corre, setCorre] = useState(!quieto.current)
  const [lento, setLento] = useState(false)
  const [piel, setPiel] = useState(preferenciaPiel)
  const [pos, setPos] = useState(0)
  const [fallo, setFallo] = useState(false)
  const total = clip.crudo?.length ?? clip.f.length
  const marcas = clip.marcas
  const paso = marcas ? Math.max(0, marcas.reduce((u, m, i) => (m.t <= pos + 1e-3 ? i : u), 0)) : 0
  const animado = total > 1
  const tramo = clip.tramos?.find((x) => pos >= x.desde - 1e-3 && pos <= x.hasta + 1e-3 && (x.tipo === 'empalme' || pos < x.hasta || x.hasta === total - 1))
  const clases = [...new Set(clip.tramos?.map((x) => x.tipo))]

  useEffect(() => { estado.current.corre = corre }, [corre])
  useEffect(() => { estado.current.velocidad = lento ? 0.4 : 1 }, [lento])
  useEffect(() => { estado.current.piel = piel; guardarPiel(piel) }, [piel])

  useEffect(() => {
    const el = caja.current!
    const cuadros = clip.crudo ? clip.crudo.map(completar) : clip.f.map(decodificar)
    let renderer: WebGLRenderer
    try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }) } catch { setFallo(true); return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap
    renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = SRGBColorSpace
    el.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'

    const escena = new Scene()
    // Luz de ambiente suave para que la piel y la tela no se vean planas
    const pmrem = new PMREMGenerator(renderer); const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    escena.environment = ambiente; escena.environmentIntensity = 0.42
    const camara = new PerspectiveCamera(32, 1, 0.1, 60)
    escena.add(new HemisphereLight(new Color('#dfe8ea'), new Color('#161b1c'), 1.05))
    const sol = new DirectionalLight(new Color('#fff0dc'), 2.4)
    sol.position.set(2.6, 5.5, 2.2); sol.castShadow = true
    sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5; sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02
    Object.assign(sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 })
    escena.add(sol)
    const contra = new DirectionalLight(new Color('#7db3ff'), 0.9); contra.position.set(-3, 2.4, -3.2); escena.add(contra)

    const texturaPiso = tatami()
    const piso = new Mesh(new CircleGeometry(clip.crudo ? Math.max(4, (clip.ancho ?? 0) / 2 + 2.6) : 4, 64), new MeshStandardMaterial({ map: texturaPiso, roughness: 0.9, metalness: 0, transparent: true }))
    piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; escena.add(piso)
    const aro = new Mesh(new RingGeometry(2.35, 2.38, 96), new MeshStandardMaterial({ color: '#3a4647', roughness: 1 }))
    aro.rotation.x = -Math.PI / 2; aro.position.y = 0.002; escena.add(aro)

    const matTu = new MeshStandardMaterial({ color: COLOR_TU, roughness: 0.5, metalness: 0.04 })
    const matRival = new MeshStandardMaterial({ color: COLOR_RIVAL, roughness: 0.56, metalness: 0.04 })
    const figuras = [new Figura(clip.yo === 0 ? matTu : matRival), new Figura(clip.yo === 1 ? matTu : matRival)]
    for (const f of figuras) escena.add(f.grupo)
    // Las mismas dos personas "con piel": rashguard, shorts y spats del color de cada uno
    const telas: Material[] = []
    const tela = (color: string, roughness: number) => { const m = new MeshStandardMaterial({ color, roughness, metalness: 0.02 }); telas.push(m); return m }
    // Kurt lleva su conjunto negro: rashguard de manga corta con escamas grises en las mangas, loto en el pecho y dragón
    // en la espalda; short con paneles de escamas, y leggings negros. Los tatuajes siguen en la piel que queda a la vista.
    const PIEL_TU = '#e3b391', anis = renderer.capabilities.getMaxAnisotropy()
    const tatu = tatuajes(PIEL_TU, anis), tinta = conjunto(anis)
    const impresa = (mapa: Texture, roughness = 0.6) => { const m = new MeshStandardMaterial({ map: mapa, roughness, metalness: 0.02 }); telas.push(m); return m }
    const pielTu = tela(PIEL_TU, 0.6), tatuTu = impresa(tatu.manga), negro = tela('#131316', 0.56), escamas = impresa(tinta.manga, 0.62), dorso = impresa(tinta.torso, 0.56)
    const ropaTu: Ropa = {
      piel: pielTu, torso: negro, abdomen: impresa(tinta.abdomen, 0.56), pecho: dorso, espalda: dorso,
      hombroI: impresa(tinta.hombro, 0.62), hombroD: impresa(tinta.hombro, 0.62), mangaI: escamas, mangaD: escamas,
      brazoI: tatuTu, anteI: tatuTu, brazoD: tatuTu, anteD: tatuTu, pierna: tela('#17191b', 0.5),
      shorts: negro, shortI: impresa(tinta.shortI, 0.66), shortD: impresa(tinta.shortD, 0.66), pelo: tela('#3b2d25', 0.85), ojo: tela('#16181a', 0.4),
    }
    const pielRival = tela('#c99a79', 0.62), rash = tela(COLOR_RIVAL, 0.6), cortoRival = tela('#7c3127', 0.7)
    const ropaRival: Ropa = {
      piel: pielRival, torso: rash, abdomen: rash, pecho: rash, hombroI: rash, hombroD: rash, mangaI: rash, mangaD: rash, brazoI: pielRival, brazoD: pielRival,
      anteI: pielRival, anteD: pielRival, pierna: pielRival, shorts: cortoRival, shortI: cortoRival, shortD: cortoRival, pelo: tela('#191512', 0.85), ojo: tela('#16181a', 0.4),
    }
    const conPiel = [new FiguraPiel(clip.yo === 0 ? ropaTu : ropaRival), new FiguraPiel(clip.yo === 1 ? ropaTu : ropaRival)]
    for (const f of conPiel) escena.add(f.grupo)
    const rotulo = etiqueta(NOMBRE); escena.add(rotulo)

    // Encuadre: centro y radio de todo el movimiento
    const min = new Vector3(Infinity, Infinity, Infinity), max = new Vector3(-Infinity, -Infinity, -Infinity), p = new Vector3()
    for (const c of cuadros) for (let k = 0; k < c.length; k += 3) { p.set(c[k], c[k + 1], c[k + 2]); min.min(p); max.max(p) }
    const centro = new Vector3().addVectors(min, max).multiplyScalar(0.5)
    const sigue = !!clip.crudo
    if (sigue) { min.set(Infinity, Infinity, Infinity); max.set(-Infinity, -Infinity, -Infinity); const c1 = cuadros[0]; for (let k = 0; k < c1.length; k += 3) { p.set(c1[k], c1[k + 1], c1[k + 2]); min.min(p); max.max(p) } centro.addVectors(min, max).multiplyScalar(0.5) }
    const radio = sigue ? 1.12 : Math.max(0.8, max.distanceTo(min) / 2)
    const foco = new Vector3(), salto = new Vector3()
    const c0 = cuadros[0]
    // Vista inicial de lado: perpendicular a la línea entre los dos torsos
    const entre = new Vector3(c0[75 + 60] - c0[60], 0, c0[75 + 62] - c0[62])
    const lado = entre.lengthSq() > 0.01 ? new Vector3(-entre.z, 0, entre.x).normalize() : new Vector3(0, 0, 1)
    const controles = new OrbitControls(camara, renderer.domElement)
    controles.enablePan = false; controles.enableZoom = false; controles.enableDamping = true; controles.dampingFactor = 0.08
    controles.maxPolarAngle = Math.PI / 2 - 0.04; controles.minDistance = 0.9; controles.maxDistance = 14
    controles.autoRotate = !quieto.current; controles.autoRotateSpeed = 0.9
    let tocado = false, encuadrado = false
    // El gesto vertical sigue desplazando la página; el horizontal gira la cámara
    renderer.domElement.style.touchAction = 'pan-y'
    const soltar = () => { controles.autoRotate = false; tocado = true }
    controles.addEventListener('start', soltar)
    const encuadrar = () => {
      const aspecto = Math.max(0.3, el.clientWidth / Math.max(1, el.clientHeight))
      const fovV = (camara.fov * Math.PI) / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * aspecto)
      const dist = (radio * 0.98) / Math.sin(Math.min(fovV, fovH) / 2)
      controles.target.copy(centro)
      camara.position.copy(centro).addScaledVector(lado, dist * Math.cos(0.3)).add(new Vector3(0, dist * Math.sin(0.3), 0))
      controles.update()
    }
    const medir = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'
      camara.aspect = w / h; camara.updateProjectionMatrix()
      // La primera medida válida puede llegar tarde (por ejemplo, dentro de una ventana que aún se abre)
      if (!encuadrado || !tocado) { encuadrar(); encuadrado = true }
    }
    medir()
    estado.current.reiniciar = () => { controles.autoRotate = false; encuadrar() }
    // Media vuelta alrededor de los dos, corta y suave
    estado.current.girar = () => { controles.autoRotate = false; tocado = true; estado.current.giro = Math.PI }
    estado.current.acercar = (f: number) => {
      controles.autoRotate = false; tocado = true
      const hacia = camara.position.clone().sub(controles.target); const dist = Math.min(14, Math.max(0.9, hacia.length() * f))
      camara.position.copy(controles.target).addScaledVector(hacia.normalize(), dist); controles.update()
    }
    const observador = new ResizeObserver(medir); observador.observe(el)

    const actual = new Float32Array(150), cabeza = new Vector3(), brazo = new Vector3(), ARRIBA = new Vector3(0, 1, 0)
    const e = estado.current
    e.t = 0; e.espera = PAUSA_INICIO; e.fin = 0; e.giro = 0
    let previo = performance.now(), cuadro = 0, ultimoAviso = -1
    const pintar = (ahora: number) => {
      cuadro = requestAnimationFrame(pintar)
      const dt = Math.max(0, Math.min((ahora - previo) / 1000, 0.1)); previo = ahora
      if (e.corre && animado) {
        if (e.espera > 0) e.espera -= dt
        else if (e.t >= total - 1) {
          // Fin del recorrido: una pausa para ver la posición final y vuelve a empezar
          e.fin += dt
          if (e.fin >= PAUSA_FINAL) { e.fin = 0; e.t = 0; e.espera = PAUSA_INICIO }
        } else e.t = Math.min(total - 1, e.t + (dt / POR_CUADRO) * e.velocidad)
      }
      mezclar(cuadros, e.t, actual)
      figuras[0].grupo.visible = figuras[1].grupo.visible = !e.piel; conPiel[0].grupo.visible = conPiel[1].grupo.visible = e.piel
      if (e.piel) { conPiel[0].colocar(actual, 0, 75); conPiel[1].colocar(actual, 75, 0) } else { figuras[0].colocar(actual, 0); figuras[1].colocar(actual, 75) }
      figuras[clip.yo === 0 ? 0 : 1].cabeza(actual, clip.yo === 0 ? 0 : 75, cabeza)
      rotulo.position.set(cabeza.x, cabeza.y + 0.13, cabeza.z)
      if (sigue) {
        // La cámara acompaña a los dos: sigue el punto medio de sus torsos, con suavidad
        foco.set((actual[60] + actual[135]) / 2, Math.max(0.35, (actual[61] + actual[136]) / 2), (actual[62] + actual[137]) / 2)
        salto.subVectors(foco, controles.target).multiplyScalar(Math.min(1, dt * 3.2))
        controles.target.add(salto); camara.position.add(salto)
      }
      if (e.giro > 0) {
        const paso = quieto.current ? e.giro : Math.min(e.giro, dt * Math.PI / 0.35); e.giro -= paso
        brazo.subVectors(camara.position, controles.target).applyAxisAngle(ARRIBA, paso)
        camara.position.addVectors(controles.target, brazo)
      }
      controles.update()
      renderer.render(escena, camara)
      const aviso = Math.round(e.t * 20)
      if (aviso !== ultimoAviso) { ultimoAviso = aviso; setPos(e.t) }
    }
    cuadro = requestAnimationFrame(pintar)

    return () => {
      cancelAnimationFrame(cuadro); observador.disconnect(); controles.removeEventListener('start', soltar); controles.dispose()
      for (const f of figuras) f.liberar()
      for (const f of conPiel) f.liberar()
      for (const m of telas) m.dispose()
      for (const t of [...Object.values(tatu), ...Object.values(tinta)]) t.dispose()
      piso.geometry.dispose(); (piso.material as Material).dispose(); aro.geometry.dispose(); (aro.material as Material).dispose()
      texturaPiso.dispose(); matTu.dispose(); matRival.dispose(); rotulo.material.map?.dispose(); rotulo.material.dispose()
      ambiente.dispose(); pmrem.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    }
  }, [clip, total, animado])

  const alternar = () => { const e = estado.current; if (!corre && e.t >= total - 1) { e.t = 0; e.espera = 0; e.fin = 0 } setCorre(!corre) }
  const mover = (v: number) => { const e = estado.current, t = Math.min(total - 1, Math.max(0, v)); e.t = t; e.espera = 0; e.fin = 0; setPos(t); setCorre(false) }
  // El instante exacto vive en «estado»; el de React va redondeado
  const cuadroA = (d: number) => { const t = estado.current.t; mover(d > 0 ? Math.floor(t + 1e-3) + 1 : Math.ceil(t - 1e-3) - 1) }
  const irPaso = (i: number) => { if (marcas) mover(marcas[Math.min(marcas.length - 1, Math.max(0, i))].t + (i > 0 ? 0.5 : 0)) }
  const atajo = useRef<(e: KeyboardEvent) => void>(() => {})
  atajo.current = (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ) return
    const k = e.key.toLowerCase()
    if (visorActivo(k === 'r') !== marco.current || escribiendo(e, marco.current!)) return
    if (k === 'r') { if (!e.repeat) estado.current.girar() }
    else if (k === ' ') { if (!e.repeat) alternar() }
    else if (k === 's') { if (!e.repeat) setLento(!lento) }
    else if (k === 'arrowleft' || k === 'arrowright') { const d = k === 'arrowright' ? 1 : -1; if (e.shiftKey && marcas) irPaso(paso + d); else cuadroA(d) }
    else return
    e.preventDefault()
  }
  useEffect(() => {
    const el = marco.current
    if (!el) return
    const tecla = (e: KeyboardEvent) => atajo.current(e), tocar = () => { preferido = el }
    visores.push(el); window.addEventListener('keydown', tecla); el.addEventListener('pointerdown', tocar); el.addEventListener('focusin', tocar)
    return () => { visores.splice(visores.indexOf(el), 1); if (preferido === el) preferido = null; window.removeEventListener('keydown', tecla); el.removeEventListener('pointerdown', tocar); el.removeEventListener('focusin', tocar) }
  }, [fallo])

  if (fallo) return <p className="p-6 text-center text-sm text-tenue">Este navegador no pudo abrir la vista 3D.</p>

  return (
    <div ref={marco} data-animado={animado ? 'si' : 'no'}>
      <div ref={caja} className="escena3d" style={{ height: alto }} role="img"
        aria-label={`Animación en 3D de dos personas. Movimiento de referencia: ${clip.src.join(', ')}. Arrastra para girar la cámara.`} />
      {marcas && (
        <div className="border-t border-linea px-3 py-2">
          <p className="mb-1.5 text-sm"><span className="text-tenue">Paso {paso + 1} de {marcas.length}:</span> <b>{marcas[paso].nombre}</b>{marcas[paso].rival ? <span className="text-tenue"> (lo hace el rival)</span> : null}</p>
          <ol className="pasos" aria-label="Pasos del camino">
            {marcas.map((m, i) => <li key={m.id + i}><button aria-current={i === paso} title={m.nombre} onClick={() => irPaso(i)}>{i + 1}</button></li>)}
          </ol>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-linea px-3 py-2">
        {animado && <>
          <button className="boton-mini" title="Espacio" onClick={alternar}>{corre ? 'Pausar' : 'Reproducir'}</button>
          <span className={`linea ${clip.tramos ? 'con-tramos' : ''}`}>
            {clip.tramos && <span className="linea-pista" aria-hidden="true">
              {clip.tramos.map((x) => <i key={x.desde} className={`tramo ${x.tipo}`} style={{ left: `${(x.desde / (total - 1)) * 100}%`, width: `${((x.hasta - x.desde) / (total - 1)) * 100}%` }} />)}
              {marcas?.slice(1).map((m) => <i key={m.id + m.t} className="corte" style={{ left: `${(m.t / (total - 1)) * 100}%` }} />)}
            </span>}
            <input type="range" min={0} max={total - 1} step={0.01} value={pos} aria-label="Avance de la animación" aria-valuetext={`Cuadro ${Math.round(pos) + 1} de ${total}${tramo ? `, ${TRAMOS[tramo.tipo]}` : ''}`} title="Flechas: cuadro anterior o siguiente"
              onChange={(ev) => mover(Number(ev.target.value))} />
          </span>
          <button className="boton-mini !min-w-0" aria-pressed={lento} title="Cámara lenta (S)" onClick={() => setLento(!lento)}>Lento</button>
        </>}
        <button className="boton-mini !min-w-0" aria-pressed={piel} title="Muestra los cuerpos con anatomía, ropa, manos, pies y cara" onClick={() => setPiel(!piel)}>Piel</button>
        <button className="boton-mini !min-w-0" aria-label="Acercar la cámara" title="Acercar" onClick={() => estado.current.acercar(0.8)}>+</button>
        <button className="boton-mini !min-w-0" aria-label="Alejar la cámara" title="Alejar" onClick={() => estado.current.acercar(1.25)}>−</button>
        <button className="boton-mini !min-w-0" onClick={() => estado.current.reiniciar()}>Centrar</button>
        <button className="boton-mini !min-w-0" title="Mira desde el otro lado (R)" onClick={() => estado.current.girar()}>Girar 180°</button>
        {!animado && <span className="text-xs text-tenue">Posición fija</span>}
        {clip.tramos && <span className="linea-leyenda">
          {clases.map((k) => <span key={k} className={tramo?.tipo === k ? 'ahora' : ''}><i className={`tramo ${k}`} />{TRAMOS[k][0].toUpperCase() + TRAMOS[k].slice(1)}</span>)}
          {marcas && marcas.length > 1 && <span><i className="corte" />Cambio de paso</span>}
        </span>}
        {animado && <span className="atajos">Espacio: pausa · ← →: cuadro{marcas ? ' · Shift + ← →: paso' : ''} · S: lento · R: girar</span>}
      </div>
    </div>
  )
}
