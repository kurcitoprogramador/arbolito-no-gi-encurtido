import { memo, useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import {
  Background, BaseEdge, Controls, EdgeLabelRenderer, Handle, MarkerType, MiniMap, Panel, Position, ReactFlow, ReactFlowProvider, useReactFlow,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from '@xyflow/react'
import { alternarPlan, clavesPlan, useBitacora } from './bitacora'
import { TIPOS, aristas, cumple, nodoPorId, nodos, type Arista, type Filtros, type Nodo } from './datos'
import { redPlan, type Red } from './plan'

export type Seleccion = { clase: 'nodo' | 'arista'; id: string }
type DatosNodo = { nodo: Nodo; elegido: boolean; apagado: boolean; opciones: number; finales: number; plan?: 'plan' | 'callejon' | 'reaccion' }
type DatosArista = { arista: Arista; carril: number; elegida: boolean; cerca: boolean; apagada: boolean; callejon?: boolean; elegir: (s: Seleccion) => void }

const ANCHO = 184, ALTO = 66
export const CATEGORIAS: Record<string, string> = {
  pie: 'De pie', agarre: 'Agarre', entrada: 'Entrada', reaccion: 'Reacción del rival', control: 'Control',
  suelo: 'Suelo, arriba', guardia: 'Suelo, abajo', dominante: 'Posición dominante', final: 'Finalización',
}

const NodoVista = memo(({ data }: NodeProps<Node<DatosNodo>>) => {
  const { nodo, elegido, apagado, opciones, finales, plan } = data
  return (
    <div className={`nodo ${nodo.categoria} ${elegido ? 'elegido' : ''} ${apagado ? 'apagado' : ''} ${plan ? `red-${plan}` : ''}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="nodo-nombre">{nodo.nombre}</div>
      <div className="nodo-pie">
        {opciones > 0 ? <span>{opciones} {opciones === 1 ? 'opción' : 'opciones'}</span> : <span>Fin del camino</span>}
        {plan === 'callejon' ? <span className="nodo-aviso">Sin respuesta</span> : finales > 0 && <span className="nodo-fin">{finales} {finales === 1 ? 'sumisión' : 'sumisiones'}</span>}
      </div>
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  )
})

// Las siete fases del combate, de izquierda a derecha
const PASO = 350
const FASES = ['De pie', 'Agarre', 'Entrada al derribo', 'Reacción y control', 'En el suelo', 'Posición dominante', 'Finalización']
const yMin = Math.min(...nodos.map((n) => n.posicion.y)), yMax = Math.max(...nodos.map((n) => n.posicion.y))
const FaseVista = memo(({ data }: NodeProps<Node<{ n: number; nombre: string }>>) => (
  <div className="fase"><span className="fase-num">{data.n}</span><span>{data.nombre}</span></div>
))
const bandas: Node[] = FASES.map((nombre, i) => ({
  id: `fase:${i}`, type: 'fase', position: { x: i * PASO - 28, y: yMin - 96 }, width: ANCHO + 56, height: yMax - yMin + ALTO + 150,
  data: { n: i + 1, nombre }, selectable: false, draggable: false, focusable: false, zIndex: -1, style: { pointerEvents: 'none' },
}))

/** Punto donde la línea hacia (hx, hy) cruza el borde del nodo centrado en (cx, cy). */
function borde(cx: number, cy: number, hx: number, hy: number): [number, number] {
  const dx = hx - cx, dy = hy - cy
  const k = Math.min((ANCHO / 2 + 5) / (Math.abs(dx) || 1e-6), (ALTO / 2 + 5) / (Math.abs(dy) || 1e-6))
  return [cx + dx * k, cy + dy * k]
}

const centros = new Map(nodos.map((n) => [n.id, [n.posicion.x + ANCHO / 2, n.posicion.y + ALTO / 2] as const]))

const AristaVista = memo(({ data, markerEnd, id }: EdgeProps<Edge<DatosArista>>) => {
  const { arista, carril, elegida, cerca, apagada, callejon, elegir } = data!
  const [ax, ay] = centros.get(arista.source)!, [bx, by] = centros.get(arista.target)!
  const largo = Math.hypot(bx - ax, by - ay)
  // Desvío perpendicular: separa acciones paralelas y curva los regresos.
  // Entre nodos de la misma columna, rodea al que quede en medio.
  const rodea = Math.abs(bx - ax) < 60 && largo > 220
  const desvio = rodea ? 135 : carril * 46 + (bx < ax ? 70 : Math.min(18, largo * 0.04))
  const mx = (ax + bx) / 2 - ((by - ay) / largo) * desvio, my = (ay + by) / 2 + ((bx - ax) / largo) * desvio
  const cx = 2 * mx - (ax + bx) / 2, cy = 2 * my - (ay + by) / 2
  const [sx, sy] = borde(ax, ay, cx, cy), [tx, ty] = borde(bx, by, cx, cy)
  const color = TIPOS[arista.tipo].color
  const activa = elegida || cerca
  // La etiqueta va en el pasillo antes del destino para no tapar otros nodos.
  const t = rodea || carril !== 0 || largo < 200 ? 0.5 : Math.max(0.5, 1 - 92 / Math.hypot(tx - sx, ty - sy))
  const lx = (1 - t) ** 2 * sx + 2 * t * (1 - t) * cx + t * t * tx, ly = (1 - t) ** 2 * sy + 2 * t * (1 - t) * cy + t * t * ty
  return (
    <>
      <BaseEdge id={id} path={`M${sx},${sy} Q${cx},${cy} ${tx},${ty}`} markerEnd={markerEnd} interactionWidth={18}
        style={{ stroke: color, strokeWidth: elegida ? 4 : activa ? 2.4 : 1.6, opacity: apagada ? 0.1 : activa ? 1 : 0.55, strokeDasharray: arista.actor === 'rival' ? '7 6' : undefined }} />
      {activa && (
        <EdgeLabelRenderer>
          <button className={`etiqueta nodrag nopan ${callejon ? 'callejon' : ''}`} tabIndex={-1} onClick={() => elegir({ clase: 'arista', id: arista.id })}
            style={{ transform: `translate(-50%,-50%) translate(${lx}px,${ly}px)`, borderColor: color, zIndex: elegida ? 20 : 10, fontWeight: elegida ? 600 : 400 }}>
            {arista.nombre}
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  )
})

const tiposNodo = { posicion: NodoVista, fase: FaseVista }, tiposArista = { accion: AristaVista }

// Carril de cada acción cuando varias unen los mismos dos nodos
const carriles = (() => {
  const grupos = new Map<string, string[]>()
  for (const a of aristas) {
    const k = `${a.source}>${a.target}`
    grupos.set(k, [...(grupos.get(k) ?? []), a.id])
  }
  return new Map([...grupos.values()].flatMap((g) => g.map((id, i) => [id, i - (g.length - 1) / 2] as const)))
})()

interface Props { filtros: Filtros; seleccion: Seleccion; elegir: (s: Seleccion) => void; enfoque: { id: string; vez: number } | null }

/** Resumen del plan y sus callejones: reacciones del rival que te dejan donde tu plan no tiene nada que hacer. */
function PanelPlan({ red, elegir }: { red: Red; elegir: (s: Seleccion) => void }) {
  if (!red.nodos.size) return <div className="panel-plan"><p>Tu Plan A está vacío. Toca una posición o una acción tuya y marca <b>+ Plan A</b> en su ficha.</p></div>
  const { reacciones, sinRespuesta } = red
  return (
    <details className="panel-plan" open>
      <summary>Mi Plan A: {red.acciones.size} {red.acciones.size === 1 ? 'acción' : 'acciones'}, {sinRespuesta.length ? <b className="nodo-aviso">{sinRespuesta.length} sin respuesta</b> : 'todo con respuesta'}</summary>
      <p className="text-tenue">{reacciones.length ? `El rival tiene ${reacciones.length} ${reacciones.length === 1 ? 'reacción' : 'reacciones'} desde tus posiciones. ${sinRespuesta.length ? 'En estas tu plan se queda sin qué hacer:' : 'Tienes al menos una acción marcada para cada una.'}` : 'El árbol no registra reacciones del rival desde tus posiciones.'}</p>
      {sinRespuesta.length > 0 && <ul>
        {sinRespuesta.map(({ arista, opciones }) => (
          <li key={arista.id}>
            <button className="enlace text-left" onClick={() => elegir({ clase: 'arista', id: arista.id })}>{arista.nombre}</button>
            <span className="block text-tenue">{nodoPorId.get(arista.source)!.nombre} → {nodoPorId.get(arista.target)!.nombre}</span>
            {opciones.length > 0
              ? <span className="mt-1 flex flex-wrap gap-1">{opciones.slice(0, 3).map((o) => <button key={o.id} className="boton-plan" title={`Agregar al Plan A como respuesta: ${o.nombre}`} onClick={() => alternarPlan(o.id)}>+ {o.nombre}</button>)}</span>
              : <span className="block text-tenue">Con estos filtros el árbol no tiene una acción tuya desde ahí.</span>}
          </li>
        ))}
      </ul>}
    </details>
  )
}

let planAbierto = false // el modo se recuerda al cambiar de vista

function Lienzo({ filtros, seleccion, elegir, enfoque }: Props) {
  const flujo = useReactFlow()
  // Panorama: todo el mapa encendido, sin posición enfocada
  const [panorama, setPanorama] = useState(false)
  useEffect(() => { setPanorama(false) }, [seleccion])

  const version = useBitacora()
  const [modoPlan, setModoPlan] = useState(planAbierto)
  useEffect(() => { planAbierto = modoPlan }, [modoPlan])
  const red = useMemo(() => (modoPlan ? redPlan(clavesPlan(), aristas, (a) => cumple(a, filtros)) : null), [modoPlan, version, filtros])

  const [vistaNodos, vistaAristas] = useMemo(() => {
    const visibles = aristas.filter((a) => cumple(a, filtros))
    if (red?.nodos.size) {
      const reaccion = new Map(red.reacciones.map((r) => [r.arista.id, !r.respuestas.length]))
      const callejones = new Set(red.sinRespuesta.map((r) => r.arista.target)), llegadas = new Set(red.reacciones.map((r) => r.arista.target))
      const n: Node[] = [...bandas, ...nodos.map((x): Node<DatosNodo> => ({
        id: x.id, type: 'posicion', position: x.posicion, width: ANCHO, height: ALTO, zIndex: 10, ariaLabel: x.nombre + (callejones.has(x.id) ? ', sin respuesta en tu Plan A' : ''),
        data: {
          nodo: x, elegido: seleccion.clase === 'nodo' && seleccion.id === x.id, apagado: !red.nodos.has(x.id) && !llegadas.has(x.id),
          plan: callejones.has(x.id) ? 'callejon' : red.nodos.has(x.id) ? 'plan' : llegadas.has(x.id) ? 'reaccion' : undefined,
          opciones: visibles.filter((a) => a.source === x.id && a.actor === 'tu').length, finales: visibles.filter((a) => a.source === x.id && a.tipo === 'sumision').length,
        },
      }))]
      // Lo del plan se dibuja aunque un filtro lo oculte: si no, el mapa contradice la cuenta
      const e = aristas.filter((a) => cumple(a, filtros) || red.acciones.has(a.id) || reaccion.has(a.id)).map((a): Edge<DatosArista> => {
        const activa = red.acciones.has(a.id) || reaccion.has(a.id)
        return {
          id: a.id, source: a.source, target: a.target, type: 'accion', ariaLabel: a.nombre, zIndex: activa ? 5 : 0,
          markerEnd: { type: MarkerType.ArrowClosed, color: TIPOS[a.tipo].color, width: 16, height: 16, markerUnits: 'userSpaceOnUse' },
          data: { arista: a, carril: carriles.get(a.id)!, elegida: seleccion.clase === 'arista' && seleccion.id === a.id, cerca: activa, apagada: !activa, callejon: reaccion.get(a.id), elegir },
        }
      })
      return [n, e]
    }
    const elegida = !panorama && seleccion.clase === 'arista' ? visibles.find((a) => a.id === seleccion.id) : undefined
    const esCerca = (a: Arista) => !panorama && seleccion.clase === 'nodo' && a.source === seleccion.id
    const esLlegada = (a: Arista) => !panorama && seleccion.clase === 'nodo' && a.target === seleccion.id
    const vecinos = new Set<string>()
    if (elegida) { vecinos.add(elegida.source); vecinos.add(elegida.target) }
    else if (!panorama && seleccion.clase === 'nodo') {
      vecinos.add(seleccion.id)
      for (const a of visibles) if (esCerca(a) || esLlegada(a)) { vecinos.add(a.source); vecinos.add(a.target) }
    }
    const conAccion = new Set(visibles.flatMap((a) => [a.source, a.target]))
    const n: Node[] = [...bandas, ...nodos.map((x): Node<DatosNodo> => ({
      id: x.id, type: 'posicion', position: x.posicion, width: ANCHO, height: ALTO, zIndex: 10, ariaLabel: x.nombre,
      data: {
        nodo: x, elegido: !panorama && seleccion.clase === 'nodo' && seleccion.id === x.id, apagado: !conAccion.has(x.id) || (vecinos.size > 0 && !vecinos.has(x.id)),
        opciones: visibles.filter((a) => a.source === x.id && a.actor === 'tu').length, finales: visibles.filter((a) => a.source === x.id && a.tipo === 'sumision').length,
      },
    }))]
    const e: Edge<DatosArista>[] = visibles.map((a) => {
      const activa = a === elegida || esCerca(a)
      return {
        id: a.id, source: a.source, target: a.target, type: 'accion', ariaLabel: a.nombre, zIndex: activa ? 5 : 0,
        markerEnd: { type: MarkerType.ArrowClosed, color: TIPOS[a.tipo].color, width: 16, height: 16, markerUnits: 'userSpaceOnUse' },
        data: { arista: a, carril: carriles.get(a.id)!, elegida: a === elegida, cerca: esCerca(a), apagada: vecinos.size > 0 && !activa && !esLlegada(a), elegir },
      }
    })
    return [n, e]
  }, [filtros, seleccion, elegir, panorama, red])

  // Deja la posición a la izquierda del centro para que se vean sus salidas.
  const centrar = useCallback((id: string) => {
    const c = centros.get(id)
    if (c) void flujo.setCenter(c[0] + 170, c[1], { zoom: Math.max(flujo.getZoom(), 0.75), duration: 350 })
  }, [flujo])
  useEffect(() => { if (enfoque) centrar(enfoque.id) }, [enfoque, centrar])

  const idsPlan = () => { const r = redPlan(clavesPlan(), aristas); return [...new Set([...r.nodos, ...r.reacciones.map((x) => x.arista.target)])].map((id) => ({ id })) }
  const margen = window.innerWidth >= 1024 ? { left: '350px', right: '30px', top: '30px', bottom: '30px' } as const : 0.15
  const alternarModo = () => {
    const abre = !modoPlan; setModoPlan(abre); setPanorama(false)
    if (!abre) return
    const ids = idsPlan()
    if (ids.length) window.setTimeout(() => void flujo.fitView({ nodes: ids, padding: margen, maxZoom: 1, duration: 350 }), 80)
  }

  const inicio = ['guardia_abierta', 'slx', 'enredo_piernas', 'fin_pierna'].map((id) => ({ id })), alAbrir = planAbierto ? idsPlan() : []

  return (
    <ReactFlow nodes={vistaNodos} edges={vistaAristas} nodeTypes={tiposNodo} edgeTypes={tiposArista} className="dark"
      nodesDraggable={false} nodesConnectable={false} edgesReconnectable={false} deleteKeyCode={null} panActivationKeyCode={null} minZoom={0.25} maxZoom={1.6}
      fitView fitViewOptions={alAbrir.length ? { nodes: alAbrir, padding: margen, maxZoom: 1 } : { nodes: inicio, padding: 0.06, maxZoom: 1, minZoom: 0.55 }}
      onNodeClick={(_, n) => { if (n.type !== 'posicion') return; setPanorama(false); elegir({ clase: 'nodo', id: n.id }); centrar(n.id) }} onEdgeClick={(_, e) => { setPanorama(false); elegir({ clase: 'arista', id: e.id }) }}>
      <Background color="#242b2c" gap={28} />
      <Controls showInteractive={false} showFitView={false} position="bottom-left" />
      <MiniMap pannable zoomable position="bottom-right" className="mapa" style={{ width: 170, height: 108 }} bgColor="#1b161b" maskColor="#120e12b0"
        nodeColor={(n) => (n.type !== 'posicion' ? 'transparent' : (n.data as DatosNodo).elegido ? '#f2f0ea' : (n.data as DatosNodo).apagado ? '#3f323c' : '#7b8788')} />
      <Panel position="top-left">
        <button className="boton-mini" aria-pressed={panorama} onClick={() => { setPanorama(true); setModoPlan(false); window.setTimeout(() => void flujo.fitView({ padding: 0.03, duration: 350 }), 80) }}>Ver todo</button>
        <button className="boton-mini ml-1.5" aria-pressed={modoPlan} title="Resalta tu Plan A y lo que el rival puede contestar" onClick={alternarModo}>Mi Plan A</button>
        {panorama && !modoPlan && <span className="ml-2 rounded-md bg-fondo/80 px-2 py-1 text-xs text-tenue">Toca una posición para ver sus opciones</span>}
        {red && <PanelPlan red={red} elegir={elegir} />}
      </Panel>
    </ReactFlow>
  )
}

export default function Grafo(p: Props) {
  // Con teclado: Tab recorre posiciones y acciones, Enter o Espacio elige.
  const tecla = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const el = (e.target as HTMLElement).closest<HTMLElement>('.react-flow__node, .react-flow__edge')
    if (el?.dataset.id) p.elegir({ clase: el.classList.contains('react-flow__node') ? 'nodo' : 'arista', id: el.dataset.id })
  }
  return <ReactFlowProvider><div className="h-full" onKeyDown={tecla}><Lienzo {...p} /></div></ReactFlowProvider>
}
