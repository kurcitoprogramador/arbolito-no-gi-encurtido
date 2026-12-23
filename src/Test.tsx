import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Escena3D from './Escena3D'
import { clipArista, clipNodo, NOMBRE, type Clip } from './anim'
import { aristaPorId, aristas, guias, nodoPorId, nodos, tecnicas, type Arista } from './datos'
import { CATEGORIAS, type Seleccion } from './Grafo'
import { LENTA_MS, borrar, confundidaCon, estadoDe, leer, pares, persistente, registrar, sesion, type Estado } from './aprendizaje'

type Clase = 'nombre' | 'posicion' | 'situacion' | 'idioma'
interface Pregunta {
  id: string; clase: Clase; zona: string; contexto: string; pregunta: string
  clip?: Clip; clipNota?: string
  correcta: string; cercanos: string[]; lejanos: string[]
  explica: string; otras?: string[]
  /** Movimiento de cada alternativa, para comparar la correcta con la elegida. */
  clips: Record<string, Clip | undefined>
  ver?: Seleccion
}

const TAM = 12
const CLASES: [Clase | 'todo', string][] = [['todo', 'Todo mezclado'], ['nombre', 'Nombres de técnicas'], ['posicion', 'Nombres de posiciones'], ['situacion', '¿Qué hago ahora?'], ['idioma', 'Japonés e inglés']]
const ETIQUETA: Record<Clase, string> = { nombre: 'Nombre de la técnica', posicion: 'Nombre de la posición', situacion: 'Situación', idioma: 'Japonés e inglés' }
const ESTADOS: Record<Estado, { nombre: string; color: string }> = {
  dominada: { nombre: 'Dominadas', color: '#00a888' }, aprendiendo: { nombre: 'Aprendiendo', color: '#d9a01f' }, nueva: { nombre: 'Por ver', color: '#45363f' },
}

function mezclar<T>(lista: T[]): T[] {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const unicos = (lista: string[]) => [...new Set(lista)]

// El movimiento sirve para preguntar el nombre sólo si muestra esa técnica y no otra parecida
const fiel = (c?: Clip): c is Clip => !!c && !/interpolado|Se muestra otr/.test(c.nota ?? '')
const deKurt = (a: Arista, blanco: boolean) => a.actor === 'tu' && (!blanco || a.blanco !== false)

function generar(blanco: boolean): Pregunta[] {
  const out: Pregunta[] = []
  const nombreTec = (a: Arista) => (a.tecnica ? tecnicas[a.tecnica]?.nombre : undefined)
  const zona = (nodo: string) => CATEGORIAS[nodoPorId.get(nodo)!.categoria] ?? 'Otras'

  // 1. Nombre de la técnica
  const conTecnica = aristas.filter((a) => nombreTec(a) && (!blanco || a.blanco !== false))
  const clipsTec: Record<string, Clip | undefined> = {}
  for (const a of conTecnica) { const c = clipArista(a.id); if (fiel(c)) clipsTec[nombreTec(a)!] ??= c }
  for (const a of conTecnica) {
    const clip = clipArista(a.id)
    if (!fiel(clip)) continue
    const nombre = nombreTec(a)!
    out.push({
      id: `nombre:${a.id}`, clase: 'nombre', zona: zona(a.source), contexto: `Sale desde: ${nodoPorId.get(a.source)!.nombre}`, pregunta: '¿Cómo se llama esta técnica?',
      clip, correcta: nombre, cercanos: conTecnica.filter((b) => b.tipo === a.tipo).map((b) => nombreTec(b)!), lejanos: conTecnica.map((b) => nombreTec(b)!),
      explica: a.notas, clips: { ...clipsTec, [nombre]: clip }, ver: { clase: 'arista', id: a.id },
    })
  }

  // 2. Nombre de la posición
  const posiciones = nodos.filter((n) => !n.id.startsWith('fin_') && clipNodo(n.id))
  const clipsPos = Object.fromEntries(posiciones.map((n) => [n.nombre, clipNodo(n.id)]))
  for (const n of posiciones) {
    out.push({
      id: `posicion:${n.id}`, clase: 'posicion', zona: zona(n.id), contexto: `${NOMBRE} es la figura clara`, pregunta: '¿Qué posición es esta?',
      clip: clipNodo(n.id), correcta: n.nombre, cercanos: posiciones.filter((m) => m.categoria === n.categoria).map((m) => m.nombre), lejanos: posiciones.map((m) => m.nombre),
      explica: `${n.descripcion} ${n.clave}`, clips: clipsPos, ver: { clase: 'nodo', id: n.id },
    })
  }

  // 3. Situaciones: el rival reacciona y Kurt elige
  const clipsAccion: Record<string, Clip | undefined> = {}
  for (const a of aristas) clipsAccion[a.nombre] ??= clipArista(a.id)
  const salidas = (nodo: string) => aristas.filter((a) => a.source === nodo && deKurt(a, blanco)).sort((a, b) => a.dificultad - b.dificultad)
  for (const r of aristas.filter((a) => a.actor === 'rival')) {
    const validas = salidas(r.target)
    if (!validas.length) continue
    const mejor = validas[0], destino = nodoPorId.get(r.target)!
    const nombresValidos = new Set(validas.map((a) => a.nombre))
    const ajenas = aristas.filter((a) => a.source !== r.target && deKurt(a, blanco) && !nombresValidos.has(a.nombre))
    out.push({
      id: `situacion:${r.id}`, clase: 'situacion', zona: zona(r.target), contexto: `Estabas en: ${nodoPorId.get(r.source)!.nombre}`, pregunta: `${r.nombre}. ¿Qué puede hacer ${NOMBRE} desde ahí?`,
      clip: clipArista(r.id) ?? clipNodo(r.target), clipNota: clipArista(r.id)?.nota,
      correcta: mejor.nombre, cercanos: ajenas.filter((a) => nodoPorId.get(a.source)!.categoria === destino.categoria).map((a) => a.nombre), lejanos: ajenas.map((a) => a.nombre),
      explica: `Quedas en ${destino.nombre}. ${mejor.notas}`, otras: validas.slice(1).map((a) => a.nombre),
      clips: { ...clipsAccion, [mejor.nombre]: clipArista(mejor.id) }, ver: { clase: 'arista', id: mejor.id },
    })
  }
  // Las respuestas de las dos guías (straight ankle lock y high single leg)
  for (const [clave, g] of Object.entries(guias)) {
    const clipsGuia = Object.fromEntries(g.respuestas.map((r) => [r.respuesta, r.arista ? clipArista(r.arista) : undefined]))
    g.respuestas.forEach((r, i) => {
      const a = r.arista ? aristaPorId.get(r.arista) : undefined
      if (a && blanco && a.blanco === false) return
      out.push({
        id: `guia:${clave}:${i}`, clase: 'situacion', zona: zona(g.boton_nodo), contexto: `Estás atacando: ${g.titulo}`, pregunta: `Reacción del rival: ${r.reaccion.toLowerCase()}. ¿Qué haces?`,
        clip: clipNodo(g.boton_nodo), correcta: r.respuesta, cercanos: g.respuestas.map((x) => x.respuesta), lejanos: [],
        explica: r.porque, clips: clipsGuia, ver: a ? { clase: 'arista', id: a.id } : undefined,
      })
    })
  }
  // 4. Japonés e inglés: el otro nombre de cada técnica
  const sinPar = (s: string) => s.replace(/ \(.*\)$/, '')
  const conAlt = Object.entries(tecnicas).filter(([, t]) => t.ja || t.en)
  for (const [k, t] of conAlt) {
    const a = aristas.find((x) => x.tecnica === k && fiel(clipArista(x.id))) ?? aristas.find((x) => x.tecnica === k)
    if (a && blanco && a.blanco === false) continue
    const japones = !!t.ja, correcta = (t.ja ?? t.en)!
    const otros = conAlt.filter(([, o]) => (japones ? o.ja : o.en))
    out.push({
      id: `idioma:${k}`, clase: 'idioma', zona: a ? zona(a.source) : 'Otras', contexto: japones ? 'Del inglés al japonés' : 'Del japonés al inglés',
      pregunta: japones ? `¿Cuál es el nombre japonés de ${sinPar(t.nombre)}?` : `¿Qué significa ${sinPar(t.nombre)}?`,
      clip: a ? clipArista(a.id) : undefined, correcta,
      cercanos: otros.filter(([, o]) => o.grupo === t.grupo).map(([, o]) => (japones ? o.ja : o.en)!), lejanos: otros.map(([, o]) => (japones ? o.ja : o.en)!),
      explica: `${sinPar(t.nombre)} es ${correcta}.${japones ? ' En judo es la técnica más cercana; puede variar algún detalle.' : ''}`, clips: {}, ver: a ? { clase: 'arista', id: a.id } : undefined,
    })
  }
  return out
}

/** La correcta, hasta dos alternativas con las que ya se confundió, y el resto de distractores. */
function alternativas(p: Pregunta): string[] {
  const posibles = new Set([...p.cercanos, ...p.lejanos])
  const trampas = confundidaCon(p.clase, p.correcta).filter((x) => posibles.has(x)).slice(0, 2)
  return mezclar(unicos([p.correcta, ...trampas, ...mezclar(p.cercanos), ...mezclar(p.lejanos)]).slice(0, 4))
}

interface Respuesta { p: Pregunta; elegida: string; ms: number }

export default function Test({ ir }: { ir: (s: Seleccion) => void }) {
  const [pestana, setPestana] = useState<'practicar' | 'progreso'>('practicar')
  const [clase, setClase] = useState<Clase | 'todo'>('todo')
  const [blanco, setBlanco] = useState(true)
  const todas = useMemo(() => generar(blanco), [blanco])
  const pool = useMemo(() => todas.filter((p) => clase === 'todo' || p.clase === clase), [todas, clase])
  const [cola, setCola] = useState<Pregunta[]>(() => sesion(pool, TAM))
  const [n, setN] = useState(0)
  const [elegida, setElegida] = useState<string | null>(null)
  const [hechas, setHechas] = useState<Respuesta[]>([])
  const [comparar, setComparar] = useState<'correcta' | 'elegida'>('correcta')
  const [, refrescar] = useState(0)
  const inicio = useRef(Date.now())
  const falladas = useRef(new Set<string>())

  const empezar = useCallback((lista: Pregunta[]) => {
    setCola(lista); setN(0); setElegida(null); setHechas([]); falladas.current = new Set(); inicio.current = Date.now(); setPestana('practicar')
  }, [])
  const primera = useRef(true)
  useEffect(() => { if (primera.current) { primera.current = false; return } empezar(sesion(pool, TAM)) }, [pool, empezar])

  const p = cola[n]
  const opciones = useMemo(() => (p ? alternativas(p) : []), [p, n]) // eslint-disable-line react-hooks/exhaustive-deps

  const responder = useCallback((o: string) => {
    if (!p || elegida) return
    const ms = Date.now() - inicio.current
    const ok = o === p.correcta
    registrar(p.id, p.clase, p.correcta, o, ms, falladas.current.has(p.id))
    setElegida(o); setComparar('correcta'); setHechas((h) => [...h, { p, elegida: o, ms }])
    if (!ok) {
      falladas.current.add(p.id)
      // vuelve tres preguntas después, hasta que salga bien
      setCola((c) => { const q = [...c]; q.splice(Math.min(q.length, n + 4), 0, p); return q })
    }
  }, [p, elegida, n])
  const siguiente = useCallback(() => {
    setN((x) => x + 1); setElegida(null); inicio.current = Date.now()
    document.querySelector('main')?.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    if (pestana !== 'practicar') return
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const i = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase())
      if (!elegida && i >= 0 && opciones[i]) { e.preventDefault(); responder(opciones[i]) }
      else if (elegida && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); siguiente() }
    }
    // En captura: después de responder, Espacio pasa de pregunta y no llega al visor 3D
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, [pestana, elegida, opciones, responder, siguiente])

  const cabecera = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="test-pestanas" role="tablist">
        <button role="tab" aria-selected={pestana === 'practicar'} onClick={() => setPestana('practicar')}>Practicar</button>
        <button role="tab" aria-selected={pestana === 'progreso'} onClick={() => { setPestana('progreso'); refrescar((x) => x + 1) }}>Mi progreso</button>
      </div>
      <div className="flex max-w-full gap-1 overflow-x-auto" role="group" aria-label="Tipo de pregunta">
        {CLASES.map(([c, nombre]) => <button key={c} className="filtro" aria-pressed={clase === c} onClick={() => setClase(c)}>{nombre}</button>)}
      </div>
      <button className="filtro" aria-pressed={blanco} onClick={() => setBlanco(!blanco)}>Sólo cinturón blanco</button>
    </div>
  )

  if (pestana === 'progreso') {
    return <div className="mx-auto max-w-5xl space-y-5 p-4">{cabecera}<Progreso pool={pool} practicar={(l) => empezar(mezclar(l).slice(0, TAM))} reiniciar={() => { borrar(); empezar(sesion(pool, TAM)) }} /></div>
  }

  if (!p) return <div className="mx-auto max-w-5xl space-y-5 p-4">{cabecera}<Resumen hechas={hechas} otra={() => empezar(sesion(pool, TAM))} verProgreso={() => setPestana('progreso')} /></div>

  const acerto = elegida === p.correcta
  const repetida = falladas.current.has(p.id) && !elegida
  const clipElegida = elegida ? p.clips[elegida] : undefined
  const clipCorrecta = p.clips[p.correcta]
  const puedeComparar = !!elegida && !acerto && !!clipElegida && !!clipCorrecta && clipElegida !== clipCorrecta
  const clip = !elegida ? p.clip : puedeComparar && comparar === 'elegida' ? clipElegida : p.clase === 'situacion' ? clipCorrecta ?? p.clip : p.clip
  const pie = !elegida ? (p.clase !== 'nombre' && p.clipNota ? p.clipNota : '')
    : puedeComparar && comparar === 'elegida' ? `Esto es lo que elegiste: ${elegida}.` : p.clase === 'situacion' && clipCorrecta ? `Así se ve la respuesta: ${p.correcta}.` : `Esto es: ${p.correcta}.`

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      {cabecera}
      <div className="flex items-center gap-3">
        <ol className="test-tira" aria-label={`Pregunta ${n + 1} de ${cola.length}`}>
          {cola.map((q, i) => {
            const r = hechas[i]
            return <li key={i} data-estado={r ? (r.elegida === r.p.correcta ? 'bien' : 'mal') : i === n ? 'actual' : ''} title={r ? q.correcta : undefined} />
          })}
        </ol>
        <span className="shrink-0 text-xs tabular-nums text-tenue">{n + 1} de {cola.length}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <figure className="test-tarjeta overflow-hidden">
          {puedeComparar && (
            <div className="flex gap-1.5 border-b border-linea p-2" role="group" aria-label="Movimiento mostrado">
              <button className="filtro !h-7 !text-xs" aria-pressed={comparar === 'correcta'} onClick={() => setComparar('correcta')}>La correcta</button>
              <button className="filtro !h-7 !text-xs" aria-pressed={comparar === 'elegida'} onClick={() => setComparar('elegida')}>Lo que elegiste</button>
            </div>
          )}
          {clip ? <Escena3D key={`${p.id}:${n}:${elegida ? comparar : 'p'}`} clip={clip} alto={340} /> : <p className="p-6 text-sm text-tenue">Esta pregunta no tiene animación.</p>}
          <figcaption className="border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">{pie} {NOMBRE} es la figura clara y el rival la roja. Arrastra para girar la cámara.</figcaption>
        </figure>

        <div className="space-y-3">
          <p className="flex flex-wrap items-center gap-2 text-xs text-tenue">
            <span className="test-chip">{ETIQUETA[p.clase]}</span><span>{p.contexto}</span>
            {repetida && <span className="test-chip" data-tono="repaso">Vuelve porque la fallaste</span>}
          </p>
          <h2 className="text-[22px] font-semibold leading-snug">{p.pregunta}</h2>
          <div className="grid gap-2" role="group" aria-label="Alternativas">
            {opciones.map((o, i) => {
              const estado = !elegida ? '' : o === p.correcta ? 'bien' : o === elegida ? 'mal' : 'gris'
              return (
                <button key={o} className="test-opcion" data-estado={estado} disabled={!!elegida} onClick={() => responder(o)}>
                  <span className="test-letra">{estado === 'bien' ? '✓' : estado === 'mal' ? '✕' : 'ABCD'[i]}</span><span>{o}</span>
                  {estado === 'mal' && <span className="ml-auto shrink-0 text-xs text-tenue">Tu respuesta</span>}
                </button>
              )
            })}
          </div>
          {!elegida && <p className="hidden text-xs text-tenue lg:block">También puedes contestar con las teclas 1 a 4.</p>}

          {elegida && (
            <div className="test-veredicto" data-ok={acerto} aria-live="polite">
              <p className="text-base font-semibold">{acerto ? 'Correcto' : `Era: ${p.correcta}`}</p>
              {!acerto && <p>Elegiste <b>{elegida}</b>. {puedeComparar ? 'Compara los dos movimientos con los botones de arriba de la animación. ' : ''}Esta pregunta vuelve en un momento y el test recordará esta confusión.</p>}
              {acerto && hechas[hechas.length - 1]?.ms > LENTA_MS && <p>Te tomó más de {LENTA_MS / 1000} segundos, así que vuelve mañana en vez de espaciarse más.</p>}
              <p className="text-tenue">{p.explica}</p>
              {p.otras && p.otras.length > 0 && <p className="text-tenue">Desde ahí también sirve: {p.otras.join(', ')}.</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                <button className="test-siguiente" onClick={siguiente}>{n + 1 < cola.length ? 'Siguiente' : 'Ver resultado'}</button>
                {p.ver && <button className="filtro !h-9" onClick={() => ir(p.ver!)}>Verla en el árbol</button>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const Dato = ({ valor, texto, color }: { valor: string; texto: string; color?: string }) => (
  <div className="test-tarjeta p-4">
    <p className="font-[family-name:var(--font-titulo)] text-3xl font-semibold tabular-nums" style={color ? { color } : undefined}>{valor}</p>
    <p className="mt-1 text-sm text-tenue">{texto}</p>
  </div>
)

function Resumen({ hechas, otra, verProgreso }: { hechas: Respuesta[]; otra: () => void; verProgreso: () => void }) {
  const primeras = hechas.filter((r, i) => hechas.findIndex((x) => x.p.id === r.p.id) === i)
  const bien = primeras.filter((r) => r.elegida === r.p.correcta).length
  const fallos = hechas.filter((r) => r.elegida !== r.p.correcta)
  const seg = hechas.length ? hechas.reduce((s, r) => s + r.ms, 0) / hechas.length / 1000 : 0
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Sesión terminada</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Dato valor={`${bien} de ${primeras.length}`} texto="Acertadas a la primera" color="#00a888" />
        <Dato valor={String(fallos.length)} texto={fallos.length === 1 ? 'Fallo, ya repasado en la sesión' : 'Fallos, ya repasados en la sesión'} color={fallos.length ? '#e07a68' : undefined} />
        <Dato valor={`${seg.toFixed(1)} s`} texto="Tiempo medio por respuesta" />
      </div>
      {fallos.length > 0 && (
        <div className="test-tarjeta p-4">
          <h3 className="mb-2 text-base font-semibold">Lo que confundiste en esta sesión</h3>
          <ul className="space-y-1.5 text-sm">
            {fallos.map((r, i) => <li key={i} className="flex flex-wrap gap-x-2"><span className="text-tenue">Elegiste</span><b>{r.elegida}</b><span className="text-tenue">y era</span><b>{r.p.correcta}</b></li>)}
          </ul>
        </div>
      )}
      <p className="text-sm leading-relaxed text-tenue">Lo que acertaste rápido se espacia: vuelve en 1, 3, 7, 16 y 35 días. Lo que fallaste o te costó vuelve mañana.{persistente ? '' : ' En esta ventana el navegador no deja guardar el avance, así que se pierde al cerrarla. Abre la app con «Abrir BJJ.cmd» para que se conserve.'}</p>
      <div className="flex flex-wrap gap-2">
        <button className="test-siguiente" onClick={otra}>Otra sesión</button>
        <button className="filtro !h-9" onClick={verProgreso}>Ver mi progreso</button>
      </div>
    </div>
  )
}

function Progreso({ pool, practicar, reiniciar }: { pool: Pregunta[]; practicar: (l: Pregunta[]) => void; reiniciar: () => void }) {
  const m = leer()
  const cuenta = (l: Pregunta[]) => {
    const c: Record<Estado, number> = { dominada: 0, aprendiendo: 0, nueva: 0 }
    for (const p of l) c[estadoDe(m.fichas[p.id])]++
    return c
  }
  const total = cuenta(pool)
  const vistas = pool.filter((p) => m.fichas[p.id]?.vistas)
  const intentos = vistas.reduce((s, p) => s + m.fichas[p.id].vistas, 0), errores = vistas.reduce((s, p) => s + m.fichas[p.id].fallos, 0)
  const tocan = vistas.filter((p) => m.fichas[p.id].vence <= Date.now()).length
  const grupos = (clave: (p: Pregunta) => string) => [...new Set(pool.map(clave))].map((g) => {
    const l = pool.filter((p) => clave(p) === g), v = l.filter((p) => m.fichas[p.id]?.vistas)
    const it = v.reduce((s, p) => s + m.fichas[p.id].vistas, 0), er = v.reduce((s, p) => s + m.fichas[p.id].fallos, 0)
    return { g, l, c: cuenta(l), it, er }
  })
  const nombres = new Set(pool.map((p) => p.correcta))
  const confusiones = pares().filter((x) => nombres.has(x.a) || nombres.has(x.b)).slice(0, 8)
  const dificiles = vistas.filter((p) => m.fichas[p.id].fallos > 0).sort((a, b) => m.fichas[b.id].fallos / m.fichas[b.id].vistas - m.fichas[a.id].fallos / m.fichas[a.id].vistas || m.fichas[b.id].fallos - m.fichas[a.id].fallos).slice(0, 6)

  const Barra = ({ c, n }: { c: Record<Estado, number>; n: number }) => (
    <span className="test-barra" role="img" aria-label={`${c.dominada} dominadas, ${c.aprendiendo} aprendiendo, ${c.nueva} por ver`}>
      {(['dominada', 'aprendiendo', 'nueva'] as Estado[]).map((e) => c[e] > 0 && <i key={e} style={{ width: `${(c[e] / n) * 100}%`, background: ESTADOS[e].color }} title={`${ESTADOS[e].nombre}: ${c[e]}`} />)}
    </span>
  )
  const Tabla = ({ titulo, filas }: { titulo: string; filas: ReturnType<typeof grupos> }) => (
    <div className="test-tarjeta p-4">
      <h3 className="mb-3 text-base font-semibold">{titulo}</h3>
      <div className="space-y-2.5">
        {filas.map((f) => (
          <div key={f.g} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate">{f.g}</span><Barra c={f.c} n={f.l.length} />
            <span className="w-24 text-right text-xs tabular-nums text-tenue">{f.it ? `${Math.round((1 - f.er / f.it) * 100)}% de acierto` : 'Sin intentos'}</span>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Dato valor={String(total.dominada)} texto={`Dominadas de ${pool.length}`} color="#00a888" />
        <Dato valor={String(total.aprendiendo)} texto="Aprendiendo" color="#d9a01f" />
        <Dato valor={String(tocan)} texto="Toca repasar hoy" />
        <Dato valor={intentos ? `${Math.round((1 - errores / intentos) * 100)}%` : 'Sin datos'} texto={intentos ? `Acierto en ${intentos} respuestas` : 'Aún no has contestado'} />
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-tenue">
        {(['dominada', 'aprendiendo', 'nueva'] as Estado[]).map((e) => <span key={e} className="flex items-center gap-1.5"><i className="punto" style={{ background: ESTADOS[e].color }} />{ESTADOS[e].nombre}</span>)}
        <span>Dominada: acertada rápido en repasos separados por días.</span>
      </p>

      <div className="test-tarjeta p-4">
        <h3 className="text-base font-semibold">Dónde te confundes más</h3>
        {confusiones.length === 0 ? <p className="mt-2 text-sm text-tenue">Todavía no hay confusiones registradas. Aparecen aquí cuando eliges una alternativa equivocada.</p> : (
          <>
            <ul className="mt-3 space-y-2">
              {confusiones.map((x) => (
                <li key={`${x.clase}${x.a}${x.b}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="test-veces">{x.veces} {x.veces === 1 ? 'vez' : 'veces'}</span>
                  <span><b>{x.a}</b> <span className="text-tenue">con</span> <b>{x.b}</b></span>
                  <button className="filtro !h-7 !text-xs ml-auto" onClick={() => practicar(pool.filter((p) => [x.a, x.b].includes(p.correcta)))}>Practicar este par</button>
                </li>
              ))}
            </ul>
            <button className="test-siguiente mt-4" onClick={() => { const s = new Set(confusiones.flatMap((x) => [x.a, x.b])); practicar(pool.filter((p) => s.has(p.correcta))) }}>Practicar todas mis confusiones</button>
          </>
        )}
      </div>

      {dificiles.length > 0 && (
        <div className="test-tarjeta p-4">
          <h3 className="mb-2 text-base font-semibold">Preguntas que más fallas</h3>
          <ul className="space-y-1.5 text-sm">
            {dificiles.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-x-3"><span>{p.clase === 'situacion' ? p.pregunta : `${ETIQUETA[p.clase]}: ${p.correcta}`}</span><span className="tabular-nums text-tenue">{m.fichas[p.id].fallos} de {m.fichas[p.id].vistas} falladas</span></li>)}
          </ul>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Tabla titulo="Por tipo de pregunta" filas={grupos((p) => ETIQUETA[p.clase])} />
        <Tabla titulo="Por zona del combate" filas={grupos((p) => p.zona)} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs leading-snug text-tenue">
        <p className="max-w-2xl">Cómo decide el test: cada pregunta vive en una caja. Si aciertas rápido sube y tarda más en volver (1, 3, 7, 16 y 35 días). Si fallas baja dos cajas, vuelve en la misma sesión y la alternativa que elegiste se guarda para ponértela otra vez junto a la correcta.{persistente ? ' El avance se guarda solo; con Abrir BJJ.cmd queda en un archivo de tu PC.' : ' En esta ventana el navegador no deja guardar el avance.'}</p>
        <button className="filtro" onClick={() => { if (window.confirm('¿Borrar todo tu avance del test? No se puede deshacer.')) reiniciar() }}>Borrar mi avance</button>
      </div>
    </div>
  )
}
