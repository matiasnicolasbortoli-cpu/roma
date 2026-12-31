import { NIVELES } from './areas'
import type { Accion, Area, Fase, Marca, Metrica, Registro, Revision, Tarea, TipoRegistro } from './db'
import { dif, finDeMes, hoy, lunes, mes, rango, sumar, deIso, fCorta } from './fechas'

const cumple = (m?: Marca) => !!m && m.valor !== 'no'
export const num = (n: number, dec = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: dec })
export const conUnidad = (n: number | null | undefined, u: string, dec = 1) => n == null ? '–' : num(n, dec) + (u ? ' ' + u : '')

// ---------- Fases ----------
export function faseEn(fases: Fase[], dia: string): Fase | undefined {
  const v = fases.filter(f => f.estado !== 'archivada').sort((a, b) => a.inicio.localeCompare(b.inicio))
  // Entre fases vale la última empezada; antes de la primera, la primera.
  return v.filter(f => f.inicio <= dia).at(-1) ?? v[0]
}

// ---------- Estado de una acción ----------
export function empieza(a: Accion, fases: Fase[]): string | undefined {
  const f = a.desde ? fases.find(x => x.id === a.desde) : undefined
  // Antes del arranque del plan ya se puede usar la primera fase.
  const primera = faseEn(fases, '0000-01-01')
  const ini = f && f.id !== primera?.id ? f.inicio : undefined
  return [ini, a.activarEl].filter(Boolean).sort().at(-1) as string | undefined
}
/** ¿Está en juego ese día? "pendiente" = automático según fase y fecha; "activa" = forzada a mano. */
export function enJuego(a: Accion, fases: Fase[], dia: string) {
  if (a.estado === 'activa') return !a.hasta || dia <= a.hasta
  if (a.estado !== 'pendiente') return false
  const i = empieza(a, fases)
  return (!i || dia >= i) && (!a.hasta || dia <= a.hasta)
}
export function estadoVisible(a: Accion, fases: Fase[], dia = hoy()) {
  if (a.estado !== 'pendiente') return a.estado
  if (a.hasta && dia > a.hasta) return 'conseguida' as const
  return enJuego(a, fases, dia) ? 'activa' as const : 'pendiente' as const
}

// ---------- Cumplimiento ----------
export type Indice = Map<string, Map<string, Marca>>
export const indexar = (ms: Marca[]): Indice => {
  const r: Indice = new Map()
  for (const m of ms) { let d = r.get(m.refId); if (!d) r.set(m.refId, d = new Map()); d.set(m.fecha, m) }
  return r
}
export const periodoDe = (a: Accion, dia: string): [string, string] =>
  a.periodo === 'mes' ? [mes(dia) + '-01', finDeMes(dia)] : a.periodo === 'semana' ? [lunes(dia), sumar(lunes(dia), 6)] : [dia, dia]
export function cuenta(a: Accion, ix: Indice, dia: string) {
  const [d, h] = periodoDe(a, dia)
  let n = 0
  for (const [f, m] of ix.get(a.id) ?? []) if (f >= d && f <= h && cumple(m)) n++
  return n
}
/** Cumplimiento 0..1 de un hábito entre dos fechas, solo sobre los días en que estaba en juego. null = aún no se puede saber. */
export function cumplimiento(a: Accion, ix: Indice, fases: Fase[], desde: string, hasta: string) {
  const dias = rango(desde, hasta).filter(d => enJuego(a, fases, d) || cumple(ix.get(a.id)?.get(d)))
  if (!dias.length) return null
  const hechos = dias.filter(d => cumple(ix.get(a.id)?.get(d))).length
  const esperado = a.periodo === 'semana' ? (a.veces ?? 1) * dias.length / 7 : a.periodo === 'mes' ? (a.veces ?? 1) * dias.length / 30 : dias.length
  if (a.periodo !== 'dia' && esperado < .9 && !hechos) return null
  return { hechos, esperado, v: Math.min(1, hechos / Math.max(esperado, 1)) }
}

export interface Ctx { fases: Fase[]; ix: Indice; revisiones: Revision[]; inicio: string }
/** Avance 0..1 para colorear la cuadrícula. null = sin empezar o sin datos. */
export function avance(a: Accion, c: Ctx, dia = hoy()): number | null {
  if (a.estado === 'conseguida') return 1
  if (a.tipo === 'tarea') return [...(c.ix.get(a.id)?.values() ?? [])].some(cumple) ? .5 : null
  if (a.tipo === 'regla') {
    const v = c.revisiones.filter(r => r.reglas?.[a.id]).sort((x, y) => x.fecha.localeCompare(y.fecha)).slice(-4)
      .map(r => ({ si: 1, medias: .5, no: 0 })[r.reglas![a.id]])
    return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null
  }
  const ini = sumar(dia, -27) < c.inicio ? c.inicio : sumar(dia, -27)
  if (!(c.ix.get(a.id)?.size)) return null
  return cumplimiento(a, c.ix, c.fases, ini, dia)?.v ?? null
}
export const media = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }

// ---------- Actividad, constancia y "Volver" ----------
export function diasActivos(marcas: Marca[], registros: Registro[]) {
  const s = new Set<string>()
  for (const m of marcas) if (cumple(m)) s.add(m.fecha)
  for (const r of registros) s.add(r.fecha)
  return s
}
export function constancia(activos: Set<string>, inicio: string, dia = hoy()) {
  const primero = [...activos].sort()[0]
  const base = primero && primero < inicio ? primero : inicio
  const total = Math.max(1, Math.min(28, dif(dia, base) + 1))
  return { total, n: rango(sumar(dia, 1 - total), dia).filter(d => activos.has(d)).length }
}
export function diasParado(activos: Set<string>, inicio: string, dia = hoy()) {
  const ultimo = [...activos].filter(d => d <= dia).sort().at(-1)
  return dif(dia, ultimo && ultimo > inicio ? ultimo : inicio)
}

// ---------- Hoy ----------
export function habitosDeHoy(acciones: Accion[], ix: Indice, fases: Fase[], dia: string) {
  const h = acciones.filter(a => a.tipo === 'habito' && enJuego(a, fases, dia))
  const diarios = h.filter(a => a.periodo === 'dia' || !a.periodo)
  const conDia = h.filter(a => a.periodo === 'semana' && a.diaFijo != null)
  const resto = h.filter(a => (a.periodo === 'semana' || a.periodo === 'mes') && a.diaFijo == null)
  // Primero lo que más aprieta: veces que faltan entre los días que quedan.
  const urgencia = (a: Accion) => { const f = (a.veces ?? 1) - cuenta(a, ix, dia); return f <= 0 ? -1 : f / (dif(periodoDe(a, dia)[1], dia) + 1) }
  return {
    diarios: [...diarios, ...conDia.filter(a => deIso(dia).getDay() === a.diaFijo)],
    semana: resto.map(a => ({ a, u: urgencia(a) })).sort((x, y) => y.u - x.u).map(x => x.a),
  }
}
/** Tres acciones mínimas para retomar: primero hábitos diarios de hoy, luego los de la semana. */
export function paraVolver(acciones: Accion[], ix: Indice, fases: Fase[], dia: string) {
  const { diarios, semana } = habitosDeHoy(acciones, ix, fases, dia)
  const xs = [...diarios, ...semana].filter(a => !cumple(ix.get(a.id)?.get(dia)))
  const r: Accion[] = [], areas = new Set<string>()
  for (const a of xs) if (r.length < 3 && !areas.has(a.areaId)) { r.push(a); areas.add(a.areaId) }
  for (const a of xs) if (r.length < 3 && !r.includes(a)) r.push(a)
  return r.map(a => a.id)
}

// ---------- Registros y métricas ----------
export const enRango = (rs: Registro[], t: TipoRegistro, d: string, h: string) => rs.filter(r => r.tipo === t && r.fecha >= d && r.fecha <= h)
const suma = (rs: Registro[], k: string) => rs.reduce((s, r) => s + (Number(r.datos[k]) || 0), 0)
export const horasDe = (rs: Registro[], t: TipoRegistro, d: string, h: string) => suma(enRango(rs, t, d, h), 'min') / 60
export const dineroDe = (rs: Registro[], clase: string, d: string, h: string, cat?: string) =>
  suma(enRango(rs, 'dinero', d, h).filter(r => r.datos.clase === clase && (!cat || r.datos.categoria === cat)), 'importe')

/** Valor de una métrica en un día. null si no hay datos. */
export function valorMetrica(m: Metrica, rs: Registro[], dia: string): number | null {
  const t = (x: TipoRegistro) => rs.filter(r => r.tipo === x && r.fecha <= dia)
  const ultimo = (x: Registro[]) => [...x].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creado - b.creado).at(-1)?.datos.valor
  const media7 = (x: TipoRegistro) => { const v = t(x).filter(r => r.fecha > sumar(dia, -7)); return v.length ? suma(v, 'valor') / v.length : null }
  const base = m.inicio ?? 0
  switch (m.fuente) {
    case 'clientes': return base + t('conversacion').filter(r => r.datos.resultado === 'Cliente pagado').length
    case 'conversaciones': return base + t('conversacion').length
    case 'facturacion': return dineroDe(rs, 'Ingreso', mes(dia) + '-01', dia, 'Negocio')
    case 'colchon': return base + dineroDe(rs, 'Al colchón', '0', dia) - dineroDe(rs, 'Sacar del colchón', '0', dia)
    case 'entrenos': return new Set(enRango(rs, 'entreno', lunes(dia), dia).map(r => r.fecha)).size
    case 'diario': return new Set(enRango(rs, 'diario', lunes(dia), dia).map(r => r.fecha)).size
    case 'km': return suma(enRango(rs, 'carrera', lunes(dia), dia), 'km')
    case 'estudio': return horasDe(rs, 'estudio', lunes(dia), dia)
    case 'idioma': return suma(enRango(rs, 'ingles', lunes(dia), dia), 'min')
    case 'gastos': return dineroDe(rs, 'Gasto', mes(dia) + '-01', dia)
    case 'negocio': return horasDe(rs, 'negocio', lunes(dia), dia)
    case 'ingles': return base + suma(t('ingles'), 'min') / 60
    case 'movil': return media7('movil')
    case 'sueno': return media7('sueno')
    case 'peso': return ultimo(t('peso')) ?? null
    case 'carrera': { const v = t('carrera').filter(r => r.datos.sinParar && r.datos.km).map(r => Number(r.datos.km)); return v.length ? Math.max(...v) : null }
    default: return ultimo(rs.filter(r => r.metricaId === m.id && r.fecha <= dia)) ?? null
  }
}
/** Un valor tal como se lee: número, o A1 a C2 en los niveles de idioma. */
export const verValor = (m: Metrica, v: number, dec = 1) => m.escala ? NIVELES[Math.round(v) - 1] ?? '–' : num(v, dec)
export const progresoMetrica = (m: Metrica, v: number | null) => {
  if (v == null || m.meta == null) return null
  const i = m.inicio ?? 0
  if (m.meta === i) return v === i ? 1 : null
  return Math.max(0, Math.min(1, (v - i) / (m.meta - i)))
}
export function serieMetrica(m: Metrica, rs: Registro[], dia: string, n = 12) {
  // Semanas completas; la facturación, por meses.
  const primero = rs.map(r => r.fecha).sort()[0]
  if (!primero) return []
  const pts: { f: string; v: number | null }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const f = sumar(lunes(dia), 6 - 7 * i), corte = f > dia ? dia : f
    if (corte >= primero) pts.push({ f: corte, v: valorMetrica(m, rs, corte) })
  }
  return pts.filter((p): p is { f: string; v: number } => p.v != null)
}

// ---------- Informe por área ----------
export type Marcha = 'en marcha' | 'justo' | 'parado' | 'sin datos' | 'sin empezar'
export interface EstadoArea { marcha: Marcha; pct: number | null; hechos: number; esperado: number }
export function estadoArea(area: Area, acciones: Accion[], c: Ctx, dia = hoy()): EstadoArea {
  if (area.estado === 'pausada') return { marcha: 'sin empezar', pct: null, hechos: 0, esperado: 0 }
  const suyas = acciones.filter(a => a.areaId === area.id && a.estado !== 'archivada')
  const ini = sumar(dia, -13) < c.inicio ? c.inicio : sumar(dia, -13)
  const vivas = suyas.filter(a => a.tipo === 'habito' && rango(ini, dia).some(d => enJuego(a, c.fases, d)))
  const algo = suyas.some(a => c.ix.get(a.id)?.size || a.estado === 'conseguida')
  if (!vivas.length && !algo) return { marcha: suyas.some(a => enJuego(a, c.fases, dia)) ? 'sin datos' : 'sin empezar', pct: null, hechos: 0, esperado: 0 }
  let hechos = 0, esperado = 0
  for (const a of vivas) { const x = cumplimiento(a, c.ix, c.fases, ini, dia); if (x) { hechos += Math.min(x.hechos, Math.max(x.esperado, 1)); esperado += x.esperado } }
  if (!algo || esperado < 1) return { marcha: 'sin datos', pct: null, hechos, esperado }
  const pct = Math.min(1, hechos / esperado)
  return { marcha: pct >= .7 ? 'en marcha' : pct >= .35 ? 'justo' : 'parado', pct, hechos, esperado }
}
/** Días de cumplimiento por semana (últimas n) para la gráfica de un área. */
export function serieArea(ids: Set<string>, marcas: Marca[], dia: string, n = 8) {
  const l = lunes(dia)
  return Array.from({ length: n }, (_, i) => {
    const d = sumar(l, -7 * (n - 1 - i)), h = sumar(d, 6)
    return { f: d, et: fCorta(d), v: marcas.filter(m => ids.has(m.refId) && cumple(m) && m.fecha >= d && m.fecha <= h).length }
  })
}
export const tareasSemana = (ts: Tarea[], dia: string) => ts.filter(t => t.semana === lunes(dia) && t.estado !== 'archivada' && t.estado !== 'pausada')
