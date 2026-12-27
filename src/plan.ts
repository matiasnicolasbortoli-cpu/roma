import { db, uid, type Accion, type Dato, type Fuente } from './db'
import { hoy } from './fechas'

/** Entiende textos como "3 por semana", "2 al mes" o "1 por semana, domingo". */
export function leerFrecuencia(t = ''): Pick<Accion, 'periodo' | 'veces' | 'diaFijo'> {
  const s = t.toLowerCase(), n = Number(s.match(/\d+/)?.[0] ?? 1)
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  const d = dias.findIndex(x => s.includes(x))
  if (/cada d[ií]a|diari/.test(s)) return { periodo: 'dia', veces: 1 }
  if (/semana/.test(s)) return { periodo: 'semana', veces: n, ...(d >= 0 ? { diaFijo: d } : {}) }
  if (/mes/.test(s)) return { periodo: 'mes', veces: n }
  return {}
}

const FUENTES: Record<string, Fuente> = {
  clientes: 'clientes', conversaciones: 'conversaciones', facturacion: 'facturacion', colchon: 'colchon', horas_negocio: 'negocio',
  movil: 'movil', peso: 'peso', carrera: 'carrera', ingles: 'ingles', sueno: 'sueno',
}
const legible = (k: string) => { const s = k.replaceAll('_', ' '); return s.charAt(0).toUpperCase() + s.slice(1) }

export async function importarPlan(p: any) {
  if (!p || !Array.isArray(p.areas) || !p.meta_central) throw new Error('Este archivo no parece un plan inicial.')
  const e = { estado: 'pendiente' as const }
  const datos: Dato[] = []
  const dato = (x: Omit<Dato, 'id' | 'orden' | 'estado'>) => datos.push({ id: uid() + datos.length, orden: datos.length, ...e, ...x })
  for (const [h, t] of p.horario_tipo ?? []) dato({ grupo: 'horario', nombre: t, valor: h })
  const nombres: any = { negocio: 'negocio', estudio: 'estudio', entreno: 'entreno', ingles_activo: 'ingles' }
  for (const [k, v] of Object.entries(p.horas_semanales_objetivo ?? {}))
    dato({ grupo: 'horas', nombre: legible(k).replace('Ingles', 'Inglés'), importe: v as number, registro: nombres[k] })
  const pm = p.presupuesto_mensual
  if (pm) {
    if (pm.ingresos) dato({ grupo: 'ingreso', nombre: 'Ingresos al mes', importe: pm.ingresos[0], importeMax: pm.ingresos[1] })
    for (const [k, v] of Object.entries(pm.gastos ?? {})) dato({ grupo: 'gasto', nombre: legible(k), importe: v as number })
    for (const f of pm.faltan ?? []) /altura/i.test(f) ? dato({ grupo: 'dato', nombre: 'Altura', valor: '' }) : dato({ grupo: 'gasto', nombre: legible(f), importe: null })
    for (const [k, v] of Object.entries(pm.ahorro ?? {})) dato({ grupo: 'ahorro', nombre: legible(k), importe: v as number })
  }
  for (const t of p.en_pausa ?? []) dato({ grupo: 'pausa', nombre: t })

  await db.transaction('rw', db.tables, async () => {
    await db.areas.bulkPut(p.areas.map((a: any, i: number) => ({ id: a.id, orden: i, ...e, nombre: a.nombre, objetivo: a.objetivo })))
    await db.acciones.bulkPut(p.areas.flatMap((a: any) => a.acciones.map((x: any, i: number): Accion => ({
      id: x.id, areaId: a.id, orden: i, ...e, texto: x.texto, tipo: x.tipo, frecuencia: x.frecuencia,
      ...(x.tipo === 'habito' ? leerFrecuencia(x.frecuencia) : {}),
      fecha: x.fecha, minimo: x.minimo, desde: x.desde, activarEl: x.activar_el, hasta: x.hasta,
      registro: x.registro, registroMin: x.registro_min, privado: x.privado,
    }))))
    await db.fases.bulkPut((p.fases ?? []).map((f: any, i: number) => ({ ...f, orden: i, ...e })))
    await db.hitos.bulkPut((p.hitos ?? []).map((h: any, i: number) => ({ id: 'hito-' + i, orden: i, ...e, fecha: h.fecha, areaId: h.area, texto: h.texto })))
    await db.horizontes.bulkPut((p.horizontes ?? []).map((h: any, i: number) => ({ id: 'horizonte-' + i, orden: i, ...e, ...h })))
    await db.tareas.bulkPut((p.semanas ?? []).flatMap((s: any, i: number) => s.tareas.map((t: string, j: number) =>
      ({ id: `semana-${i}-${j}`, orden: i * 100 + j, ...e, texto: t, semana: s.inicio }))))
    await db.metricas.bulkPut((p.metricas ?? []).map((m: any, i: number) => ({
      id: m.id, orden: i, ...e, nombre: m.nombre, unidad: m.unidad, inicio: m.inicio, meta: m.meta, menosEsMejor: m.menos_es_mejor, areaId: m.area, fuente: FUENTES[m.id] ?? 'manual' })))
    await db.frases.bulkPut((p.frases ?? []).map((t: string, i: number) => ({ id: 'frase-' + i, orden: i, ...e, texto: t })))
    await db.datos.bulkPut(datos)
    if (p.punto_de_partida_notas) await db.notas.put({ id: 'inicial', fecha: hoy(), inicial: true, valores: p.punto_de_partida_notas })
    await db.ajustes.bulkPut([
      { k: 'meta', v: p.meta_central }, { k: 'salida', v: p.condicion_importante ?? null },
      { k: 'persona', v: p.usuario?.nombre ?? '' }, { k: 'inicio', v: hoy() }, { k: 'pedirDatos', v: true }, { k: 'ultimaCopia', v: hoy() },
    ])
  })
}
