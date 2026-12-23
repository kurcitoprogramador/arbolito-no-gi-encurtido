import { useCallback, useEffect, useRef, useState } from 'react'
import Grafo, { type Seleccion } from './Grafo'
import Detalle from './Detalle'
import Estadisticas from './Estadisticas'
import Guia, { Sistemas } from './Guia'
import Derribos from './Derribos'
import Test from './Test'
import { Progreso } from './Tatami'
import { DIFICULTAD, TIPOS, aristaPorId, cumple, nodos, type Filtros, type Tipo } from './datos'

const INICIO: Seleccion = { clase: 'nodo', id: 'enredo_piernas' }
const VISTAS = [['derribos', '1 · Derribos'], ['arbol', 'Árbol de decisiones'], ['ankle_lock', 'Straight ankle lock'], ['single_alto', 'High single leg'], ['sistemas', 'Sistemas y reglas ADCC'], ['test', 'Test'], ['estadisticas', 'Estadísticas']] as const
const TODOS_TIPOS = Object.keys(TIPOS) as Tipo[]

function alternar<T>(s: Set<T>, v: T) {
  const n = new Set(s)
  if (n.has(v)) n.delete(v)
  else n.add(v)
  return n
}

export default function App() {
  const [vista, setVista] = useState<(typeof VISTAS)[number][0]>('derribos')
  const [filtros, setFiltros] = useState<Filtros>({ tipos: new Set(TODOS_TIPOS), dificultad: new Set([1, 2, 3]), blanco: true })
  const [ruta, setRuta] = useState<Seleccion[]>([INICIO])
  const [enfoque, setEnfoque] = useState<{ id: string; vez: number } | null>(null)
  const panel = useRef<HTMLElement>(null)
  const seleccion = ruta[ruta.length - 1]

  const elegir = useCallback((s: Seleccion) => {
    setRuta((r) => {
      const u = r[r.length - 1]
      return u.id === s.id && u.clase === s.clase ? r : [...r.slice(-40), s]
    })
  }, [])
  const enfocar = (s: Seleccion) => {
    const id = s.clase === 'nodo' ? s.id : aristaPorId.get(s.id)!.source
    setEnfoque((e) => ({ id, vez: (e?.vez ?? 0) + 1 }))
  }
  const ir = (s: Seleccion) => { elegir(s); enfocar(s) }

  // Desde la guía o los sistemas: abre el árbol sin filtros de tipo o dificultad que oculten el destino
  const abrir = (s: Seleccion) => {
    setFiltros((f) => ({ ...f, tipos: new Set(TODOS_TIPOS), dificultad: new Set([1, 2, 3]) }))
    setVista('arbol')
    ir(s)
  }

  useEffect(() => { panel.current?.scrollTo({ top: 0 }) }, [seleccion])

  // Si un filtro oculta lo elegido, vuelve al inicio
  const filtrar = (f: Filtros) => {
    setFiltros(f)
    const visible = (s: Seleccion) => s.clase !== 'arista' || cumple(aristaPorId.get(s.id)!, f)
    setRuta((r) => { const q = r.filter(visible); return q.length ? q : [INICIO] })
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-linea bg-panel px-4 py-2.5">
        <h1 className="text-xl font-semibold">Arbolito No-Gi Encurtido</h1>
        <nav className="flex max-w-full gap-1 overflow-x-auto" aria-label="Vistas">
          {VISTAS.map(([v, n]) => (
            <button key={v} className="filtro" aria-pressed={vista === v} onClick={() => setVista(v)}>{n}</button>
          ))}
        </nav>
        <Progreso />
      </header>

      {vista === 'arbol' ? (
        <>
          <div className="flex gap-x-5 gap-y-2 overflow-x-auto border-b border-linea px-4 py-2 lg:flex-wrap">
            <button className="filtro" aria-pressed={filtros.blanco} title="Oculta heel hook, kneebar y toe hold. Tu base es el straight ankle lock." onClick={() => filtrar({ ...filtros, blanco: !filtros.blanco })}>Cinturón blanco</button>
            <div className="flex gap-1.5" role="group" aria-label="Tipo de acción">
              {TODOS_TIPOS.map((t) => (
                <button key={t} className="filtro" aria-pressed={filtros.tipos.has(t)} onClick={() => filtrar({ ...filtros, tipos: alternar(filtros.tipos, t) })}>
                  <i className="punto" style={{ background: TIPOS[t].color }} />{TIPOS[t].nombre}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5" role="group" aria-label="Dificultad">
              {[1, 2, 3].map((d) => <button key={d} className="filtro" aria-pressed={filtros.dificultad.has(d)} onClick={() => filtrar({ ...filtros, dificultad: alternar(filtros.dificultad, d) })}>{DIFICULTAD[d]}</button>)}
            </div>
            <label className="flex items-center gap-2 text-[13px] text-tenue">
              <span className="whitespace-nowrap">Ir a</span>
              <select className="h-8 rounded-md border border-linea bg-panel px-2 text-texto" value={seleccion.clase === 'nodo' ? seleccion.id : ''} onChange={(e) => ir({ clase: 'nodo', id: e.target.value })}>
                {seleccion.clase === 'arista' && <option value="" disabled>Elige una posición</option>}
                {nodos.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
              </select>
            </label>
          </div>
          <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
            <div className="relative h-[46%] min-h-0 lg:h-auto lg:flex-1">
              <Grafo filtros={filtros} seleccion={seleccion} elegir={elegir} enfoque={enfoque} />
            </div>
            <aside ref={panel} aria-label="Detalle" className="min-h-0 flex-1 overflow-y-auto border-t border-linea bg-panel lg:w-[400px] lg:flex-none lg:border-l lg:border-t-0">
              <Detalle seleccion={seleccion} filtros={filtros} ir={ir} ruta={ruta}
                volver={ruta.length > 1 ? () => { enfocar(ruta[ruta.length - 2]); setRuta(ruta.slice(0, -1)) } : undefined} />
            </aside>
          </main>
        </>
      ) : (
        <main key={vista} className="min-h-0 flex-1 overflow-y-auto">
          {vista === 'derribos' ? <Derribos ir={abrir} /> : vista === 'ankle_lock' || vista === 'single_alto' ? <Guia ir={abrir} clave={vista} /> : vista === 'sistemas' ? <Sistemas ir={abrir} /> : vista === 'test' ? <Test ir={abrir} /> : <Estadisticas ir={abrir} />}
        </main>
      )}
    </div>
  )
}
