import { useMemo, useState, type ReactNode } from 'react'
import { alterno } from './Modelo'
import Escena3D from './Escena3D'
import { caminoHasta, encadenar } from './camino'
import { CATEGORIAS, type Seleccion } from './Grafo'
import Medidor from './Medidor'
import Tatami, { BotonPlan } from './Tatami'
import Visual from './Visual'
import { clipArista, NOMBRE } from './anim'
import { origenDe } from './origen'
import {
  DIFICULTAD, NIVELES, SERIES, TIPOS, aristaPorId, aristas, cumple, fuentePorId, intervalo, muestraBaja, nodoPorId, num, pct,
  type Arista, type Evidencia, type Filtros,
} from './datos'

interface Props { seleccion: Seleccion; filtros: Filtros; ir: (s: Seleccion) => void; volver?: () => void; ruta: Seleccion[] }

const Bloque = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="border-t border-linea pt-4">
    <h3 className="mb-2 text-[15px] font-semibold">{titulo}</h3>
    {children}
  </section>
)

function Rama({ a, ir, origen = false }: { a: Arista; ir: Props['ir']; origen?: boolean }) {
  return (
    <button className="rama" onClick={() => ir({ clase: 'arista', id: a.id })}>
      <i className="punto" style={{ background: TIPOS[a.tipo].color }} title={TIPOS[a.tipo].nombre} />
      <span className="text-sm">{a.nombre}</span>
      <span className="text-sm tabular-nums">{a.tasa_exito_adcc === null ? '' : pct(a.tasa_exito_adcc)}</span>
      <span className="col-start-2 text-xs text-tenue">{TIPOS[a.tipo].nombre}, {origen ? `desde ${nodoPorId.get(a.source)!.nombre}` : `hacia ${nodoPorId.get(a.target)!.nombre}`}</span>
      <span className="text-right text-xs text-tenue">{a.tasa_exito_adcc === null ? '' : `ADCC, n=${a.evidencia_adcc.intentos}`}</span>
    </button>
  )
}

const Ramas = ({ lista, ir, origen, vacio }: { lista: Arista[]; ir: Props['ir']; origen?: boolean; vacio: string }) =>
  lista.length ? <div className="-mx-2">{lista.map((a) => <Rama key={a.id} a={a} ir={ir} origen={origen} />)}</div> : <p className="text-sm text-tenue">{vacio}</p>

function Tasa({ nombre, color, tasa, ev }: { nombre: string; color: string; tasa: number | null; ev: Evidencia }) {
  const conteo = ev.intentos !== null && ev.exitos !== null
  const ic = conteo ? intervalo(ev.exitos!, ev.intentos!) : null
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-2 text-sm"><i className="punto" style={{ background: color }} />{nombre}</span>
        <span className={tasa === null ? 'text-sm text-tenue' : 'text-xl font-semibold'}>{tasa === null ? 'Sin dato' : pct(tasa)}</span>
      </div>
      {tasa !== null && (
        <div className="relative my-1.5 h-2 rounded-full bg-realce" title={ic ? `Intervalo de confianza de 95%: ${pct(ic[0])} a ${pct(ic[1])}` : undefined}>
          <div className="h-2 rounded-full" style={{ width: `${tasa}%`, background: color, opacity: ev.nivel === 'estimacion' ? 0.4 : 1 }} />
          {ic && <div className="absolute -top-[3px] h-[14px] border-x-2 border-texto" style={{ left: `${ic[0]}%`, width: `${Math.max(1, ic[1] - ic[0])}%` }}><div className="mt-[6px] h-[2px] bg-texto" /></div>}
        </div>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-tenue">
        {conteo && <span className="tabular-nums">{ev.exitos} de {ev.intentos} intentos{ic ? `, rango probable ${num(Math.round(ic[0]))} a ${pct(Math.round(ic[1]))}` : ''}</span>}
        <span className={`insignia ${ev.nivel === 'estimacion' ? 'alerta' : ''}`}>{NIVELES[ev.nivel]}</span>
        {muestraBaja(ev.intentos) && <span className="insignia alerta">Muestra baja</span>}
      </div>
      <p className="mt-1 text-xs text-tenue">{ev.alcance}</p>
    </div>
  )
}

/** Animación corrida desde «De pie, neutral» hasta lo seleccionado, por el camino que se fue tocando en el árbol. */
function Camino({ ruta, filtros, ir, abierto }: { ruta: Seleccion[]; filtros: Filtros; ir: Props['ir']; abierto: boolean }) {
  const { pasos, completados } = useMemo(() => caminoHasta(ruta, filtros), [ruta, filtros])
  const [abre, setAbre] = useState(abierto)
  // El movimiento sólo se arma y se dibuja cuando el bloque está abierto
  const clip = useMemo(() => (abre ? encadenar(pasos) : null), [pasos, abre])
  if (pasos.length < 2) return null
  const llave = pasos.map((p) => p.id).join('>')
  return (
    <details className="camino" open={abre} key={llave} onToggle={(e) => setAbre(e.currentTarget.open)}>
      <summary>Camino completo desde de pie <span className="text-tenue">({pasos.length} pasos)</span></summary>
      {abre && clip && <CaminoCuerpo clip={clip} pasos={pasos} completados={completados} ir={ir} />}
    </details>
  )
}
function CaminoCuerpo({ clip, pasos, completados, ir }: { clip: NonNullable<ReturnType<typeof encadenar>>; pasos: Arista[]; completados: number; ir: Props['ir'] }) {
  return (
    <>
      <Escena3D clip={clip} alto={340} />
      <ol className="space-y-1 border-t border-linea px-3 py-2.5 text-sm">
        {pasos.map((p, i) => (
          <li key={p.id + i} className="flex gap-2">
            <span className="w-5 shrink-0 text-right tabular-nums text-tenue">{i + 1}</span>
            <button className="enlace text-left" onClick={() => ir({ clase: 'arista', id: p.id })}>{p.nombre}</button>
            {p.actor === 'rival' && <span className="text-xs text-tenue">rival</span>}
          </li>
        ))}
      </ol>
      <p className="border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">
        {completados > 0 ? `No tocaste ${completados === 1 ? 'el primer paso' : `los primeros ${completados} pasos`} en el árbol, así que ${completados === 1 ? 'lo completé' : 'los completé'} con el camino más corto. ` : ''}
        Cada tramo es un movimiento de GrappleMap{pasos.some((p) => { const c = clipArista(p.id); return c && origenDe(c) !== 'captura' }) ? ', salvo los que llevan aviso en su ficha (interpolados, adaptados o calculados)' : ''}; entre uno y otro el visor funde las dos posiciones, y ese empalme no es una captura.
      </p>
    </>
  )
}

/** Anaconda y D'arce se confunden: mismo candado, entrada opuesta. */
const GEMELAS: [string, string, string][] = [
  ['Por dónde entra tu brazo', 'Por el lado del cuello', 'Por debajo de la axila'],
  ['Por dónde sale', 'Por la axila', 'Junto al cuello'],
  ['Dónde cierras el figure-four', 'Abajo, junto a su axila', 'Arriba, sobre su nuca'],
  ['Cómo se termina', 'Rodando hacia el brazo atrapado (gator roll)', 'Sin rodar: cadera abajo y caminas hacia sus piernas'],
  ['Cuándo aparece', 'Estás frente a su cabeza: front headlock, turtle, después de tu sprawl', 'Estás a su costado y mete underhook: side control, half guard, turtle'],
]
function AnacondaDarce({ esta }: { esta: string }) {
  const col = (t: string) => (t === esta ? 'font-semibold' : 'text-tenue')
  return (
    <Bloque titulo="Anaconda o D'arce: la diferencia">
      <p className="text-sm leading-relaxed">Las dos atrapan cabeza y un brazo con el mismo candado de figure-four. Cambia por dónde entra tu brazo: <b>anaconda entra por el cuello, D'arce entra por la axila</b>. Por eso las manos cierran en lados opuestos.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead><tr className="border-b border-linea"><th className="py-1.5 pr-2 font-normal text-tenue"></th><th className={`py-1.5 pr-2 ${col('anaconda')}`}>Anaconda</th><th className={`py-1.5 ${col('darce')}`}>D'arce</th></tr></thead>
          <tbody>{GEMELAS.map(([q, an, da]) => <tr key={q} className="border-b border-linea align-top"><td className="py-1.5 pr-2 text-tenue">{q}</td><td className={`py-1.5 pr-2 ${col('anaconda')}`}>{an}</td><td className={`py-1.5 ${col('darce')}`}>{da}</td></tr>)}</tbody>
        </table>
      </div>
    </Bloque>
  )
}

function DetalleArista({ a, filtros, ir, ruta }: { a: Arista; filtros: Filtros; ir: Props['ir']; ruta: Seleccion[] }) {
  const destino = nodoPorId.get(a.target)!, origen = nodoPorId.get(a.source)!
  const siguientes = aristas.filter((x) => x.source === a.target && cumple(x, filtros))
  const refs = [...new Set([...a.evidencia_adcc.fuentes, ...a.evidencia_ibjjf.fuentes])]
  return (
    <>
      <header>
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <span className="insignia gap-1.5"><i className="punto" style={{ background: TIPOS[a.tipo].color }} />{TIPOS[a.tipo].nombre}</span>
          <span className="insignia">{DIFICULTAD[a.dificultad]}</span>
          {a.actor === 'rival' ? <span className="insignia">Acción del rival</span> : <BotonPlan clave={a.id} />}
        </div>
        <h2 className="text-2xl font-semibold leading-tight">{a.nombre}</h2>
        {alterno(a.tecnica) && <p className="-mt-1 text-sm text-tenue">{alterno(a.tecnica)}</p>}
        <p className="mt-1 text-sm text-tenue">
          De <button className="enlace" onClick={() => ir({ clase: 'nodo', id: a.source })}>{origen.nombre}</button> a{' '}
          <button className="enlace" onClick={() => ir({ clase: 'nodo', id: a.target })}>{destino.nombre}</button>
        </p>
      </header>
      <Visual key={a.id} id={a.id} visualRef={a.visual_ref} />
      <Camino ruta={ruta} filtros={filtros} ir={ir} abierto={false} />
      {a.blanco === false && <p className="text-sm leading-relaxed"><span className="insignia alerta mr-2">Fuera del foco de cinturón blanco</span>{a.blanco_nota}</p>}
      <p className="text-[15px] leading-relaxed">{a.notas}</p>
      {(a.tecnica === 'anaconda' || a.tecnica === 'darce') && <AnacondaDarce esta={a.tecnica} />}
      {a.desgaste && (
        <Bloque titulo="Qué tanto cansa">
          <div className="space-y-1.5"><Medidor quien={NOMBRE} valor={a.desgaste.tu} /><Medidor quien="Rival" valor={a.desgaste.rival} /></div>
          <p className="mt-2 text-sm leading-relaxed">{a.desgaste.motivo}</p>
          <p className="mt-2"><span className="insignia alerta">Estimación de criterio, no medida</span></p>
        </Bloque>
      )}
      <Bloque titulo="Tasa de éxito en competencia">
        {a.tecnica ? (
          <div className="space-y-4">
            <Tasa nombre="ADCC" color={SERIES.adcc.color} tasa={a.tasa_exito_adcc} ev={a.evidencia_adcc} />
            <Tasa nombre="IBJJF No-Gi, finales" color={SERIES.ibjjf_nogi.color} tasa={a.tasa_exito_ibjjf} ev={a.evidencia_ibjjf} />
            <p className="text-xs text-tenue">La tasa es de la técnica en general, no de esta ruta. ADCC es la referencia; IBJJF No-Gi va como comparación. Son competidores de élite.</p>
          </div>
        ) : <p className="text-sm text-tenue">Sin dato público para esta acción. No se muestra una estimación.</p>}
      </Bloque>
      {a.actor === 'tu' && <Bloque titulo="Mi Tatami"><Tatami key={a.id} a={a} /></Bloque>}
      <Bloque titulo={a.actor === 'rival' ? 'Qué hace el rival' : 'Cómo suele responder el rival'}>
        <p className="text-sm leading-relaxed">{a.reaccion_oponente}</p>
      </Bloque>
      <Bloque titulo="Siguientes ramas">
        <Ramas lista={siguientes} ir={ir} vacio={destino.categoria === 'final' ? 'La acción termina en finalización.' : 'Ninguna rama cumple los filtros activos.'} />
      </Bloque>
      {refs.length > 0 && (
        <Bloque titulo="Fuentes">
          <ul className="space-y-1 text-xs">
            {refs.map((r) => { const f = fuentePorId.get(r)!; return <li key={r}><a className="enlace" href={f.urls[0]} target="_blank" rel="noreferrer">{f.nombre}</a></li> })}
          </ul>
        </Bloque>
      )}
    </>
  )
}

function DetalleNodo({ id, filtros, ir, ruta }: { id: string; filtros: Filtros; ir: Props['ir']; ruta: Seleccion[] }) {
  const n = nodoPorId.get(id)!
  const salen = aristas.filter((a) => a.source === id && cumple(a, filtros))
  const llegan = aristas.filter((a) => a.target === id && cumple(a, filtros))
  const rival = salen.filter((a) => a.actor === 'rival')
  return (
    <>
      <header>
        <div className="mb-2 flex flex-wrap items-center gap-1.5"><span className="insignia">{CATEGORIAS[n.categoria]}</span><BotonPlan clave={`nodo:${n.id}`} /></div>
        <h2 className="text-2xl font-semibold leading-tight">{n.nombre}</h2>
        <p className="mt-2 text-[15px] leading-relaxed">{n.descripcion}</p>
      </header>
      {n.categoria === 'final' && <Camino ruta={ruta} filtros={filtros} ir={ir} abierto />}
      <Visual key={n.id} id={`nodo:${n.id}`} visualRef={n.visual_ref} />
      {n.categoria !== 'final' && <Camino ruta={ruta} filtros={filtros} ir={ir} abierto={false} />}
      <p className="text-[15px] leading-relaxed"><strong className="font-semibold">Clave:</strong> {n.clave}</p>
      {n.categoria !== 'final' && <Bloque titulo="Tus opciones"><Ramas lista={salen.filter((a) => a.actor === 'tu')} ir={ir} vacio="Ninguna acción cumple los filtros activos." /></Bloque>}
      {rival.length > 0 && <Bloque titulo="Reacciones del rival"><Ramas lista={rival} ir={ir} vacio="" /></Bloque>}
      {llegan.length > 0 && <Bloque titulo="Cómo se llega"><Ramas lista={llegan} ir={ir} origen vacio="" /></Bloque>}
    </>
  )
}

export default function Detalle({ seleccion, filtros, ir, volver, ruta }: Props) {
  const a = seleccion.clase === 'arista' ? aristaPorId.get(seleccion.id) : undefined
  return (
    <div className="space-y-4 p-5">
      {volver && <button className="enlace text-sm" onClick={volver}>Volver al paso anterior</button>}
      {a ? <DetalleArista a={a} filtros={filtros} ir={ir} ruta={ruta} /> : <DetalleNodo id={seleccion.id} filtros={filtros} ir={ir} ruta={ruta} />}
    </div>
  )
}
