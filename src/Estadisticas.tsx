import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Ejemplo from './Ejemplo'
import { Bosque, Duelos } from './Modelo'
import type { Seleccion } from './Grafo'
import { NIVELES, SERIES, fuentePorId, fuentes, intervalo, muestraBaja, num, pct, stats, tecnicas, type Nivel, type Serie } from './datos'

const TENUE = '#b5a8b0', REJILLA = '#382d36', SUPERFICIE = '#1b161b'
const EXITO = SERIES.adcc.color, FALLO = '#483944'
const RESULTADOS = { sumision: { nombre: 'Sumisión', color: '#e24d8b' }, puntos: { nombre: 'Puntos', color: '#8896d8' }, otros: { nombre: 'Decisión y otros', color: '#6b5a66' } }
const eje = { stroke: TENUE, fontSize: 12, tickLine: false, axisLine: false } as const
const leyenda = (v: string) => <span style={{ color: TENUE, fontSize: 12.5 }}>{v}</span>

type Fila = Record<string, string | number | null>
type Abrir = (tecnica: string) => void
interface Columna { clave: string; nombre: string; formato?: (v: string | number | null, f: Fila) => ReactNode }

function Tabla({ filas, columnas }: { filas: Fila[]; columnas: Columna[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr>{columnas.map((c, i) => <th key={c.clave} className={`border-b border-linea px-2 py-1.5 font-medium text-tenue ${i ? 'text-right' : 'text-left'}`}>{c.nombre}</th>)}</tr></thead>
        <tbody>{filas.map((f, n) => (
          <tr key={n}>{columnas.map((c, i) => <td key={c.clave} className={`border-b border-linea px-2 py-1.5 tabular-nums ${i ? 'text-right' : 'text-left'}`}>{f[c.clave] === null ? 'Sin dato' : c.formato ? c.formato(f[c.clave], f) : f[c.clave]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  )
}

const Insignia = ({ nivel }: { nivel: Nivel }) => <span className={`insignia ${nivel === 'confirmado' ? '' : 'alerta'}`}>{NIVELES[nivel]}</span>

function Tarjeta({ titulo, detalle, nivel, refs, alto, grafico, filas, columnas, ancha, clic }: {
  titulo: string; detalle: string; nivel: Nivel; refs: string[]; alto: number; grafico: ReactNode; filas: Fila[]; columnas: Columna[]; ancha?: boolean; clic?: boolean
}) {
  const [tabla, setTabla] = useState(false)
  return (
    <section className={`min-w-0 rounded-xl border border-linea bg-panel p-5 ${ancha ? 'xl:col-span-2' : ''}`}>
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-lg font-semibold leading-snug">{titulo}</h2>
        <button className="boton-mini flex-none" onClick={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</button>
      </div>
      <p className="mb-4 mt-1 max-w-[70ch] text-sm leading-relaxed text-tenue">{detalle}{clic && <> <strong className="font-medium text-texto">Haz clic en una barra o en un nombre para ver el ejemplo real.</strong></>}</p>
      {tabla ? <Tabla filas={filas} columnas={columnas} /> : <div className={clic ? 'clic' : ''} style={{ height: alto }}><ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 500, height: alto }}>{grafico as React.ReactElement}</ResponsiveContainer></div>}
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-tenue">
        <Insignia nivel={nivel} />
        {refs.map((r) => { const f = fuentePorId.get(r)!; return <a key={r} className="enlace" href={f.urls[0]} target="_blank" rel="noreferrer">{f.nombre}</a> })}
      </p>
    </section>
  )
}

function Globo({ active, payload, render }: { active?: boolean; payload?: readonly { payload?: Fila }[]; render: (f: Fila) => ReactNode }) {
  const f = payload?.[0]?.payload
  return active && f ? <div className="max-w-[270px] rounded-lg border border-linea bg-fondo px-3 py-2 text-[13px] leading-relaxed">{render(f)}</div> : null
}
const cursor = { fill: '#ffffff0a' }

const filaTecnica = (id: string) => {
  const t = tecnicas[id], a = t.adcc, i = t.ibjjf
  return { id, tecnica: t.nombre, exitos: a.exitos, fallos: a.intentos! - a.exitos!, intentos: a.intentos, tasa: a.tasa, tasa_ibjjf: i.tasa, intentos_ibjjf: i.intentos, exitos_ibjjf: i.exitos } as Fila
}
const derribos = stats.orden_derribos.map(filaTecnica)
const sumisiones = stats.orden_sumisiones.map(filaTecnica)
const conMuestra = (f: Fila[]) => f.filter((x) => !muestraBaja(x.intentos as number)).sort((a, b) => (b.tasa as number) - (a.tasa as number))
const reparto = stats.reparto_sumisiones.filas.map((f) => ({ tecnica: f.tecnica, adcc: f.adcc, ibjjf_nogi: f.ibjjf_nogi })) as Fila[]
const ufc = stats.ufc.reparto as unknown as Fila[]
const CIRCUITOS = [['adcc', 'ADCC', '#338ced'], ['ufc', 'UFC', '#c98500']] as const
const resultados = stats.resultados.map((r) => ({ ...r, p_sumision: (r.sumision / r.combates) * 100, p_puntos: (r.puntos / r.combates) * 100, p_otros: (r.otros / r.combates) * 100 })) as unknown as Fila[]
const series = Object.keys(SERIES) as Serie[]

const columnasTecnica = (abrir: Abrir): Columna[] => [
  { clave: 'tecnica', nombre: 'Técnica', formato: (v, f) => <button className="enlace text-left" onClick={() => abrir(f.id as string)}>{v}</button> },
  { clave: 'intentos', nombre: 'Intentos ADCC' }, { clave: 'exitos', nombre: 'Logrados' }, { clave: 'tasa', nombre: 'Tasa ADCC', formato: (v) => pct(v as number) },
  { clave: 'intentos_ibjjf', nombre: 'Intentos IBJJF No-Gi' }, { clave: 'tasa_ibjjf', nombre: 'Tasa IBJJF No-Gi', formato: (v) => pct(v as number) },
]
const globoTecnica = (f: Fila) => {
  const ic = intervalo(f.exitos as number, f.intentos as number)
  return <><strong>{f.tecnica}</strong><br />ADCC: {f.exitos} de {f.intentos}, {pct(f.tasa as number)}<br />Rango probable: {num(Math.round(ic[0]))} a {pct(Math.round(ic[1]))}<br />
    {f.tasa_ibjjf === null ? 'IBJJF No-Gi: sin dato' : `IBJJF No-Gi, finales: ${f.exitos_ibjjf} de ${f.intentos_ibjjf}`}<br /><span className="text-tenue">Clic para ver el ejemplo real</span></>
}

// El nombre de cada técnica en el eje es un botón: abre el ejemplo real
const marca = (datos: Fila[], abrir: Abrir) => (p: { x: number | string; y: number | string; payload: { value: string } }) => {
  const id = datos.find((d) => d.tecnica === p.payload.value)?.id as string
  return (
    <text x={p.x} y={p.y} dy={4} textAnchor="end" fontSize={12} className="marca" tabIndex={0} role="button" aria-label={`Ver ejemplo real de ${p.payload.value}`}
      onClick={() => abrir(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(id) } }}>{p.payload.value}</text>
  )
}
const alClic = (abrir: Abrir) => (d: unknown) => {
  const x = d as { payload?: Fila; id?: string } | undefined
  const id = (x?.payload?.id ?? x?.id) as string | undefined
  if (id) abrir(id)
}

const volumen = (datos: Fila[], abrir: Abrir) => (
  <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 36, top: 0, bottom: 0 }}>
    <CartesianGrid horizontal={false} stroke={REJILLA} />
    <XAxis type="number" {...eje} />
    <YAxis type="category" dataKey="tecnica" width={176} interval={0} {...eje} tick={marca(datos, abrir)} />
    <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={globoTecnica} />} />
    <Legend formatter={leyenda} iconType="circle" iconSize={9} itemSorter={null} />
    <Bar dataKey="exitos" name="Logrados" stackId="a" fill={EXITO} stroke={SUPERFICIE} strokeWidth={1} barSize={16} isAnimationActive={false} onClick={alClic(abrir)} />
    <Bar dataKey="fallos" name="No logrados" stackId="a" fill={FALLO} stroke={SUPERFICIE} strokeWidth={1} radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} onClick={alClic(abrir)}>
      <LabelList dataKey="intentos" position="right" fill={TENUE} fontSize={12} />
    </Bar>
  </BarChart>
)
const tasas = (datos: Fila[], abrir: Abrir) => (
  <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 48, top: 0, bottom: 0 }}>
    <CartesianGrid horizontal={false} stroke={REJILLA} />
    <XAxis type="number" domain={[0, 'auto']} unit="%" {...eje} />
    <YAxis type="category" dataKey="tecnica" width={176} interval={0} {...eje} tick={marca(datos, abrir)} />
    <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={globoTecnica} />} />
    <Bar dataKey="tasa" name="Tasa de éxito" fill={EXITO} radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false} onClick={alClic(abrir)}>
      <LabelList dataKey="tasa" position="right" fill="#f4eef1" fontSize={12} formatter={(v: unknown) => pct(v as number)} />
    </Bar>
  </BarChart>
)

export default function Estadisticas({ ir }: { ir: (s: Seleccion) => void }) {
  const [ejemplo, setEjemplo] = useState<string | null>(null)
  const columnas = columnasTecnica(setEjemplo)
  const td = stats.ufc.derribos
  const single = tecnicas.single_leg.adcc, body = tecnicas.bodylock.adcc, rnc = tecnicas.rnc.adcc, guillotina = tecnicas.guillotina.adcc
  const tot = stats.totales_derribos_adcc
  const tasaVista = stats.tasa_sumision as unknown as Fila[]
  const hallazgos: [string, string][] = [
    [pct((100 * single.intentos!) / tot.intentos), `de los intentos de derribo en ADCC son single leg, pero sólo se completa ${pct(single.tasa!)}. El bodylock se intenta mucho menos y se completa ${pct(body.tasa!)}.`],
    [pct(rnc.tasa!), `de los intentos de rear naked choke terminan el combate en ADCC. La guillotine se intenta más y cierra ${pct(guillotina.tasa!)}.`],
    [`${td.ganador}% y ${td.perdedor}%`, 'es la mediana de acierto en derribos de ganadores y perdedores en UFC. Es una asociación, no prueba causa.'],
    [pct(stats.ufc.tasa_desde_2011), `de las peleas de UFC desde 2011 terminan en sumisión. En ADCC 2026 fue ${pct(stats.tasa_sumision.find((r) => r.evento === 'ADCC 2026')!.tasa)}.`],
  ]
  return (
    <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-6 lg:px-8">
      <div className="max-w-[75ch]">
        <h2 className="text-2xl font-semibold">No-Gi en números: ADCC primero</h2>
        <p className="mt-2 leading-relaxed text-tenue">ADCC no publica tasas de éxito por técnica. Las de aquí vienen de conteos independientes de combates de los mundiales. IBJJF No-Gi y UFC van como comparación. Cada gráfico indica su fuente y su muestra. No hay estimaciones propias en estas cifras, y son de competidores de élite, no de cinturones blancos.</p>
      </div>

      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        {hallazgos.map(([v, t]) => <div key={t}><dt className="sr-only">Hallazgo</dt><dd><span className="font-titulo text-3xl font-semibold">{v}</span><p className="mt-1 text-sm leading-relaxed text-tenue">{t}</p></dd></div>)}
      </dl>

      <div className="grid gap-5 xl:grid-cols-2">
        <Tarjeta titulo="Derribos con mejor tasa de éxito en ADCC" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24', 'gc_ng24', 'gc_ng25', 'gc_ng26']} alto={430} clic
          detalle={`Sólo técnicas con ${stats.umbral_muestra_baja} intentos o más. El mat return parte de tener ya la espalda, por eso no es comparable con un tiro desde lejos.`}
          filas={derribos} columnas={columnas} grafico={tasas(conMuestra(derribos), setEjemplo)} />
        <Tarjeta titulo="Derribos más intentados en ADCC" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24']} alto={430} clic
          detalle="Intentos sumados de 2022 y 2024. El número al final de la barra es el total de intentos."
          filas={derribos} columnas={columnas} grafico={volumen(derribos, setEjemplo)} />

        <Tarjeta titulo="Sumisiones con mejor tasa de éxito en ADCC" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24', 'gc_ng24', 'gc_ng25', 'gc_ng26']} alto={430} clic
          detalle={`Sólo técnicas con ${stats.umbral_muestra_baja} intentos o más. Kneebar, D'arce y arm triangle quedan fuera por muestra baja; están en la tabla.`}
          filas={sumisiones} columnas={columnas} grafico={tasas(conMuestra(sumisiones), setEjemplo)} />
        <Tarjeta titulo="Sumisiones con más finalizaciones en ADCC" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24']} alto={430} clic
          detalle="Ordenadas por finalizaciones de 2022 y 2024. La barra completa muestra cuántas veces se intentó."
          filas={sumisiones} columnas={columnas} grafico={volumen(sumisiones, setEjemplo)} />

        <Tarjeta titulo="Cómo terminan los combates" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24', 'dg_adcc26', 'dg_ng25']} alto={260} ancha
          detalle="ADCC 2024 y 2026, igual que IBJJF No-Gi 2025, terminaron más por sumisión que por puntos. La muestra IBJJF es de 125 combates registrados, no del torneo completo."
          filas={resultados} columnas={[{ clave: 'evento', nombre: 'Evento' }, { clave: 'combates', nombre: 'Combates' }, { clave: 'sumision', nombre: 'Sumisión' }, { clave: 'puntos', nombre: 'Puntos' }, { clave: 'otros', nombre: 'Decisión y otros' }, { clave: 'p_sumision', nombre: '% sumisión', formato: (v) => pct(v as number) }]}
          grafico={
            <BarChart data={resultados} layout="vertical" margin={{ left: 0, right: 16 }}>
              <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" {...eje} />
              <YAxis type="category" dataKey="evento" width={128} {...eje} stroke="#f4eef1" />
              <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={(f) => <><strong>{f.evento}</strong>, {f.combates} combates<br />Sumisión: {f.sumision}<br />Puntos: {f.puntos}<br />Otros: {f.otros}<br /><span className="text-tenue">{f.nota}</span></>} />} />
              <Legend formatter={leyenda} iconType="circle" iconSize={9} itemSorter={null} />
              {(['sumision', 'puntos', 'otros'] as const).map((k) => (
                <Bar key={k} dataKey={`p_${k}`} name={RESULTADOS[k].nombre} stackId="r" fill={RESULTADOS[k].color} stroke={SUPERFICIE} strokeWidth={2} barSize={24} isAnimationActive={false}>
                  <LabelList dataKey={`p_${k}`} position="center" fill="#fff" fontSize={12} formatter={(v: unknown) => `${Math.round(v as number)}%`} />
                </Bar>
              ))}
            </BarChart>
          } />

        <Tarjeta titulo="Con qué se finaliza: ADCC y UFC" nivel="confirmado" refs={stats.ufc.fuentes} alto={430} ancha
          detalle="Parte de las sumisiones de cada circuito: 95 en ADCC 2022 y 2024, y 1,695 en toda la historia de UFC. El rear naked choke lidera en los dos. El heel hook y el kneebar pesan mucho menos en UFC, donde también hay golpes."
          filas={ufc} columnas={[{ clave: 'tecnica', nombre: 'Finalización' }, ...CIRCUITOS.map(([k, n]) => ({ clave: k, nombre: n, formato: (v: string | number | null) => pct(v as number) }))]}
          grafico={
            <BarChart data={ufc} layout="vertical" margin={{ left: 0, right: 48 }} barGap={2}>
              <CartesianGrid horizontal={false} stroke={REJILLA} />
              <XAxis type="number" unit="%" {...eje} />
              <YAxis type="category" dataKey="tecnica" width={150} interval={0} {...eje} stroke="#f4eef1" />
              <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={(f) => <><strong>{f.tecnica}</strong>{CIRCUITOS.map(([k, n]) => <span key={k}><br />{n}: {pct(f[k] as number)}</span>)}</>} />} />
              <Legend formatter={leyenda} iconType="circle" iconSize={9} itemSorter={null} />
              {CIRCUITOS.map(([k, n, c]) => (
                <Bar key={k} dataKey={k} name={n} fill={c} radius={[0, 4, 4, 0]} barSize={13} isAnimationActive={false}>
                  <LabelList dataKey={k} position="right" fill={TENUE} fontSize={11} formatter={(v: unknown) => pct(v as number)} />
                </Bar>
              ))}
            </BarChart>
          } />

        <Tarjeta titulo="Con qué se finaliza: ADCC e IBJJF No-Gi" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24', 'dg_ng25']} alto={400}
          detalle="Parte de las finalizaciones de cada muestra: 95 en ADCC y 55 en IBJJF No-Gi. Donde falta la barra, la fuente no publica el dato."
          filas={reparto} columnas={[{ clave: 'tecnica', nombre: 'Finalización' }, ...series.map((s) => ({ clave: s, nombre: SERIES[s].nombre, formato: (v: string | number | null) => pct(v as number) }))]}
          grafico={
            <BarChart data={reparto} layout="vertical" margin={{ left: 0, right: 44 }} barGap={2}>
              <CartesianGrid horizontal={false} stroke={REJILLA} />
              <XAxis type="number" unit="%" {...eje} />
              <YAxis type="category" dataKey="tecnica" width={150} interval={0} {...eje} stroke="#f4eef1" />
              <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={(f) => <><strong>{f.tecnica}</strong>{series.map((s) => <span key={s}><br />{SERIES[s].nombre}: {f[s] === null ? 'sin dato' : pct(f[s] as number)}</span>)}</>} />} />
              <Legend formatter={leyenda} iconType="circle" iconSize={9} itemSorter={null} />
              {series.map((s) => (
                <Bar key={s} dataKey={s} name={SERIES[s].nombre} fill={SERIES[s].color} radius={[0, 4, 4, 0]} barSize={11} isAnimationActive={false}>
                  <LabelList dataKey={s} position="right" fill={TENUE} fontSize={11} formatter={(v: unknown) => (v === null || v === undefined ? '' : `${Math.round(v as number)}%`)} />
                </Bar>
              ))}
            </BarChart>
          } />

        <Tarjeta titulo="Porcentaje de combates que terminan en sumisión" nivel="confirmado" refs={['gc_adcc22', 'gc_adcc24', 'dg_adcc26', 'dg_ng25']} alto={400}
          detalle="Torneos completos según cada fuente. En ADCC la parte de combates que termina en sumisión subió en cada edición."
          filas={tasaVista} columnas={[{ clave: 'evento', nombre: 'Evento' }, { clave: 'combates', nombre: 'Combates' }, { clave: 'sumisiones', nombre: 'Sumisiones' }, { clave: 'tasa', nombre: 'Tasa', formato: (v) => pct(v as number) }, { clave: 'nivel', nombre: 'Evidencia', formato: (v) => NIVELES[v as Nivel] }]}
          grafico={
            <BarChart data={tasaVista} layout="vertical" margin={{ left: 0, right: 48 }}>
              <CartesianGrid horizontal={false} stroke={REJILLA} />
              <XAxis type="number" domain={[0, 60]} unit="%" {...eje} />
              <YAxis type="category" dataKey="evento" width={150} interval={0} {...eje} stroke="#f4eef1" />
              <Tooltip cursor={cursor} content={(p) => <Globo active={p.active} payload={p.payload as never} render={(f) => <><strong>{f.evento}</strong><br />{f.sumisiones} de {f.combates} combates<br /><span className="text-tenue">{NIVELES[f.nivel as Nivel]}</span></>} />} />
              <Bar dataKey="tasa" radius={[0, 4, 4, 0]} barSize={20} isAnimationActive={false}>
                {tasaVista.map((r) => <Cell key={r.evento as string} fill={SERIES[r.serie as Serie].color} />)}
                <LabelList dataKey="tasa" position="right" fill="#f4eef1" fontSize={12} formatter={(v: unknown) => pct(v as number)} />
              </Bar>
            </BarChart>
          } />
      </div>

      <section className="border-t border-linea pt-6" aria-labelledby="modelo-titulo">
        <h2 id="modelo-titulo" className="text-2xl font-semibold">El modelo: qué tan en serio tomar cada cifra</h2>
        <p className="mt-2 max-w-[78ch] leading-relaxed text-tenue">Una tasa con 7 intentos no vale lo mismo que una con 382. Aquí cada técnica lleva su <strong className="font-medium text-texto">confidence interval</strong> (intervalo de confianza de Wilson al 95%) y una <strong className="font-medium text-texto">tasa ajustada</strong> con un modelo beta-binomial (empirical Bayes), que jala hacia el promedio del grupo a las técnicas con pocos intentos. Todo se calcula aquí mismo con los conteos de ADCC 2022 y 2024, que son de élite. Toca un nombre para ver el ejemplo real.</p>
        <div className="mt-6 grid gap-x-10 gap-y-10 2xl:grid-cols-2">
          <div>
            <h3 className="mb-3 text-lg font-semibold">Derribos <span className="text-sm font-normal text-tenue">· tachi waza</span></h3>
            <Bosque grupo="derribo" abrir={setEjemplo} />
          </div>
          <div>
            <h3 className="mb-3 text-lg font-semibold">Sumisiones <span className="text-sm font-normal text-tenue">· shime waza y kansetsu waza</span></h3>
            <Bosque grupo="sumision" abrir={setEjemplo} />
          </div>
        </div>
        <h3 className="mt-10 text-lg font-semibold">Duelos: ¿de verdad una rinde más que la otra?</h3>
        <p className="mt-2 max-w-[78ch] text-sm leading-relaxed text-tenue">Probabilidad, según el modelo, de que la tasa real de la primera sea mayor que la de la segunda. Cerca de 50% significa que los datos no alcanzan para decidir. Ojo con el selection bias: el modelo compara tasas, no dice que una técnica sea mejor en cualquier momento, porque cada una se intenta en situaciones distintas.</p>
        <div className="mt-4 grid gap-x-10 gap-y-6 lg:grid-cols-2">
          <Duelos grupo="derribo" pares={[['bodylock', 'single_leg'], ['mat_return', 'bodylock'], ['double_leg', 'single_leg'], ['duck_under', 'single_leg'], ['kosoto_gari', 'kouchi_gari'], ['kouchi_gari', 'deashi_barai']]} />
          <Duelos grupo="sumision" pares={[['rnc', 'guillotina'], ['rnc', 'armbar'], ['armbar', 'triangulo'], ['kneebar', 'ankle_lock'], ['heel_hook_ext', 'ankle_lock'], ['darce', 'anaconda']]} />
        </div>
        <p className="mt-4 max-w-[78ch] text-xs leading-relaxed text-tenue">Límites: los intentos de un mismo atleta no son independientes y el modelo no ajusta por rival ni por categoría, así que la incertidumbre real es mayor. No hay datos de cinturones blancos. La straight ankle lock sale baja en élite porque todos la defienden; en cinturón blanco no hay conteos, y su lugar en la app es por seguridad y simpleza, que es criterio propio.</p>
      </section>

      <section className="border-t border-linea pt-5">
        <h2 className="mb-1 text-lg font-semibold">Fuentes</h2>
        <p className="mb-3 max-w-[75ch] text-sm text-tenue">El detalle de métodos y límites está en docs/fuentes_estadisticas.md. Datos revisados el 21 de diciembre de 2026.</p>
        <ul className="grid gap-x-8 gap-y-3 text-sm md:grid-cols-2">
          {fuentes.map((f) => <li key={f.id}><a className="enlace" href={f.urls[0]} target="_blank" rel="noreferrer">{f.nombre}</a> <span className="text-tenue">{f.nota}</span></li>)}
        </ul>
      </section>

      {ejemplo && <Ejemplo key={ejemplo} tecnica={ejemplo} cerrar={() => setEjemplo(null)} ir={ir} />}
    </div>
  )
}
