// Sirve BJJ-Arbol-Tactico.html en esta misma PC para que YouTube permita su reproductor dentro de la app.
// YouTube rechaza el reproductor (error 153) cuando la página se abre como archivo; desde http://127.0.0.1 sí carga.
// Sólo escucha en 127.0.0.1: nadie más en la red puede entrar. Sin dependencias: basta con Node.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const archivo = fileURLToPath(new URL('../BJJ-Arbol-Tactico.html', import.meta.url))
const MARCA = 'bjj-arbol-tactico'
const abrir = !process.argv.includes('--sin-abrir') && !process.env.BJJ_SIN_ABRIR
const navegador = (url) => { if (abrir) exec(process.platform === 'win32' ? `start "" "${url}"` : `${process.platform === 'darwin' ? 'open' : 'xdg-open'} "${url}"`) }

const servidor = createServer(async (req, res) => {
  const ruta = (req.url ?? '/').split('?')[0]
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
