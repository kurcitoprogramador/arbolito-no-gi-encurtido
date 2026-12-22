const NOMBRES = ['', 'Muy bajo', 'Bajo', 'Medio', 'Alto', 'Muy alto']

/** Desgaste de 1 a 5. Es criterio editorial, no una medición. */
export default function Medidor({ quien, valor }: { quien: string; valor: number }) {
  return (
    <div className="flex items-center gap-2 whitespace-nowrap text-[13px]" role="img" aria-label={`${quien}: desgaste ${NOMBRES[valor].toLowerCase()}, ${valor} de 5`}>
      <span className="w-9 flex-none text-tenue">{quien}</span>
      <span className="flex gap-[3px]">{[1, 2, 3, 4, 5].map((n) => <i key={n} className="h-2.5 w-4 flex-none rounded-[2px]" style={{ background: n <= valor ? '#f4eef1' : '#3f323c' }} />)}</span>
      <span>{NOMBRES[valor]}</span>
    </div>
  )
}
