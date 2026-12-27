import { db, uid, type Base, type Marca, type Registro, type Tabla, type TipoRegistro, type Valor } from './db'
import { hoy } from './fechas'
import { enJuego } from './logica'

const idMarca = (ref: string, fecha: string) => `${ref}|${fecha}`

export async function marcar(refId: string, clase: Marca['clase'], fecha: string, valor: Valor | null) {
  await db.transaction('rw', db.marcas, db.acciones, db.tareas, db.items, db.hitos, async () => {
    const id = idMarca(refId, fecha)
    valor ? await db.marcas.put({ id, refId, clase, fecha, valor }) : await db.marcas.delete(id)
    // Lo que se hace una sola vez pasa a "conseguida" al marcarlo hecho, y vuelve atrás al desmarcar.
    const t: any = clase === 'accion' ? db.acciones : clase === 'tarea' ? db.tareas : clase === 'item' ? db.items : db.hitos
    const x = await t.get(refId)
    if (!x || (clase === 'accion' && x.tipo !== 'tarea')) return
    if (valor === 'hecho') await t.update(refId, { estado: 'conseguida' })
    else if (x.estado === 'conseguida') await t.update(refId, { estado: 'pendiente' })
  })
}
/** Marca o desmarca algo que se hace una sola vez, sea cual sea el día en que se marcó. */
export async function alternarUnaVez(refId: string, clase: Marca['clase'], hecho: boolean, fecha = hoy()) {
  if (hecho) return marcar(refId, clase, fecha, 'hecho')
  const ms = await db.marcas.where('refId').equals(refId).filter(m => m.valor === 'hecho').toArray()
  for (const m of ms) await marcar(refId, clase, m.fecha, null)
  if (!ms.length) await marcar(refId, clase, fecha, null)
}

/** Al registrar algo, los hábitos vinculados se marcan solos. Nunca pisa una marca puesta a mano. */
async function recalcular(tipo: TipoRegistro, fecha: string) {
  const fases = await db.fases.toArray()
  const vinculadas = (await db.acciones.toArray()).filter(a => a.registro === tipo && a.tipo === 'habito' && enJuego(a, fases, fecha))
  const rs = (await db.registros.where('fecha').equals(fecha).toArray()).filter(r => r.tipo === tipo)
  for (const a of vinculadas) {
    const id = idMarca(a.id, fecha), previa = await db.marcas.get(id)
    if (previa && !previa.auto) continue
    const total = rs.reduce((s, r) => s + (Number(r.datos.min ?? r.datos.valor) || 0), 0)
    const llega = !a.registroMin || total >= a.registroMin
    const valor: Valor | null = !rs.length ? null : llega ? 'hecho' : tipo === 'sueno' ? null : 'minimo'
    valor ? await db.marcas.put({ id, refId: a.id, clase: 'accion', fecha, valor, auto: tipo }) : await db.marcas.delete(id)
  }
}
export async function guardarRegistro(r: Omit<Registro, 'id' | 'creado'> & { id?: string; creado?: number }) {
  await db.transaction('rw', db.registros, db.acciones, db.fases, db.marcas, async () => {
    const previo = r.id ? await db.registros.get(r.id) : undefined
    await db.registros.put({ ...r, id: r.id ?? uid(), creado: r.creado ?? Date.now() })
    await recalcular(r.tipo, r.fecha)
    if (previo && previo.fecha !== r.fecha) await recalcular(r.tipo, previo.fecha)
  })
}
export async function borrarRegistro(r: Registro) {
  await db.transaction('rw', db.registros, db.acciones, db.fases, db.marcas, async () => { await db.registros.delete(r.id); await recalcular(r.tipo, r.fecha) })
}

const DEL_PLAN: Tabla[] = ['areas', 'acciones', 'fases', 'hitos', 'horizontes', 'metricas']
export const enHistorial = (t: Tabla) => DEL_PLAN.includes(t)
const NOMBRES: Record<string, string> = {
  texto: 'Texto', nombre: 'Nombre', objetivo: 'Objetivo', fecha: 'Fecha', estado: 'Estado', frecuencia: 'Frecuencia', veces: 'Veces', periodo: 'Periodo', minimo: 'Versión mínima',
  desde: 'Fase', activarEl: 'Empieza', hasta: 'Termina', inicio: 'Inicio', fin: 'Fin', foco: 'Foco', meta: 'Meta', tipo: 'Tipo', areaId: 'Área', plazo: 'Plazo', unidad: 'Unidad', notas: 'Notas',
}
export const anotar = (tabla: string, refId: string, titulo: string, detalle: string, motivo?: string) =>
  db.cambios.put({ id: uid(), fecha: hoy(), ts: Date.now(), tabla, refId, titulo, detalle, motivo: motivo || undefined })

/** Crea o actualiza cualquier elemento y, si es parte del plan, guarda qué cambió y por qué. */
export async function guardar(tabla: Tabla, x: any, motivo?: string) {
  const t = db.table(tabla), antes = x.id ? await t.get(x.id) : undefined
  let fila = { ...antes, ...x }
  if (!antes) {
    const orden = Math.max(-1, ...(await t.toArray()).map((y: Base) => y.orden)) + 1
    fila = { estado: 'pendiente', orden, ...x, id: x.id ?? uid() }
  }
  await t.put(fila)
  if (enHistorial(tabla)) {
    const titulo = fila.privado ? fila.texto : fila.texto ?? fila.nombre
    if (!antes) await anotar(tabla, fila.id, titulo, 'Añadido', motivo)
    else {
      const nombreDe = async (k: string, v: any) => k === 'areaId' ? (await db.areas.get(v ?? ''))?.nombre : k === 'desde' ? (await db.fases.get(v ?? ''))?.nombre : v
      const d: string[] = []
      for (const k of Object.keys(NOMBRES)) if ((antes[k] ?? '') !== (fila[k] ?? '') && !(k === 'frecuencia'))
        d.push(fila.privado && k !== 'estado' ? `${NOMBRES[k]} cambiado` : `${NOMBRES[k]}: ${(await nombreDe(k, antes[k])) || 'vacío'} → ${(await nombreDe(k, fila[k])) || 'vacío'}`)
      if (d.length) await anotar(tabla, fila.id, titulo, d.join('. '), motivo)
    }
  }
  return fila.id as string
}
export async function mover(tabla: Tabla, xs: Base[], i: number, paso: number) {
  const j = i + paso
  if (j < 0 || j >= xs.length) return
  const orden = xs.map(x => x.id); [orden[i], orden[j]] = [orden[j], orden[i]]
  await reordenar(tabla, orden)
}
export const reordenar = (tabla: Tabla, ids: string[]) =>
  db.transaction('rw', db.table(tabla), async () => { for (const [i, id] of ids.entries()) await db.table(tabla).update(id, { orden: i }) })

/** Borrado definitivo: solo para elementos creados por error; lo normal es archivar. */
export async function borrar(tabla: Tabla, x: any) {
  await db.transaction('rw', db.tables, async () => {
    await db.table(tabla).delete(x.id)
    await db.marcas.where('refId').equals(x.id).delete()
    if (tabla === 'listas') await db.items.where('listaId').equals(x.id).delete()
    if (tabla === 'metricas') await db.registros.filter(r => r.metricaId === x.id).delete()
    if (tabla === 'vision') await db.imagenes.delete(x.id)
    if (enHistorial(tabla)) await anotar(tabla, x.id, x.texto ?? x.nombre, 'Borrado')
  })
}
