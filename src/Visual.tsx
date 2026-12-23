import { useState } from 'react'
import Escena3D, { COLOR_RIVAL, COLOR_TU } from './Escena3D'
import Foto, { fotoDe } from './Foto'
import Videos from './Video'
import { clipArista, clipNodo, videosDeId, type Clip, NOMBRE } from './anim'
import { origenDe } from './origen'
import { aristaPorId, nodoPorId } from './datos'

const Leyenda = () => (
  <span className="flex gap-3">
    <span className="flex items-center gap-1.5"><i className="punto" style={{ background: COLOR_TU }} />{NOMBRE}</span>
    <span className="flex items-center gap-1.5"><i className="punto" style={{ background: COLOR_RIVAL }} />Rival</span>
  </span>
)

/**
 * Lo visual de un nodo ("nodo:id") o de una acción: animación 3D, video real y foto.
 * Si la acción no tiene movimiento en GrappleMap, muestra la posición de partida y la de llegada, sin inventar el recorrido.
 */
export default function Visual({ id, visualRef, alto, sinVideo = false }: { id: string; visualRef: string; alto?: number; sinVideo?: boolean }) {
  const esNodo = id.startsWith('nodo:')
  const arista = esNodo ? undefined : aristaPorId.get(id)
  const directo = esNodo ? clipNodo(id.slice(5)) : clipArista(id)
  const extremos: [string, Clip][] = !directo && arista
    ? ([[`Partida: ${nodoPorId.get(arista.source)!.nombre}`, clipNodo(arista.source)], [`Llegada: ${nodoPorId.get(arista.target)!.nombre}`, clipNodo(arista.target)]] as [string, Clip | undefined][])
        .filter((x): x is [string, Clip] => !!x[1])
    : []
  const [cual, setCual] = useState(0)
  const clip = directo ?? extremos[cual]?.[1]
  const foto = fotoDe(id, visualRef)
  const videos = sinVideo ? [] : videosDeId(id)

  return (
    <div className="space-y-4">
      {clip && (
        <figure className="overflow-hidden rounded-lg border border-linea bg-fondo">
          {!directo && extremos.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto border-b border-linea p-2" role="group" aria-label="Posición mostrada">
              {extremos.map(([nombre], n) => <button key={nombre} className="filtro !h-7 !text-xs" aria-pressed={n === cual} onClick={() => setCual(n)}>{nombre}</button>)}
            </div>
          )}
          <Escena3D key={`${id}:${cual}`} clip={clip} alto={alto} />
          <figcaption className="space-y-1 border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">
            <span className="flex flex-wrap items-center justify-between gap-2"><Leyenda /><span>Arrastra para girar la cámara</span></span>
            <span className="block">
              {directo
                ? <>{origenDe(clip) === 'procedural' ? 'Pose de partida' : 'Movimiento de referencia'} de <a className="enlace" href="https://github.com/Eelis/GrappleMap" target="_blank" rel="noreferrer">GrappleMap</a> (dominio público): {clip.src.join(', ')}. {clip.nota ?? 'Puede ser una variante distinta a la descrita.'}</>
                : <>GrappleMap no trae esta transición exacta. Ves la posición de partida y la de llegada, sin recorrido inventado. El video muestra la técnica completa.</>}
            </span>
          </figcaption>
        </figure>
      )}
      <Videos lista={videos} />
      {foto && <Foto foto={foto} />}
    </div>
  )
}
