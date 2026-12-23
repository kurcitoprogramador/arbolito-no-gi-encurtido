import { contraccion, muestraBaja, pct, probMayor, stats, tecnicas, wilson } from './datos'

const p1 = (v: number) => pct(Math.round(v * 10) / 10)
function grupo(claves: string[]) {
  const eb = contraccion(claves.map((k) => ({ x: tecnicas[k].adcc.exitos!, n: tecnicas[k].adcc.intentos! })))
  const filas = claves
    .map((k) => { const t = tecnicas[k], a = t.adcc, x = a.exitos!, n = a.intentos!; return { k, t, a, ic: wilson(x, n), aj: eb.ajustada(x, n), post: eb.posterior(x, n) } })
    .sort((x, y) => y.aj - x.aj)
  return { eb, filas, de: (k: string) => filas.find((f) => f.k === k)! }
}
const deGrupo = (g: string) => Object.keys(tecnicas).filter((k) => tecnicas[k].grupo === g && tecnicas[k].adcc.intentos)
export const MODELOS = { derribo: grupo(stats.orden_derribos), sumision: grupo(stats.orden_sumisiones), barrido: grupo(deGrupo('barrido')), pase: grupo(deGrupo('pase')) }
/** Tasa ajustada de una técnica en ADCC (media posterior de su grupo) con su intervalo de Wilson; null si no hay dato. */
export function eliteDe(k: string | null) {
  const f = k ? Object.values(MODELOS).flatMap((m) => m.filas).find((x) => x.k === k) : undefined
  return f ? { ajustada: f.aj, ic: f.ic, k: f.a.exitos!, n: f.a.intentos! } : null
}
type Grupo = keyof typeof MODELOS
export const alterno = (k?: string | null) => (k ? tecnicas[k]?.ja ?? tecnicas[k]?.en : undefined)
export const corto = (nombre: string) => nombre.replace(/ \(.*\)$/, '')

/** Forest plot en tabla: tasa, intervalo de Wilson y media posterior del modelo beta-binomial. */
export function Bosque({ grupo, escala = 80, abrir }: { grupo: Grupo; escala?: number; abrir?: (k: string) => void }) {
  const { filas, eb } = MODELOS[grupo]
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="tabla-derribos">
          <thead><tr><th>Técnica</th><th>Tasa e intervalo de confianza al 95%</th><th className="num">Tasa ajustada</th><th className="num">Logrados</th><th className="num">Intentos</th></tr></thead>
          <tbody>
            {filas.map(({ k, t, a, ic, aj }) => (
              <tr key={k}>
                <th scope="row">{abrir ? <button className="enlace text-left" onClick={() => abrir(k)}>{corto(t.nombre)}</button> : corto(t.nombre)}{alterno(k) && <small>{alterno(k)}</small>}</th>
                <td>
                  <span className="flex items-center gap-2.5">
                    <span className="barra-ic" role="img" aria-label={`${p1(a.tasa!)}, intervalo de ${p1(ic[0])} a ${p1(ic[1])}`} title={`Intervalo de confianza al 95%: ${p1(ic[0])} a ${p1(ic[1])}. Tasa ajustada: ${p1(aj)}`}>
                      <i className="rango" style={{ left: `${(100 * ic[0]) / escala}%`, width: `${(100 * (Math.min(escala, ic[1]) - ic[0])) / escala}%` }} />
                      <i className="marca-aj" style={{ left: `${(100 * aj) / escala}%` }} />
                      <i className="punto-tasa" style={{ left: `${(100 * a.tasa!) / escala}%` }} />
                    </span>
                    <span className="tabular-nums"><strong className="font-semibold">{pct(a.tasa!)}</strong> <span className="text-tenue">({p1(ic[0])} a {p1(ic[1])})</span></span>
                    {muestraBaja(a.intentos) && <span className="insignia alerta">Pocos intentos</span>}
                  </span>
                </td>
                <td className="num">{p1(aj)}</td>
                <td className="num">{a.exitos}</td>
                <td className="num">{a.intentos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-tenue">Punto: tasa observada. Línea: intervalo de Wilson. Marca vertical: tasa ajustada. Escala de 0% a {escala}%. Prior ajustado: media {p1(eb.base)}, concentración {eb.m.toFixed(1)} pseudo-intentos.</p>
    </div>
  )
}

/** ¿Qué tan seguro es que A rinde más que B? Probabilidad posterior de que la tasa real de A supere a la de B. */
export function Duelos({ grupo, pares }: { grupo: Grupo; pares: [string, string][] }) {
  const m = MODELOS[grupo]
  return (
    <ul className="space-y-2.5">
      {pares.map(([a, b]) => {
        const A = m.de(a), B = m.de(b), p = 100 * probMayor(A.post, B.post)
        const veredicto = p >= 97.5 ? 'Casi seguro' : p >= 90 ? 'Muy probable' : p >= 75 ? 'Probable' : p > 25 ? 'No se puede decir' : 'Probablemente al revés'
        return (
          <li key={a + b} className="duelo">
            <span className="text-sm"><strong className="font-semibold">{corto(A.t.nombre)}</strong> <span className="text-tenue">rinde más que</span> <strong className="font-semibold">{corto(B.t.nombre)}</strong></span>
            <span className="duelo-barra" role="img" aria-label={`Probabilidad ${Math.round(p)}%`}><i style={{ width: `${p}%` }} /></span>
            <span className="text-sm tabular-nums"><strong className="font-semibold">{p > 99.5 ? 'más de 99%' : `${Math.round(p)}%`}</strong> <span className="text-tenue">· {veredicto}</span></span>
          </li>
        )
      })}
    </ul>
  )
}
