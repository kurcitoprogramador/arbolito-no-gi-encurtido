import { useRef } from 'react'
import fotosJson from '../data/fotos.json'

export interface FotoDatos { archivo: string; pie: string; autor: string; licencia: string; pagina: string }
const fotos = fotosJson.fotos as Record<string, FotoDatos>
const mapa = fotosJson.mapa as Record<string, string>
// Vite convierte cada imagen en una URL de datos, así el HTML final no depende de archivos externos.
const urls = import.meta.glob('../fotos/*.{jpg,jpeg,png}', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>

/** Busca la foto de un nodo o acción; si no hay, la de su escena. */
export const fotoDe = (id: string, visualRef: string): FotoDatos | undefined => fotos[mapa[id] ?? mapa[visualRef]]

export default function Foto({ foto }: { foto: FotoDatos }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const url = urls[`../fotos/${foto.archivo}`]
  if (!url) return null
  const credito = (
    <span>{foto.pie} Foto: {foto.autor}, <a className="enlace" href={foto.pagina} target="_blank" rel="noreferrer">{foto.licencia}, Wikimedia Commons</a>.</span>
  )
  return (
    <figure className="overflow-hidden rounded-lg border border-linea bg-fondo">
      <button className="block w-full cursor-zoom-in" aria-label={`Ampliar foto: ${foto.pie}`} onClick={() => dialogo.current?.showModal()}>
        <img src={url} alt={foto.pie} className="block max-h-[320px] w-full object-contain" />
      </button>
      <figcaption className="border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">{credito}</figcaption>
      <dialog ref={dialogo} className="foto-grande" aria-label={foto.pie} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <img src={url} alt={foto.pie} />
        <div className="flex items-start justify-between gap-4 p-3 text-sm text-tenue">
          {credito}
          <button className="boton-mini flex-none" onClick={() => dialogo.current?.close()}>Cerrar</button>
        </div>
      </dialog>
    </figure>
  )
}
