import animJson from '../data/anim.json'
import type { Origen } from './origen'
import videosJson from '../data/videos.json'

/** f: cuadros clave codificados; yo: cuál de las dos personas eres tú; src: nombres de GrappleMap usados. */
export interface Clip {
  f: string[]; yo: number; src: string[]; nota?: string
  /** Camino completo: cuadros ya decodificados (2 x 23 x 3, Kurt primero), marcas de cada paso y ancho del recorrido en metros. */
  crudo?: Float32Array[]; marcas?: { t: number; nombre: string; id: string; rival: boolean }[]; ancho?: number
  /** De dónde sale cada trozo del camino: clip o fundido entre clips. */
  tramos?: { desde: number; hasta: number; tipo: Origen | 'empalme' }[]
}
const anim = animJson as unknown as { nodos: Record<string, Clip>; aristas: Record<string, Clip> }

export const clipNodo = (id: string): Clip | undefined => anim.nodos[id]
export const clipArista = (id: string): Clip | undefined => anim.aristas[id]

/** s y hasta: tramo exacto del video, en segundos. */
export interface Video { id: string; t: string; by: string; len: string; s?: number; hasta?: number; cap?: string; es?: boolean }
/** Conceptos y consejos de un video, resumidos con palabras propias: [segundo, texto]. */
export interface Claves { idioma: string; quien: string; aviso?: string; capitulos?: [number, string][]; puntos: [number, string][] }
const v = videosJson as unknown as {
  nota: string; nota_claves?: string; claves?: Record<string, Claves>; videos: Record<string, Video[]>; nodos: Record<string, string>; aristas: Record<string, string>
  canal: { nombre: string; url: string; dato: string; nota: string; videos: { id: string; t: string; len?: string; nota: string; marcas?: [number, string][] }[] }
}
export const canal = v.canal
export const notaVideos = v.nota
export const notaClaves = v.nota_claves ?? ''
export const clavesDe = (id: string): Claves | undefined => v.claves?.[id]
export const videosDe = (clave: string): Video[] => v.videos[clave] ?? []
/** Videos de un nodo ("nodo:id") o de una acción del árbol. */
export const videosDeId = (id: string): Video[] => videosDe((id.startsWith('nodo:') ? v.nodos[id.slice(5)] : v.aristas[id]) ?? '')

export const enlaceVideo = (id: string, s?: number) => `https://www.youtube.com/watch?v=${id}${s ? `&t=${s}s` : ''}`
/**
 * YouTube sólo deja incrustar su reproductor si la página viene de un servidor (error 153 al abrir el HTML como archivo).
 * Se activa cuando la app se abre con el lanzador local, que la sirve en http://127.0.0.1.
 */
export const puedeIncrustar = typeof location !== 'undefined' && /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\]|[a-z0-9-]+\.github\.io)$/.test(location.hostname)
export const incrustado = (id: string, desde?: number, hasta?: number) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1${desde ? `&start=${desde}` : ''}${hasta ? `&end=${hasta}` : ''}`
export const miniatura = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`
export const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Nombre que lleva tu figura en las animaciones y en las leyendas. */
export const NOMBRE = 'Kurt'
