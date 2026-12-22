import { useState, type ReactNode } from 'react'
import Escena3D from './Escena3D'
import { MODELOS } from './Modelo'
import { encadenar } from './camino'
import type { Seleccion } from './Grafo'
import Medidor from './Medidor'
import Visual from './Visual'
import { aristaPorId, fuentePorId, guias, nodoPorId, pct, sistemas, tecnicas, wilson } from './datos'
import { canal, clipArista, NOMBRE } from './anim'
import { Tarjeta } from './Video'

type Ir = (s: Seleccion) => void

export const Fuentes = ({ ids }: { ids: string[] }) => (
  <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-tenue">
    {ids.map((id) => { const f = fuentePorId.get(id)!; return <a key={id} className="enlace" href={f.urls[0]} target="_blank" rel="noreferrer">{f.nombre}</a> })}
  </p>
)
const Enlace = ({ fuente }: { fuente: string }) => <a className="enlace" href={fuentePorId.get(fuente)!.urls[0]} target="_blank" rel="noreferrer">Fuente</a>

export const Cifras = ({ lista }: { lista: { valor: string; texto: string; fuente: string }[] }) => (
  <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
    {lista.map((c) => (
      <div key={c.valor + c.texto}>
        <dt className="font-titulo text-2xl font-semibold">{c.valor}</dt>
        <dd className="mt-1 text-sm leading-relaxed text-tenue">{c.texto} <Enlace fuente={c.fuente} /></dd>
      </div>
    ))}
  </dl>
)
const Seccion = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="border-t border-linea pt-6"><h3 className="mb-4 text-xl font-semibold">{titulo}</h3>{children}</section>
)

/** Guía de una técnica. El contenido vive en data/sistemas.json. */
export default function Guia({ ir, clave }: { ir: Ir; clave: string }) {
  const g = guias[clave]
  const [resp, setResp] = useState(0)
  const p1 = (x: number) => pct(Math.round(x * 10) / 10)
  const secuencia = g.ruta ? encadenar(g.ruta.map((id) => aristaPorId.get(id)!)) : null
  const elegida = g.respuestas[resp], clipResp = elegida?.arista ? clipArista(elegida.arista) : undefined
  return (
    <div className="mx-auto max-w-[1160px] space-y-10 px-4 py-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div>
          <h2 className="text-3xl font-semibold leading-tight">{g.titulo}</h2>
          {g.alterno && <p className="mt-1 text-tenue">{g.alterno}</p>}
          <p className="mt-3 max-w-[65ch] leading-relaxed">{g.resumen}</p>
          <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-tenue"><strong className="font-semibold text-texto">{g.lectura_titulo}</strong> {g.lectura}</p>
          <button className="filtro mt-5" onClick={() => ir({ clase: 'nodo', id: g.boton_nodo })}>Ver en el árbol</button>
        </div>
        <Visual id={`nodo:${g.boton_nodo}`} visualRef={`svg:${g.visual}`} />
      </div>

      {g.reglas && (
        <Seccion titulo="Dónde está permitida">
          <ul className="divide-y divide-linea">
            {g.reglas.map((r) => (
              <li key={r.org} className="grid gap-x-6 gap-y-1 py-3 md:grid-cols-[190px_250px_1fr]">
                <span className="font-semibold">{r.org}</span>
                <span className={r.estado.startsWith('Prohibida') ? 'font-semibold text-[#ffb4a6]' : ''}>{r.estado}</span>
                <span className="text-sm leading-relaxed text-tenue">{r.texto} <Enlace fuente={r.fuente} /></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-[70ch] text-sm text-tenue">{g.reglas_nota}</p>
        </Seccion>
      )}

      {g.conceptos && (
        <Seccion titulo="Los conceptos, en corto">
          <dl className="grid gap-x-10 gap-y-4 md:grid-cols-2">
            {g.conceptos.map(([t, x]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="mt-0.5 max-w-[58ch] text-sm leading-relaxed text-tenue">{x}</dd></div>)}
          </dl>
        </Seccion>
      )}

      {secuencia && (
        <Seccion titulo="Míralo completo">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_1fr]">
            <figure className="overflow-hidden rounded-lg border border-linea bg-fondo">
              <Escena3D key={clave} clip={secuencia} alto={340} />
              <figcaption className="border-t border-linea px-3 py-2 text-xs leading-snug text-tenue">Movimientos de GrappleMap (dominio público) unidos uno tras otro; puede haber saltos entre un paso y el siguiente.</figcaption>
            </figure>
            <div>
              <p className="max-w-[55ch] leading-relaxed">{g.ruta_texto}</p>
              <ol className="mt-3 max-w-[55ch] list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-tenue">
                {g.ruta!.map((id) => <li key={id}><button className="enlace" onClick={() => ir({ clase: 'arista', id })}>{aristaPorId.get(id)!.nombre}</button></li>)}
              </ol>
            </div>
          </div>
        </Seccion>
      )}

      <Seccion titulo="El setup, paso a paso">
        <ol className="space-y-6">
          {g.pasos.map((p, i) => (
            <li key={p.titulo} className="grid gap-x-6 gap-y-3 md:grid-cols-[28px_1fr_230px]">
              <span className="font-titulo text-2xl font-semibold leading-none text-tenue">{i + 1}</span>
              <div className="max-w-[65ch]">
                <h4 className="font-semibold">{p.titulo}</h4>
                <p className="mt-1 leading-relaxed">{p.texto}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-tenue"><strong className="font-semibold">Error común:</strong> {p.error}</p>
              </div>
              <div className="space-y-1.5"><Medidor quien={NOMBRE} valor={p.tu} /><Medidor quien="Rival" valor={p.rival} /></div>
            </li>
          ))}
        </ol>
      </Seccion>

      {g.seguridad && (
        <Seccion titulo="Para no lastimar a nadie">
          <ul className="max-w-[75ch] list-disc space-y-1.5 pl-5 leading-relaxed">{g.seguridad.map((s) => <li key={s}>{s}</li>)}</ul>
        </Seccion>
      )}

      <Seccion titulo="Siguientes pasos según lo que haga el rival">
        <p className="mb-4 max-w-[70ch] text-sm text-tenue">Toca una reacción para ver la respuesta animada.</p>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <ul className="space-y-2">
            {g.respuestas.map((r, n) => (
              <li key={r.reaccion}>
                <button className="respuesta" aria-pressed={n === resp} onClick={() => setResp(n)}>
                  <span className="text-sm text-tenue">Si… {r.reaccion.charAt(0).toLowerCase() + r.reaccion.slice(1)}</span>
                  <span className="font-semibold">{r.respuesta}</span>
                  {n === resp && <span className="text-sm leading-relaxed text-tenue">{r.porque}</span>}
                </button>
              </li>
            ))}
          </ul>
          <figure className="visor-fijo overflow-hidden rounded-lg border border-linea bg-fondo">
            {clipResp
              ? <Escena3D key={elegida.arista} clip={clipResp} alto={300} />
              : <p className="p-6 text-sm text-tenue">Esta respuesta no tiene animación.</p>}
            <figcaption className="space-y-2 border-t border-linea px-3 py-2.5">
              <p className="font-semibold">{elegida.respuesta}</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Medidor quien={NOMBRE} valor={elegida.tu} />
                {elegida.arista && <button className="boton-mini" aria-label={`Ver en el árbol: ${elegida.respuesta}`} onClick={() => ir({ clase: 'arista', id: elegida.arista! })}>Ver en árbol</button>}
              </div>
              {clipResp?.nota && <p className="text-xs leading-snug text-tenue">{clipResp.nota}</p>}
            </figcaption>
          </figure>
        </div>
      </Seccion>

      <Seccion titulo="Qué tanto cansa">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <ul className="space-y-4">
            {g.desgaste.map((d) => <li key={d.nombre}><p className="mb-1 text-sm font-semibold">{d.nombre}</p><div className="flex flex-wrap gap-x-6 gap-y-1"><Medidor quien={NOMBRE} valor={d.tu} /><Medidor quien="Rival" valor={d.rival} /></div></li>)}
          </ul>
          <div>
            <span className="insignia alerta">Estimación de criterio, no medida</span>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-tenue">{g.desgaste_nota}</p>
          </div>
        </div>
        <h4 className="mb-4 mt-8 font-semibold">Lo que sí está medido</h4>
        <Cifras lista={g.medido} />
      </Seccion>

      <Seccion titulo={g.tasas_titulo}>
        <p className="mb-5 max-w-[70ch] leading-relaxed">{g.tasas_texto}</p>
        <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
          {g.tasas.map(([k, serie, nota]) => { const e = tecnicas[k][serie]; return (
            <div key={k + serie}><dt className="font-titulo text-2xl font-semibold">{pct(e.tasa!)}</dt><dd className="mt-1 text-sm leading-relaxed"><strong className="font-semibold">{tecnicas[k].nombre}</strong>, {e.exitos} de {e.intentos}<br /><span className="text-tenue">{nota}</span><br /><span className="text-xs text-tenue">Intervalo de confianza al 95%: {p1(wilson(e.exitos!, e.intentos!)[0])} a {p1(wilson(e.exitos!, e.intentos!)[1])}{serie === 'adcc' && (MODELOS.derribo.filas.find((f) => f.k === k) ?? MODELOS.sumision.filas.find((f) => f.k === k)) ? `. Tasa ajustada: ${p1((MODELOS.derribo.filas.find((f) => f.k === k) ?? MODELOS.sumision.filas.find((f) => f.k === k))!.aj)}` : ''}</span></dd></div>
          ) })}
        </dl>
        <p className="mt-4 text-xs text-tenue">{g.tasas_pie}</p>
      </Seccion>

      <Seccion titulo="Cómo entrenarlo">
        <ul className="grid gap-x-10 gap-y-5 md:grid-cols-2">
          {g.practica.map((p) => <li key={p.titulo}><h4 className="font-semibold">{p.titulo}</h4><p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-tenue">{p.texto}</p></li>)}
        </ul>
        <p className="mt-5 max-w-[70ch] text-sm leading-relaxed text-tenue">Plan sugerido por criterio propio. Entrénalo con supervisión de tu profesor antes de usarlo con resistencia.</p>
      </Seccion>
      <Fuentes ids={g.fuentes} />
    </div>
  )
}

function ReglasAdcc() {
  const a = sistemas.adcc
  return (
    <section className="rounded-xl border border-linea bg-panel p-5">
      <h3 className="text-xl font-semibold">{a.titulo}</h3>
      <p className="mt-1 max-w-[75ch] text-sm leading-relaxed text-tenue">{a.nota}</p>
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
        <div>
          <h4 className="mb-2 font-semibold">Puntos</h4>
          <ul className="space-y-2">
            {a.puntos.map(([v, t]) => <li key={t} className="grid grid-cols-[52px_1fr] items-baseline gap-2"><span className={`font-titulo text-2xl font-semibold ${v.startsWith('+') ? '' : 'text-[#ffb4a6]'}`}>{v}</span><span className="text-sm leading-relaxed">{t}</span></li>)}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-tenue">{a.tiempos}</p>
        </div>
        <div>
          <h4 className="mb-2 font-semibold">Qué es legal en los ADCC Open</h4>
          <ul className="divide-y divide-linea">
            {a.legales.map(([n, t]) => <li key={n} className="grid gap-x-4 py-2 sm:grid-cols-[190px_1fr]"><span className="text-sm font-medium">{n}</span><span className="text-sm leading-relaxed text-tenue">{t}</span></li>)}
          </ul>
        </div>
      </div>
      <h4 className="mb-2 mt-6 font-semibold">Cómo lo leo para tu juego</h4>
      <ul className="max-w-[80ch] list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{a.lectura.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mb-2 mt-3 text-xs text-tenue">La lectura es criterio propio. Los puntos, tiempos y técnicas legales vienen de las fuentes.</p>
      <Fuentes ids={a.fuentes} />
    </section>
  )
}

function Canal() {
  return (
    <section className="rounded-xl border border-linea bg-panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="text-xl font-semibold">{canal.nombre} en YouTube</h3>
        <a className="enlace text-sm" href={canal.url} target="_blank" rel="noreferrer">Abrir el canal</a>
      </div>
      <p className="mt-1 max-w-[75ch] text-sm leading-relaxed text-tenue">{canal.dato}. {canal.nota}</p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {canal.videos.map((v) => (
          <li key={v.id}><Tarjeta v={{ id: v.id, t: v.t, by: canal.nombre, len: v.len ?? '', cap: v.nota, es: true }} marcas={v.marcas} /></li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-tenue">Los videos necesitan internet. Con el archivo «Abrir BJJ» se reproducen aquí mismo; abierta de otra forma, se abren en YouTube.</p>
    </section>
  )
}

function Juegos({ ir }: { ir: Ir }) {
  const j = sistemas.juegos
  return (
    <section className="border-t border-linea pt-6">
      <h3 className="text-xl font-semibold">{j.titulo}</h3>
      <p className="mt-2 max-w-[70ch] leading-relaxed">{j.intro}</p>
      <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {j.lista.map((x) => (
          <li key={x.titulo} className="flex flex-col rounded-lg border border-linea p-4">
            <h4 className="font-semibold">{x.titulo}</h4>
            <p className="mt-1 text-sm leading-relaxed text-tenue">{x.inicio}</p>
            <dl className="mt-3 space-y-2 text-sm leading-relaxed">
              <div><dt className="font-semibold">{NOMBRE} gana si logra</dt><dd>{x.kurt}</dd></div>
              <div><dt className="font-semibold">El rival gana si logra</dt><dd>{x.rival}</dd></div>
            </dl>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
              <span className="text-xs text-tenue">{x.tiempo}</span>
              <button className="filtro" onClick={() => ir({ clase: 'nodo', id: x.nodo })}>Ver {nodoPorId.get(x.nodo)!.nombre}</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mb-3 mt-5 max-w-[75ch] text-sm leading-relaxed text-tenue">{j.nota}</p>
      <Fuentes ids={j.fuentes} />
    </section>
  )
}

function Cuerpo() {
  const c = sistemas.cuerpo
  return (
    <section className="border-t border-linea pt-6">
      <h3 className="text-xl font-semibold">{c.titulo}</h3>
      <p className="mb-5 mt-2 max-w-[75ch] text-sm leading-relaxed text-tenue">{c.nota}</p>
      <Cifras lista={c.cifras} />
      <h4 className="mb-2 mt-7 font-semibold">Qué hacer con esto</h4>
      <ul className="max-w-[75ch] list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{c.consejos.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mt-3 text-xs text-tenue">Los consejos son criterio propio a partir de esas cifras. Ante una lesión, consulta a un profesional de salud.</p>
    </section>
  )
}

export function Sistemas({ ir }: { ir: Ir }) {
  return (
    <div className="mx-auto max-w-[1160px] space-y-8 px-4 py-6 lg:px-8">
      <div>
        <h2 className="text-3xl font-semibold leading-tight">Sistemas No-Gi y reglas ADCC</h2>
        <p className="mt-3 max-w-[70ch] leading-relaxed">Lo que comparten: agarre con ventaja, ataques en cadena y un plan para el momento en que el primero falla.</p>
        <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-tenue">Resumen hecho con índices públicos, artículos y entrevistas. No vi los cursos de pago. Las claves combinan esas fuentes con criterio propio.</p>
      </div>
      <ReglasAdcc />
      <Canal />
      <Cifras lista={sistemas.contexto} />
      <Juegos ir={ir} />
      <Cuerpo />
      <div className="divide-y divide-linea border-y border-linea">
        {sistemas.sistemas.map((s) => (
          <article key={s.id} className="grid gap-x-10 gap-y-4 py-7 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <h3 className="text-xl font-semibold">{s.nombre}</h3>
              <p className="text-sm text-tenue">{s.autor}</p>
              <p className="mt-2 max-w-[55ch] leading-relaxed">{s.idea}</p>
            </div>
            <div className="space-y-4">
              <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">{s.claves.map((c) => <li key={c}>{c}</li>)}</ul>
              <div>
                <p className="mb-1.5 text-sm text-tenue">Recorrido en el árbol</p>
                <ol className="flex flex-wrap gap-1.5">{s.cadena.map((id) => <li key={id}><button className="filtro" onClick={() => ir({ clase: 'nodo', id })}>{nodoPorId.get(id)!.nombre}</button></li>)}</ol>
              </div>
              <Fuentes ids={s.fuentes} />
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
