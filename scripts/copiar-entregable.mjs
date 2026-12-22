import { copyFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const destino = join(raiz, 'BJJ-Arbol-Tactico.html')
copyFileSync(join(raiz, 'dist', 'index.html'), destino)
console.log(`Entregable listo: ${destino} (${Math.round(statSync(destino).size / 1024)} KB)`)
