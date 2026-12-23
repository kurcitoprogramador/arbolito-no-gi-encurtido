// Revisa los JSON antes de cada build. Si algo no cuadra, detiene el build.
import { existsSync, readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { CAMPOS_EVIDENCIA, evidenciaDe, heredar } from '../src/evidencia.ts'
import { origenDe } from '../src/origen.ts'
import { revisarDocs } from './metricas-docs.mjs'
import { evaluar, faltas, leerCuadro, medir } from './procedural/cuerpo.ts'
const leer = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'))
const nodes = leer('nodes.json'), edges = leer('edges.json'), stats = leer('stats_summary.json')
const sis = leer('sistemas.json')
const der = leer('derribos.json')
const errores = [], avisos = []
const falla = (m) => errores.push(m), avisa = (m) => avisos.push(m)
const redondeo = (e, n) => Math.round((e / n) * 1000) / 10
const fuentes = new Set(stats.fuentes.map((f) => f.id))
const ids = new Set()
const modalidades = ['nogi'], tipos = ['derribo', 'transicion', 'defensa', 'sumision']
const niveles = Object.keys(stats.niveles)

for (const n of nodes) {
  if (ids.has(n.id)) falla(`Nodo repetido: ${n.id}`)
  ids.add(n.id)
  if (!modalidades.includes(n.modalidad)) falla(`${n.id}: modalidad inválida`)
  for (const c of ['nombre', 'categoria', 'descripcion', 'posicion', 'visual_ref']) if (!n[c]) falla(`${n.id}: falta ${c}`)
}
const idsE = new Set(), conectados = new Set()
const revisar = (id, quien, tasa, ev) => {
  if (!ev || !niveles.includes(ev.nivel)) return falla(`${id}: nivel de evidencia inválido en ${quien}`)
  if (ev.nivel === 'sin_dato' && tasa !== null) falla(`${id}: ${quien} dice sin_dato pero tiene tasa`)
  if (tasa !== null && ev.intentos && Math.abs(redondeo(ev.exitos, ev.intentos) - tasa) > 0.05) falla(`${id}: la tasa ${quien} no coincide con ${ev.exitos}/${ev.intentos}`)
  if (['confirmado', 'secundario'].includes(ev.nivel) && !ev.fuentes.length) falla(`${id}: ${quien} sin fuente`)
  for (const f of ev.fuentes) if (!fuentes.has(f)) falla(`${id}: fuente desconocida ${f}`)
}
for (const [k, t] of Object.entries(stats.tecnicas)) for (const s of ['adcc', 'ibjjf']) revisar(`Técnica ${k}`, s, t[s].tasa, t[s])
for (const e of edges) {
  if (idsE.has(e.id)) falla(`Arista repetida: ${e.id}`)
  idsE.add(e.id)
  for (const x of [e.source, e.target]) { if (!ids.has(x)) falla(`${e.id}: no existe el nodo ${x}`); conectados.add(x) }
  if (!tipos.includes(e.tipo)) falla(`${e.id}: tipo inválido`)
  if (![1, 2, 3].includes(e.dificultad)) falla(`${e.id}: dificultad inválida`)
  if (!modalidades.includes(e.modalidad)) falla(`${e.id}: modalidad inválida`)
  if (!/^(svg|clip):.+/.test(e.visual_ref)) falla(`${e.id}: visual_ref inválido`)
  // La evidencia se hereda de la técnica: sólo una variante con conteo propio puede escribirla aquí
  if (e.tecnica === undefined) falla(`${e.id}: falta "tecnica" (usa null si no hay dato)`)
  if (e.tecnica && !stats.tecnicas[e.tecnica]) { falla(`${e.id}: técnica desconocida ${e.tecnica}`); continue }
  const propios = CAMPOS_EVIDENCIA.filter((c) => c in e)
  if (e.override_evidencia !== undefined && e.override_evidencia !== true) falla(`${e.id}: override_evidencia sólo puede ser true`)
  if (!e.override_evidencia && propios.length) falla(`${e.id}: repite ${propios.join(', ')}; se hereda de stats_summary.json (corre node scripts/migrar-evidencia.mjs o declara "override_evidencia": true)`)
  if (e.override_evidencia) {
    const base = evidenciaDe(e.tecnica, stats.tecnicas)
    if (!propios.length) falla(`${e.id}: declara override_evidencia pero no trae datos propios`)
    for (const s of ['adcc', 'ibjjf']) if ((`tasa_exito_${s}` in e) !== (`evidencia_${s}` in e)) falla(`${e.id}: override_evidencia necesita tasa y evidencia juntas en ${s}`)
    for (const c of propios) if (isDeepStrictEqual(e[c], base[c])) avisa(`${e.id}: ${c} es igual a lo heredado; sobra`)
    const x = heredar(e, stats.tecnicas)
    revisar(e.id, 'adcc', x.tasa_exito_adcc, x.evidencia_adcc); revisar(e.id, 'ibjjf', x.tasa_exito_ibjjf, x.evidencia_ibjjf)
  }
}
for (const id of ids) if (!conectados.has(id)) falla(`Nodo sin conexiones: ${id}`)
for (const e of edges) if (e.desgaste) for (const k of ['tu', 'rival']) if (![1, 2, 3, 4, 5].includes(e.desgaste[k])) falla(`${e.id}: desgaste inválido`)
const guias = [sis.single_alto, sis.ankle_lock]
for (const g of guias) for (const id of g.ruta ?? []) if (!idsE.has(id)) falla(`Guía ${g.titulo}: la ruta usa una arista inexistente (${id})`)
for (const g of guias) {
  for (const r of g.respuestas) if (r.arista !== null && !idsE.has(r.arista)) falla(`Guía: no existe la arista ${r.arista}`)
  if (!ids.has(g.boton_nodo)) falla(`Guía: no existe el nodo ${g.boton_nodo}`)
  for (const [k, serie] of g.tasas) if (stats.tecnicas[k]?.[serie]?.tasa == null) falla(`Guía: sin tasa para ${k} en ${serie}`)
  for (const f of [...g.fuentes, ...g.medido.map((m) => m.fuente), ...(g.reglas ?? []).map((r) => r.fuente)]) if (!fuentes.has(f)) falla(`Guía: fuente desconocida ${f}`)
}
for (const j of sis.juegos.lista) { if (!ids.has(j.nodo)) falla(`Juego ${j.titulo}: no existe el nodo ${j.nodo}`); for (const c of ['titulo', 'inicio', 'kurt', 'rival', 'tiempo']) if (!j[c]) falla(`Juego ${j.titulo}: falta ${c}`) }
for (const f of [...sis.juegos.fuentes, ...sis.cuerpo.cifras.map((c) => c.fuente)]) if (!fuentes.has(f)) falla(`Juegos y cuerpo: fuente desconocida ${f}`)
{ const ea = new Map(edges.map((e) => [e.id, e])), mapas = Object.values(der.sistema.mapas), an = new Map(mapas.flatMap((m) => m.nodos).map((n) => [n.id, n]))
  for (const id of [...mapas.flatMap((m) => [...m.ramas.map((r) => r.arista), ...m.rutas.flatMap((r) => r.pasos), ...m.nodos.flatMap((n) => n.puente?.pasos ?? [])]), ...der.juegos.map((j) => j.arista)]) if (!idsE.has(id)) falla(`Derribos: no existe la acción ${id}`)
  for (const n of an.values()) { if (!ids.has(n.nodo)) falla(`Árbol de derribos: no existe el nodo ${n.nodo}`); if (n.puente && !an.has(n.puente.nodo)) falla(`Árbol de derribos: puente roto en ${n.id}`) }
  for (const m of mapas) { if (!an.has(m.raiz)) falla(`Árbol de derribos: raíz desconocida ${m.raiz}`)
    for (const r of m.ramas) { const e = ea.get(r.arista); if (!e || an.get(r.de)?.nodo !== e.source || an.get(r.a)?.nodo !== e.target) falla(`Árbol de derribos: la rama ${r.arista} no une ${r.de} con ${r.a}`) } }
  for (const [, k] of der.barridas.lista) if (!stats.tecnicas[k]) falla(`Derribos: barrida desconocida ${k}`) }
for (const c of der.combos.lista) if (!idsE.has(c[3])) falla(`Derribos: la combinación ${c[0]} usa una arista inexistente (${c[3]})`)
if (/utm_source/.test(JSON.stringify(stats.fuentes))) falla('Fuentes: quedan enlaces con utm_source')
for (const k of stats.orden_derribos) if (!der.papeles[k]) falla(`Derribos: falta el papel de ${k}`)
for (const k of Object.keys(der.bjjh24)) if (!stats.tecnicas[k]) falla(`Derribos: técnica desconocida ${k}`)
for (const f of [...der.fuentes, ...der.cifras.map((c) => c.fuente)]) if (!fuentes.has(f)) falla(`Derribos: fuente desconocida ${f}`)
for (const s of sis.sistemas) for (const id of s.cadena) if (!ids.has(id)) falla(`Sistema ${s.id}: no existe el nodo ${id}`)
for (const f of [...sis.contexto.map((c) => c.fuente), ...sis.sistemas.flatMap((s) => s.fuentes), ...stats.ufc.fuentes]) if (!fuentes.has(f)) falla(`Sistemas: fuente desconocida ${f}`)
for (const r of stats.ufc.reparto) if (redondeo(r.conteo.ufc, stats.ufc.sumisiones) !== r.ufc || redondeo(r.conteo.adcc, 95) !== r.adcc) falla(`UFC, ${r.tecnica}: porcentaje mal calculado`)
const fotos = leer('fotos.json')
for (const [k, f] of Object.entries(fotos.fotos)) {
  for (const c of ['archivo', 'pie', 'autor', 'licencia', 'pagina']) if (!f[c]) falla(`Foto ${k}: falta ${c}`)
  if (!existsSync(new URL(`../fotos/${f.archivo}`, import.meta.url))) falla(`Foto ${k}: no existe fotos/${f.archivo}`)
}
for (const [k, v] of Object.entries(fotos.mapa)) {
  if (!fotos.fotos[v]) falla(`Foto: ${k} apunta a ${v}, que no existe`)
  if (!(k.startsWith('svg:') || idsE.has(k) || (k.startsWith('nodo:') && ids.has(k.slice(5))))) falla(`Foto: ${k} no es un nodo, una acción ni una escena`)
}
// Animaciones y videos
const anim = leer('anim.json'), vid = leer('videos.json')
for (const id of Object.keys(anim.nodos)) if (!ids.has(id)) falla(`Animación: no existe el nodo ${id}`)
for (const id of Object.keys(anim.aristas)) if (!idsE.has(id)) falla(`Animación: no existe la acción ${id}`)
for (const [id, c] of [...Object.entries(anim.nodos), ...Object.entries(anim.aristas)]) {
  if (!c.f.length || c.f.some((f) => f.length !== 276)) falla(`Animación ${id}: cuadro con tamaño inválido`)
  if (![0, 1].includes(c.yo) || !c.src.length) falla(`Animación ${id}: falta quién eres o la referencia`)
}
// Las animaciones calculadas deben seguir siendo un cuerpo: huesos, tatami, choques y pecho
const medidas = medir(anim)
for (const [id, c] of Object.entries(anim.aristas)) if (origenDe(c) === 'procedural') {
  if (!c.nota.startsWith('Animación procedural validada sobre pose GrappleMap')) falla(`Animación ${id}: la nota no dice con qué método se hizo`)
  const poses = c.f.map((f) => leerCuadro(f, c.yo))
  for (const x of faltas(evaluar(poses, poses[0], medidas))) falla(`Animación ${id}: ${x}`)
}
for (const [k, l] of Object.entries(vid.videos)) for (const v of l) if (!/^[\w-]{11}$/.test(v.id) || !v.t || !v.by) falla(`Video ${k}: datos incompletos`)
const idsVideo = new Set([...Object.values(vid.videos).flat().map((x) => x.id), ...vid.canal.videos.map((x) => x.id)])
for (const [id, c] of Object.entries(vid.claves ?? {})) {
  if (!idsVideo.has(id)) falla(`Consejos: el video ${id} no está enlazado en ninguna técnica`)
  if (!c.quien || !c.puntos?.length) falla(`Consejos ${id}: faltan datos`)
  let antes = -1
  for (const [s, x] of c.puntos) { if (!Number.isInteger(s) || s <= antes) falla(`Consejos ${id}: minutos desordenados en ${s}`); antes = s; if (typeof x !== 'string' || x.length < 12 || x.length > 240) falla(`Consejos ${id}: texto fuera de tamaño en ${s}`) }
}
for (const [k, l] of Object.entries(vid.videos)) for (const x of l) if (x.hasta && !(x.s < x.hasta)) falla(`Video ${k}: tramo mal definido`)
for (const [id, k] of Object.entries(vid.nodos)) if (!ids.has(id) || !vid.videos[k]) falla(`Video: nodo ${id} mal enlazado`)
for (const [id, k] of Object.entries(vid.aristas)) if (!idsE.has(id) || !vid.videos[k]) falla(`Video: acción ${id} mal enlazada`)
for (const f of sis.adcc.fuentes) if (!fuentes.has(f)) falla(`Reglas ADCC: fuente desconocida ${f}`)
// Esta app es sólo No-Gi: ningún texto de datos debe hablar de kimono
const todo = JSON.stringify([nodes, edges, sis, der, stats.tecnicas, stats.reparto_sumisiones, fotos])
const resto = todo.match(/kimono|solapa|(?<!No-)\bGi\b|ibjjf_gi/i)
if (resto) falla(`Hay una mención a kimono en los datos: ${resto[0]}`)
for (const r of stats.resultados) if (r.sumision + r.puntos + r.otros !== r.combates) falla(`${r.evento}: los resultados no suman ${r.combates}`)
for (const r of stats.tasa_sumision) if (redondeo(r.sumisiones, r.combates) !== r.tasa) falla(`${r.evento}: tasa de sumisión mal calculada`)

for (const x of revisarDocs()) avisa(`${x}. Corrige con: npm run docs:sync`)
for (const a of avisos) console.warn(`Aviso: ${a}`)
if (errores.length) { console.error('Errores en los datos:\n- ' + errores.join('\n- ')); process.exit(1) }
console.log(`Datos correctos: ${nodes.length} nodos, ${edges.length} aristas, ${stats.fuentes.length} fuentes, ${Object.keys(anim.aristas).length} animaciones, ${Object.keys(vid.videos).length} grupos de videos. ${errores.length} errores, ${avisos.length} advertencias`)
