import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'
import { db, poner, uid, VERSION_COPIA, type Vision } from './db'
import { hoy, sumar } from './fechas'
import { reducirImagen } from './imagenes'

export function descargar(nombre: string, datos: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([datos], { type: mime }))
  const a = document.createElement('a')
  a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function crearCopia(): Promise<Uint8Array<ArrayBuffer>> {
  const tablas: Record<string, any[]> = {}, archivos: Record<string, Uint8Array> = {}
  // Una sola transacción: la copia es una foto coherente de todos los datos.
  await db.transaction('r', db.tables, async () => { for (const t of db.tables) tablas[t.name] = await t.toArray() })
  tablas.imagenes = tablas.imagenes.map(({ datos, mini, ...v }) => { archivos[`imagenes/${v.id}`] = new Uint8Array(datos); archivos[`minis/${v.id}`] = new Uint8Array(mini); return v })
  tablas.ajustes = tablas.ajustes.filter(a => a.k !== 'pin')
  archivos['datos.json'] = strToU8(JSON.stringify({ app: 'app-objetivos', version: VERSION_COPIA, creada: new Date().toISOString(), tablas }))
  return zipSync(archivos, { level: 0 }) as Uint8Array<ArrayBuffer>
}
export async function exportarCopia() {
  descargar(`copia-${hoy()}.zip`, await crearCopia(), 'application/zip')
  await poner('ultimaCopia', hoy())
}

export interface Leida { clase: 'copia' | 'imagenes' | 'plan'; creada?: string; tablas?: Record<string, any[]>; imagenes?: any[]; plan?: any; archivos: Record<string, Uint8Array> }
export async function leerArchivo(f: Blob): Promise<Leida> {
  const b = new Uint8Array(await f.arrayBuffer())
  if (b[0] === 0x50 && b[1] === 0x4b) {
    const z = unzipSync(b)
    if (z['imagenes.json']) return { clase: 'imagenes', imagenes: JSON.parse(strFromU8(z['imagenes.json'])).imagenes, archivos: z }
    if (!z['datos.json']) throw new Error('El archivo no es una copia de esta app.')
    const d = JSON.parse(strFromU8(z['datos.json']))
    if (d.app !== 'app-objetivos' || !d.tablas) throw new Error('El archivo no es una copia de esta app.')
    if (d.version > VERSION_COPIA) throw new Error('Esta copia es de una versión más nueva de la app. Actualiza la app y vuelve a probar.')
    for (const v of d.tablas.imagenes ?? []) if (!z[`imagenes/${v.id}`] || !z[`minis/${v.id}`]) throw new Error('A la copia le faltan imágenes. No he cambiado nada.')
    return { clase: 'copia', creada: d.creada, tablas: d.tablas, archivos: z }
  }
  let p: any
  try { p = JSON.parse(strFromU8(b)) } catch { throw new Error('No puedo leer este archivo. Tiene que ser el plan (.json) o una copia (.zip).') }
  return { clase: 'plan', plan: p, archivos: {} }
}

const aBuffer = (u: Uint8Array) => u.slice().buffer as ArrayBuffer

/** Sustituye todos los datos. Si algo falla, la transacción deja lo que había. */
export async function restaurar(l: Leida) {
  const t = l.tablas!
  await db.transaction('rw', db.tables, async () => {
    const pin = await db.ajustes.get('pin')
    for (const tabla of db.tables) {
      await tabla.clear()
      let filas = t[tabla.name] ?? []
      if (tabla.name === 'imagenes') filas = filas.map(v => ({ ...v, datos: aBuffer(l.archivos[`imagenes/${v.id}`]), mini: aBuffer(l.archivos[`minis/${v.id}`]) }))
      await tabla.bulkPut(filas)
    }
    if (pin) await db.ajustes.put(pin)
  })
}

/** Añade fotos al final del mural sin tocar las que ya hay. */
export async function anadirFotos(fotos: { blob: Blob; titulo?: string }[], avance?: (n: number) => void) {
  let n = 0, fallos = 0
  for (const f of fotos) { // de una en una: el iPhone tiene poca memoria
    try {
      const { datos, mini, mime, w, h } = await reducirImagen(f.blob), id = uid()
      await db.transaction('rw', db.vision, db.imagenes, async () => {
        const orden = Math.max(-1, ...(await db.vision.toArray()).map(v => v.orden)) + 1
        await db.imagenes.put({ id, datos, mini, mime })
        await db.vision.put({ id, clase: 'imagen', estado: 'pendiente', orden, titulo: f.titulo, x: 50, y: 50, zoom: 1, tam: tamPara(w, h), w, h })
      })
      avance?.(++n)
    } catch { fallos++ }
  }
  return { n, fallos }
}
export const fotosDe = (l: Leida) => (l.imagenes ?? []).filter(i => l.archivos[i.archivo])
  .map(i => ({ blob: new Blob([aBuffer(l.archivos[i.archivo])], { type: 'image/jpeg' }), titulo: i.titulo as string }))
export const tamPara = (w: number, h: number): Vision['tam'] => (h / w > 1.2 ? 'alta' : w / h > 1.4 ? 'ancha' : 'normal')

const esc = (s: string) => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n')
// El formato iCalendar pide líneas de 75 bytes como máximo.
const plegar = (l: string) => { let r = '', n = 0; for (const c of l) { const b = strToU8(c).length; if (n + b > 74) { r += '\r\n '; n = 1 } r += c; n += b } return r }
export async function exportarCalendario() {
  const hitos = (await db.hitos.toArray()).filter(h => h.estado !== 'archivada' && h.estado !== 'pausada')
  const sello = new Date().toISOString().replace(/[-:]|\.\d+/g, '')
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//app-objetivos//ES', 'CALSCALE:GREGORIAN']
  for (const h of hitos) l.push('BEGIN:VEVENT', `UID:${h.id}@app-objetivos`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${h.fecha.replaceAll('-', '')}`,
    `DTEND;VALUE=DATE:${sumar(h.fecha, 1).replaceAll('-', '')}`, `SUMMARY:${esc(h.texto)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(h.texto)}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT')
  l.push('END:VCALENDAR')
  descargar('hitos.ics', l.map(plegar).join('\r\n') + '\r\n', 'text/calendar')
}
