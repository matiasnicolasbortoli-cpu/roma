import { useState, type ReactNode } from 'react'
import { useDatos } from '../datos'
import type { Base, Estado, Tabla } from '../db'
import { borrar, enHistorial, guardar, mover } from '../mutaciones'
import { aviso, BIcono, Boton, Campo, Hoja, Numero, Segmentos } from './base'
import { Icono } from './Icono'
import { leerFrecuencia } from '../plan'

type C = { k: string; t: string; c: 'texto' | 'largo' | 'num' | 'fecha' | 'opc' | 'si'; ayuda?: string; req?: boolean; opc?: [string, string][]; si?: (x: any) => boolean }
const ESTADOS: [Estado, string][] = [['pendiente', 'Automático'], ['activa', 'Activa ya'], ['pausada', 'Pausada'], ['conseguida', 'Conseguida'], ['archivada', 'Archivada']]
export const REGISTROS: [string, string][] = [['', 'No'], ['entreno', 'Entreno'], ['carrera', 'Carrera'], ['negocio', 'Bloque de negocio'], ['conversacion', 'Conversación de venta'], ['estudio', 'Estudio'], ['ingles', 'Inglés'], ['sueno', 'Sueño'], ['peso', 'Peso'], ['movil', 'Horas de móvil'], ['dinero', 'Ingreso o gasto'], ['diario', 'Diario'], ['revision', 'Revisión semanal']]
const FUENTES: [string, string][] = [['manual', 'La apunto a mano'], ['clientes', 'Conversaciones con "Cliente pagado"'], ['conversaciones', 'Número de conversaciones'], ['facturacion', 'Ingresos de negocio del mes'], ['colchon', 'Dinero apartado al colchón'], ['negocio', 'Horas de negocio de la semana'], ['ingles', 'Total de horas de inglés'], ['movil', 'Media de móvil en 7 días'], ['sueno', 'Media de sueño en 7 días'], ['peso', 'Último peso'], ['carrera', 'Mejor carrera sin parar'],
  ['entrenos', 'Días de entreno de la semana'], ['km', 'Kilómetros de la semana'], ['estudio', 'Horas de estudio de la semana'], ['idioma', 'Minutos de idioma de la semana'], ['diario', 'Días de diario de la semana'], ['gastos', 'Gastos del mes']]

function useCampos(tabla: Tabla, grupo?: string): { nombre: string; campos: C[] } {
  const d = useDatos()
  const areas: [string, string][] = [['', 'Ninguna'], ...d.areas.filter(a => a.estado !== 'archivada').map(a => [a.id, a.nombre] as [string, string])]
  const fases: [string, string][] = [['', 'Desde ya'], ...d.fases.filter(f => f.estado !== 'archivada').map(f => [f.id, f.nombre] as [string, string])]
  const area: C = { k: 'areaId', t: 'Área', c: 'opc', opc: areas }
  const estado: C = { k: 'estado', t: 'Estado', c: 'opc', opc: ESTADOS }
  const estadoSimple: C = { ...estado, opc: [['pendiente', 'En curso'], ['pausada', 'Pausada'], ['conseguida', 'Conseguida'], ['archivada', 'Archivada']] }
  const hab = (x: any) => x.tipo === 'habito'
  switch (tabla) {
    case 'acciones': return { nombre: 'acción', campos: [
      { k: 'texto', t: 'Qué voy a hacer', c: 'largo', req: true }, { k: 'tipo', t: 'Tipo', c: 'opc', opc: [['habito', 'Hábito'], ['tarea', 'Tarea'], ['regla', 'Regla']] },
      { k: 'periodo', t: 'Se repite', c: 'opc', opc: [['dia', 'Cada día'], ['semana', 'Por semana'], ['mes', 'Por mes']], si: hab },
      { k: 'veces', t: 'Cuántas veces', c: 'num', si: x => hab(x) && x.periodo !== 'dia' },
      { k: 'diaFijo', t: 'Día fijo', c: 'opc', opc: [['', 'Cualquiera'], ['1', 'Lunes'], ['2', 'Martes'], ['3', 'Miércoles'], ['4', 'Jueves'], ['5', 'Viernes'], ['6', 'Sábado'], ['0', 'Domingo']], si: x => hab(x) && x.periodo === 'semana' },
      { k: 'frecuencia', t: 'Cuándo se aplica', c: 'texto', si: x => x.tipo === 'regla' },
      { k: 'fecha', t: 'Fecha', c: 'fecha', si: x => x.tipo === 'tarea' },
      { k: 'minimo', t: 'Versión mínima', c: 'texto', ayuda: 'Lo que haces en un día malo. También cuenta.' },
      { ...area, opc: areas.slice(1) }, { k: 'desde', t: 'Se activa en la fase', c: 'opc', opc: fases },
      { k: 'activarEl', t: 'No antes del', c: 'fecha' }, { k: 'hasta', t: 'Termina el', c: 'fecha', si: hab },
      { k: 'registro', t: 'Marcar solo al registrar', c: 'opc', opc: REGISTROS, si: hab },
      { k: 'registroMin', t: 'Cuenta como hecho a partir de', c: 'num', ayuda: 'Minutos, u horas si es sueño. Si no llegas, cuenta la mínima.', si: x => hab(x) && !!x.registro },
      { k: 'notas', t: 'Notas', c: 'largo' }, { k: 'privado', t: 'Privada: mostrar solo el nombre', c: 'si' }, estado] }
    case 'areas': return { nombre: 'área', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'objetivo', t: 'Objetivo', c: 'largo' }, { k: 'nota', t: 'Siguiente paso', c: 'texto', ayuda: 'Si lo dejas vacío, la app te propone uno.' }, estadoSimple] }
    case 'fases': return { nombre: 'fase', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'inicio', t: 'Empieza', c: 'fecha', req: true }, { k: 'fin', t: 'Termina', c: 'fecha', req: true }, { k: 'foco', t: 'Foco', c: 'largo' }] }
    case 'hitos': return { nombre: 'hito', campos: [{ k: 'texto', t: 'Hito', c: 'largo', req: true }, { k: 'fecha', t: 'Fecha', c: 'fecha', req: true }, area, estadoSimple] }
    case 'horizontes': return { nombre: 'meta a largo plazo', campos: [{ k: 'plazo', t: 'Plazo', c: 'texto', req: true }, { k: 'texto', t: 'Qué quiero', c: 'largo', req: true }, estadoSimple] }
    case 'tareas': return { nombre: 'tarea', campos: [{ k: 'texto', t: 'Tarea', c: 'largo', req: true }, { k: 'fecha', t: 'Día', c: 'fecha', si: x => !x.semana }, { k: 'semana', t: 'Semana del lunes', c: 'fecha', si: x => !x.fecha }, estadoSimple] }
    case 'listas': return { nombre: 'lista', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, estadoSimple] }
    case 'items': return { nombre: 'elemento', campos: [{ k: 'texto', t: 'Texto', c: 'largo', req: true }] }
    case 'metricas': return { nombre: 'métrica', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'unidad', t: 'Unidad', c: 'texto', ayuda: 'Por ejemplo: h, kg, €' }, { k: 'inicio', t: 'Valor de partida', c: 'num', si: x => !x.escala }, { k: 'inicio', t: 'Nivel de partida, del 1 (A1) al 6 (C2)', c: 'num', si: x => !!x.escala }, { k: 'meta', t: 'Meta', c: 'num', si: x => !x.escala }, { k: 'meta', t: 'Meta, del 1 (A1) al 6 (C2)', c: 'num', si: x => !!x.escala }, { k: 'menosEsMejor', t: 'Cuanto menos, mejor', c: 'si' }, area, { k: 'fuente', t: 'De dónde sale', c: 'opc', opc: FUENTES }, estadoSimple] }
    case 'frases': return { nombre: 'frase', campos: [{ k: 'texto', t: 'Frase', c: 'largo', req: true }] }
    default: return grupo === 'horario' ? { nombre: 'hora', campos: [{ k: 'valor', t: 'Hora', c: 'texto', req: true }, { k: 'nombre', t: 'Qué hago', c: 'texto', req: true }] }
      : grupo === 'pausa' ? { nombre: 'idea en pausa', campos: [{ k: 'nombre', t: 'Qué', c: 'largo', req: true }] }
      : grupo === 'dato' ? { nombre: 'dato', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'valor', t: 'Valor', c: 'texto' }] }
      : grupo === 'horas' ? { nombre: 'objetivo de horas', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'importe', t: 'Horas por semana', c: 'num' }, { k: 'registro', t: 'Se cuenta al registrar', c: 'opc', opc: REGISTROS.filter(r => ['', 'entreno', 'negocio', 'estudio', 'ingles', 'carrera'].includes(r[0])) }] }
      : { nombre: grupo === 'ahorro' ? 'objetivo de ahorro' : grupo ?? 'dato', campos: [{ k: 'nombre', t: 'Nombre', c: 'texto', req: true }, { k: 'importe', t: 'Euros al mes', c: 'num' }, { k: 'importeMax', t: 'Hasta (si varía)', c: 'num', si: () => grupo === 'ingreso' }] }
  }
}

export interface Edicion { tabla: Tabla; x: any }
export function Editor({ tabla, x, cerrar, alBorrar }: Edicion & { cerrar: () => void; alBorrar?: () => void }) {
  const { nombre, campos } = useCampos(tabla, x.grupo)
  const [v, set] = useState<any>({ ...x }), [motivo, setMotivo] = useState(''), [seguro, setSeguro] = useState(false)
  const nuevo = !x.id, pon = (k: string, y: any) => set((a: any) => ({ ...a, [k]: y }))
  const falta = campos.find(c => c.req && (!c.si || c.si(v)) && !String(v[c.k] ?? '').trim())
  const malasFechas = tabla === 'fases' && v.inicio && v.fin && v.inicio > v.fin
  async function listo() {
    const y = { ...v }
    for (const c of campos) if (c.c !== 'num' && y[c.k] === '') y[c.k] = c.k === 'valor' ? '' : undefined
    if (tabla === 'acciones') {
      if (y.tipo === 'habito') {
        y.periodo ??= 'dia'; y.veces = y.periodo === 'dia' ? 1 : Math.max(1, Math.round(y.veces ?? 1))
        y.diaFijo = y.periodo === 'semana' && y.diaFijo != null && y.diaFijo !== '' ? Number(y.diaFijo) : undefined
        const l = leerFrecuencia(y.frecuencia)
        if (l.periodo !== y.periodo || l.veces !== y.veces || l.diaFijo !== y.diaFijo) y.frecuencia = textoFrecuencia(y)
      } else y.periodo = y.veces = y.diaFijo = undefined
    }
    if (tabla === 'metricas') { y.fuente ??= 'manual'; y.unidad ??= ''; y.inicio ??= null; y.meta ??= null }
    await guardar(tabla, y, motivo.trim()); aviso(nuevo ? 'Añadido' : 'Guardado'); cerrar()
  }
  return <Hoja titulo={`${nuevo ? 'Añadir' : 'Editar'} ${nombre}`} cerrar={cerrar} pie={<Boton v="fuerte" disabled={!!falta || !!malasFechas} onClick={listo}>{falta ? `Falta: ${falta.t.toLowerCase()}` : malasFechas ? 'El fin va después del inicio' : 'Guardar'}</Boton>}>
    {campos.filter(c => !c.si || c.si(v)).map(c => {
      const val = v[c.k] ?? ''
      if (c.c === 'si') return <label key={c.k} className="interruptor"><span>{c.t}</span><input type="checkbox" checked={!!v[c.k]} onChange={e => pon(c.k, e.target.checked)} /></label>
      if (c.k === 'tipo') return <Segmentos key={c.k} nombre="Tipo" valor={val} opciones={c.opc!} poner={y => pon('tipo', y)} />
      return <Campo key={c.k + c.t} t={c.t} ayuda={c.ayuda}>{
        c.c === 'largo' ? <textarea rows={2} value={val} onChange={e => pon(c.k, e.target.value)} />
        : c.c === 'num' ? <Numero valor={v[c.k]} poner={n => pon(c.k, n)} />
        : c.c === 'opc' ? <select value={String(val)} onChange={e => pon(c.k, e.target.value)}>{c.opc!.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        : <input type={c.c === 'fecha' ? 'date' : 'text'} value={val} onChange={e => pon(c.k, e.target.value)} />}</Campo>
    })}
    {!nuevo && enHistorial(tabla) && <Campo t="Por qué lo cambio (opcional)" ayuda="Se guarda en el historial del plan."><textarea rows={2} value={motivo} onChange={e => setMotivo(e.target.value)} /></Campo>}
    {!nuevo && <div className="fila-botones">
      {v.estado !== 'archivada' && <Boton onClick={async () => { await guardar(tabla, { id: x.id, estado: 'archivada' }, motivo); aviso('Archivado', () => guardar(tabla, { id: x.id, estado: x.estado })); cerrar(); alBorrar?.() }}>Archivar</Boton>}
      <Boton v="peligro" onClick={async () => { if (!seguro) return setSeguro(true); await borrar(tabla, x); aviso('Borrado'); cerrar(); alBorrar?.() }}>{seguro ? 'Sí, borrar para siempre' : 'Borrar'}</Boton>
    </div>}
  </Hoja>
}
export const textoFrecuencia = (a: { periodo?: string; veces?: number; diaFijo?: number }) => a.periodo === 'dia' ? 'Cada día'
  : `${a.veces} ${a.periodo === 'mes' ? 'al mes' : 'por semana'}${a.diaFijo != null ? ', ' + ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][a.diaFijo] : ''}`

/** Lista donde todo se añade, edita, ordena y archiva. */
export function ListaEditable<T extends Base>({ titulo, tabla, xs, nueva, pinta, vacio, alTocar, ordenable = true }: {
  titulo?: string; tabla: Tabla; xs: T[]; nueva: Partial<T>; pinta: (x: T) => ReactNode; vacio?: string; alTocar?: (x: T) => void; ordenable?: boolean
}) {
  const [ed, setEd] = useState<any>(null), [ordenar, setOrdenar] = useState(false)
  const v = xs.filter(x => x.estado !== 'archivada')
  return <section className="tarjeta">
    <div className="titulo-fila">{titulo && <h2>{titulo}</h2>}
      {ordenable && v.length > 1 && <BIcono n="orden" nombre={ordenar ? 'Terminar de ordenar' : 'Ordenar'} aria-pressed={ordenar} onClick={() => setOrdenar(!ordenar)} />}
      <BIcono n="mas" nombre={`Añadir${titulo ? ' en ' + titulo : ''}`} onClick={() => setEd(nueva)} /></div>
    {!v.length && <p className="suave">{vacio ?? 'Todavía no hay nada.'}</p>}
    <ul className="lista">{v.map((x, i) => <li key={x.id}>
      <button className="fila" onClick={() => alTocar && !ordenar ? alTocar(x) : setEd(x)}>{pinta(x)}{!ordenar && <Icono n="sig" t={18} />}</button>
      {ordenar && <><BIcono n="subir" nombre="Subir" disabled={!i} onClick={() => mover(tabla, v, i, -1)} /><BIcono n="bajar" nombre="Bajar" disabled={i === v.length - 1} onClick={() => mover(tabla, v, i, 1)} /></>}
    </li>)}</ul>
    {ed && <Editor tabla={tabla} x={ed} cerrar={() => setEd(null)} />}
  </section>
}
