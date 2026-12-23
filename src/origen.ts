/** De dónde sale cada animación. Sin dependencias: lo usan la app, el validador y el generador. */
export type Origen = 'captura' | 'interpolado' | 'adaptado' | 'procedural'
/** La «nota» de cada clip dice cómo se hizo; sin aviso, es un recorrido real de GrappleMap. */
export const origenDe = (c: { nota?: string }): Origen => {
  const n = c.nota ?? ''
  return /procedural/i.test(n) ? 'procedural' : /interpolado/i.test(n) ? 'interpolado' : /hech[oa] a mano/i.test(n) ? 'adaptado' : 'captura'
}
