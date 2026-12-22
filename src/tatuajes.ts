import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/**
 * Tatuajes de estilo tradicional americano dibujados por código: contorno negro grueso y paleta corta
 * (rojo, amarillo, verde, azul y negro). Devuelve texturas de piel para la manga, el pecho y el abdomen.
 */
const NEGRO = '#161514', ROJO = '#b4261d', AMARILLO = '#e2a72a', VERDE = '#2f6e3d', AZUL = '#24527d', HUESO = '#efe3cf'
type G = CanvasRenderingContext2D

function trazo(g: G, relleno: string | null, grosor = 5) {
  if (relleno) { g.fillStyle = relleno; g.fill() }
  g.lineWidth = grosor; g.strokeStyle = NEGRO; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke()
}
function en(g: G, x: number, y: number, giro: number, escala: number, dibujo: () => void) {
  g.save(); g.translate(x, y); g.rotate(giro); g.scale(escala, escala); dibujo(); g.restore()
}
function hoja(g: G, x: number, y: number, giro: number) {
  en(g, x, y, giro, 1, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(16, -16, 40, 0); g.quadraticCurveTo(16, 16, 0, 0); trazo(g, VERDE, 4); g.beginPath(); g.moveTo(4, 0); g.lineTo(34, 0); trazo(g, null, 2.5) })
}
function rosa(g: G) {
  hoja(g, 22, 12, 0.5); hoja(g, -22, 12, Math.PI - 0.5); hoja(g, 0, 26, Math.PI / 2)
  g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); trazo(g, ROJO)
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.26) * 9, Math.sin(i * 1.26) * 9, 19 - i * 2.6, i * 1.26 - 0.4, i * 1.26 + 2.1); trazo(g, null, 3.5) }
  g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); trazo(g, AMARILLO, 3)
}
function corazon(g: G) {
  g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-52, -6, -30, -46, 0, -18); g.bezierCurveTo(30, -46, 52, -6, 0, 30); trazo(g, ROJO)
  g.beginPath(); g.moveTo(-46, -4); g.quadraticCurveTo(0, 14, 46, -4); g.lineTo(46, 12); g.quadraticCurveTo(0, 30, -46, 12); g.closePath(); trazo(g, HUESO, 4)
}
function ancla(g: G) {
  g.beginPath(); g.arc(0, -34, 8, 0, Math.PI * 2); trazo(g, null, 6)
  g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 34); g.moveTo(-18, -12); g.lineTo(18, -12); trazo(g, null, 8)
  g.beginPath(); g.arc(0, 8, 28, 0.15, Math.PI - 0.15); trazo(g, null, 8)
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, 6); g.lineTo(s * 24, 22); g.lineTo(s * 38, 22); g.closePath(); trazo(g, AZUL, 4) }
}
function estrella(g: G, r = 20) {
  g.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
  g.closePath(); trazo(g, AMARILLO, 4)
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); trazo(g, null, 2) }
}
function daga(g: G) {
  g.beginPath(); g.moveTo(0, 58); g.lineTo(-9, -10); g.lineTo(9, -10); g.closePath(); trazo(g, '#c9d0d2')
  g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -8); trazo(g, null, 2)
  g.beginPath(); g.roundRect(-24, -18, 48, 9, 4); trazo(g, AMARILLO, 4)
  g.beginPath(); g.roundRect(-6, -44, 12, 27, 3); trazo(g, ROJO, 4)
  g.beginPath(); g.arc(0, -49, 7, 0, Math.PI * 2); trazo(g, AMARILLO, 4)
}
function golondrina(g: G) {
  g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-34, -40, -62, -26); g.quadraticCurveTo(-36, -10, -16, 12); g.closePath(); trazo(g, AZUL)
  g.beginPath(); g.moveTo(6, 0); g.quadraticCurveTo(34, -40, 62, -26); g.quadraticCurveTo(36, -10, 16, 12); g.closePath(); trazo(g, AZUL)
  g.beginPath(); g.moveTo(-5, 20); g.lineTo(-16, 52); g.lineTo(0, 34); g.lineTo(16, 52); g.lineTo(5, 20); g.closePath(); trazo(g, AZUL)
  g.beginPath(); g.ellipse(0, 6, 13, 22, 0, 0, Math.PI * 2); trazo(g, HUESO)
  g.beginPath(); g.arc(0, -18, 11, 0, Math.PI * 2); trazo(g, ROJO)
  g.beginPath(); g.moveTo(-3, -28); g.lineTo(0, -38); g.lineTo(3, -28); g.closePath(); trazo(g, AMARILLO, 3)
}
function aguila(g: G) {
  for (const s of [-1, 1]) for (let i = 5; i >= 0; i--) {
    en(g, s * 16, -6, s * (-0.05 - i * 0.14), 1, () => { g.beginPath(); g.ellipse(s * (58 + i * 7), 0, 52 + i * 6, 13, 0, 0, Math.PI * 2); trazo(g, i % 2 ? '#7a4a22' : AMARILLO, 4.5) })
  }
  for (let i = -2; i <= 2; i++) en(g, i * 8, 44, i * 0.22, 1, () => { g.beginPath(); g.ellipse(0, 20, 8, 26, 0, 0, Math.PI * 2); trazo(g, '#7a4a22', 4) })
  g.beginPath(); g.ellipse(0, 12, 26, 40, 0, 0, Math.PI * 2); trazo(g, '#5c3517')
  g.beginPath(); g.arc(0, -34, 19, 0, Math.PI * 2); trazo(g, HUESO)
  g.beginPath(); g.moveTo(-8, -30); g.lineTo(0, -8); g.lineTo(8, -30); g.closePath(); trazo(g, AMARILLO, 4)
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 8, -39, 2.6, 0, Math.PI * 2); g.fillStyle = NEGRO; g.fill() }
}
function telarana(g: G) {
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); trazo(g, null, 3) }
  for (const r of [14, 28, 42]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i * Math.PI) / 4, b = a - Math.PI / 8; g.quadraticCurveTo(Math.cos(b) * r * 0.78, Math.sin(b) * r * 0.78, Math.cos(a) * r, Math.sin(a) * r) } trazo(g, null, 3) }
}

function lienzo(w: number, h: number, piel: string): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d')!; g.fillStyle = piel; g.fillRect(0, 0, w, h)
  return [c, g]
}
function textura(c: HTMLCanvasElement, anis: number) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = anis
  return t
}
/** Dibuja también las copias a izquierda y derecha, para que el motivo cruce la costura de la textura. */
function envolver(g: G, w: number, x: number, y: number, giro: number, escala: number, dibujo: (g: G) => void) {
  for (const dx of [-w, 0, w]) en(g, x + dx, y, giro, escala, () => dibujo(g))
}
const sombra = (g: G, x: number, y: number, rx: number, ry: number, a = 0.16) => {
  const r = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); r.addColorStop(0, `rgba(120,66,40,${a})`); r.addColorStop(1, 'rgba(120,66,40,0)')
  g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y); g.fillStyle = r; g.beginPath(); g.arc(x, y, Math.max(rx, ry), 0, Math.PI * 2); g.fill(); g.restore()
}

export function tatuajes(piel: string, anis = 8) {
  // Manga: envuelve el brazo. x = alrededor, y = del hombro (arriba) a la muñeca (abajo)
  const [cm, gm] = lienzo(512, 512, piel)
  const manga: [number, number, number, number, (g: G) => void][] = [
    [120, 110, 0.15, 1.9, rosa], [380, 120, -0.2, 1.5, golondrina], [250, 290, 0.1, 1.6, ancla], [480, 300, 0.2, 1.5, corazon],
    [110, 400, -0.25, 1.5, daga], [370, 440, 0, 1.6, telarana], [250, 40, 0, 1.2, (g) => estrella(g, 22)], [10, 250, 0, 1.2, (g) => estrella(g, 22)], [240, 470, 0, 1.1, (g) => estrella(g, 22)],
  ]
  for (const [x, y, giro, s, d] of manga) envolver(gm, 512, x, y, giro, s, d)
  gm.fillStyle = NEGRO
  for (let i = 0; i < 90; i++) { gm.beginPath(); gm.arc((i * 197) % 512, (i * 331) % 512, 2.6, 0, Math.PI * 2); gm.fill() }

  // Pecho: textura de esfera. El frente queda en x = 1/4 del ancho.
  const [cp, gp] = lienzo(1024, 512, piel)
  for (const s of [-1, 1]) { sombra(gp, 256 + s * 70, 300, 75, 34); gp.beginPath(); gp.arc(256 + s * 78, 268, 5, 0, Math.PI * 2); gp.fillStyle = '#a8694f'; gp.fill() }
  sombra(gp, 256, 250, 10, 90, 0.14)
  en(gp, 256, 205, 0, 1.05, () => aguila(gp))
  for (const s of [-1, 1]) { en(gp, 256 + s * 128, 150, s * 0.5, 0.62, () => golondrina(gp)); en(gp, 256 + s * 178, 250, 0, 0.7, () => estrella(gp, 22)) }
  en(gp, 768, 230, 0, 1.5, () => { rosa(gp) }); en(gp, 768, 330, 0, 1.0, () => daga(gp))

  // Abdomen: textura de cilindro. El frente queda en la costura (x = 0).
  const [ca, ga] = lienzo(512, 256, piel)
  for (const dx of [0, 512]) { sombra(ga, dx, 128, 8, 128, 0.2); for (const y of [50, 110, 170]) for (const s of [-1, 1]) sombra(ga, dx + s * 34, y, 30, 6, 0.16); ga.beginPath(); ga.arc(dx, 214, 4.5, 0, Math.PI * 2); ga.fillStyle = '#8f5a42'; ga.fill() }
  envolver(ga, 512, 0, 110, 0, 0.95, corazon); envolver(ga, 512, 0, 128, 0, 0.9, daga)
  envolver(ga, 512, 96, 80, 0.3, 0.7, golondrina); envolver(ga, 512, 416, 80, -0.3, 0.7, golondrina)
  envolver(ga, 512, 256, 120, 0, 1.25, ancla); envolver(ga, 512, 170, 180, 0, 0.8, (g) => estrella(g, 22)); envolver(ga, 512, 342, 180, 0, 0.8, (g) => estrella(g, 22))

  return { manga: textura(cm, anis), pecho: textura(cp, anis), abdomen: textura(ca, anis) }
}
