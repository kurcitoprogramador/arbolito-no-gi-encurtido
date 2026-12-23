import type { Arista } from './datos'

/** Una reacción del rival desde una posición del plan. «opciones» son acciones tuyas para contestarla que aún no están en el plan. */
export interface Reaccion { arista: Arista; respuestas: Arista[]; opciones: Arista[] }
export interface Red { acciones: Set<string>; nodos: Set<string>; reacciones: Reaccion[]; sinRespuesta: Reaccion[] }

/**
 * Red del Plan A.
 * - Posiciones: las marcadas y los dos extremos de cada acción marcada.
 * - Acciones: las marcadas y las tuyas que unen dos posiciones marcadas a mano.
 * - Reacciones: todo lo que el rival puede hacer desde una posición del plan. Tiene respuesta si en la posición
 *   donde te deja hay al menos una acción tuya dentro del plan; si no, es un callejón.
 */
export function redPlan(claves: string[], aristas: Arista[], ofrecer: (a: Arista) => boolean = () => true): Red {
  const marcadas = new Set(claves), aMano = new Set(claves.filter((c) => c.startsWith('nodo:')).map((c) => c.slice(5)))
  const tuyas = aristas.filter((a) => a.actor === 'tu')
  const plan = tuyas.filter((a) => marcadas.has(a.id) || (aMano.has(a.source) && aMano.has(a.target)))
  const nodos = new Set([...aMano, ...plan.flatMap((a) => [a.source, a.target])])
  const reacciones = aristas.filter((a) => a.actor === 'rival' && nodos.has(a.source)).map((arista): Reaccion => ({
    arista,
    respuestas: plan.filter((a) => a.source === arista.target),
    opciones: tuyas.filter((a) => a.source === arista.target && !plan.includes(a) && ofrecer(a)).sort((x, y) => x.dificultad - y.dificultad),
  }))
  return { acciones: new Set(plan.map((a) => a.id)), nodos, reacciones, sinRespuesta: reacciones.filter((r) => !r.respuestas.length) }
}
