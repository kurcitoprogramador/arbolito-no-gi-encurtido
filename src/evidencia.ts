/**
 * Una sola fuente de verdad para las estadísticas: stats_summary.json.
 *
 * En edges.json una acción sólo dice qué técnica es ("tecnica": "single_leg"). De ahí hereda tasa, éxitos, intentos,
 * nivel, fuentes y alcance. Sin técnica, queda como «sin dato». Si una variante concreta tiene su propio conteo,
 * la acción declara "override_evidencia": true y escribe sus campos; lo que no escriba lo sigue heredando.
 *
 * Lo usan la app (src/datos.ts) y los scripts de Node, que lee TypeScript directamente. Por eso no importa nada.
 */
export type Nivel = 'confirmado' | 'secundario' | 'estimacion' | 'sin_dato'
export interface Evidencia {
  exitos: number | null; intentos: number | null; nivel: Nivel; fuentes: string[]; alcance: string
}
export interface CamposEvidencia {
  tasa_exito_adcc: number | null; tasa_exito_ibjjf: number | null
  evidencia_adcc: Evidencia; evidencia_ibjjf: Evidencia
}
export type TecnicaConTasa = Record<'adcc' | 'ibjjf', Evidencia & { tasa: number | null }>
export interface AristaCruda extends Partial<CamposEvidencia> { id: string; tecnica: string | null; override_evidencia?: boolean }

export const CAMPOS_EVIDENCIA = ['tasa_exito_adcc', 'tasa_exito_ibjjf', 'evidencia_adcc', 'evidencia_ibjjf'] as const
const SIN_DATO = (): Evidencia => ({ exitos: null, intentos: null, nivel: 'sin_dato', fuentes: [], alcance: 'No hay dato público por técnica' })

/** Los cuatro campos de evidencia que le tocan a una acción por su técnica. */
export function evidenciaDe(tecnica: string | null, tecnicas: Record<string, TecnicaConTasa>): CamposEvidencia {
  const t = tecnica ? tecnicas[tecnica] : undefined
  if (tecnica && !t) throw new Error(`Técnica desconocida: ${tecnica}`)
  if (!t) return { tasa_exito_adcc: null, tasa_exito_ibjjf: null, evidencia_adcc: SIN_DATO(), evidencia_ibjjf: SIN_DATO() }
  const de = ({ exitos, intentos, nivel, fuentes, alcance }: Evidencia): Evidencia => ({ exitos, intentos, nivel, fuentes, alcance })
  return { tasa_exito_adcc: t.adcc.tasa, tasa_exito_ibjjf: t.ibjjf.tasa, evidencia_adcc: de(t.adcc), evidencia_ibjjf: de(t.ibjjf) }
}

/** Completa una acción con su evidencia. Sólo una acción con "override_evidencia": true puede cambiar lo heredado. */
export function heredar<T extends AristaCruda>(a: T, tecnicas: Record<string, TecnicaConTasa>): T & CamposEvidencia {
  const base = evidenciaDe(a.tecnica, tecnicas)
  if (!a.override_evidencia) return { ...a, ...base }
  const propio = Object.fromEntries(CAMPOS_EVIDENCIA.filter((c) => a[c] !== undefined).map((c) => [c, a[c]]))
  return { ...a, ...base, ...propio }
}
