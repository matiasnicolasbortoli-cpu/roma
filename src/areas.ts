import type { Fuente, TipoRegistro } from './db'

/** Una métrica con `hoy` o `meta` se pregunta en el test cuando su área es prioridad. */
export interface MetricaBase { id: string; nombre: string; unidad: string; fuente?: Fuente; menosEsMejor?: boolean; escala?: 'nivel'; hoy?: string; meta?: string; desdeCero?: boolean; modo?: string; opcional?: boolean }
export interface AreaBase { id: string; nombre: string; registros: TipoRegistro[]; metricas: MetricaBase[]; modos?: [string, string][] }
export const NIVELES = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

/** Las 15 áreas del test. Sus acciones están en acciones.ts. */
export const AREAS: AreaBase[] = [
  { id: 'entreno', nombre: 'Entreno y físico', registros: ['entreno'], metricas: [
    { id: 'entrenos', nombre: 'Entrenos por semana', unidad: '', fuente: 'entrenos', hoy: 'Días que entrenas a la semana', meta: 'Días a los que quieres llegar' },
    { id: 'peso', nombre: 'Peso', unidad: 'kg', fuente: 'peso', opcional: true }] },
  { id: 'correr', nombre: 'Correr y cardio', registros: ['carrera'], metricas: [
    { id: 'distancia', nombre: 'Distancia sin parar', unidad: 'km', fuente: 'carrera', hoy: 'Kilómetros que corres sin parar', meta: 'Kilómetros que quieres aguantar' },
    { id: 'km', nombre: 'Kilómetros por semana', unidad: 'km', fuente: 'km' }] },
  { id: 'salud', nombre: 'Salud y alimentación', registros: [], metricas: [
    { id: 'comidas', nombre: 'Comidas en casa por semana', unidad: '', hoy: 'Comidas a la semana hechas en casa', meta: 'Comidas a las que quieres llegar' },
    { id: 'agua', nombre: 'Vasos de agua al día', unidad: '' }] },
  { id: 'descanso', nombre: 'Descanso', registros: ['sueno'], metricas: [
    { id: 'sueno', nombre: 'Sueño medio', unidad: 'h', fuente: 'sueno', hoy: 'Horas que duermes', meta: 'Horas que quieres dormir' }] },
  { id: 'mente', nombre: 'Mente y calma', registros: ['diario'], metricas: [
    { id: 'calma', nombre: 'Minutos de calma por semana', unidad: 'min', hoy: 'Minutos a la semana que dedicas a parar', meta: 'Minutos que te gustaría' },
    { id: 'diario', nombre: 'Días de diario por semana', unidad: '', fuente: 'diario' }] },
  { id: 'estudios', nombre: 'Estudios', registros: ['estudio'], metricas: [
    { id: 'horas', nombre: 'Horas de estudio por semana', unidad: 'h', fuente: 'estudio', hoy: 'Horas que estudias a la semana', meta: 'Horas que quieres estudiar' },
    { id: 'materias', nombre: 'Materias aprobadas', unidad: '' }] },
  { id: 'idiomas', nombre: 'Idiomas', registros: ['ingles'], metricas: [
    { id: 'nivel', nombre: 'Nivel', unidad: '', escala: 'nivel', hoy: 'Nivel que tienes', meta: 'Nivel al que quieres llegar' },
    { id: 'minutos', nombre: 'Minutos de idioma por semana', unidad: 'min', fuente: 'idioma' },
    { id: 'acumuladas', nombre: 'Horas de idioma acumuladas', unidad: 'h', fuente: 'ingles' }] },
  { id: 'trabajo', nombre: 'Trabajo y carrera', registros: [], modos: [['nuevo', 'Busco trabajo'], ['mejorar', 'Mejorar en el mío']], metricas: [
    { id: 'candidaturas', nombre: 'Candidaturas enviadas', unidad: '', modo: 'nuevo', hoy: 'Candidaturas enviadas hasta hoy', meta: 'Candidaturas que quieres enviar' },
    { id: 'formacion', nombre: 'Horas de formación', unidad: 'h', modo: 'mejorar', hoy: 'Horas de formación hechas', meta: 'Horas que quieres hacer' }] },
  { id: 'negocio', nombre: 'Negocio propio', registros: ['negocio', 'conversacion', 'dinero'], metricas: [
    { id: 'horas', nombre: 'Horas de negocio por semana', unidad: 'h', fuente: 'negocio', hoy: 'Horas que le dedicas a la semana', meta: 'Horas que quieres dedicarle' },
    { id: 'clientes', nombre: 'Clientes pagados', unidad: '', fuente: 'clientes', hoy: 'Clientes que tienes', meta: 'Clientes que quieres tener' },
    { id: 'facturacion', nombre: 'Facturación del mes', unidad: '€', fuente: 'facturacion' }] },
  { id: 'dinero', nombre: 'Dinero', registros: ['dinero'], metricas: [
    { id: 'ahorro', nombre: 'Ahorro acumulado', unidad: '€', fuente: 'colchon', hoy: 'Euros que tienes ahorrados', meta: 'Euros que quieres tener' },
    { id: 'gastos', nombre: 'Gastos del mes', unidad: '€', fuente: 'gastos', menosEsMejor: true }] },
  { id: 'pareja', nombre: 'Pareja', registros: [], metricas: [
    { id: 'planes', nombre: 'Planes juntos al mes', unidad: '', hoy: 'Planes que hacéis al mes', meta: 'Planes que te gustaría' }] },
  { id: 'familia', nombre: 'Familia y amigos', registros: [], metricas: [
    { id: 'quedadas', nombre: 'Quedadas al mes', unidad: '', hoy: 'Veces al mes que ves a los tuyos', meta: 'Veces que te gustaría' },
    { id: 'llamadas', nombre: 'Llamadas por semana', unidad: '' }] },
  { id: 'creat', nombre: 'Creatividad y aficiones', registros: [], metricas: [
    { id: 'horas', nombre: 'Horas de afición por semana', unidad: 'h', hoy: 'Horas que le dedicas a la semana', meta: 'Horas que quieres dedicarle' },
    { id: 'proyectos', nombre: 'Proyectos terminados', unidad: '', desdeCero: true, meta: 'Proyectos que quieres terminar' }] },
  { id: 'lectura', nombre: 'Lectura y aprendizaje', registros: [], metricas: [
    { id: 'libros', nombre: 'Libros terminados este año', unidad: '', desdeCero: true, hoy: 'Libros que leíste el último año', meta: 'Libros que quieres leer en este' },
    { id: 'paginas', nombre: 'Páginas por semana', unidad: '' }] },
  { id: 'movil', nombre: 'Uso del móvil', registros: ['movil'], metricas: [
    { id: 'pantalla', nombre: 'Móvil al día', unidad: 'h', fuente: 'movil', menosEsMejor: true, hoy: 'Horas al día que marca tu móvil', meta: 'Horas a las que quieres bajar' }] },
]
