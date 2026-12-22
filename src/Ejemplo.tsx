import { useEffect, useRef } from 'react'
import type { Seleccion } from './Grafo'
import Visual from './Visual'
import Videos from './Video'
import { clipArista, videosDe } from './anim'
import { TIPOS, aristas, intervalo, nodoPorId, num, pct, tecnicas } from './datos'

/** Ventana con el ejemplo real de una técnica de las estadísticas: animación 3D, video y dónde aparece en el árbol. */
export default function Ejemplo({ tecnica, cerrar, ir }: { tecnica: string; cerrar: () => void; ir: (s: Seleccion) => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = dialogo.current!; if (!d.open) d.showModal() }, [])
  const t = tecnicas[tecnica]
  const usos = aristas.filter((a) => a.tecnica === tecnica)
  // La acción con animación propia va primero; si ninguna tiene, se muestran sus posiciones de partida y llegada
  const principal = usos.find((a) => clipArista(a.id)) ?? usos[0]
  const propios = videosDe(tecnica)
  const a = t.adcc, ic = a.intentos && a.exitos !== null ? intervalo(a.exitos!, a.intentos) : null

  return (
    <dialog ref={dialogo} className="ejemplo" aria-labelledby="ejemplo-titulo" onClose={cerrar}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div className="flex items-start justify-between gap-4 border-b border-linea px-5 py-4">
        <div>
          <p className="text-xs text-tenue">Ejemplo real</p>
          <h2 id="ejemplo-titulo" className="text-2xl font-semibold leading-tight">{t.nombre}</h2>
          {a.tasa !== null && (
            <p className="mt-1 text-sm text-tenue">
              ADCC 2022 y 2024: {a.exitos} de {a.intentos} intentos, <strong className="font-semibold text-texto">{pct(a.tasa)}</strong>
              {ic ? `. Rango probable: ${num(Math.round(ic[0]))} a ${pct(Math.round(ic[1]))}` : ''}. Son competidores de élite, no cinturones blancos.
            </p>
          )}
        </div>
        <button className="boton-mini flex-none" onClick={() => dialogo.current?.close()}>Cerrar</button>
      </div>
      <div className="grid gap-6 p-5 lg:grid-cols-[1.25fr_1fr]">
        <div>
          {principal
            ? <Visual key={principal.id} id={principal.id} visualRef={principal.visual_ref} alto={360} sinVideo />
            : <p className="rounded-lg border border-linea p-5 text-sm leading-relaxed text-tenue">GrappleMap no incluye esta técnica, así que aquí no hay animación 3D. El video muestra la técnica completa.</p>}
        </div>
        <div className="space-y-5">
          <Videos lista={propios} max={3} />
          {usos.length > 0 ? (
            <section>
              <h3 className="mb-1 text-[15px] font-semibold">Dónde aparece en tu árbol</h3>
              <div className="-mx-2">
                {usos.map((u) => (
                  <button key={u.id} className="rama" onClick={() => { dialogo.current?.close(); ir({ clase: 'arista', id: u.id }) }}>
                    <i className="punto" style={{ background: TIPOS[u.tipo].color }} />
                    <span className="text-sm">{u.nombre}</span>
                    <span className="text-xs text-tenue">Abrir</span>
                    <span className="col-start-2 text-xs text-tenue">De {nodoPorId.get(u.source)!.nombre} a {nodoPorId.get(u.target)!.nombre}</span>
                  </button>
                ))}
              </div>
            </section>
          ) : <p className="text-sm leading-relaxed text-tenue">Esta técnica todavía no tiene una rama propia en el árbol.</p>}
        </div>
      </div>
    </dialog>
  )
}
