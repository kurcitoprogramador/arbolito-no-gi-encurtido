import { useRef, useState, type ReactNode } from 'react'
import { clavesDe, enlaceVideo, incrustado, miniatura, puedeIncrustar, reloj, type Video } from './anim'

/** Minuto de un video: salta dentro del reproductor si se puede incrustar; si no, abre YouTube en ese momento. */
function Minuto({ id, s, ir, children }: { id: string; s: number; ir: (s: number) => void; children?: ReactNode }) {
  return puedeIncrustar
    ? <button type="button" className="minuto" onClick={() => ir(s)} aria-label={`Ver desde el minuto ${reloj(s)}`}>{reloj(s)}{children}</button>
    : <a className="minuto" href={enlaceVideo(id, s)} target="_blank" rel="noreferrer" aria-label={`Abrir en YouTube en el minuto ${reloj(s)}`}>{reloj(s)}{children}</a>
}

/**
 * Un video real con sus conceptos y consejos minuto a minuto.
 * Si la app se abrió con el lanzador local, el video se reproduce aquí mismo y cada minuto salta a ese momento.
 * Abierta como archivo o como artefacto, YouTube no deja incrustar el reproductor y cada minuto se abre en YouTube.
 */
export function Tarjeta({ v, abierto = false, marcas }: { v: Video; abierto?: boolean; marcas?: [number, string][] }) {
  const [sinImagen, setSinImagen] = useState(false)
  const [desde, setDesde] = useState<number | null>(null)
  const caja = useRef<HTMLElement>(null)
  const c = clavesDe(v.id)
  const puntos = c ? c.puntos.filter(([s]) => (v.s ? s >= v.s : true) && (v.hasta ? s < v.hasta : true)) : []
  const ir = (s: number) => { setDesde(s); caja.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }
  const mini = (
    <>
      {!sinImagen && <img src={miniatura(v.id)} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setSinImagen(true)} />}
      <span className="video-play" aria-hidden="true" />
      <span className="video-tiempo">{v.s ? `desde ${reloj(v.s)}` : v.len}</span>
    </>
  )
  const datos = (
    <span className="min-w-0">
      <span className="block text-sm font-medium leading-snug">{v.t}</span>
      <span className="mt-0.5 block text-xs text-tenue">{v.by}{v.es ? ', en español' : ''}{v.s ? `, ${v.len}` : ''}</span>
      {v.cap && <span className="mt-0.5 block text-xs text-tenue">{v.cap}</span>}
    </span>
  )
  return (
    <article className="video-caja" ref={caja}>
      {puedeIncrustar ? (
        <>
          {desde !== null
            ? <div className="video-marco"><iframe key={desde} src={incrustado(v.id, desde, v.hasta && v.hasta > desde ? v.hasta : undefined)} title={v.t} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
            : <button type="button" className="video-mini video-grande" onClick={() => setDesde(v.s ?? 0)} aria-label={`Reproducir aquí: ${v.t}`}>{mini}</button>}
          <div className="mt-2">{datos}</div>
        </>
      ) : (
        <a className="video" href={enlaceVideo(v.id, v.s)} target="_blank" rel="noreferrer"><span className="video-mini">{mini}</span>{datos}</a>
      )}
      {marcas && marcas.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{marcas.map(([s, n]) => <Minuto key={s} id={v.id} s={s} ir={ir}> {n}</Minuto>)}</p>}
      {puntos.length > 0 && c && (
        <details className="claves" open={abierto}>
          <summary>Conceptos y consejos, minuto a minuto ({puntos.length})</summary>
          <p className="mt-1.5 text-xs leading-snug text-tenue">Explica: {c.quien}.{c.idioma === 'en' ? ' El video está en inglés; este resumen, en español.' : ''}{c.aviso ? ` ${c.aviso}` : ''}</p>
          <ol>{puntos.map(([s, x]) => <li key={s}><Minuto id={v.id} s={s} ir={ir} /><span>{x}</span></li>)}</ol>
        </details>
      )}
    </article>
  )
}

/** Videos reales de YouTube con sus consejos. */
export default function Videos({ lista, max = 2 }: { lista: Video[]; max?: number }) {
  if (!lista.length) return null
  const ver = lista.slice(0, max)
  const conClaves = ver.some((v) => clavesDe(v.id))
  return (
    <section aria-label="Videos reales">
      <h3 className="mb-2 text-[15px] font-semibold">Ejemplo real en video</h3>
      <div className="space-y-3">{ver.map((v, i) => <Tarjeta key={v.id + (v.s ?? '')} v={v} abierto={i === 0} />)}</div>
      <p className="mt-2 text-xs leading-snug text-tenue">
        {puedeIncrustar
          ? 'El video se reproduce aquí mismo con el reproductor de YouTube y necesita internet. Toca un minuto para saltar a ese momento.'
          : 'Para ver el video aquí dentro, abre la app con el archivo «Abrir BJJ» de su carpeta. Abierta de otra forma, YouTube no deja incrustar su reproductor y cada minuto se abre en YouTube.'}
        {conClaves ? ' Los consejos son un resumen propio hecho con los subtítulos automáticos, no una transcripción: el minuto sirve para comprobarlo.' : ''}
        {ver.some((v) => !clavesDe(v.id)) ? ' Los videos sin lista de consejos fueron elegidos por título y canal; no los vi completos.' : ''}
      </p>
    </section>
  )
}
