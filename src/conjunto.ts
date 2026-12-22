import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/**
 * Conjunto de Kurt, dibujado por código a partir de las fotos de su ropa: rashguard negro de manga corta con
 * mangas de escamas grises, líneas rojas y grises, loto en el pecho y dragón en la espalda; short negro con
 * paneles de escamas a los costados. Ninguna imagen: todo son trazos sobre un lienzo, y el dragón y el loto
 * son dibujos propios; no se copia el logotipo ni las letras de la marca.
 *
 * Convención de las texturas (vista desde fuera, se leen al derecho):
 *  - Esfera (torso): 1024 × 512. Frente en x = 256, costado izquierdo en 512, espalda en 768.
 *  - Cilindro (abdomen y piernas del short): 512 × 256. Frente en la costura (x = 0), izquierda en 128,
 *    espalda en 256 y derecha en 384. Arriba del lienzo es arriba del cuerpo.
 */
const NEGRO = '#131316', GRIS = '#72777f', ROJO = '#a8252b', ACERO = '#8b98a5', CUERPO = '#27313b'
type G = CanvasRenderingContext2D
type P = [number, number]

function lienzo(w: number, h: number, color = NEGRO): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, w, h); g.lineJoin = 'round'; g.lineCap = 'round'
  return [c, g]
}
function textura(c: HTMLCanvasElement, anis: number, rx = 1, ry = 1) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.wrapT = RepeatWrapping; t.anisotropy = anis; t.repeat.set(rx, ry)
  return t
}
const poli = (g: G, pts: P[], relleno: string) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = relleno; g.fill() }
const linea = (g: G, pts: P[], color: string, grosor: number) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = color; g.lineWidth = grosor; g.stroke() }
/** Franja que se afila hacia el final, como los cortes grises del estampado. */
function filo(g: G, a: P, b: P, ancho: number, color = GRIS) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * ancho, ny = (dx / l) * ancho
  poli(g, [[a[0] - nx / 2, a[1] - ny / 2], [a[0] + nx / 2, a[1] + ny / 2], b], color)
}

/** Loseta de escamas: filas de medias lunas solapadas, que se repite sin costura. */
function losetaEscamas(): HTMLCanvasElement {
  const W = 32, H = 10, [c, g] = lienzo(W * 4, H * 4, '#2b2e33')
  for (let f = 6; f >= -2; f--) for (let k = -1; k <= 5; k++) {
    const x = k * W + (f & 1 ? W / 2 : 0), y = f * H
    const luz = g.createLinearGradient(0, y, 0, y + W / 2); luz.addColorStop(0, '#30343a'); luz.addColorStop(1, '#4f555e')
    g.beginPath(); g.arc(x, y, W / 2, 0, Math.PI); g.closePath(); g.fillStyle = luz; g.fill()
    g.beginPath(); g.arc(x, y, W / 2, 0.08, Math.PI - 0.08); g.strokeStyle = '#6d747e'; g.lineWidth = 1.5; g.stroke()
  }
  return c
}

/** Flor de loto en contorno, como el emblema del pecho y de la pretina. */
function loto(g: G, x: number, y: number, s: number, color: string) {
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 2.4
  const petalo = (giro: number, largo: number, ancho: number) => {
    g.save(); g.rotate(giro); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-ancho, -largo * 0.5, 0, -largo); g.quadraticCurveTo(ancho, -largo * 0.5, 0, 0); g.stroke(); g.restore()
  }
  petalo(-1.25, 25, 8); petalo(1.25, 25, 8); petalo(-0.64, 28, 10); petalo(0.64, 28, 10); petalo(0, 32, 11)
  g.beginPath(); g.moveTo(0, -38); g.lineTo(0, -54); g.stroke()
  g.beginPath(); g.arc(0, 9, 2, 0, Math.PI * 2); g.fill()
  g.restore()
}

/** Curva suave que pasa por todos los puntos (Catmull-Rom), con n muestras por tramo. */
function curva(pts: P[], n: number): P[] {
  const s: P[] = [], q = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) {
    const t = j / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2)
    const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
    s.push([f(0), f(1)])
  }
  s.push(pts[pts.length - 1]); return s
}

/**
 * Dragón oriental de la espalda. Coordenadas propias: unos 150 de ancho por 270 de alto, centrado en 0,0.
 * Cabeza arriba a la izquierda con la boca abierta; el cuerpo sube, cruza por arriba, baja por la derecha,
 * vuelve por el centro y termina abajo en una cola con llamas.
 */
function dragon(g: G) {
  const guia: P[] = [[-60, -50], [-34, -80], [-2, -114], [42, -110], [80, -66], [79, -12], [44, 26], [-6, 40], [-46, 64], [-42, 102], [-4, 118], [30, 134]]
  const e = curva(guia, 14), N = e.length - 1
  const tan = (i: number): P => { const a = e[Math.max(0, i - 1)], b = e[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  const grosor = (i: number) => { const t = i / N; return 2.5 + 14.5 * Math.pow(1 - t, 0.85) + 3 * Math.exp(-((t - 0.16) ** 2) / 0.012) }
  // lomo = lado de las púas; panza = el otro
  const lado = (i: number, k: number): P => { const [tx, ty] = tan(i), w = grosor(i) * k; return [e[i][0] + ty * w, e[i][1] - tx * w] }

  // Cola: llamas que salen del último tramo
  const [cx, cy] = e[N], [ctx, cty] = tan(N)
  for (const [giro, largo] of [[-0.9, 26], [-0.35, 36], [0.2, 30], [0.75, 22]] as const) {
    const c = Math.cos(giro), s = Math.sin(giro), dx = ctx * c - cty * s, dy = ctx * s + cty * c
    g.beginPath(); g.moveTo(cx - dy * 4, cy + dx * 4); g.quadraticCurveTo(cx + dx * largo * 0.5 - dy * 9, cy + dy * largo * 0.5 + dx * 9, cx + dx * largo, cy + dy * largo)
    g.quadraticCurveTo(cx + dx * largo * 0.4 + dy * 4, cy + dy * largo * 0.4 - dx * 4, cx + dy * 4, cy - dx * 4); g.closePath()
    g.fillStyle = '#34414d'; g.fill(); g.strokeStyle = ACERO; g.lineWidth = 1.2; g.stroke()
  }
  // Patas con garras, del lado de la panza
  for (const [f, abre] of [[0.2, 1], [0.34, -1], [0.6, 1], [0.72, -1]] as const) {
    const i = Math.round(N * f), [tx, ty] = tan(i), b = lado(i, -0.8), nx = -ty, ny = tx
    const codo: P = [b[0] + nx * 11 + tx * abre * 6, b[1] + ny * 11 + ty * abre * 6], mano: P = [codo[0] + nx * 8 - tx * abre * 9, codo[1] + ny * 8 - ty * abre * 9]
    linea(g, [b, codo, mano], CUERPO, 7); linea(g, [b, codo, mano], ACERO, 1.3)
    for (const a of [-0.7, 0, 0.7]) { const c = Math.cos(a), s = Math.sin(a), ux = nx * c - ny * s, uy = nx * s + ny * c; filo(g, mano, [mano[0] + ux * 10, mano[1] + uy * 10], 3.2, '#c3ced8') }
  }
  // Púas del lomo, echadas hacia la cola
  for (let i = 5; i < N - 4; i += 4) {
    const [tx, ty] = tan(i), a = lado(i - 2, 0.92), b = lado(i + 2, 0.92), alto = grosor(i) * 0.75 + 4
    const punta: P = [e[i][0] + ty * (grosor(i) + alto) + tx * 6, e[i][1] - tx * (grosor(i) + alto) + ty * 6]
    poli(g, [a, punta, b], '#3b4956'); linea(g, [a, punta, b], ACERO, 1.1)
  }
  // Cuerpo
  g.beginPath(); for (let i = 0; i <= N; i++) { const p = lado(i, 1); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]) }
  for (let i = N; i >= 0; i--) { const p = lado(i, -1); g.lineTo(p[0], p[1]) }
  g.closePath(); g.fillStyle = CUERPO; g.fill(); g.strokeStyle = ACERO; g.lineWidth = 1.7; g.stroke()
  // Escamas del lomo y franjas de la panza
  for (let i = 3; i < N - 2; i += 2) {
    const [tx, ty] = tan(i), w = grosor(i), a = lado(i, 0.95), m = lado(i, -0.25)
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + m[0]) / 2 + tx * w * 0.7, (a[1] + m[1]) / 2 + ty * w * 0.7, m[0], m[1]); g.strokeStyle = '#5f6d7a'; g.lineWidth = 1; g.stroke()
    const p = lado(i, -0.95); linea(g, [m, p], '#46535f', 1)
  }
  g.beginPath(); for (let i = 0; i <= N; i++) { const p = lado(i, -0.25); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]) } g.strokeStyle = '#6c7a87'; g.lineWidth = 1; g.stroke()

  // Cabeza: +x es hacia el hocico, +y hacia la coronilla
  const [hx, hy] = e[0], [t0x, t0y] = tan(0)
  g.save(); g.translate(hx, hy); g.rotate(Math.atan2(-t0y, -t0x)); g.translate(-10, 0); g.scale(1.3, 1.3)
  const melena: [P, P, P][] = [[[-2, 15], [-34, 40], [-8, 8]], [[-6, 10], [-42, 22], [-10, 2]], [[-8, 3], [-40, 4], [-10, -5]], [[-8, -4], [-34, -16], [-6, -11]], [[2, -12], [-18, -30], [8, -13]]]
  for (const [a, punta, b] of melena) { poli(g, [a, punta, b], '#34414d'); linea(g, [a, punta, b], ACERO, 1.1) }
  // cuernos
  for (const [a, b, punta] of [[[6, 15], [0, 14], [-40, 50]], [[12, 15], [7, 15], [-22, 56]]] as [P, P, P][]) {
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + punta[0]) / 2 + 8, (a[1] + punta[1]) / 2 + 4, punta[0], punta[1]); g.quadraticCurveTo((b[0] + punta[0]) / 2 - 2, (b[1] + punta[1]) / 2 - 4, b[0], b[1]); g.closePath()
    g.fillStyle = '#5a6875'; g.fill(); g.strokeStyle = '#b6c2cd'; g.lineWidth = 1.1; g.stroke()
  }
  // bigotes
  g.strokeStyle = ACERO; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(40, 6); g.bezierCurveTo(64, 20, 58, 48, 34, 58); g.stroke()
  g.beginPath(); g.moveTo(36, -1); g.bezierCurveTo(60, -4, 70, -30, 52, -50); g.stroke()
  // mandíbula de abajo, abierta
  g.beginPath(); g.moveTo(-8, -6); g.lineTo(10, -3); g.lineTo(32, -15); g.lineTo(36, -20); g.lineTo(28, -22); g.lineTo(6, -15); g.lineTo(-6, -13); g.closePath(); g.fillStyle = CUERPO; g.fill(); g.strokeStyle = ACERO; g.lineWidth = 1.6; g.stroke()
  // cráneo y hocico
  g.beginPath(); g.moveTo(-8, 15); g.lineTo(8, 16); g.lineTo(16, 12); g.lineTo(30, 12); g.lineTo(42, 9); g.lineTo(45, 4); g.lineTo(40, 0); g.lineTo(10, -3); g.lineTo(-8, -6); g.closePath(); g.fillStyle = CUERPO; g.fill(); g.stroke()
  // dientes
  for (const x of [14, 20, 26, 32, 38]) poli(g, [[x - 2.2, -1.5], [x + 2.2, -1], [x, -7]], '#dbe3ea')
  for (const x of [15, 21, 27, 32]) { const y = -5.5 - (x - 10) * 0.52; poli(g, [[x - 2, y], [x + 2, y - 1], [x, y + 6]], '#dbe3ea') }
  // ceja, ojo y fosa nasal
  linea(g, [[8, 12], [20, 9], [26, 10]], '#b6c2cd', 1.6)
  g.beginPath(); g.ellipse(17, 6.5, 4.2, 2.3, -0.2, 0, Math.PI * 2); g.fillStyle = '#eef3f7'; g.fill()
  g.beginPath(); g.arc(17.6, 6.4, 1.2, 0, Math.PI * 2); g.fillStyle = '#101216'; g.fill()
  g.beginPath(); g.arc(40, 5.5, 1.3, 0, Math.PI * 2); g.fill()
  g.restore()
}

/** Líneas del torso: una roja fina y una gris afilada que bajan del hombro, abren hacia el costado y cierran en la cintura. */
function lineasTorso(g: G, cx: number, y0: number, y1: number, arriba: number, medio: number, abajo: number) {
  const ym = y0 + (y1 - y0) * 0.42
  for (const s of [-1, 1]) {
    linea(g, [[cx + s * arriba, y0], [cx + s * medio, ym], [cx + s * abajo, y1]], ROJO, 3.2)
    filo(g, [cx + s * (medio - 13), ym - 6], [cx + s * (arriba + 4), y0 + 34], 9)
    filo(g, [cx + s * (medio - 13), ym + 2], [cx + s * (abajo - 2), y1 - 20], 9)
    filo(g, [cx + s * (medio + 12), ym + 26], [cx + s * (abajo + 26), y1 - 4], 8)
    filo(g, [cx + s * (medio + 24), ym + 60], [cx + s * (abajo + 44), y1 - 30], 6)
  }
}

export function conjunto(anis = 8) {
  const loseta = losetaEscamas()

  // Torso (esfera): pecho al frente con el loto, dragón en la espalda
  const [ct, gt] = lienzo(1024, 512)
  lineasTorso(gt, 256, 50, 512, 48, 150, 112)
  loto(gt, 256 + 74, 214, 0.95, '#8d9198') // pecho izquierdo de Kurt
  lineasTorso(gt, 768, 50, 512, 44, 142, 104)
  gt.save(); gt.translate(764, 238); gt.scale(1.3, 0.9); dragon(gt); gt.restore()

  // Abdomen (cilindro): las líneas cierran hacia la cintura; abajo, la pretina elástica con su loto
  const [ca, ga] = lienzo(512, 256)
  const PRETINA = 222
  for (const dx of [0, 512]) for (const s of [-1, 1]) { // frente
    linea(ga, [[dx + s * 100, 0], [dx + s * 62, PRETINA]], ROJO, 3.2)
    filo(ga, [dx + s * 88, 0], [dx + s * 58, PRETINA - 30], 9); filo(ga, [dx + s * 118, 26], [dx + s * 84, PRETINA - 6], 8); filo(ga, [dx + s * 134, 70], [dx + s * 106, PRETINA - 18], 6)
  }
  for (const s of [-1, 1]) { // espalda
    linea(ga, [[256 + s * 92, 0], [256 + s * 44, PRETINA]], ROJO, 3.2)
    filo(ga, [256 + s * 80, 0], [256 + s * 44, PRETINA - 36], 9); filo(ga, [256 + s * 110, 30], [256 + s * 70, PRETINA - 8], 7)
  }
  ga.fillStyle = '#0c0c0e'; ga.fillRect(0, PRETINA, 512, 256 - PRETINA)
  for (let x = 0; x < 512; x += 4) linea(ga, [[x, PRETINA + 1], [x, 256]], '#222227', 1.4)
  for (const dx of [0, 512]) { ga.fillStyle = '#17171a'; ga.fillRect(dx - 46, PRETINA, 92, 256 - PRETINA); loto(ga, dx, 250, 0.5, '#6a6f77') }

  // Piernas del short (cilindro): panel de escamas en el costado de fuera, bordes rojos, cortes grises y marca
  const pierna = (izquierda: boolean) => {
    const [c, g] = lienzo(512, 256), fuera = izquierda ? 128 : 384, dentro = izquierda ? 384 : 128, f = izquierda ? -1 : 1 // f: hacia el frente
    poli(g, [[dentro - 42, 0], [dentro + 42, 0], [dentro, 170]], '#25272b')
    const panel: P[] = [[fuera - 96, 0], [fuera + 96, 0], [fuera + 34, 256], [fuera - 34, 256]]
    g.save(); g.beginPath(); panel.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip()
    g.fillStyle = g.createPattern(loseta, 'repeat')!; g.scale(0.62, 0.62); g.fillRect(0, 0, 900, 420); g.restore()
    linea(g, [panel[0], panel[3]], ROJO, 3.4); linea(g, [panel[1], panel[2]], ROJO, 3.4)
    for (const dx of [-512, 0, 512]) { // cortes grises del frente y uno atrás
      filo(g, [dx + fuera + f * 122, 96], [dx + fuera + f * 60, 252], 9); filo(g, [dx + fuera + f * 150, 140], [dx + fuera + f * 96, 252], 7)
      filo(g, [dx + fuera - f * 120, 120], [dx + fuera - f * 66, 252], 7)
    }
    if (izquierda) for (const dx of [0, 512]) { // en la pierna izquierda, abajo y al frente, el nombre de quien lo lleva
      g.save(); g.translate(dx - 46, 214); g.transform(1, 0, -0.22, 1, 0, 0); g.fillStyle = '#676c74'; g.textAlign = 'center'
      g.font = '800 27px "Arial Black", Arial, sans-serif'; g.fillText('KURT', 0, 0)
      g.font = '700 8.5px Arial, sans-serif'; g.fillText('·  N O - G I  ·', 0, 13); g.restore()
    }
    linea(g, [[0, 253], [512, 253]], '#2c2e33', 3)
    return c
  }

  return {
    torso: textura(ct, anis), abdomen: textura(ca, anis), shortI: textura(pierna(true), anis), shortD: textura(pierna(false), anis),
    manga: textura(loseta, anis, 4, -5), hombro: textura(loseta, anis, 6, -7), // al revés: en el brazo, el final del tubo es el codo
  }
}

/** Sólo para revisar los dibujos planos mientras se desarrolla. */
export const lienzosDePrueba = () => { const t = conjunto(1); return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.image as HTMLCanvasElement])) }
