import Dexie, { type EntityTable } from 'dexie'

export type Estado = 'pendiente' | 'activa' | 'pausada' | 'conseguida' | 'archivada'
export interface Base { id: string; orden: number; estado: Estado }
export interface Area extends Base { nombre: string; objetivo: string; nota?: string }
export type Tipo = 'habito' | 'tarea' | 'regla'
export interface Accion extends Base {
  areaId: string; texto: string; tipo: Tipo
  frecuencia?: string                       // texto original, tal como se escribió
  periodo?: 'dia' | 'semana' | 'mes'; veces?: number; diaFijo?: number // 0 = domingo
  fecha?: string; minimo?: string; desde?: string; activarEl?: string; hasta?: string
  notas?: string; privado?: boolean
  registro?: TipoRegistro; registroMin?: number | null
}
export interface Fase extends Base { nombre: string; inicio: string; fin: string; foco: string }
export interface Hito extends Base { fecha: string; areaId?: string; texto: string }
export interface Horizonte extends Base { plazo: string; texto: string }
export interface Tarea extends Base { texto: string; semana?: string; fecha?: string; areaId?: string }
export interface Lista extends Base { nombre: string }
export interface ItemLista extends Base { listaId: string; texto: string }
export type Valor = 'hecho' | 'minimo' | 'no'
export interface Marca { id: string; refId: string; clase: 'accion' | 'tarea' | 'item' | 'hito'; fecha: string; valor: Valor; auto?: string }
export type TipoRegistro = 'entreno' | 'carrera' | 'negocio' | 'conversacion' | 'estudio' | 'ingles' | 'dinero' | 'peso' | 'movil' | 'sueno' | 'diario' | 'metrica' | 'revision'
export interface Registro { id: string; tipo: TipoRegistro; fecha: string; creado: number; metricaId?: string; datos: Record<string, any> }
export type Fuente = 'manual' | 'clientes' | 'conversaciones' | 'facturacion' | 'colchon' | 'negocio' | 'movil' | 'peso' | 'carrera' | 'ingles' | 'sueno'
  | 'entrenos' | 'km' | 'estudio' | 'idioma' | 'diario' | 'gastos'
export interface Metrica extends Base { nombre: string; unidad: string; inicio: number | null; meta: number | null; menosEsMejor?: boolean; escala?: 'nivel'; areaId?: string; fuente: Fuente }
export interface Vision extends Base {
  clase: 'imagen' | 'texto'; w?: number; h?: number
  titulo?: string; frase?: string; areaId?: string; plazo?: string
  tam: 'normal' | 'alta' | 'ancha' | 'grande'; x: number; y: number; zoom: number
}
export interface Imagen { id: string; datos: ArrayBuffer; mini: ArrayBuffer; mime: string }
export interface Frase extends Base { texto: string }
export interface Dato extends Base {
  grupo: 'horario' | 'ingreso' | 'gasto' | 'ahorro' | 'horas' | 'pausa' | 'dato'
  nombre: string; valor?: string; importe?: number | null; importeMax?: number | null; registro?: TipoRegistro
}
export interface Cambio { id: string; fecha: string; ts: number; tabla: string; refId: string; titulo: string; detalle: string; motivo?: string }
export interface Revision {
  id: string; tipo: 'semanal' | 'mensual'; periodo: string; fecha: string
  funciono?: string; fallo?: string; cambio?: string; prioridades?: string[]; reglas?: Record<string, 'si' | 'medias' | 'no'>; realista?: 'si' | 'casi' | 'no'
}
export interface Nota { id: string; fecha: string; inicial?: boolean; valores: Record<string, number> }
export interface Ajuste { k: string; v: any }

export const db = new Dexie('app-objetivos') as Dexie & {
  areas: EntityTable<Area, 'id'>; acciones: EntityTable<Accion, 'id'>; fases: EntityTable<Fase, 'id'>
  hitos: EntityTable<Hito, 'id'>; horizontes: EntityTable<Horizonte, 'id'>; tareas: EntityTable<Tarea, 'id'>
  listas: EntityTable<Lista, 'id'>; items: EntityTable<ItemLista, 'id'>; marcas: EntityTable<Marca, 'id'>
  registros: EntityTable<Registro, 'id'>; metricas: EntityTable<Metrica, 'id'>; vision: EntityTable<Vision, 'id'>; imagenes: EntityTable<Imagen, 'id'>
  frases: EntityTable<Frase, 'id'>; datos: EntityTable<Dato, 'id'>; cambios: EntityTable<Cambio, 'id'>
  revisiones: EntityTable<Revision, 'id'>; notas: EntityTable<Nota, 'id'>; ajustes: EntityTable<Ajuste, 'k'>
}

// MIGRACIONES: nunca se edita una versión ya publicada. Para cambiar el esquema
// se añade db.version(2).stores({...}).upgrade(tx => ...) debajo de la anterior.
db.version(1).stores({
  areas: 'id', acciones: 'id, areaId', fases: 'id', hitos: 'id, fecha', horizontes: 'id', tareas: 'id, semana, fecha',
  listas: 'id', items: 'id, listaId', marcas: 'id, refId, fecha', registros: 'id, tipo, fecha', metricas: 'id', vision: 'id', imagenes: 'id',
  frases: 'id', datos: 'id, grupo', cambios: 'id, ts, refId', revisiones: 'id, periodo', notas: 'id, fecha', ajustes: 'k',
})
export const VERSION_COPIA = 1
export type Tabla = 'areas' | 'acciones' | 'fases' | 'hitos' | 'horizontes' | 'tareas' | 'listas' | 'items' | 'metricas' | 'vision' | 'frases' | 'datos'

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
export const poner = (k: string, v: any) => db.ajustes.put({ k, v })
export const leer = async (k: string) => (await db.ajustes.get(k))?.v

export const visible = (x: Base) => x.estado !== 'archivada'
export const porOrden = <T extends Base>(xs: T[]) => [...xs].sort((a, b) => a.orden - b.orden)
