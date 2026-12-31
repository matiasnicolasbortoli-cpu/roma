import { ACCIONES, type AccionBase } from './acciones'
import { AREAS, NIVELES, type AreaBase, type MetricaBase } from './areas'
import { db, uid, type Accion, type TipoRegistro } from './db'
import { hoy, sumar } from './fechas'
import { leerFrecuencia } from './plan'

export interface Propia { id: string; nombre: string; acciones: AccionBase[]; metrica?: { nombre: string; hoy: number | null; meta: number | null } }
export interface Propuesta extends AccionBase { id: string; areaId: string; activa: boolean }
export type Abandono = 'tiempo' | 'cansancio' | 'todo' | 'fallar' | 'aburrirme'
export interface Borrador {
  nombre: string; meta: string; areas: string[]; propias: Propia[]; notas: Record<string, number>; prio: string[]
  datos: Record<string, { hoy?: number | null; meta?: number | null }>; modos: Record<string, string>; idioma: string; peso: boolean
  tiempo?: 0 | 1 | 2; abandono: Abandono[]; plan?: Propuesta[]
}
export const VACIO: Borrador = { nombre: '', meta: '', areas: [], propias: [], notas: {}, prio: [], datos: {}, modos: {}, idioma: '', peso: false, abandono: [] }
export const TIEMPOS = ['Menos de 3 h', 'De 3 a 7 h', 'Más de 7 h']
export const ABANDONOS: [Abandono, string][] = [['tiempo', 'Falta de tiempo'], ['cansancio', 'Cansancio'], ['todo', 'Querer hacerlo todo'], ['fallar', 'Fallar unos días'], ['aburrirme', 'Aburrirme']]

/** Las áreas del test se guardan con este prefijo, para no confundirse nunca con las de un plan importado. */
export const PRE = 'a-'
export const areaBase = (id: string) => AREAS.find(a => a.id === id)
export const nombreArea = (b: Borrador, id: string) => areaBase(id)?.nombre ?? b.propias.find(p => p.id === id)?.nombre ?? ''
export const nivelDe = (nota: number) => nota <= 3 ? 0 : nota <= 6 ? 1 : 2
export const metricasDe = (a: AreaBase, b: Borrador) => a.metricas.filter(m => (!m.modo || !b.modos[a.id] || m.modo === b.modos[a.id]) && (!m.opcional || b.peso))
export const claveDato = (area: string, m: MetricaBase) => `${area}.${m.id}`
export const notaDe = (b: Borrador, id: string) => b.notas[id] ?? 5

/** Hasta 3 áreas sugeridas como prioridad: las de nota más baja. Solo se señalan. */
export const sugeridas = (b: Borrador) => {
  const o = [...b.areas].sort((x, y) => notaDe(b, x) - notaDe(b, y)), corte = notaDe(b, o[1])
  return o.filter(a => notaDe(b, a) <= corte).slice(0, 3)
}

const HORAS = [180, 360, 540], MAXIMO = [6, 11, 14]
/** Monta el plan inicial: la nota decide el nivel, y el tiempo, cuántas acciones entran. Lo demás queda en pausa. */
export function proponer(b: Borrador): Propuesta[] {
  let t = b.tiempo ?? 0, max = MAXIMO[t]
  if (b.abandono.includes('tiempo')) { if (t) max = MAXIMO[--t]; else max = 4 }
  if (b.abandono.includes('todo')) max = Math.min(max, 6)
  const lim = HORAS[t], de = (id: string, n: number) => ACCIONES[id]?.[n] ?? b.propias.find(p => p.id === id)!.acciones
  const nivel: Record<string, number> = {}
  for (const id of b.areas) nivel[id] = Math.max(0, nivelDe(notaDe(b, id)) - (b.abandono.includes('cansancio') && (id === 'entreno' || id === 'correr') ? 1 : 0))
  const min = (id: string, n: number, i: number) => de(id, n)[i]?.min ?? 0
  // La primera acción de cada prioridad entra siempre: si no caben, se suaviza la que más tiempo pide.
  while (b.prio.reduce((s, id) => s + min(id, nivel[id], 0), 0) > lim) {
    const c = b.prio.filter(id => nivel[id] > 0 && ACCIONES[id]).sort((x, y) => min(y, nivel[y], 0) - min(x, nivel[x], 0))
    if (!c.length) break
    nivel[c[0]]--
  }
  const r: Propuesta[] = []; let total = 0
  const poner = (id: string, n: number, i: number, activa: boolean) => {
    const a = de(id, n)[i], k = `${PRE}${id}-${n}${i}`
    if (a && !r.some(x => x.id === k)) { r.push({ ...a, id: k, areaId: id, activa }); if (activa) total += a.min ?? 0 }
  }
  for (const id of b.prio) poner(id, nivel[id], 0, true)
  const otras = b.areas.filter(id => !b.prio.includes(id)), cola: [string, number][] = [...b.prio.map(id => [id, 1] as [string, number]), ...otras.map(id => [id, 0] as [string, number]), ...b.prio.map(id => [id, 2] as [string, number])]
  for (const [id, i] of cola) {
    if (r.length >= max) break
    for (let n = nivel[id]; n >= (b.prio.includes(id) || !ACCIONES[id] ? nivel[id] : 0); n--)
      if (de(id, n)[i] && total + min(id, n, i) <= lim) { poner(id, n, i, true); break }
  }
  for (const id of b.areas) for (const i of [0, 1, 2]) poner(id, nivel[id], i, false)
  return r
}
export const minutosDe = (xs: Propuesta[]) => xs.reduce((s, x) => s + (x.activa ? x.min ?? 0 : 0), 0)

/** Campos de una acción de la app a partir de una del test. */
export const aAccion = (x: AccionBase) => ({
  texto: x.texto, tipo: x.tipo, frecuencia: x.frecuencia, minimo: x.minimo, registro: x.registro, registroMin: x.registroMin, ...(x.tipo === 'habito' ? leerFrecuencia(x.frecuencia) : {}),
})
export const valorEscala = (m: MetricaBase, v: number) => m.escala ? NIVELES[v - 1] : v.toLocaleString('es-ES') + (m.unidad ? ' ' + m.unidad : '')

/** Guarda el plan del test. Solo funciona con la app sin áreas: nunca pisa un plan que ya exista. */
export async function empezar(b: Borrador) {
  const dia = hoy(), plan = b.plan ?? proponer(b), e = { estado: 'pendiente' as const }, orden = [...b.prio, ...b.areas.filter(a => !b.prio.includes(a))]
  const registros = new Set<TipoRegistro>()
  await db.transaction('rw', db.tables, async () => {
    if (await db.areas.count()) throw new Error('Ya tienes un plan cargado.')
    let tareas = 0, nm = 0
    for (const [i, id] of orden.entries()) {
      const a = areaBase(id), p = b.propias.find(x => x.id === id), areaId = PRE + id; let objetivo = ''
      a?.registros.forEach(r => registros.add(r))
      const ms = a ? metricasDe(a, b) : []
      for (const m of ms) {
        const v = b.prio.includes(id) ? b.datos[claveDato(id, m)] ?? {} : {}
        if (!objetivo && v.meta != null) objetivo = `${m.nombre}: ${v.hoy != null ? `de ${valorEscala({ ...m, unidad: '' }, v.hoy)} a ` : ''}${valorEscala(m, v.meta)}`
        await db.metricas.put({ ...e, id: `${areaId}-${m.id}`, orden: nm++, nombre: m.nombre, unidad: m.unidad, inicio: m.desdeCero ? 0 : v.hoy ?? null, meta: v.meta ?? null, menosEsMejor: m.menosEsMejor, escala: m.escala, areaId, fuente: m.fuente ?? 'manual' })
      }
      if (p?.metrica?.nombre) await db.metricas.put({ ...e, id: `${areaId}-m`, orden: nm++, nombre: p.metrica.nombre, unidad: '', inicio: p.metrica.hoy, meta: p.metrica.meta, areaId, fuente: 'manual' })
      await db.areas.put({ ...e, id: areaId, orden: i, nombre: nombreArea(b, id), objetivo: objetivo || `Empiezo con un ${notaDe(b, id)} sobre 10.` })
      const suyas = plan.filter(x => x.areaId === id)
      for (const [j, x] of [...suyas.filter(x => x.activa), ...suyas.filter(x => !x.activa)].entries())
        await db.acciones.put({ id: x.id, areaId, orden: j, estado: x.activa ? 'pendiente' : 'pausada', ...aAccion(x), ...(x.tipo === 'tarea' && x.activa ? { fecha: sumar(dia, 7 * ++tareas) } : {}) } as Accion)
    }
    if (b.peso && b.areas.includes('entreno')) registros.add('peso')
    await db.notas.put({ id: 'inicial', fecha: dia, inicial: true, valores: Object.fromEntries(orden.map(id => [PRE + id, notaDe(b, id)])) })
    const anio = Number(dia.slice(0, 4)) + (dia.slice(5, 7) === '12' ? 1 : 0)
    await db.ajustes.bulkPut([
      { k: 'persona', v: b.nombre.trim() }, { k: 'inicio', v: dia }, { k: 'ultimaCopia', v: dia }, { k: 'registrar', v: [...registros] },
      { k: 'test', v: { fecha: dia, prio: b.prio.map(p => PRE + p), abandono: b.abandono } },
      ...(b.meta.trim() ? [{ k: 'meta', v: { texto: b.meta.trim(), fecha: `${anio}-12-31`, por_que: '' } }] : []),
      ...(b.areas.includes('idiomas') ? [{ k: 'idioma', v: b.idioma.trim() || 'Idioma' }] : []), ...(b.abandono.includes('fallar') ? [{ k: 'volverTras', v: 2 }] : []),
    ])
    await db.ajustes.delete('testBorrador')
  })
}

// ---------- Plan con la IA del usuario ----------
export function textoParaIA(b: Borrador) {
  const plan = b.plan ?? proponer(b)
  const areas = orden(b).map(id => {
    const a = areaBase(id), datos = a && b.prio.includes(id) ? metricasDe(a, b).flatMap(m => { const v = b.datos[claveDato(id, m)]; return v && (v.hoy != null || v.meta != null) ? [`${m.nombre}: hoy ${v.hoy != null ? valorEscala(m, v.hoy) : 'sin dato'}, meta ${v.meta != null ? valorEscala(m, v.meta) : 'sin dato'}`] : [] }) : []
    return `- ${nombreArea(b, id)} (id "${id}"). Nota hoy: ${notaDe(b, id)} de 10.${b.prio.includes(id) ? ' Es prioridad.' : ''}${datos.length ? ' ' + datos.join('. ') + '.' : ''}${id === 'idiomas' && b.idioma ? ` Idioma: ${b.idioma}.` : ''}`
  })
  return `Ayúdame a ajustar mi plan de objetivos. Quiero acciones pequeñas, concretas y realistas.

Mi año sería bueno si: ${b.meta.trim() || 'no lo he escrito'}
Tiempo real a la semana: ${TIEMPOS[b.tiempo ?? 0]}
Suelo abandonar por: ${b.abandono.map(x => ABANDONOS.find(y => y[0] === x)![1].toLowerCase()).join(' y ') || 'no lo he dicho'}

Mis áreas:
${areas.join('\n')}

Plan que tengo ahora:
${plan.filter(x => x.activa).map(x => `- ${nombreArea(b, x.areaId)}: ${x.texto}${x.frecuencia ? ` (${x.frecuencia.toLowerCase()})` : ''}`).join('\n')}

Si te falta algo importante, hazme antes como mucho 3 preguntas. Después responde solo con este JSON, sin nada más:
{"areas":[{"id":"id del área","acciones":[{"texto":"qué hago","tipo":"habito","frecuencia":"3 por semana","minimo":"versión para un día malo","empieza_ya":true}]}]}

Reglas:
- Usa los id de mis áreas tal cual. De 1 a 6 acciones por área.
- "tipo" es "habito", "tarea" (se hace una vez) o "regla" (se cumple siempre).
- La frecuencia de un hábito es "cada día", "N por semana" o "N al mes".
- Pon "empieza_ya" en true en ${b.prio.length * 2 + 2} acciones como mucho en total, sobre todo en mis prioridades. El resto queda para más adelante.`
}
const orden = (b: Borrador) => [...b.prio, ...b.areas.filter(a => !b.prio.includes(a))]

/** Lee la respuesta de la IA y la convierte en propuesta. Las áreas que falten conservan lo que había. */
export function leerDeIA(txt: string, b: Borrador): Propuesta[] {
  let j: any
  try { j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)) } catch { throw new Error('No encuentro el plan en ese texto. Copia la respuesta entera de la IA.') }
  const antes = b.plan ?? proponer(b), nuevas: Propuesta[] = [], str = (x: any, n = 160) => typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : undefined
  for (const a of Array.isArray(j?.areas) ? j.areas : []) {
    if (!b.areas.includes(a?.id) || nuevas.some(x => x.areaId === a.id) || !Array.isArray(a.acciones)) continue
    for (const x of a.acciones.slice(0, 8)) {
      const texto = str(x?.texto); if (!texto) continue
      const tipo = ['habito', 'tarea', 'regla'].includes(x.tipo) ? x.tipo : 'habito', f = str(x.frecuencia, 60), l = leerFrecuencia(f)
      nuevas.push({ id: `${PRE}${a.id}-ia${uid()}${nuevas.length}`, areaId: a.id, texto, tipo, minimo: str(x.minimo), activa: x.empieza_ya === true,
        frecuencia: tipo === 'regla' ? f ?? 'Siempre' : tipo === 'tarea' ? undefined : l.periodo === 'dia' ? 'Cada día' : l.periodo ? `${Math.min(31, Math.max(1, l.veces ?? 1))} ${l.periodo === 'mes' ? 'al mes' : 'por semana'}` : '1 por semana' })
    }
  }
  if (!nuevas.length) throw new Error('El plan no trae acciones para tus áreas. Pide a la IA que use los id tal cual.')
  const hechas = new Set(nuevas.map(x => x.areaId))
  if (!nuevas.some(x => x.activa)) for (const id of hechas) nuevas.find(x => x.areaId === id)!.activa = true
  return [...nuevas, ...antes.filter(x => !hechas.has(x.areaId))]
}
