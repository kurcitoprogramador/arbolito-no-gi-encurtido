import { useEffect, useMemo, useRef, useState } from 'react'
import type { Seleccion } from './Grafo'
import Escena3D from './Escena3D'
import { alterno } from './Modelo'
import Videos from './Video'
import { Cifras, Fuentes } from './Guia'
import { encadenar } from './camino'
import { NOMBRE, clipArista, clipNodo, videosDeId } from './anim'
import derribosJson from '../data/derribos.json'
import { aristaPorId, aristas, contraccion, muestraBaja, nodoPorId, pct, wilson, stats, tecnicas, type Arista } from './datos'

type Ir = (s: Seleccion) => void
const d = derribosJson
const papeles = d.papeles as unknown as Record<string, [string, string]>
const logrados24 = d.bjjh24 as Record<string, number>

/** Derribos de la tabla, del que más se logra al que menos. */
const eb = contraccion(stats.orden_derribos.map((k) => ({ x: tecnicas[k].adcc.exitos!, n: tecnicas[k].adcc.intentos! })))
const filas = stats.orden_derribos
  .map((k) => { const t = tecnicas[k], a = t.adcc; return { k, t, a, ic: wilson(a.exitos!, a.intentos!), aj: eb.ajustada(a.exitos!, a.intentos!) } })
  .sort((x, y) => y.aj - x.aj)
const ESCALA = 80
const p1 = (v: number) => pct(Math.round(v * 10) / 10)
const total = stats.totales_derribos_adcc
/** La acción del árbol que muestra cada técnica. */
const aristaDe = (k: string) => { const l = aristas.filter((a) => a.tecnica === k && a.tipo === 'derribo'); return l.find((a) => ramaDe.has(a.id)) ?? l[0] }

interface Puente { mapa: string; nodo: string; pasos: string[]; texto: string }
interface NodoA { id: string; nodo: string; corto: string; tipo: string; x: number; y: number; base?: boolean; puente?: Puente }
interface Rama { de: string; a: string; arista: string; corto: string; si: string; porque: string; t?: number; dx?: number; base?: boolean; barrida?: boolean }
interface Mapa { nombre: string; raiz: string; ancho: number; alto: number; nodos: NodoA[]; ramas: Rama[]; rutas: { nombre: string; pasos: string[] }[] }
const mapas = d.sistema.mapas as unknown as Record<string, Mapa>
const nodoA = new Map(Object.values(mapas).flatMap((m) => m.nodos).map((n) => [n.id, n]))
const todas = Object.values(mapas).flatMap((m) => m.ramas)
const ramaDe = new Map(todas.map((r) => [r.arista, r]))
const mapaDe = new Map(Object.entries(mapas).flatMap(([k, m]) => m.ramas.map((r) => [r.arista, k] as const)))
const NW = 136, NH = 56
const TIPO: Record<string, string> = { pie: 'Inicio', agarre: 'Agarre', control: 'Control', piso: 'En el piso', reaccion: 'Reacción del rival', guardia: 'Guardia', final: 'Finalización', puente: 'El árbol sigue →' }

/** Trazo de una rama y el punto donde va su etiqueta. */
function trazo(r: Rama) {
  const p = nodoA.get(r.de)!, q = nodoA.get(r.a)!
  if (p.y === q.y) {
    const s = Math.sign(q.x - p.x), x1 = p.x + (s * NW) / 2, x2 = q.x - (s * NW) / 2
    return { path: `M${x1},${p.y} L${x2},${q.y}`, lx: (x1 + x2) / 2, ly: Math.abs(x2 - x1) < 100 ? p.y + NH / 2 + 15 : p.y - 17 }
  }
  const y1 = p.y + NH / 2, y2 = q.y - NH / 2, ym = (y1 + y2) / 2, t = r.t ?? 0.5, u = 1 - t
  const bez = (a0: number, a1: number, a2: number, a3: number) => u * u * u * a0 + 3 * u * u * t * a1 + 3 * u * t * t * a2 + t * t * t * a3
  const dx = r.dx ?? 0
  return { path: `M${p.x},${y1} C${p.x + dx},${ym} ${q.x + dx},${ym} ${q.x},${y2}`, lx: bez(p.x, p.x + dx, q.x + dx, q.x), ly: bez(y1, ym, ym, y2) }
}
const trazos = new Map(todas.map((r) => [r.arista, trazo(r)]))

/** Camino entre dos nodos de un mismo mapa, prefiriendo las ramas de la base. */
function rutaHasta(id: string, desde: string): string[] | null {
  const cola: [string, string[]][] = [[desde, []]], vistos = new Set([desde])
  const orden = [...todas].sort((x, y) => Number(!!y.base) - Number(!!x.base))
  while (cola.length) {
    const [n, c] = cola.shift()!
    if (n === id) return c
    for (const r of orden) if (r.de === n && !vistos.has(r.a)) { vistos.add(r.a); cola.push([r.a, [...c, r.arista]]) }
  }
  return null
}
/** Tasa de éxito en ADCC de un derribo o un barrido. */
const tasaDe = (id: string) => {
  const a = aristaPorId.get(id)!
  return a.tasa_exito_adcc !== null && (a.tipo === 'derribo' || (a.tecnica && tecnicas[a.tecnica].grupo === 'barrido')) ? a.tasa_exito_adcc : null
}

function Arbol({ mapa, inicio, camino, poner, cruzar }: { mapa: Mapa; inicio: string; camino: string[]; poner: (inicio: string, c: string[]) => void; cruzar: (n: NodoA) => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(1)
  useEffect(() => {
    const el = caja.current!
    const medir = () => setEscala(Math.min(1.05, Math.max(0.6, (el.clientWidth - 22) / mapa.ancho)))
    medir()
    const ro = new ResizeObserver(medir); ro.observe(el)
    return () => ro.disconnect()
  }, [mapa])
  // En pantallas angostas el árbol no entra: se centra en la columna de la base
  useEffect(() => { const el = caja.current!; el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2 }, [escala, mapa])
  const fin = camino.length ? ramaDe.get(camino[camino.length - 1])!.a : inicio
  const enCamino = new Set([inicio, ...camino.map((id) => ramaDe.get(id)!.a)])
  const siguientes = new Set(mapa.ramas.filter((r) => r.de === fin).map((r) => r.arista))
  const hasta = (id: string, extra: string[]) => {
    const r = rutaHasta(id, inicio)
    if (r) poner(inicio, [...r, ...extra]); else poner(mapa.raiz, [...(rutaHasta(id, mapa.raiz) ?? []), ...extra])
  }
  const tocarNodo = (n: NodoA) => {
    if (n.id === fin && n.puente) return cruzar(n)
    const directa = mapa.ramas.find((r) => r.de === fin && r.a === n.id)
    if (directa) poner(inicio, [...camino, directa.arista]); else hasta(n.id, [])
  }
  const tocarRama = (r: Rama) => (r.de === fin ? poner(inicio, [...camino, r.arista]) : hasta(r.de, [r.arista]))
  const clase = (r: Rama) => `rama${camino.includes(r.arista) ? ' activa' : ''}${r.base ? ' base' : ''}${r.barrida ? ' barrida' : ''}${siguientes.has(r.arista) ? ' sigue' : ''}`

  return (
    <div ref={caja} className="arbol-caja">
      <div className="mx-auto" style={{ width: mapa.ancho * escala, height: mapa.alto * escala }}>
        <div className="arbol" style={{ width: mapa.ancho, height: mapa.alto, transform: `scale(${escala})` }}>
          <svg width={mapa.ancho} height={mapa.alto} aria-hidden>
            {mapa.ramas.map((r) => <path key={r.arista} className={clase(r)} d={trazos.get(r.arista)!.path} />)}
            {camino.map((id) => <path key={'f' + id} className="rama flujo" d={trazos.get(id)!.path} />)}
          </svg>
          {mapa.ramas.map((r) => {
            const t = trazos.get(r.arista)!, tasa = tasaDe(r.arista)
            return (
              <button key={r.arista} className={`chip-${clase(r)}`} style={{ left: t.lx, top: t.ly }} aria-pressed={camino.includes(r.arista)}
                title={aristaPorId.get(r.arista)!.nombre} onClick={() => tocarRama(r)}>
                {r.corto}{tasa !== null && <b>{pct(tasa)}</b>}
              </button>
            )
          })}
          {mapa.nodos.map((n, i) => (
            <button key={n.id} className={`dnodo ${n.tipo}${enCamino.has(n.id) ? ' activo' : ''}${n.id === fin ? ' fin' : ''}${n.base ? ' base' : ''}`}
              style={{ left: n.x - NW / 2, top: n.y - NH / 2, width: NW, height: NH, animationDelay: `${i * 35}ms` }} aria-pressed={enCamino.has(n.id)} onClick={() => tocarNodo(n)}>
              <span>{n.corto}</span>
              <small>{n.id === inicio && n.id !== mapa.raiz ? 'Vienes del otro árbol' : TIPO[n.tipo]}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Capítulo 1: el árbol de derribos y barridos, la animación del recorrido y los datos que lo sostienen. */
export default function Derribos({ ir }: { ir: Ir }) {
  const [est, setEst] = useState({ mapa: 'pie', inicio: mapas.pie.raiz, previo: [] as string[], camino: mapas.pie.rutas[0].pasos })
  const { previo, camino } = est, mapa = mapas[est.mapa]
  const visor = useRef<HTMLDivElement>(null)
  const todo = useMemo(() => [...previo, ...camino], [previo, camino])
  const pasos = useMemo(() => todo.map((id) => aristaPorId.get(id)!), [todo])
  const reposo = clipNodo(nodoA.get(est.inicio)!.nodo) ?? clipNodo('pie_neutral')!
  const clip = useMemo(() => (pasos.length ? encadenar(pasos) ?? clipArista(pasos[pasos.length - 1].id) : null) ?? reposo, [pasos, reposo])
  const ultima = pasos[pasos.length - 1] as Arista | undefined
  const rama = camino.length ? ramaDe.get(camino[camino.length - 1]) : undefined
  const fin = nodoA.get(rama ? rama.a : est.inicio)!
  const sigue = mapa.ramas.filter((r) => r.de === fin.id)
  const poner = (inicio: string, c: string[]) => setEst((e) => ({ ...e, inicio, camino: c, previo: inicio === e.inicio ? e.previo : [] }))
  const irMapa = (k: string, c?: string[]) => setEst({ mapa: k, inicio: mapas[k].raiz, previo: [], camino: c ?? mapas[k].rutas[0].pasos })
  const cruzar = (n: NodoA) => setEst({ mapa: n.puente!.mapa, inicio: n.puente!.nodo, previo: [...todo, ...n.puente!.pasos], camino: [] })
  const ver = (id: string) => {
    const r = ramaDe.get(id), k = mapaDe.get(id)
    if (!r || !k) return ir({ clase: 'arista', id })
    irMapa(k, [...(rutaHasta(r.de, mapas[k].raiz) ?? []), id])
    visor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const igual = (p: string[]) => !previo.length && est.inicio === mapa.raiz && p.length === camino.length && p.every((x, i) => x === camino[i])
  const tasa = ultima ? tasaDe(ultima.id) : null, tec = ultima?.tecnica ? tecnicas[ultima.tecnica] : undefined
  const lectura = (() => {
    const f = (k: string) => filas.find((x) => x.k === k)!, b = f('bodylock'), mr = f('mat_return'), sl = f('single_leg'), du = f('duck_under')
    const separa = b.ic[0] > sl.ic[1] && mr.ic[0] > sl.ic[1]
    return `El intervalo del bodylock (${p1(b.ic[0])} a ${p1(b.ic[1])}) y el del mat return (${p1(mr.ic[0])} a ${p1(mr.ic[1])}) ${separa ? 'quedan completos por encima del' : 'se cruzan con el'} del single leg (${p1(sl.ic[0])} a ${p1(sl.ic[1])})${separa ? ': la diferencia no es ruido de muestra' : ''}. El duck under tiene ${du.a.intentos} intentos y su intervalo va de ${p1(du.ic[0])} a ${p1(du.ic[1])}: su ${pct(du.a.tasa!)} baja a ${p1(du.aj)} al ajustar, y todavía no se puede afirmar que sea mejor que el promedio.`
  })()
  const notaClip = ultima ? clipArista(ultima.id)?.nota : undefined
  const migas = [nodoA.get(todo.length ? ramaDe.get(todo[0])!.de : est.inicio)!.corto, ...todo.map((id) => (ramaDe.has(id) ? nodoA.get(ramaDe.get(id)!.a)!.corto : nodoPorId.get(aristaPorId.get(id)!.target)!.nombre))]

  return (
    <div className="capitulo-rosa mx-auto max-w-[1480px] space-y-10 px-4 py-6 lg:px-8">
      <header className="grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="text-sm text-tenue">Capítulo 1</p>
          <h2 className="text-3xl font-semibold leading-tight">{d.titulo}</h2>
          <p className="mt-3 max-w-[60ch] leading-relaxed">{d.resumen}</p>
        </div>
        <div className="self-end">
          <h3 className="text-lg font-semibold">{d.sistema.titulo}</h3>
          <p className="mt-1 max-w-[62ch] text-[15px] leading-relaxed">{d.sistema.idea}</p>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-tenue">
            {d.sistema.porque} En ADCC 2022 y 2024: bodylock {pct(tecnicas.bodylock.adcc.tasa!)}, mat return {pct(tecnicas.mat_return.adcc.tasa!)}, single leg {pct(tecnicas.single_leg.adcc.tasa!)}.
          </p>
        </div>
      </header>

      <div ref={visor} className="grid gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_340px] min-[1400px]:grid-cols-[minmax(0,1fr)_390px]" style={{ scrollMarginTop: 8 }}>
        <section aria-label="Árbol de derribos y barridos" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <div className="pestanas" role="tablist" aria-label="Parte del árbol">
              {Object.entries(mapas).map(([k, m]) => <button key={k} role="tab" aria-selected={k === est.mapa} onClick={() => irMapa(k)}>{m.nombre}</button>)}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[13px] text-tenue">Rutas</span>
              {mapa.rutas.map((r, n) => <button key={r.nombre} className={`filtro${n === 0 ? ' ruta-base' : ''}`} aria-pressed={igual(r.pasos)} onClick={() => irMapa(est.mapa, r.pasos)}>{r.nombre}</button>)}
              <button className="filtro" onClick={() => irMapa('pie', [])}>Empezar de cero</button>
            </div>
          </div>
          <Arbol key={est.mapa} mapa={mapa} inicio={est.inicio} camino={camino} poner={poner} cruzar={cruzar} />
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-tenue">
            <span><i className="punto mr-1.5" style={{ background: '#f6a8c6' }} />Base del sistema</span>
            <span><i className="punto mr-1.5" style={{ background: '#ffeaf2' }} />Tu recorrido</span>
            <span><i className="punto mr-1.5" style={{ background: '#ffb199' }} />Reacción del rival</span>
            <span><i className="punto mr-1.5" style={{ background: '#c9b0ff' }} />Barrida de pie</span>
            <span>Toca una posición o una rama. El porcentaje es la tasa de éxito en ADCC 2022 y 2024.</span>
          </p>
        </section>

        <aside aria-label="Animación del recorrido" className="visor-fijo min-w-0 space-y-3">
          <ol className="migas flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px]">
            {migas.map((t, i) => <li key={i} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden className="text-tenue">›</span>}<span className="font-semibold">{t}</span></li>)}
          </ol>
          <figure className="overflow-hidden rounded-lg border border-linea bg-fondo">
            <Escena3D key={todo.join('|') || est.inicio} clip={clip} alto={330} />
            <figcaption className="border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">
              Movimientos de GrappleMap (dominio público){pasos.length > 1 ? ' unidos uno tras otro; puede haber saltos entre un paso y el siguiente' : ''}. Pueden ser una variante distinta a la descrita.{notaClip ? ' ' + notaClip : ''}
            </figcaption>
          </figure>
          {ultima && rama ? (
            <div className="space-y-2">
              <p className="text-[13px] text-tenue">Si… {rama.si.charAt(0).toLowerCase() + rama.si.slice(1)}</p>
              <h4 className="flex flex-wrap items-center gap-2 text-xl font-semibold leading-tight">
                {ultima.nombre}
                {alterno(ultima.tecnica) && <span className="text-base font-normal text-tenue">{alterno(ultima.tecnica)}</span>}
                {tasa !== null && tec && <span className="insignia fuerte" title={`${tec.adcc.exitos} de ${tec.adcc.intentos} intentos`}>{pct(tasa)} en ADCC</span>}
              </h4>
              <p className="text-[15px] leading-relaxed">{rama.porque}</p>
              <p className="text-sm leading-relaxed text-tenue">{ultima.actor === 'rival' ? 'Lo que hace el rival' : 'El rival suele responder'}: {ultima.reaccion_oponente}</p>
            </div>
          ) : <p className="text-[15px] leading-relaxed">{previo.length ? `Vienes del otro árbol y sigues desde ${fin.corto}. Elige cómo continuar.` : 'Elige una rama en el árbol para empezar el recorrido.'}</p>}
          {fin.puente ? (
            <button className="boton-puente" onClick={() => cruzar(fin)}>{fin.puente.texto} →</button>
          ) : sigue.length > 0 ? (
            <div>
              <p className="mb-1.5 text-[13px] text-tenue">{camino.length ? 'Sigue con' : 'Empieza con'}</p>
              <div className="flex flex-wrap gap-1.5">{sigue.map((r) => <button key={r.arista} className={`filtro${r.base ? ' ruta-base' : ''}`} onClick={() => poner(est.inicio, [...camino, r.arista])}>{aristaPorId.get(r.arista)!.nombre}</button>)}</div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed"><strong className="font-semibold">{fin.tipo === 'final' ? 'Finalizaste.' : 'Llegaste arriba.'}</strong> <span className="text-tenue">{fin.tipo === 'final' ? 'Suelta en cuanto palmee.' : 'Asegura la posición antes de atacar.'}</span></p>
          )}
          {ultima && rama && <Videos lista={videosDeId(ultima.id)} max={1} />}
          {ultima && rama && <button className="filtro" onClick={() => ir({ clase: 'arista', id: ultima.id })}>Abrir en el árbol completo</button>}
        </aside>
      </div>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">{d.conexion.titulo}</h3>
        <ol className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.conexion.pasos.map(([t, x], n) => <li key={t} className="border-l-2 border-linea pl-3"><p className="text-xs text-tenue">{n + 1}</p><h4 className="font-semibold">{t}</h4><p className="mt-1 text-sm leading-relaxed text-tenue">{x}</p></li>)}
        </ol>
      </section>

      <section className="grid gap-x-10 gap-y-8 border-t border-linea pt-6 lg:grid-cols-2">
        <div>
          <h3 className="text-xl font-semibold">{d.barridas.titulo}</h3>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed">{d.barridas.texto}</p>
          <dl className="mt-4 space-y-3">
            {d.barridas.lista.map(([n, k, x]) => { const a = tecnicas[k].adcc; return <div key={k}><dt className="font-semibold">{n} <span className="font-normal text-tenue">· {alterno(k)}</span> <span className="insignia ml-1">{pct(a.tasa!)} · {a.exitos} de {a.intentos}</span></dt><dd className="mt-1 max-w-[60ch] text-sm leading-relaxed text-tenue">{x}</dd></div> })}
          </dl>
          <p className="mt-3 max-w-[62ch] text-sm leading-relaxed">{d.barridas.extra}</p>
          <p className="mt-2 max-w-[62ch] text-xs leading-relaxed text-tenue">{d.barridas.nota}</p>
        </div>
        <div>
          <h3 className="text-xl font-semibold">Asegura los puntos</h3>
          <ul className="mt-3 max-w-[62ch] list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{d.sistema.cierre.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">{d.combos.titulo}</h3>
        <p className="mt-2 max-w-[70ch] text-[15px] leading-relaxed">{d.combos.texto}</p>
        <ol className="combos mt-5">
          {d.combos.lista.map(([a, r, b, id]) => (
            <li key={a}>
              <span><small>Amenazas</small><strong>{a}</strong></span>
              <span><small>Si él…</small>{r}</span>
              <span><small>Rematas</small>{b}</span>
              <button className="boton-mini" onClick={() => ver(id)}>Ver</button>
            </li>
          ))}
        </ol>
        <p className="mt-3 max-w-[75ch] text-xs leading-relaxed text-tenue">{d.combos.nota}</p>
      </section>

      <section className="border-t border-linea pt-6" aria-labelledby="tabla-titulo">
        <h3 id="tabla-titulo" className="text-xl font-semibold">Los mejores derribos según los datos</h3>
        <p className="mt-2 max-w-[75ch] text-sm leading-relaxed text-tenue">{d.tabla_nota}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="tabla-derribos">
            <thead>
              <tr><th>Derribo</th><th>Tasa de éxito e intervalo de confianza al 95%</th><th className="num">Tasa ajustada</th><th className="num">Logrados</th><th className="num">Intentos</th><th>Papel en el sistema</th><th></th></tr>
            </thead>
            <tbody>
              {filas.map(({ k, t, a, ic, aj }) => {
                const ar = aristaDe(k), baja = muestraBaja(a.intentos)
                return (
                  <tr key={k}>
                    <th scope="row">{t.nombre}{alterno(k) && <small>{alterno(k)}</small>}</th>
                    <td>
                      <span className="flex items-center gap-2.5">
                        <span className="barra-ic" role="img" aria-label={`${p1(a.tasa!)}, intervalo de ${p1(ic[0])} a ${p1(ic[1])}`} title={`Intervalo de confianza al 95%: ${p1(ic[0])} a ${p1(ic[1])}`}>
                          <i className="rango" style={{ left: `${(100 * ic[0]) / ESCALA}%`, width: `${(100 * (Math.min(ESCALA, ic[1]) - ic[0])) / ESCALA}%` }} />
                          <i className="punto-tasa" style={{ left: `${(100 * a.tasa!) / ESCALA}%` }} />
                        </span>
                        <span className="tabular-nums"><strong className="font-semibold">{pct(a.tasa!)}</strong> <span className="text-tenue">({p1(ic[0])} a {p1(ic[1])})</span></span>
                        {baja && <span className="insignia alerta">Pocos intentos</span>}
                      </span>
                    </td>
                    <td className="num">{p1(aj)}</td>
                    <td className="num">{a.exitos}</td>
                    <td className="num">{a.intentos}</td>
                    <td><strong className="font-semibold">{papeles[k][0]}.</strong> <span className="text-tenue">{papeles[k][1]}</span></td>
                    <td>{ar && <button className="boton-mini" onClick={() => ver(ar.id)}>{ramaDe.has(ar.id) ? 'Ver' : 'En el árbol'}</button>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[90ch] text-xs leading-relaxed text-tenue">Escala de la barra: 0% a {ESCALA}%. Prior ajustado del modelo: media {p1(eb.base)} y concentración de {p1(eb.m).replace('%', '')} pseudo-intentos. Tasa conjunta sin modelo: {total.exitos} de {total.intentos}. Conteo aparte de BJJ Heroes, sólo de derribos logrados en las divisiones masculinas de ADCC 2024: {Object.entries(logrados24).map(([k, n]) => `${tecnicas[k].nombre} ${n}`).join(', ')}. {total.nota}.</p>
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">{d.modelo.titulo}</h3>
        <p className="mt-2 max-w-[70ch] text-[15px] leading-relaxed">{d.modelo.intro}</p>
        <dl className="mt-5 grid gap-x-10 gap-y-5 md:grid-cols-2">
          {d.modelo.puntos.map(([t, x]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="mt-1 max-w-[58ch] text-sm leading-relaxed text-tenue">{x}</dd></div>)}
        </dl>
        <p className="mt-5 max-w-[75ch] text-sm leading-relaxed">
          <strong className="font-semibold">Qué dice el modelo.</strong> {lectura}
        </p>
        <p className="mt-2 max-w-[75ch] text-xs leading-relaxed text-tenue">{d.modelo.limites}</p>
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="mb-5 text-xl font-semibold">Lo que dicen los estudios y los conteos</h3>
        <Cifras lista={d.cifras} />
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">Errores que rompen el sistema</h3>
        <ul className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-2">
          {d.errores.map(([e, por]) => <li key={e}><h4 className="font-semibold">{e}</h4><p className="mt-1 max-w-[55ch] text-sm leading-relaxed text-tenue">{por}</p></li>)}
        </ul>
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">Juegos para entrenar el sistema</h3>
        <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {d.juegos.map((x) => (
            <li key={x.titulo} className="flex flex-col rounded-lg border border-linea p-4">
              <h4 className="font-semibold">{x.titulo}</h4>
              <p className="mt-1 text-sm leading-relaxed text-tenue">{x.inicio}</p>
              <dl className="mt-3 space-y-2 text-sm leading-relaxed">
                <div><dt className="font-semibold">{NOMBRE} gana si logra</dt><dd>{x.kurt}</dd></div>
                <div><dt className="font-semibold">El rival gana si logra</dt><dd>{x.rival}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                <span className="text-xs text-tenue">{x.tiempo}</span>
                <button className="boton-mini" onClick={() => ver(x.arista)}>Ver el paso</button>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-[75ch] text-sm leading-relaxed text-tenue">{d.juegos_nota}</p>
      </section>

      <section className="border-t border-linea pt-6">
        <h3 className="text-xl font-semibold">{d.glosario.titulo}</h3>
        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-tenue">{d.glosario.intro}</p>
        <div className="mt-5 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {(d.glosario.grupos as unknown as [string, [string, string][]][]).map(([g, l]) => (
            <div key={g}>
              <h4 className="text-[13px] font-semibold uppercase tracking-wide text-tenue">{g}</h4>
              <dl className="mt-2 space-y-2.5">{l.map(([t, x]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="max-w-[56ch] text-sm leading-relaxed text-tenue">{x}</dd></div>)}</dl>
            </div>
          ))}
        </div>
        <p className="mt-5 max-w-[75ch] text-xs leading-relaxed text-tenue">{d.glosario.nota}</p>
      </section>

      <Fuentes ids={d.fuentes} />
    </div>
  )
}
