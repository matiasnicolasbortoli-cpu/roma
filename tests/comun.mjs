import { chromium } from 'playwright'
import sharp from 'sharp'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
export const URL_APP = process.env.URL_APP ?? 'http://localhost:4173/'
export const plan = JSON.parse(readFileSync('privado/plan-inicial.json', 'utf8'))
export const tmp = '/tmp/roma-pruebas'
mkdirSync(tmp + '/fotos', { recursive: true })
export async function fotos() {
  const c = [['#f6b26b', '#7a2e5d', 2400, 3200], ['#6fa8dc', '#0b3d5c', 3200, 2000], ['#93c47d', '#274e13', 1800, 1800], ['#ffd966', '#b45f06', 1500, 2400]]
  return Promise.all(c.map(async ([a, b, w, h], i) => { const f = `${tmp}/fotos/foto-${i}.jpg`; if (existsSync(f)) return f
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><path d="M0 ${h} L${w * .35} ${h * .45} L${w * .55} ${h * .65} L${w * .75} ${h * .5} L${w} ${h}Z" fill="${b}"/><circle cx="${w * .7}" cy="${h * .2}" r="${w * .08}" fill="#fff"/></svg>`)).jpeg().toFile(f); return f }))
}
export async function abrir({ hora = '2026-12-28T10:00:00', oscuro = false, ancho = 390 } = {}) {
  const nav = await chromium.launch({ channel: undefined, executablePath: process.env.CHROME })
  const ctx = await nav.newContext({ viewport: { width: ancho, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-ES', timezoneId: 'Europe/Madrid', acceptDownloads: true, colorScheme: oscuro ? 'dark' : 'light' })
  const p = await ctx.newPage(), errores = []
  p.on('pageerror', e => errores.push(e.message)); p.on('console', m => m.type() === 'error' && errores.push(m.text()))
  p.setDefaultTimeout(6000)
  await p.clock.install({ time: new Date(hora) })
  await p.goto(URL_APP)
  return { nav, ctx, p, errores }
}
export async function importar(p, saltar = true) {
  await p.locator('input[type=file][accept*=json]').setInputFiles('privado/plan-inicial.json')
  await p.getByRole('dialog', { name: 'Datos que faltan' }).waitFor()
  if (saltar) await p.getByRole('button', { name: 'Ahora no' }).click()
}
export const tabla = (p, t) => p.evaluate(t => new Promise((ok, mal) => { const r = indexedDB.open('app-objetivos'); r.onerror = mal; r.onsuccess = () => { const db = r.result, q = db.transaction(t).objectStore(t).getAll(); q.onsuccess = () => { db.close(); ok(q.result.map(x => { const y = {}; for (const k of Object.keys(x).sort()) y[k] = x[k] instanceof ArrayBuffer ? x[k].byteLength : x[k]; return y })) } } }), t)
