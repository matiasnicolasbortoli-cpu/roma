import { useState } from 'react'
import { useDatos } from '../datos'
import type { Metrica, Registro, TipoRegistro } from '../db'
import { fLarga, mayus, sumar } from '../fechas'
import { NIVELES } from '../areas'
import { num, verValor } from '../logica'
import { borrarRegistro, guardarRegistro } from '../mutaciones'
import { aviso, BIcono, Boton, Cabecera, Campo, Hoja, Numero, Segmentos } from '../ui/base'
import { Editor } from '../ui/Editor'
import { Icono } from '../ui/Icono'

type Cp = { k: string; t: string; c: 'min' | 'num' | 'texto' | 'largo' | 'chips' | 'si' | 'escala'; opc?: (string | number)[]; u?: string; req?: boolean }
const minutos = (...opc: number[]): Cp => ({ k: 'min', t: 'Minutos', c: 'min', opc, req: true })
const nota: Cp = { k: 'nota', t: 'Nota (opcional)', c: 'texto' }
const valor = (t: string, u: string, ...opc: number[]): Cp => ({ k: 'valor', t, c: 'num', u, opc, req: true })
export const TIPOS: Record<Exclude<TipoRegistro, 'metrica' | 'revision'>, { t: string; campos: Cp[]; unico?: boolean }> = {
  entreno: { t: 'Entreno', campos: [minutos(15, 45, 60, 75), { k: 'que', t: 'Qué', c: 'chips', opc: ['Fuerza', 'Caminata', 'Otro'] }, nota] },
  carrera: { t: 'Carrera', campos: [minutos(10, 20, 30, 40), { k: 'km', t: 'Distancia', c: 'num', u: 'km' }, { k: 'sensacion', t: 'Sensaciones, de 1 (mal) a 5 (muy bien)', c: 'escala' }, { k: 'sinParar', t: 'Sin parar de correr', c: 'si' }, nota] },
  negocio: { t: 'Negocio', campos: [minutos(25, 50, 75, 105), { k: 'nota', t: 'En qué avancé', c: 'texto' }] },
  conversacion: { t: 'Conversación de venta', campos: [{ k: 'quien', t: 'Con quién', c: 'texto', req: true }, { k: 'resultado', t: 'Cómo quedó', c: 'chips', opc: ['Sin interés', 'Interesado', 'Pide presupuesto', 'Cliente pagado'] }, { k: 'nota', t: 'Siguiente paso', c: 'texto' }] },
  estudio: { t: 'Estudio', campos: [minutos(25, 50, 90, 120), { k: 'nota', t: 'Materia', c: 'texto' }] },
  ingles: { t: 'Inglés', campos: [minutos(5, 20, 25, 45), { k: 'que', t: 'Qué', c: 'chips', opc: ['Estudio', 'Escucha', 'Hablar', 'Escribir'] }] },
  dinero: { t: 'Dinero', campos: [{ k: 'importe', t: 'Importe', c: 'num', u: '€', req: true }, { k: 'clase', t: 'Movimiento', c: 'chips', opc: ['Gasto', 'Ingreso', 'Al colchón', 'Sacar del colchón'], req: true }, { k: 'categoria', t: 'Categoría', c: 'chips', opc: [] }, nota] },
  peso: { t: 'Peso', unico: true, campos: [valor('Peso', 'kg')] },
  movil: { t: 'Horas de móvil', unico: true, campos: [valor('Horas de pantalla', 'h', 3, 4, 5, 6)] },
  sueno: { t: 'Sueño', unico: true, campos: [valor('Horas dormidas', 'h', 6, 6.5, 7, 7.5, 8)] },
  diario: { t: 'Diario', unico: true, campos: [{ k: 'hice', t: 'Qué hice', c: 'largo' }, { k: 'aprendi', t: 'Qué aprendí', c: 'largo' }, { k: 'manana', t: 'Qué haré mañana', c: 'largo' }] },
}
const CATS: Record<string, string[]> = { Ingreso: ['Negocio', 'Trabajo', 'Otro'], Gasto: ['Comida', 'Casa', 'Transporte', 'Ocio', 'Negocio', 'Otro'] }
const nombreIcono = (t: string) => t

/** Cada persona practica su idioma: el botón lleva el nombre que puso en el test. */
export const nombreTipo = (k: string, idioma?: string) => k === 'ingles' && idioma ? idioma.charAt(0).toUpperCase() + idioma.slice(1) : TIPOS[k as keyof typeof TIPOS].t

export function resumen(r: Registro, metricas: Metrica[], idioma?: string) {
  const x = r.datos
  if (r.tipo === 'metrica') { const m = metricas.find(m => m.id === r.metricaId); return { t: m?.nombre ?? 'Métrica', s: `${m ? verValor(m, x.valor, 2) : num(x.valor, 2)} ${m?.unidad ?? ''}` } }
  const t = nombreTipo(r.tipo, idioma)
  const s = r.tipo === 'conversacion' ? [x.quien, x.resultado, x.nota] : r.tipo === 'dinero' ? [`${num(x.importe, 2)} €`, x.clase, x.categoria, x.nota]
    : r.tipo === 'diario' ? [x.hice || x.aprendi || x.manana] : r.tipo === 'peso' ? [`${num(x.valor)} kg`] : r.tipo === 'movil' || r.tipo === 'sueno' ? [`${num(x.valor)} h`]
    : [`${num(x.min)} min`, x.km && `${num(x.km, 2)} km`, x.que, x.nota]
  return { t, s: s.filter(Boolean).join(' · ') }
}

export function Registrar() {
  const d = useDatos(), [dia, setDia] = useState(d.dia), [f, setF] = useState<{ tipo: TipoRegistro; r?: Registro; m?: Metrica } | null>(null), [nueva, setNueva] = useState(false), [todos, setTodos] = useState(false)
  const delDia = d.registros.filter(r => r.fecha === dia).sort((a, b) => b.creado - a.creado)
  const manuales = d.metricas.filter(m => m.fuente === 'manual' && m.estado !== 'archivada' && m.estado !== 'pausada')
  // Tras el test solo salen los botones de sus áreas y de sus acciones. Sin test, todos.
  const suyos: string[] | undefined = d.aj.registrar && [...d.aj.registrar, ...d.acciones.filter(a => a.estado !== 'archivada').map(a => a.registro)]
  const tipos = Object.entries(TIPOS).filter(([k]) => todos || !suyos || suyos.includes(k))
  const abrir = (tipo: TipoRegistro, m?: Metrica) => {
    const unico = tipo === 'metrica' || TIPOS[tipo as keyof typeof TIPOS]?.unico
    setF({ tipo, m, r: unico ? delDia.find(r => r.tipo === tipo && r.metricaId === m?.id) : undefined })
  }
  return <>
    <Cabecera titulo="Registrar" />
    <div className="elegir-dia"><BIcono n="atras" nombre="Día anterior" onClick={() => setDia(sumar(dia, -1))} />
      <label><span>{dia === d.dia ? 'Hoy' : mayus(fLarga(dia))}</span><input type="date" max={d.dia} value={dia} aria-label="Elegir día" onChange={e => e.target.value && e.target.value <= d.dia && setDia(e.target.value)} /></label>
      <BIcono n="sig" nombre="Día siguiente" disabled={dia >= d.dia} onClick={() => setDia(sumar(dia, 1))} /></div>
    <section className="tarjeta"><div className="mosaico">
      {tipos.map(([k]) => <button key={k} onClick={() => abrir(k as TipoRegistro)}><Icono n={nombreIcono(k)} t={26} /><span>{nombreTipo(k, d.aj.idioma)}</span></button>)}
      {manuales.map(m => <button key={m.id} onClick={() => abrir('metrica', m)}><Icono n="metrica" t={26} /><span>{m.nombre}</span></button>)}
      <button className="nuevo" onClick={() => setNueva(true)}><Icono n="mas" t={26} /><span>Nueva métrica</span></button>
    </div>{suyos && (todos || tipos.length < Object.keys(TIPOS).length) && <Boton v="texto" onClick={() => setTodos(!todos)}>{todos ? 'Ver solo los míos' : 'Ver todos los botones'}</Boton>}</section>
    <section className="tarjeta"><h2>Registrado este día</h2>
      {!delDia.length ? <p className="suave">Nada todavía. Lo que registres marca solo los hábitos que tengas vinculados.</p> :
        <ul className="lista">{delDia.map(r => { const s = resumen(r, d.metricas, d.aj.idioma); return <li key={r.id}><button className="fila" onClick={() => setF({ tipo: r.tipo, r, m: d.metricas.find(m => m.id === r.metricaId) })}>
          <Icono n={nombreIcono(r.tipo)} t={22} /><span>{s.t}<small className="recorta">{s.s}</small></span><Icono n="editar" t={18} /></button></li> })}</ul>}</section>
    {f && <Formulario {...f} dia={dia} cerrar={() => setF(null)} />}
    {nueva && <Editor tabla="metricas" x={{ fuente: 'manual' }} cerrar={() => setNueva(false)} />}
  </>
}

export function Formulario({ tipo, r, m, dia, cerrar }: { tipo: TipoRegistro; r?: Registro; m?: Metrica; dia: string; cerrar: () => void }) {
  const { dia: hoy, aj } = useDatos()
  const def = tipo === 'metrica' ? { t: m?.nombre ?? 'Métrica', campos: [valor(m?.escala ? 'Nivel' : 'Valor', m?.unidad ?? '')] } : { ...TIPOS[tipo as keyof typeof TIPOS], t: nombreTipo(tipo, aj.idioma) }
  const [v, set] = useState<Record<string, any>>(r?.datos ?? (tipo === 'dinero' ? { clase: 'Gasto' } : {})), [fecha, setFecha] = useState(r?.fecha ?? dia)
  const pon = (k: string, x: any) => set(a => ({ ...a, [k]: x, ...(k === 'clase' ? { categoria: undefined } : {}) }))
  const vacio = (c: Cp) => c.c === 'min' || c.c === 'num' ? !(v[c.k] > 0) : !String(v[c.k] ?? '').trim()
  const falta = def.campos.find(c => c.req && vacio(c)), nada = tipo === 'diario' && def.campos.every(vacio)
  return <Hoja titulo={def.t} cerrar={cerrar} pie={<Boton v="fuerte" disabled={!!falta || nada} onClick={async () => {
    await guardarRegistro({ id: r?.id, creado: r?.creado, tipo, fecha, metricaId: m?.id, datos: v }); aviso('Registrado'); navigator.vibrate?.(12); cerrar() }}>{falta ? `Falta: ${falta.t.toLowerCase()}` : 'Guardar'}</Boton>}>
    {def.campos.map(c => {
      const opc = c.k === 'categoria' ? CATS[v.clase] ?? [] : c.opc
      if (c.k === 'categoria' && !opc?.length) return null
      if (c.c === 'si') return <label key={c.k} className="interruptor"><span>{c.t}</span><input type="checkbox" checked={!!v[c.k]} onChange={e => pon(c.k, e.target.checked)} /></label>
      if (c.c === 'escala') return <div className="campo" key={c.k}><span>{c.t}</span><Segmentos nombre={c.t} valor={String(v[c.k] ?? '')} opciones={['1', '2', '3', '4', '5']} poner={x => pon(c.k, Number(x))} /></div>
      if (c.c === 'chips') return <div className="campo" key={c.k}><span>{c.t}</span><Chips opc={opc!} valor={v[c.k]} poner={x => pon(c.k, x === v[c.k] && !c.req ? undefined : x)} /></div>
      if (m?.escala) return <div className="campo" key={c.k}><span>{c.t}</span><Chips opc={NIVELES} valor={NIVELES[v[c.k] - 1]} poner={x => pon(c.k, NIVELES.indexOf(String(x)) + 1)} /></div>
      if (c.c === 'min' || c.c === 'num') return <div className="campo" key={c.k}><label><span>{c.t}{c.u ? ` (${c.u})` : ''}</span><Numero className="grande" valor={v[c.k]} poner={x => pon(c.k, x)} /></label>{!!opc?.length && <Chips opc={opc} valor={v[c.k]} poner={x => pon(c.k, x)} />}</div>
      return <Campo key={c.k} t={c.t}>{c.c === 'largo' ? <textarea rows={3} value={v[c.k] ?? ''} onChange={e => pon(c.k, e.target.value)} /> : <input value={v[c.k] ?? ''} onChange={e => pon(c.k, e.target.value)} />}</Campo>
    })}
    <Campo t="Día"><input type="date" max={hoy} value={fecha} onChange={e => e.target.value && setFecha(e.target.value > hoy ? hoy : e.target.value)} /></Campo>
    {r && <Boton v="peligro" onClick={async () => { await borrarRegistro(r); aviso('Borrado', () => guardarRegistro(r)); cerrar() }}>Borrar registro</Boton>}
  </Hoja>
}
export const Chips = ({ opc, valor, poner }: { opc: (string | number)[]; valor: any; poner: (x: any) => void }) =>
  <div className="chips">{opc.map(o => <button type="button" key={o} aria-pressed={valor === o} onClick={() => poner(o)}>{typeof o === 'number' ? num(o) : o}</button>)}</div>
