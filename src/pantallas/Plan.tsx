import { useState } from 'react'
import { ir, useDatos, type Datos } from '../datos'
import { poner, uid, type Accion, type Area, type Dato } from '../db'
import { dif, fCorta, fLarga, fMedia, lunes, mayus, relativa, sumar } from '../fechas'
import { avance, cuenta, cumplimiento, empieza, estadoVisible, media, num, verValor } from '../logica'
import { alternarUnaVez, anotar, guardar, reordenar } from '../mutaciones'
import { aviso, Barra, BIcono, Boton, Cabecera, Campo, cx, Hoja, Segmentos, Vacio } from '../ui/base'
import { Editor, ListaEditable, type Edicion } from '../ui/Editor'
import { Icono } from '../ui/Icono'

const VISTAS = [['', 'Cuadrícula'], ['camino', 'Camino'], ['listas', 'Listas'], ['base', 'Base']] as [string, string][]
export const NOMBRE_ESTADO = { pendiente: 'Más adelante', activa: 'Activa', pausada: 'Pausada', conseguida: 'Conseguida', archivada: 'Archivada' }
const nivel = (v: number | null) => v == null ? 0 : v >= 1 ? 4 : v >= .66 ? 3 : v >= .33 ? 2 : 1

export function Plan({ ruta }: { ruta: string[] }) {
  if (ruta[0] === 'area') return <PlanArea id={ruta[1]} />
  if (ruta[0] === 'accion') return <Ficha id={ruta[1]} />
  if (ruta[0] === 'lista') return <UnaLista id={ruta[1]} />
  if (ruta[0] === 'historial') return <Historial />
  const v = ruta[0] ?? ''
  return <><Cabecera titulo="Plan"><Boton v="texto" onClick={() => ir('plan/historial')}>Cambios</Boton></Cabecera>
    <div className="pestanas"><Segmentos nombre="Vista del plan" valor={v} opciones={VISTAS} poner={x => ir('plan/' + x)} /></div>
    {v === 'camino' ? <Camino /> : v === 'listas' ? <Listas /> : v === 'base' ? <Base /> : <Cuadricula />}</>
}
const vivas = (d: Datos, area: string) => d.acciones.filter(a => a.areaId === area && a.estado !== 'archivada')
// Posición de cada área (0-7) alrededor del centro de un bloque de 3×3
const HUECOS = [0, 1, 2, 3, 5, 6, 7, 8]

function Cuadricula() {
  const d = useDatos(), [ed, setEd] = useState<Edicion | null>(null), [meta, setMeta] = useState(false)
  const todas = d.areas.filter(a => a.estado !== 'archivada'), areas = todas.slice(0, 8), av = (a: Accion) => a.estado === 'pausada' ? null : avance(a, d.ctx, d.dia)
  const deArea = (a: Area) => media(vivas(d, a.id).map(av))
  const hechas = d.acciones.filter(a => a.estado === 'conseguida').length, activas = d.acciones.filter(a => estadoVisible(a, d.fases, d.dia) === 'activa').length
  return <>
    <section className="tarjeta meta-central"><div className="titulo-fila"><h2>Meta central</h2><BIcono n="editar" nombre="Editar la meta central" onClick={() => setMeta(true)} /></div>
      <p className="grande">{d.aj.meta?.texto ?? 'Escribe tu meta del año'}</p>{d.aj.meta?.por_que && <p className="suave">{d.aj.meta.por_que}</p>}</section>
    <section className="tarjeta">
      <div className="mapa">{Array.from({ length: 9 }, (_, b) => {
        const centro = b === 4, area = centro ? undefined : areas[HUECOS.indexOf(b)], acc = area ? vivas(d, area.id).slice(0, 8) : []
        const nombre = centro ? 'Meta central' : area?.nombre
        return <button key={b} className={cx('bloque', !centro && !area && 'libre')} aria-label={centro ? 'Editar la meta central' : area ? `Abrir ${area.nombre}` : 'Añadir un área'} onClick={() => centro ? setMeta(true) : area ? ir('plan/area/' + area.id) : setEd({ tabla: 'areas', x: {} })}>
          {Array.from({ length: 9 }, (_, i) => {
            if (i === 4) return <i key={i} className={cx('nucleo', centro && 'meta')} />
            const k = HUECOS.indexOf(i), x = centro ? areas[k] : acc[k]
            return <i key={i} className={x ? 'n' + nivel(centro ? deArea(x as Area) : av(x as Accion)) : 'nada'} />
          })}<span lang="es">{nombre ?? 'Añadir'}</span></button> })}</div>
      <div className="leyenda"><span>Sin datos</span>{[0, 1, 2, 3, 4].map(n => <i key={n} className={'n' + n} />)}<span>Conseguido</span></div>
      <p className="suave">{d.acciones.filter(a => a.estado !== 'archivada').length} acciones: {activas} activas ahora y {hechas} conseguidas. Toca un área para leerla.</p>
    </section>
    <ListaEditable titulo="Áreas" tabla="areas" xs={todas} nueva={{}} alTocar={a => ir('plan/area/' + a.id)} pinta={a => <span>{a.nombre}<small>{a.objetivo}</small></span>} />
    {ed && <Editor {...ed} cerrar={() => setEd(null)} />}{meta && <EditarMeta cerrar={() => setMeta(false)} />}
  </>
}

function EditarMeta({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), [v, set] = useState({ texto: '', fecha: '', por_que: '', ...d.aj.meta }), [motivo, setMotivo] = useState('')
  return <Hoja titulo="Meta central" cerrar={cerrar} pie={<Boton v="fuerte" disabled={!v.texto.trim()} onClick={async () => {
    if (d.aj.meta?.texto !== v.texto || d.aj.meta?.fecha !== v.fecha) await anotar('meta', 'meta', 'Meta central', d.aj.meta ? `${d.aj.meta.texto} (${d.aj.meta.fecha || 'sin fecha'}) → ${v.texto} (${v.fecha || 'sin fecha'})` : 'Añadida', motivo)
    await poner('meta', v); aviso('Guardado'); cerrar() }}>Guardar</Boton>}>
    <Campo t="Qué quiero conseguir"><textarea rows={4} value={v.texto} onChange={e => set({ ...v, texto: e.target.value })} /></Campo>
    <Campo t="Fecha"><input type="date" value={v.fecha} onChange={e => set({ ...v, fecha: e.target.value })} /></Campo>
    <Campo t="Por qué me importa"><textarea rows={3} value={v.por_que} onChange={e => set({ ...v, por_que: e.target.value })} /></Campo>
    <Campo t="Por qué la cambio (opcional)"><textarea rows={2} value={motivo} onChange={e => setMotivo(e.target.value)} /></Campo>
  </Hoja>
}

function PlanArea({ id }: { id: string }) {
  const d = useDatos(), [ed, setEd] = useState<Edicion | null>(null), a = d.areas.find(x => x.id === id)
  if (!a) return <><Cabecera titulo="Área" atras="plan" /><Vacio titulo="Esta área ya no existe" /></>
  const acc = vivas(d, id), ocho = acc.slice(0, 8)
  return <><Cabecera titulo={a.nombre} atras="plan"><BIcono n="editar" nombre="Editar área" onClick={() => setEd({ tabla: 'areas', x: a })} /></Cabecera>
    <div className="tres">{Array.from({ length: 9 }, (_, i) => {
      if (i === 4) return <button key={i} className="celda centro" onClick={() => setEd({ tabla: 'areas', x: a })}>{a.objetivo || a.nombre}</button>
      const x = ocho[HUECOS.indexOf(i)]
      if (!x) return <button key={i} className="celda libre" aria-label="Añadir acción" onClick={() => setEd({ tabla: 'acciones', x: { areaId: id, tipo: 'habito', periodo: 'semana', veces: 3 } })}><Icono n="mas" /></button>
      const e = estadoVisible(x, d.fases, d.dia), n = nivel(e === 'pausada' ? null : avance(x, d.ctx, d.dia))
      return <button key={i} className={cx('celda', 'e-' + e, 'n' + n)} onClick={() => ir('plan/accion/' + x.id)}><span>{x.texto}</span>{e === 'conseguida' ? <Icono n="ok" t={16} /> : e === 'pausada' && <small>Pausada</small>}</button> })}</div>
    <ListaEditable titulo="Todas las acciones" tabla="acciones" xs={acc} nueva={{ areaId: id, tipo: 'habito', periodo: 'semana', veces: 3 }} alTocar={x => ir('plan/accion/' + x.id)}
      pinta={x => <span>{x.texto}<small>{[NOMBRE_ESTADO[estadoVisible(x, d.fases, d.dia)], cuando(x)].filter(Boolean).join(' · ')}</small></span>} />
    <div className="margen"><Boton onClick={() => ir('informe/area/' + id)}>Ver cómo va esta área</Boton></div>
    {ed && <Editor {...ed} cerrar={() => setEd(null)} alBorrar={() => ir('plan')} />}</>
}
const cuando = (a: Accion) => a.tipo === 'tarea' ? a.fecha && 'Para el ' + fCorta(a.fecha) : a.frecuencia

function Ficha({ id }: { id: string }) {
  const d = useDatos(), [ed, setEd] = useState(false), a = d.acciones.find(x => x.id === id)
  if (!a) return <><Cabecera titulo="Acción" atras="plan" /><Vacio titulo="Esta acción ya no existe" /></>
  const area = d.areas.find(x => x.id === a.areaId), e = estadoVisible(a, d.fases, d.dia), ini = empieza(a, d.fases), desde = d.fases.find(f => f.id === a.desde)
  const marcas = [...(d.ix.get(id)?.values() ?? [])].sort((x, y) => y.fecha.localeCompare(x.fecha)), cambios = d.cambios.filter(c => c.refId === id)
  const c28 = a.tipo === 'habito' ? cumplimiento(a, d.ix, d.fases, sumar(d.dia, -27) < d.inicio ? d.inicio : sumar(d.dia, -27), d.dia) : null
  const metricas = d.metricas.filter(m => m.areaId === a.areaId && m.estado !== 'archivada'), hito = d.hitos.find(h => h.areaId === a.areaId && h.estado === 'pendiente' && h.fecha >= d.dia)
  const estado = async (n: Accion['estado']) => { await guardar('acciones', { id, estado: n }); aviso('Guardado', () => guardar('acciones', { id, estado: a.estado })) }
  return <><Cabecera titulo="Acción" atras={'plan/area/' + a.areaId}><BIcono n="editar" nombre="Editar acción" onClick={() => setEd(true)} /></Cabecera>
    <section className="tarjeta ficha"><p className="grande">{a.texto}</p>
      <p className="suave">{area?.nombre} · {{ habito: 'Hábito', tarea: 'Tarea', regla: 'Regla' }[a.tipo]} · {NOMBRE_ESTADO[e]}{e === 'pendiente' && ini ? ` (${fCorta(ini)})` : ''}</p>
      <dl>{cuando(a) && <><dt>Cuándo</dt><dd>{cuando(a)}</dd></>}{a.minimo && !a.privado && <><dt>Versión mínima</dt><dd>{a.minimo}</dd></>}
        {desde && <><dt>Fase</dt><dd>{desde.nombre}</dd></>}{a.hasta && <><dt>Hasta</dt><dd>{fMedia(a.hasta)}</dd></>}
        {a.periodo && a.periodo !== 'dia' && <><dt>Ahora</dt><dd>{cuenta(a, d.ix, d.dia)} de {a.veces} {a.periodo === 'mes' ? 'este mes' : 'esta semana'}</dd></>}
        {c28 && <><dt>28 días</dt><dd>{c28.hechos} {c28.hechos === 1 ? 'vez' : 'veces'}, {Math.round(c28.v * 100)} % de lo previsto<Barra v={c28.v} t="Cumplimiento" /></dd></>}
        {a.notas && <><dt>Notas</dt><dd className="pre">{a.notas}</dd></>}</dl>
      <div className="fila-botones">
        {a.tipo === 'tarea' && <Boton v={e === 'conseguida' ? 'suave' : 'fuerte'} onClick={() => alternarUnaVez(id, 'accion', e !== 'conseguida')}>{e === 'conseguida' ? 'Aún no está conseguida' : 'Conseguida'}</Boton>}
        {(a.estado === 'pausada' || a.estado === 'archivada') ? <Boton onClick={() => estado('pendiente')}>Reanudar</Boton> : <>{e === 'pendiente' && <Boton onClick={() => estado('activa')}>Activar ya</Boton>}{e !== 'conseguida' && <Boton onClick={() => estado('pausada')}>Pausar</Boton>}</>}
        {a.estado !== 'archivada' && <Boton onClick={() => estado('archivada')}>Archivar</Boton>}</div></section>
    {!a.privado && <section className="tarjeta"><h2>Qué empuja</h2><ol className="cadena">
      {hito && <li><b>{hito.texto}</b><small>Próximo hito, {fCorta(hito.fecha)}</small></li>}
      {metricas.map(m => <li key={m.id}><b>{m.nombre}{m.meta != null ? `: ${verValor(m, m.meta)} ${m.unidad}` : ''}</b><small>Métrica del área</small></li>)}
      <li><b>{d.aj.meta?.texto}</b><small>Meta central</small></li></ol></section>}
    <section className="tarjeta"><h2>Historial</h2>{!marcas.length && !cambios.length && <p className="suave">Aquí verás cada vez que la hagas y cada cambio.</p>}
      <ul className="lista">{marcas.slice(0, 30).map(m => <li key={m.id} className="simple"><span>{mayus(fLarga(m.fecha))}</span><small>{{ hecho: 'Hecho', minimo: 'Mínima', no: 'Hoy no' }[m.valor]}{m.auto ? ', por un registro' : ''}</small></li>)}
        {cambios.map(c => <li key={c.id} className="simple bloque-texto"><span>{c.detalle}</span><small>{fMedia(c.fecha)}{c.motivo ? `. Motivo: ${c.motivo}` : ''}</small></li>)}</ul></section>
    {ed && <Editor tabla="acciones" x={a} cerrar={() => setEd(false)} alBorrar={() => ir('plan/area/' + a.areaId)} />}</>
}

function Camino() {
  const d = useDatos(), [ed, setEd] = useState<Edicion | null>(null), [abierta, setAbierta] = useState<string | undefined>(d.fase?.id)
  const semana = lunes(d.dia), [sem, setSem] = useState(semana)
  const area = (id?: string) => d.areas.find(a => a.id === id)?.nombre, fases = d.fases.filter(f => f.estado !== 'archivada')
  const hitos = d.hitos.filter(h => h.estado !== 'archivada'), resto = hitos.filter(h => !fases.some(f => h.fecha >= f.inicio && h.fecha <= f.fin))
  const tareas = d.tareas.filter(t => t.semana === sem && t.estado !== 'archivada'), nombreSem = sem === semana ? 'Esta semana' : `Semana del ${fCorta(sem)}`
  const pintaHito = (h: typeof hitos[0]) => { const antes = hitos.filter(x => x.areaId === h.areaId && x.fecha < h.fecha).at(-1)
    const empujan = d.acciones.filter(a => a.areaId === h.areaId && a.areaId && !a.privado && a.estado !== 'archivada' && (a.tipo === 'tarea' ? a.fecha && a.fecha <= h.fecha && a.fecha > (antes?.fecha ?? '') : (empieza(a, d.fases) ?? '') <= h.fecha && (!a.hasta || a.hasta > (antes?.fecha ?? ''))))
    return <li key={h.id} className={cx('hito', h.estado === 'conseguida' && 'hecho')}>
      <button className="marca-boton" aria-pressed={h.estado === 'conseguida'} aria-label={`Conseguido: ${h.texto}`} onClick={() => alternarUnaVez(h.id, 'hito', h.estado !== 'conseguida')}><i>{h.estado === 'conseguida' && <Icono n="ok" t={18} />}</i></button>
      <div><button className="texto-boton" onClick={() => setEd({ tabla: 'hitos', x: h })}>{h.texto}<small>{fCorta(h.fecha)}{h.estado === 'pendiente' ? `, ${relativa(h.fecha)}` : ''}{area(h.areaId) ? ` · ${area(h.areaId)}` : ''}</small></button>
        {empujan.length > 0 && <details><summary>{empujan.length === 1 ? 'Lo empuja 1 acción' : `Lo empujan ${empujan.length} acciones`}</summary>{empujan.map(a => <a key={a.id} href={'#/plan/accion/' + a.id}>{a.texto}</a>)}</details>}</div></li> }
  return <>
    <ListaEditable titulo="A largo plazo" tabla="horizontes" xs={d.horizontes} nueva={{}} pinta={h => <span className={cx(h.estado === 'conseguida' && 'tachado')}><small className="plazo">{h.plazo}</small>{h.texto}</span>} />
    <section className="tarjeta"><div className="titulo-fila"><h2>Fases del año</h2><BIcono n="mas" nombre="Añadir fase" onClick={() => setEd({ tabla: 'fases', x: {} })} /></div>
      <ol className="linea-tiempo">{fases.map(f => { const act = f.id === d.fase?.id, ab = abierta === f.id, hs = hitos.filter(h => h.fecha >= f.inicio && h.fecha <= f.fin), t = dif(f.fin, f.inicio) || 1
        return <li key={f.id} className={cx(act && 'actual', d.dia > f.fin && 'pasada')}>
          <button className="fila" aria-expanded={ab} onClick={() => setAbierta(ab ? undefined : f.id)}><span>{f.nombre}<small>{fCorta(f.inicio)} a {fCorta(f.fin)} · {hs.length} {hs.length === 1 ? 'hito' : 'hitos'}</small></span><Icono n={ab ? 'subir' : 'bajar'} t={18} /></button>
          {act && d.dia >= f.inicio && <Barra v={Math.min(1, dif(d.dia, f.inicio) / t)} t="Tiempo transcurrido de la fase" />}
          {ab && <><p>{f.foco}</p><ul className="hitos">{hs.map(pintaHito)}</ul><div className="fila-botones"><Boton onClick={() => setEd({ tabla: 'fases', x: f })}>Editar fase</Boton><Boton icono="mas" onClick={() => setEd({ tabla: 'hitos', x: { fecha: d.dia > f.inicio && d.dia < f.fin ? d.dia : f.inicio } })}>Hito</Boton></div></>}
        </li> })}</ol>
      {resto.length > 0 && <><h2>Hitos fuera de fase</h2><ul className="hitos">{resto.map(pintaHito)}</ul></>}</section>
    <section className="tarjeta"><div className="titulo-fila"><h2>{nombreSem}</h2><BIcono n="atras" nombre="Semana anterior" onClick={() => setSem(sumar(sem, -7))} /><BIcono n="sig" nombre="Semana siguiente" onClick={() => setSem(sumar(sem, 7))} /><BIcono n="mas" nombre="Añadir tarea a la semana" onClick={() => setEd({ tabla: 'tareas', x: { semana: sem } })} /></div>
      {!tareas.length && <p className="suave">Sin tareas para esta semana.</p>}
      <ul className="hitos">{tareas.map(t => <li key={t.id} className={cx('hito', t.estado === 'conseguida' && 'hecho')}><button className="marca-boton" aria-pressed={t.estado === 'conseguida'} aria-label={`Hecho: ${t.texto}`} onClick={() => alternarUnaVez(t.id, 'tarea', t.estado !== 'conseguida')}><i>{t.estado === 'conseguida' && <Icono n="ok" t={18} />}</i></button>
        <button className="texto-boton" onClick={() => setEd({ tabla: 'tareas', x: t })}>{t.texto}{t.estado === 'pausada' && <small>Pausada</small>}</button>
        {sem < semana && t.estado !== 'conseguida' && <Boton v="texto" onClick={() => { guardar('tareas', { id: t.id, semana }); aviso('Pasada a esta semana', () => guardar('tareas', { id: t.id, semana: sem })) }}>A esta semana</Boton>}</li>)}</ul></section>
    {ed && <Editor {...ed} cerrar={() => setEd(null)} />}</>
}

function Listas() {
  const d = useDatos()
  return <ListaEditable titulo="Mis listas" tabla="listas" xs={d.listas} nueva={{}} vacio="Crea una lista para lo que quieras: la compra, ideas de webs, libros. Pulsa + para empezar." alTocar={l => ir('plan/lista/' + l.id)}
    pinta={l => { const xs = d.items.filter(i => i.listaId === l.id && i.estado !== 'archivada'); return <span>{l.nombre}<small>{xs.filter(i => i.estado === 'conseguida').length} de {xs.length} hechos</small></span> }} />
}
function UnaLista({ id }: { id: string }) {
  const d = useDatos(), l = d.listas.find(x => x.id === id), [t, setT] = useState(''), [ed, setEd] = useState<Edicion | null>(null), [ordenar, setOrdenar] = useState(false)
  if (!l) return <><Cabecera titulo="Lista" atras="plan/listas" /><Vacio titulo="Esta lista ya no existe" /></>
  const xs = d.items.filter(i => i.listaId === id && i.estado !== 'archivada')
  const paso = async (i: number, p: number) => { const o = xs.map(x => x.id); [o[i], o[i + p]] = [o[i + p], o[i]]; reordenar('items', o) }
  return <><Cabecera titulo={l.nombre} atras="plan/listas">{xs.length > 1 && <BIcono n="orden" nombre={ordenar ? 'Terminar de ordenar' : 'Ordenar'} aria-pressed={ordenar} onClick={() => setOrdenar(!ordenar)} />}<BIcono n="editar" nombre="Editar lista" onClick={() => setEd({ tabla: 'listas', x: l })} /></Cabecera>
    <section className="tarjeta"><ul className="hitos">{xs.map((x, i) => <li key={x.id} className={cx('hito', x.estado === 'conseguida' && 'hecho')}>
      <button className="marca-boton" aria-pressed={x.estado === 'conseguida'} aria-label={`Hecho: ${x.texto}`} onClick={() => alternarUnaVez(x.id, 'item', x.estado !== 'conseguida')}><i>{x.estado === 'conseguida' && <Icono n="ok" t={18} />}</i></button>
      <button className="texto-boton" onClick={() => setEd({ tabla: 'items', x })}>{x.texto}</button>
      {ordenar && <><BIcono n="subir" nombre="Subir" disabled={!i} onClick={() => paso(i, -1)} /><BIcono n="bajar" nombre="Bajar" disabled={i === xs.length - 1} onClick={() => paso(i, 1)} /></>}</li>)}</ul>
      <form className="anadir" onSubmit={e => { e.preventDefault(); if (t.trim()) { guardar('items', { id: uid(), listaId: id, texto: t.trim() }); setT('') } }}><input value={t} onChange={e => setT(e.target.value)} placeholder="Añadir elemento" aria-label="Nuevo elemento" enterKeyHint="done" /><BIcono n="mas" nombre="Añadir elemento" type="submit" /></form></section>
    {ed && <Editor {...ed} cerrar={() => setEd(null)} alBorrar={() => ed.tabla === 'listas' && ir('plan/listas')} />}</>
}

const euros = (x: Dato) => x.importe == null ? 'Falta' : `${num(x.importe, 2)}${x.importeMax ? ` a ${num(x.importeMax, 2)}` : ''} €`
function Base() {
  const d = useDatos(), g = (k: Dato['grupo']) => d.datos.filter(x => x.grupo === k), [sal, setSal] = useState(false)
  const suma = (k: Dato['grupo'], f: (x: Dato) => number) => g(k).filter(x => x.estado !== 'archivada').reduce((s, x) => s + f(x), 0)
  const gastos = suma('gasto', x => x.importe ?? 0), faltan = g('gasto').some(x => x.importe == null && x.estado !== 'archivada'), min = suma('ingreso', x => x.importe ?? 0) - gastos, max = suma('ingreso', x => x.importeMax ?? x.importe ?? 0) - gastos
  const fila = (x: Dato, v: string) => <span className="doble"><span>{x.nombre}</span><b>{v}</b></span>
  return <>
    <ListaEditable titulo="Horario tipo" tabla="datos" xs={g('horario')} nueva={{ grupo: 'horario' } as any} pinta={x => <span className="hora"><b>{x.valor}</b><span>{x.nombre}</span></span>} />
    <ListaEditable titulo="Horas por semana" tabla="datos" xs={g('horas')} nueva={{ grupo: 'horas' } as any} pinta={x => fila(x, x.importe == null ? 'Falta' : `${num(x.importe, 2)} h`)} />
    <ListaEditable titulo="Ingresos al mes" tabla="datos" xs={g('ingreso')} nueva={{ grupo: 'ingreso' } as any} pinta={x => fila(x, euros(x))} />
    <ListaEditable titulo="Gastos al mes" tabla="datos" xs={g('gasto')} nueva={{ grupo: 'gasto' } as any} pinta={x => fila(x, euros(x))} />
    {g('ingreso').length > 0 && <section className="tarjeta"><h2>Queda al mes</h2><p className="grande">{num(min)}{max !== min ? ` a ${num(max)}` : ''} €</p>{faltan && <p className="suave">Es más de lo real: hay gastos sin rellenar.</p>}</section>}
    <ListaEditable titulo="Ahorro al mes" tabla="datos" xs={g('ahorro')} nueva={{ grupo: 'ahorro' } as any} pinta={x => fila(x, euros(x))} />
    <section className="tarjeta"><div className="titulo-fila"><h2>{d.aj.salida?.titulo ?? 'Mi gran condición'}</h2><BIcono n="editar" nombre="Editar condición" onClick={() => setSal(true)} /></div><p>{d.aj.salida?.texto ?? 'Escribe la condición que se tiene que cumplir.'}</p>{d.aj.salida?.nota && <p className="suave">{d.aj.salida.nota}</p>}</section>
    <ListaEditable titulo="Métricas" tabla="metricas" xs={d.metricas} nueva={{ fuente: 'manual' }} pinta={m => fila({ nombre: m.nombre } as Dato, m.meta == null ? 'Sin meta' : `${verValor(m, m.meta)} ${m.unidad}`)} />
    <ListaEditable titulo="En pausa" tabla="datos" xs={g('pausa')} nueva={{ grupo: 'pausa' } as any} pinta={x => <span>{x.nombre}</span>} />
    <ListaEditable titulo="Otros datos" tabla="datos" xs={g('dato')} nueva={{ grupo: 'dato' } as any} pinta={x => fila(x, x.valor || 'Falta')} />
    {sal && <EditarSalida cerrar={() => setSal(false)} />}</>
}
function EditarSalida({ cerrar }: { cerrar: () => void }) {
  const d = useDatos(), [v, set] = useState({ titulo: 'Mi gran condición', texto: '', nota: '', ...d.aj.salida })
  return <Hoja titulo={v.titulo} cerrar={cerrar} pie={<Boton v="fuerte" onClick={async () => { await anotar('meta', 'salida', v.titulo, `${d.aj.salida?.texto ?? 'vacío'} → ${v.texto}`); await poner('salida', v); cerrar() }}>Guardar</Boton>}>
    <Campo t="Título"><input value={v.titulo} onChange={e => set({ ...v, titulo: e.target.value })} /></Campo><Campo t="Condición"><textarea rows={3} value={v.texto} onChange={e => set({ ...v, texto: e.target.value })} /></Campo><Campo t="Nota"><textarea rows={3} value={v.nota} onChange={e => set({ ...v, nota: e.target.value })} /></Campo></Hoja>
}
function Historial() {
  const d = useDatos()
  return <><Cabecera titulo="Cambios del plan" atras="plan" />{!d.cambios.length ? <Vacio titulo="El plan sigue como empezó"><p>Cuando cambies una meta, una fecha o una acción, aquí verás qué era antes y por qué lo cambiaste.</p></Vacio> :
    <section className="tarjeta"><ul className="lista">{d.cambios.map(c => <li key={c.id} className="simple bloque-texto"><b>{c.titulo}</b><span>{c.detalle}</span><small>{fMedia(c.fecha)}{c.motivo ? `. Motivo: ${c.motivo}` : ''}</small></li>)}</ul></section>}</>
}
