/**
 * Revisa los videos de data/videos.json contra YouTube. Va aparte del build porque necesita internet.
 *   npm run videos:check               revisa todo y sale con código 1 si algo falló
 *   npm run videos:check -- --local    sólo revisa los tiempos, sin conectarse
 */
import { readFileSync } from 'node:fs'

const A_LA_VEZ = 6, ESPERA_MS = 12000, INTENTOS = 3
const vid = JSON.parse(readFileSync(new URL('../data/videos.json', import.meta.url), 'utf8'))
const segundos = (t) => (/^\d+(:\d{1,2}){1,2}$/.test(t ?? '') ? t.split(':').reduce((a, x) => a * 60 + Number(x), 0) : undefined)

// Cada video una sola vez, con todos los lugares donde aparece
const videos = new Map()
const anotar = (v, donde) => {
  const x = videos.get(v.id) ?? { id: v.id, t: v.t, donde: [], duraciones: new Set() }
  x.donde.push(donde); if (v.len) x.duraciones.add(v.len); videos.set(v.id, x)
}
for (const [k, lista] of Object.entries(vid.videos)) for (const v of lista) anotar(v, k)
for (const v of vid.canal.videos) anotar(v, 'canal')

// 1. Tiempos: tramos [s, hasta], consejos y capítulos, dentro de la duración registrada
const tiempos = []
const mal = (id, m) => tiempos.push(`${id}  ${m}`)
const duracion = (id) => { const d = [...(videos.get(id)?.duraciones ?? [])].map(segundos).filter((x) => x !== undefined); return d.length ? Math.min(...d) : undefined }
let revisados = 0
const dentro = (id, s, que) => { revisados++; const d = duracion(id); if (!Number.isInteger(s) || s < 0) mal(id, `${que}: tiempo inválido (${s})`); else if (d !== undefined && s > d) mal(id, `${que}: ${s} s pasa la duración registrada (${d} s)`) }
for (const v of videos.values()) {
  if (!v.duraciones.size) mal(v.id, 'sin duración registrada')
  for (const l of v.duraciones) if (segundos(l) === undefined) mal(v.id, `duración ilegible: ${l}`)
  if (v.duraciones.size > 1) mal(v.id, `duraciones distintas: ${[...v.duraciones].join(', ')}`)
}
for (const [k, lista] of Object.entries(vid.videos)) for (const v of lista) {
  if (v.s !== undefined) dentro(v.id, v.s, `${k}, inicio`)
  if (v.hasta !== undefined) { dentro(v.id, v.hasta, `${k}, final`); if (!((v.s ?? 0) < v.hasta)) mal(v.id, `${k}: el tramo [${v.s ?? 0}, ${v.hasta}] no avanza`) }
}
for (const [id, c] of Object.entries(vid.claves ?? {})) {
  if (!videos.has(id)) mal(id, 'tiene consejos pero no está enlazado')
  for (const [que, lista] of [['consejo', c.puntos ?? []], ['capítulo', c.capitulos ?? []]]) lista.forEach(([s], i) => {
    dentro(id, s, que); if (i && s <= lista[i - 1][0]) mal(id, `${que}: ${s} s no va después de ${lista[i - 1][0]} s`)
  })
}
for (const v of vid.canal.videos) (v.marcas ?? []).forEach(([s], i, m) => { dentro(v.id, s, 'marca'); if (i && s <= m[i - 1][0]) mal(v.id, `marca: ${s} s no va después de ${m[i - 1][0]} s`) })

// 2. ¿Existe y deja incrustarse? oEmbed responde 401 o 403 si el dueño bloqueó el embed; 400 o 404 si el video ya no está o es privado
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
async function consultar(id) {
  const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`
  let motivo = ''
  for (let i = 0; i < INTENTOS; i++) {
    if (i) await pausa(800 * 2 ** i)
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MS) })
      if (r.status === 200) { const d = await r.json(); return d.html ? { estado: 'OK', titulo: d.title } : { estado: 'BLOQUEADO EMBED', motivo: 'sin reproductor' } }
      await r.body?.cancel()
      if (r.status === 401 || r.status === 403) return { estado: 'BLOQUEADO EMBED', motivo: `HTTP ${r.status}` }
      if (r.status === 400 || r.status === 404) return { estado: 'CAÍDO', motivo: `HTTP ${r.status}` }
      motivo = `HTTP ${r.status}`
    } catch (e) { motivo = e.name === 'TimeoutError' ? 'sin respuesta a tiempo' : (e.cause?.code ?? e.message) }
  }
  return { estado: 'SIN RESPUESTA', motivo } // problema de red o de YouTube: no dice nada del video
}

const lista = [...videos.values()], cuenta = { OK: 0, 'CAÍDO': 0, 'BLOQUEADO EMBED': 0, 'SIN RESPUESTA': 0 }
if (!process.argv.includes('--local')) {
  let sig = 0
  const res = new Array(lista.length)
  await Promise.all(Array.from({ length: A_LA_VEZ }, async () => { while (sig < lista.length) { const i = sig++; res[i] = await consultar(lista[i].id) } }))
  res.forEach((r, i) => { cuenta[r.estado]++; console.log(`${r.estado.padEnd(15)} ${lista[i].id}  ${lista[i].t}${r.estado === 'OK' ? '' : `\n${' '.repeat(16)}${r.motivo}; aparece en: ${lista[i].donde.join(', ')}`}`) })
  console.log(`\n${lista.length} videos: ${Object.entries(cuenta).map(([k, n]) => `${n} ${k}`).join(', ')}`)
}
console.log(`Tiempos: ${revisados} revisados, ${tiempos.length} con problemas${tiempos.length ? '\n- ' + tiempos.join('\n- ') : ''}`)
process.exitCode = tiempos.length || cuenta.OK < (process.argv.includes('--local') ? 0 : lista.length) ? 1 : 0
