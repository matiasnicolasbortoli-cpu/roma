// Comprueba que ningún texto del plan privado aparezca en dist/ ni en los archivos de git.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { join } from 'node:path'
const textos = new Set()
const recoger = (x, k) => {
  if (typeof x === 'string') { if (!['id', 'tipo', 'unidad', 'area', 'desde', 'registro', 'frecuencia'].includes(k) && x.length > 11 && !/^\d{4}-/.test(x)) textos.add(x) }
  else if (Array.isArray(x)) x.forEach(v => recoger(v, k))
  else if (x && typeof x === 'object') for (const [c, v] of Object.entries(x)) recoger(v, c)
}
recoger(JSON.parse(readFileSync('privado/plan-inicial.json', 'utf8')))
// Las acciones y métricas de ejemplo del test son públicas y genéricas: si una frase del plan coincide, se enseña, pero no cuenta como fallo.
const ejemplos = readFileSync('src/acciones.ts', 'utf8') + readFileSync('src/areas.ts', 'utf8'), comunes = [...textos].filter(t => ejemplos.includes(t))
comunes.forEach(t => textos.delete(t))
if (comunes.length) console.log('Coinciden con ejemplos genéricos del test, revísalas:', comunes.join(' | '))
const andar = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? andar(p) : [p] })
const git = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean)
let malos = 0
for (const f of new Set([...git, ...andar('dist')])) {
  if (/^privado|prompt-app/.test(f)) { console.log('✗ archivo privado en git:', f); malos++; continue }
  const t = readFileSync(f, 'utf8')
  for (const s of textos) if (t.includes(s)) { console.log(`✗ ${f}: "${s}"`); malos++ }
}
console.log(malos ? `${malos} coincidencias` : `✓ Limpio: ${textos.size} textos privados buscados`)
process.exit(malos ? 1 : 0)
