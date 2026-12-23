// Sirve BJJ-Arbol-Tactico.html en esta misma PC para que YouTube permita su reproductor dentro de la app.
// YouTube rechaza el reproductor (error 153) cuando la página se abre como archivo; desde http://127.0.0.1 sí carga.
// Sólo escucha en 127.0.0.1: nadie más en la red puede entrar. Sin dependencias: basta con Node.
// También guarda tu avance (test, bitácora de tatami y Plan A) en data/usuario_estado.json, para que no dependa del
// puerto ni del navegador. Ese archivo es personal: está en .gitignore y nunca entra al build.
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const archivo = fileURLToPath(new URL('../BJJ-Arbol-Tactico.html', import.meta.url))
const MARCA = 'bjj-arbol-tactico'
const abrir = !process.argv.includes('--sin-abrir') && !process.env.BJJ_SIN_ABRIR
const navegador = (url) => { if (abrir) exec(process.platform === 'win32' ? `start "" "${url}"` : `${process.platform === 'darwin' ? 'open' : 'xdg-open'} "${url}"`) }

const ESTADO = process.env.BJJ_ESTADO || fileURLToPath(new URL('../data/usuario_estado.json', import.meta.url))
const MAXIMO = 2 * 1024 * 1024
const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
const json = (res, codigo, cuerpo, mas = {}) => { res.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...mas }); res.end(cuerpo) }
const problema = (res, codigo, error) => json(res, codigo, JSON.stringify({ error }), codigo === 413 ? { connection: 'close' } : {})
const huella = (texto) => `"${createHash('sha256').update(texto).digest('hex').slice(0, 24)}"`

async function leerEstado() {
  let texto
  try { texto = await readFile(ESTADO, 'utf8') } catch (e) { if (e.code === 'ENOENT') return '{}'; throw e }
  if (!esObjeto(JSON.parse(texto))) throw new Error('el archivo no contiene un objeto')
  return texto
}
/** Escribe en un archivo temporal y lo renombra: si algo se corta a la mitad, el archivo bueno queda intacto. */
async function escribirEstado(texto) {
  const tmp = `${ESTADO}.tmp`
  await writeFile(tmp, texto, 'utf8')
  for (let i = 0; ; i++) {
    // En Windows un antivirus puede tener el archivo abierto un instante
    try { return await rename(tmp, ESTADO) } catch (e) { if (i >= 5 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; await new Promise((r) => setTimeout(r, 40 * (i + 1))) }
  }
}
function cuerpoDe(req) {
  return new Promise((bien, mal) => {
    const partes = []; let total = 0
    req.on('data', (p) => { total += p.length; if (total > MAXIMO) { req.pause(); mal(Object.assign(new Error('demasiado grande'), { grande: true })) } else partes.push(p) })
    req.on('end', () => bien(Buffer.concat(partes).toString('utf8'))); req.on('error', mal)
  })
}
let turno = Promise.resolve() // las escrituras van de una en una
async function api(req, res) {
  // Otra página web no debe poder leer ni escribir aquí: se exige el nombre local en Host y, al escribir, que la petición salga de la propia app
  const host = req.headers.host ?? '', puerto = servidor.address()?.port
  if (![`127.0.0.1:${puerto}`, `localhost:${puerto}`].includes(host)) return problema(res, 403, 'Sólo se atiende desde esta PC.')
  if (req.method === 'GET') {
    try { const texto = await leerEstado(); return json(res, 200, texto, { etag: huella(texto) }) } catch (e) { return problema(res, 500, `No pude leer data/usuario_estado.json: ${e.message}. No se va a sobrescribir.`) }
  }
  if (req.method !== 'POST') return json(res, 405, JSON.stringify({ error: 'Sólo GET y POST.' }), { allow: 'GET, POST' })
  if (req.headers.origin !== `http://${host}`) return problema(res, 403, 'La petición no viene de la app.')
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) return problema(res, 415, 'Se espera application/json.')
  if (Number(req.headers['content-length']) > MAXIMO) return problema(res, 413, 'El avance pesa demasiado.')
  let datos
  try { datos = JSON.parse(await cuerpoDe(req)) } catch (e) { return e.grande ? problema(res, 413, 'El avance pesa demasiado.') : problema(res, 400, 'El JSON no es válido.') }
  if (!esObjeto(datos) || datos.v !== 1 || !esObjeto(datos.memoria) || !esObjeto(datos.bitacora) || !esObjeto(datos.plan)) return problema(res, 422, 'El avance no tiene la forma esperada.')
  const tarea = turno.then(async () => {
    const actual = await leerEstado(), espera = req.headers['if-match']
    // Otra pestaña guardó entre medio: quien escribe debe volver a leer y mezclar
    if (espera && espera !== huella(actual)) return problema(res, 409, 'El avance cambió; vuelve a leerlo.')
    const texto = JSON.stringify(datos, null, 1)
    await escribirEstado(texto)
    json(res, 200, JSON.stringify({ ok: true }), { etag: huella(texto) })
  })
  turno = tarea.catch(() => {})
  return tarea.catch((e) => problema(res, 500, `No pude guardar: ${e.message}`))
}

const servidor = createServer(async (req, res) => {
  const ruta = (req.url ?? '/').split('?')[0]
  if (ruta === '/api/estado') return api(req, res)
  if (ruta === '/ping') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end(MARCA); return }
  if (ruta !== '/' && ruta !== '/index.html') { res.writeHead(404); res.end(); return }
  try {
    const html = await readFile(archivo)
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'strict-origin-when-cross-origin' })
    res.end(html)
  } catch { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); res.end('No encuentro BJJ-Arbol-Tactico.html junto a la carpeta scripts.') }
})

async function yaEsta(puerto) {
  try { const r = await fetch(`http://127.0.0.1:${puerto}/ping`, { signal: AbortSignal.timeout(800) }); return (await r.text()) === MARCA } catch { return false }
}

async function arrancar(puerto, intentos) {
  if (await yaEsta(puerto)) { console.log(`Ya estaba abierta en http://127.0.0.1:${puerto}/`); navegador(`http://127.0.0.1:${puerto}/`); return }
  servidor.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && intentos > 0) arrancar(puerto + 1, intentos - 1)
    else { console.error('No pude abrir la app:', e.message); process.exit(1) }
  })
  servidor.listen(puerto, '127.0.0.1', () => {
    const url = `http://127.0.0.1:${puerto}/`
    console.log(`Arbolito No-Gi Encurtido abierto en ${url}`)
    console.log('Deja esta ventana abierta mientras estudias. Para terminar, cierrala.')
    navegador(url)
  })
}
arrancar(Number(process.env.PUERTO) || 4173, 10)
