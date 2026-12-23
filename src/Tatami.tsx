import { useRef, useState } from 'react'
import { alternarPlan, anotarIntento, deshacerIntento, enPlan, estadoSincronia, exportar, guardarNota, importar, NOTA_MAXIMA, registrosDe, useBitacora } from './bitacora'
import { NOMBRE } from './anim'
import { eliteDe } from './Modelo'
import { N0, pct, tasaPersonal, type Arista } from './datos'

const p0 = (v: number) => pct(Math.round(v))
const ELITE = '#338ced', MIO = '#ff9dbf'

/** Fila de 0 a 100%: rango en franja, valor en marca vertical y, si hay, lo observado en punto. */
function Fila({ nombre, color, valor, rango, punto, detalle }: { nombre: string; color: string; valor: number; rango: [number, number]; punto?: number | null; detalle: string }) {
  return (
    <div className="tatami-fila">
      <span className="flex items-baseline justify-between gap-2 text-sm"><span className="flex items-center gap-2"><i className="punto" style={{ background: color }} />{nombre}</span><strong className="font-semibold tabular-nums">{p0(valor)}</strong></span>
      <span className="tatami-barra" role="img" aria-label={`${nombre}: ${p0(valor)}, rango de ${p0(rango[0])} a ${p0(rango[1])}`}>
        <i className="tatami-rango" style={{ left: `${rango[0]}%`, width: `${rango[1] - rango[0]}%`, background: color }} />
        <i className="tatami-media" style={{ left: `${valor}%`, background: color }} />
        {punto != null && <i className="tatami-punto" style={{ left: `${punto}%` }} />}
      </span>
      <span className="text-xs text-tenue">{detalle}</span>
    </div>
  )
}

/** Bitácora de una acción: conteo rápido, nota y comparación con la élite. */
export default function Tatami({ a }: { a: Arista }) {
  useBitacora()
  const { k, n, ultimo, nota } = registrosDe(a.id)
  const [texto, setTexto] = useState<string | null>(null) // null: sin editar, se ve la nota guardada
  const elite = eliteDe(a.tecnica), t = tasaPersonal(k, n, elite?.ajustada ?? null)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className="tatami-boton bien" onClick={() => anotarIntento(a.id, true)}>+ Éxito</button>
        <button className="tatami-boton" onClick={() => anotarIntento(a.id, false)}>+ Fallo / Frenado</button>
        <button className="boton-mini !min-w-0" disabled={!n} onClick={() => deshacerIntento(a.id)}>Deshacer último</button>
      </div>
      <p className="text-sm tabular-nums" aria-live="polite">{n ? <><strong className="font-semibold">{k} de {n}</strong> te salieron ({p0(t.observada!)}). Último: {ultimo![1] ? 'salió' : 'te frenaron'}, {new Date(ultimo![0]).toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}.</> : 'Todavía no anotas intentos de esta acción.'}</p>
      <div className="space-y-2.5">
        {elite
          ? <Fila nombre="Élite ADCC" color={ELITE} valor={elite.ajustada} rango={elite.ic} punto={(100 * elite.k) / elite.n} detalle={`${elite.k} de ${elite.n} intentos, tasa ajustada. Rango de Wilson: ${p0(elite.ic[0])} a ${p0(elite.ic[1])}`} />
          : <p className="text-xs text-tenue">Élite ADCC: sin dato público para esta acción.</p>}
        {n > 0
          ? <Fila nombre="Mi Tatami" color={MIO} valor={t.media} rango={t.creible} punto={t.observada} detalle={`${k} de ${n}, tasa estimada. Rango creíble: ${p0(t.creible[0])} a ${p0(t.creible[1])}. Sólo con tu conteo (Wilson): ${p0(t.wilson![0])} a ${p0(t.wilson![1])}`} />
          : <p className="text-xs text-tenue">Mi Tatami: anota un intento y aparece tu estimación.</p>}
      </div>
      <details className="text-xs leading-relaxed text-tenue">
        <summary className="cursor-pointer">Cómo se calcula</summary>
        <p className="mt-1.5">
          Punto blanco: lo observado. Marca: lo estimado. Franja: rango del 95%. Tu estimación parte de {elite ? `la tasa ajustada de ADCC (${p0(t.prior)})` : 'un 50% neutro, Beta(2, 2), porque no hay dato de ADCC'} como si fueran {N0} intentos prestados, y cada intento tuyo le quita peso.
          {n > 0 && ` Ahora tu conteo pesa ${p0(100 * t.pesoPropio)} y el punto de partida ${p0(100 - 100 * t.pesoPropio)}.`} La cifra de ADCC es de la técnica en general y de atletas de élite; la tuya es sólo de esta acción.
        </p>
      </details>
      <label className="block text-xs text-tenue">Nota personal (opcional)
        <textarea className="tatami-nota" rows={2} maxLength={NOTA_MAXIMA} value={texto ?? nota} placeholder="Qué te funcionó o quién te frenó"
          onChange={(e) => setTexto(e.target.value)} onBlur={() => { if (texto !== null) { guardarNota(a.id, texto.trim()); setTexto(null) } }} />
      </label>
    </div>
  )
}

/** Marca una posición o una acción como parte del Plan A. */
export function BotonPlan({ clave }: { clave: string }) {
  useBitacora()
  const si = enPlan(clave)
  return <button className="boton-plan" aria-pressed={si} title={si ? 'Quitar del Plan A' : `Marcar como parte del Plan A de ${NOMBRE}`} onClick={() => alternarPlan(clave)}>{si ? 'En tu Plan A' : '+ Plan A'}</button>
}

const SINCRONIA = { pc: 'Progreso guardado en esta PC', navegador: 'Progreso guardado en este navegador', error: 'Sin conexión con el servidor local: guardado sólo en este navegador' }
/** Dónde está guardado el avance y los botones para llevarlo a otro lado. */
export function Progreso() {
  useBitacora()
  const entrada = useRef<HTMLInputElement>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const traer = async (f?: File) => {
    if (!f) return
    try { setAviso(await importar(f)) } catch (e) { setAviso(e instanceof Error ? e.message : 'No se pudo importar el archivo.') }
  }
  return (
    <div className="ml-auto flex flex-wrap items-center gap-2">
      <span className="text-xs text-tenue" role="status">{aviso ?? SINCRONIA[estadoSincronia()]}</span>
      <button className="boton-mini" onClick={exportar}>Exportar progreso (.json)</button>
      <button className="boton-mini" onClick={() => entrada.current?.click()}>Importar progreso</button>
      <input ref={entrada} type="file" accept="application/json,.json" className="hidden" tabIndex={-1} aria-label="Archivo de progreso" onChange={(e) => { void traer(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}
