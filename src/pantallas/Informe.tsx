import { useMemo, useState } from 'react'
import { ir, useDatos, type Datos } from '../datos'
import { db, poner, uid, type Accion, type Area, type Metrica, type Revision } from '../db'
import { deIso, dif, fCorta, fMes, finDeMes, lunes, mayus, mes, rango, relativa, sumar, sumarMeses } from '../fechas'
import { conUnidad, cumplimiento, dineroDe, enJuego, enRango, estadoArea, estadoVisible, horasDe, num, progresoMetrica, serieArea, serieMetrica, valorMetrica, verValor, type Marcha } from '../logica'
import { guardar, marcar } from '../mutaciones'
import { ACCIONES } from '../acciones'
import { aAccion, areaBase, nivelDe, PRE } from '../test'
import { aviso, Barra, BIcono, Boton, Cabecera, Campo, Cifra, cx, Segmentos, Vacio } from '../ui/base'
import { Icono } from '../ui/Icono'
import { Barras, Linea } from '../ui/graficas'

export function Informe({ ruta }: { ruta: string[] }) {
  if (ruta[0] === 'area') return <InformeArea id={ruta[1]} />
  if (ruta[0] === 'semanal') return <RevisionSemanal />
  if (ruta[0] === 'mensual') return <AjusteMensual />
  return <General />
}
const ETIQ: Record<Marcha, string> = { 'en marcha': 'En marcha', justo: 'Justo', parado: 'Parado', 'sin datos': 'Sin datos', 'sin empezar': 'Aún no empieza' }
export const Sello = ({ m }: { m: Marcha }) => <span className={'sello ' + m.replace(' ', '-')}><Icono n={{ 'en marcha': 'subir', justo: 'menos', parado: 'cerrar', 'sin datos': 'menos', 'sin empezar': 'hoy' }[m]} t={14} />{ETIQ[m]}</span>
const frase = (n: number, uno: string, varios: string) => `${num(n)} ${n === 1 ? uno : varios}`

/** Frases calculadas solo con lo registrado. Lo que no tiene datos no aparece como avance. */
function frases(d: Datos, a: string, b: string, semanas: number) {
  const r: string[] = [], conv = enRango(d.registros, 'conversacion', a, b), cl = conv.filter(c => c.datos.resultado === 'Cliente pagado').length
  for (const h of d.datos.filter(x => x.grupo === 'horas' && x.estado !== 'archivada' && x.registro && x.importe)) {
    const min = h.registro === 'entreno' ? horasDe(d.registros, 'entreno', a, b) + horasDe(d.registros, 'carrera', a, b) : horasDe(d.registros, h.registro!, a, b)
    if (min) r.push(`${h.nombre}: ${num(min)} de ${num(h.importe! * semanas)} horas.`)
  }
  if (conv.length) r.push(`Llevas ${frase(conv.length, 'conversación', 'conversaciones')} y ${frase(cl, 'cliente', 'clientes')}.`)
  const ing = dineroDe(d.registros, 'Ingreso', a, b), gas = dineroDe(d.registros, 'Gasto', a, b)
  if (ing || gas) r.push(`Han entrado ${num(ing)} € y has gastado ${num(gas)} €.`)
  const s = enRango(d.registros, 'sueno', a, b), m = enRango(d.registros, 'movil', a, b), med = (x: typeof s) => x.reduce((t, y) => t + y.datos.valor, 0) / x.length
  if (s.length) r.push(`Has dormido ${num(med(s))} horas de media (${frase(s.length, 'noche', 'noches')}).`)
  if (m.length) r.push(`Móvil: ${num(med(m))} horas al día de media (${frase(m.length, 'día', 'días')}).`)
  return r
}
function cumplidoEn(d: Datos, a: string, b: string) {
  const ini = a < d.inicio ? d.inicio : a; if (ini > b) return null
  let h = 0, e = 0
  for (const x of d.acciones) if (x.tipo === 'habito' && x.estado !== 'archivada') { const c = cumplimiento(x, d.ix, d.fases, ini, b); if (c) { h += Math.min(c.hechos, Math.max(c.esperado, 1)); e += Math.max(c.esperado, 1) } }
  return e ? h / e : null
}

function General() {
  const d = useDatos(), [per, setPer] = useState<'semana' | 'mes'>('semana'), [m, setM] = useState(mes(d.dia) + '-01')
  const [a, a0, b0] = per === 'semana' ? [lunes(d.dia), sumar(lunes(d.dia), -7), sumar(d.dia, -7)] : [mes(d.dia) + '-01', sumarMeses(d.dia, -1), sumar(sumarMeses(d.dia, -1), dif(d.dia, mes(d.dia) + '-01'))]
  const activos = rango(a, d.dia).filter(x => d.activos.has(x)).length, total = dif(d.dia, a) + 1
  const antes = rango(a0, b0 > finDeMes(a0) && per === 'mes' ? finDeMes(a0) : b0).filter(x => d.activos.has(x)).length, hayAntes = a0 >= lunes(d.inicio) || antes > 0
  const pct = activos ? cumplidoEn(d, a, d.dia) : null, fs = useMemo(() => frases(d, a, d.dia, per === 'semana' ? 1 : total / 7), [d, a, per])
  const areas = d.areas.filter(x => x.estado !== 'archivada'), dom = deIso(d.dia).getDay(), sem = periodoSemanal(d), rev = d.revisiones.find(r => r.tipo === 'semanal' && r.periodo === sem)
  const nombre = per === 'semana' ? 'esta semana' : 'este mes'
  return <>
    <Cabecera titulo="Informe" />
    <div className="pestanas"><Segmentos nombre="Periodo" valor={per} opciones={[['semana', 'Semana'], ['mes', 'Mes']]} poner={setPer} /></div>
    <section className="tarjeta resumen"><h2>{per === 'semana' ? `Del ${fCorta(a)} al ${fCorta(sumar(a, 6))}` : mayus(fMes(d.dia))}</h2>
      <p className="titular">{!activos ? `Todavía no hay nada registrado ${nombre}.` : `${frase(activos, 'día', 'días')} con actividad de ${total}.`}</p>
      {activos > 0 && <div className="cifras"><Cifra t="Días activos" n={`${activos}/${total}`} />{pct != null && <Cifra t="Hábitos cumplidos" n={Math.round(pct * 100)} u="%" />}</div>}
      {fs.map(f => <p key={f}>{f}</p>)}
      <p className="suave">{hayAntes ? activos === antes ? `Igual que a estas alturas ${per === 'semana' ? 'de la semana pasada' : 'del mes pasado'}.` : `${Math.abs(activos - antes)} ${Math.abs(activos - antes) === 1 ? 'día' : 'días'} ${activos > antes ? 'más' : 'menos'} que a estas alturas ${per === 'semana' ? 'de la semana pasada' : 'del mes pasado'}.` : `Aún no hay ${per === 'semana' ? 'otra semana' : 'otro mes'} con la que comparar.`.replace('otro mes con la', 'otro mes con el')}</p></section>

    {d.marcas.length > 0 && <section className="tarjeta"><Barras titulo="Veces cumplidas" unidad="veces" datos={serieArea(new Set(d.marcas.map(m => m.refId)), d.marcas, d.dia)} /></section>}
    <section className={cx('tarjeta', (dom === 0 || dom === 1) && !rev && 'nota')}><h2>Revisión</h2>
      <a className="fila" href="#/informe/semanal"><span>{rev ? 'Revisión semanal hecha' : 'Revisión semanal'}<small>Semana del {fCorta(sem)}. Menos de 10 minutos.</small></span><Icono n={rev ? 'ok' : 'sig'} t={18} /></a>
      <a className="fila" href="#/informe/mensual"><span>Ajuste mensual<small>Puntúate y decide si el plan sigue siendo realista.</small></span><Icono n={d.revisiones.some(r => r.tipo === 'mensual' && r.periodo === mes(d.dia)) ? 'ok' : 'sig'} t={18} /></a></section>

    <h2 className="suelto">Por áreas</h2>
    {areas.map(x => <TarjetaArea key={x.id} a={x} />)}

    <section className="tarjeta"><div className="titulo-fila"><h2>{mayus(fMes(m))}</h2><BIcono n="atras" nombre="Mes anterior" onClick={() => setM(sumarMeses(m, -1))} /><BIcono n="sig" nombre="Mes siguiente" disabled={mes(m) >= mes(d.dia)} onClick={() => setM(sumarMeses(m, 1))} /></div><Calendario m={m} /></section>
    <Notas />
  </>
}
function Calendario({ m }: { m: string }) {
  const d = useDatos(), dias = rango(m, finDeMes(m)), hueco = (deIso(m).getDay() + 6) % 7, n = dias.filter(x => d.activos.has(x)).length
  return <><div className="calendario" role="img" aria-label={`${n} días con actividad`}>{[...'LMXJVSD'].map(x => <small key={x}>{x}</small>)}{Array.from({ length: hueco }, (_, i) => <span key={'h' + i} />)}
    {dias.map(x => <span key={x} className={cx(d.activos.has(x) && 'si', x === d.dia && 'hoy')}>{Number(x.slice(8))}</span>)}</div><p className="suave">{frase(n, 'día', 'días')} con actividad.</p></>
}

const principal = (d: Datos, a: Area) => d.metricas.filter(m => m.areaId === a.id && m.estado !== 'archivada' && m.estado !== 'pausada')
const valorTxt = (m: Metrica, v: number | null) => v == null ? 'Sin datos' : m.escala ? verValor(m, v) : conUnidad(v, m.unidad)
/** Ocho semanas de un vistazo. El detalle está dentro del área. */
const Mini = ({ v }: { v: number[] }) => { const m = Math.max(...v); return m ? <span className="mini" aria-hidden>{v.map((x, i) => <i key={i} style={{ height: `${Math.max(6, x / m * 100)}%` }} className={x ? 'si' : ''} />)}</span> : null }
function TarjetaArea({ a }: { a: Area }) {
  const d = useDatos(), e = estadoArea(a, d.acciones, d.ctx, d.dia), ms = principal(d, a).slice(0, 2), hechas = d.acciones.filter(x => x.areaId === a.id && x.estado === 'conseguida').length
  return <a className="tarjeta area" href={'#/informe/area/' + a.id}><div className="titulo-fila"><h3>{a.nombre}</h3><Sello m={e.marcha} /></div>
    <div className="cifras">{e.pct != null && <Cifra t="Cumplido, 14 días" n={Math.round(e.pct * 100)} u="%" />}{ms.map(m => { const v = valorMetrica(m, d.registros, d.dia); return <Cifra key={m.id} t={m.nombre} n={v == null ? '–' : verValor(m, v)} u={m.meta != null ? `de ${verValor(m, m.meta)} ${m.unidad}` : m.unidad} /> })}
      {!ms.length && <Cifra t="Conseguidas" n={hechas} u={`de ${d.acciones.filter(x => x.areaId === a.id && x.estado !== 'archivada').length}`} />}
      <Mini v={serieArea(new Set(d.acciones.filter(x => x.areaId === a.id).map(x => x.id)), d.marcas, d.dia).map(s => s.v)} /></div></a>
}

function InformeArea({ id }: { id: string }) {
  const d = useDatos(), a = d.areas.find(x => x.id === id)
  if (!a) return <><Cabecera titulo="Área" atras="informe" /><Vacio titulo="Esta área ya no existe" /></>
  const acc = d.acciones.filter(x => x.areaId === id && x.estado !== 'archivada'), e = estadoArea(a, d.acciones, d.ctx, d.dia), ids = new Set(d.acciones.filter(x => x.areaId === id).map(x => x.id))
  const hechas = acc.filter(x => x.estado === 'conseguida'), hh = d.hitos.filter(h => h.areaId === id && h.estado === 'conseguida'), hitos = d.hitos.filter(h => h.areaId === id && h.estado === 'pendiente' && h.fecha >= d.dia).slice(0, 3)
  const serie = serieArea(ids, d.marcas, d.dia), haySerie = serie.some(s => s.v), act = serie.at(-1)!.v, ant = serie.at(-2)!.v
  const falta = acc.filter(x => estadoVisible(x, d.fases, d.dia) === 'activa'), tareas = falta.filter(x => x.tipo === 'tarea').sort((x, y) => (x.fecha ?? '9').localeCompare(y.fecha ?? '9'))
  const flojo = falta.filter(x => x.tipo === 'habito').map(x => ({ x, c: cumplimiento(x, d.ix, d.fases, sumar(d.dia, -13) < d.inicio ? d.inicio : sumar(d.dia, -13), d.dia)?.v ?? 0 })).sort((p, q) => p.c - q.c)[0]
  const luego = acc.filter(x => estadoVisible(x, d.fases, d.dia) === 'pendiente').sort((x, y) => (x.fecha ?? x.activarEl ?? '9').localeCompare(y.fecha ?? y.activarEl ?? '9'))[0]
  const propuesto = tareas[0] ?? (flojo && flojo.c < 1 ? flojo.x : undefined) ?? luego
  const veces = [...ids].reduce((s, i) => s + [...(d.ix.get(i)?.values() ?? [])].filter(m => m.valor !== 'no').length, 0)
  return <><Cabecera titulo={a.nombre} atras="informe" />
    <section className="tarjeta resumen"><Sello m={e.marcha} /><p className="titular">{a.objetivo}</p>
      <p>{e.marcha === 'sin datos' ? 'Todavía no hay registros suficientes para decir cómo vas.' : e.marcha === 'sin empezar' ? 'Esta área todavía no tiene nada activo.' : e.pct != null ? `En los últimos 14 días has cumplido el ${Math.round(e.pct * 100)} % de los hábitos previstos.` : 'Hay avances, pero ningún hábito activo que medir.'}{(act || ant) ? ` Esta semana, ${frase(act, 'vez', 'veces')}; la anterior, ${num(ant)}.` : ''}</p></section>
    {principal(d, a).map(m => { const v = valorMetrica(m, d.registros, d.dia), s = serieMetrica(m, d.registros, d.dia), p = progresoMetrica(m, v)
      return <section className="tarjeta" key={m.id}>{s.length > 1 && !m.escala ? <Linea titulo={m.nombre} unidad={m.unidad} datos={s} meta={m.meta} /> : <div className="cifras"><Cifra t={m.nombre} n={v == null ? 'Sin datos' : verValor(m, v)} u={v == null ? '' : m.unidad} />{m.meta != null && <Cifra t="Meta" n={verValor(m, m.meta)} u={m.unidad} />}</div>}
        {p != null && <Barra v={p} t={`${Math.round(p * 100)} % de la meta`} />}<p className="suave">{m.inicio != null ? `Partías de ${valorTxt(m, m.inicio)}.` : ''}{m.meta != null && s.length > 1 ? ` Meta: ${valorTxt(m, m.meta)}.` : ''}</p></section> })}
    {haySerie && <section className="tarjeta"><Barras titulo="Veces cumplidas" unidad="veces" datos={serie} /></section>}
    <section className="tarjeta"><h2>Conseguido</h2>{!hechas.length && !hh.length && !veces ? <p className="suave">Aún nada marcado.</p> : <>{veces > 0 && <p>{frase(veces, 'vez', 'veces')} cumplida{veces === 1 ? '' : 's'} en total.</p>}<ul className="lista">{[...hechas, ...hh].map(x => <li key={x.id} className="simple"><span>{x.texto}</span><Icono n="ok" t={18} /></li>)}</ul></>}</section>
    <section className="tarjeta"><h2>Falta</h2>{!falta.length ? <p className="suave">Nada activo ahora mismo.</p> : <ul className="lista">{[...tareas, ...falta.filter(x => x.tipo !== 'tarea')].map(x => <li key={x.id}><a className="fila" href={'#/plan/accion/' + x.id}><span>{x.texto}<small>{x.tipo === 'tarea' ? x.fecha && `${mayus(relativa(x.fecha))}, ${fCorta(x.fecha)}` : x.frecuencia}</small></span><Icono n="sig" t={18} /></a></li>)}</ul>}</section>
    {hitos.length > 0 && <section className="tarjeta"><h2>Próximos hitos</h2><ul className="lista">{hitos.map(h => <li key={h.id} className="simple"><span>{h.texto}</span><small>{fCorta(h.fecha)}</small></li>)}</ul></section>}
    <section className="tarjeta nota"><h2>Siguiente paso</h2><p className="grande">{a.nota || propuesto?.texto || 'Añade una acción a esta área.'}</p>{!a.nota && propuesto?.minimo && !propuesto.privado && <p>Para empezar: {propuesto.minimo.charAt(0).toLowerCase() + propuesto.minimo.slice(1)}</p>}<div className="fila-botones"><Boton onClick={() => ir(propuesto && !a.nota ? 'plan/accion/' + propuesto.id : 'plan/area/' + id)}>Abrir en el plan</Boton></div></section></>
}

const NOMBRE_NOTA: Record<string, string> = { fisico: 'Físico', salud_mental: 'Salud mental' }
/** Las notas del test van por área; las de un plan importado, por su nombre. */
const legible = (k: string, areas: Area[]) => (k.startsWith(PRE) && (areas.find(a => a.id === k)?.nombre ?? areaBase(k.slice(PRE.length))?.nombre)) || NOMBRE_NOTA[k] || mayus(k.replaceAll('_', ' '))
function Notas() {
  const d = useDatos(), ini = d.notas.find(n => n.inicial) ?? d.notas[0], ult = d.notas.filter(n => n !== ini).at(-1)
  if (!ini) return <section className="tarjeta"><h2>Mis notas del 1 al 10</h2><p className="suave">Puntúate en el ajuste mensual y aquí verás cómo cambia cada área.</p></section>
  return <section className="tarjeta"><h2>Mis notas del 1 al 10</h2><p className="suave">{ult ? `Partida y ${fMes(ult.fecha)}.` : 'Tu punto de partida. Puntúate cada mes en el ajuste mensual.'}</p>
    <ul className="notas">{Object.entries((ult ?? ini).valores).map(([k, v]) => { const p = ini.valores[k]; return <li key={k}><span>{legible(k, d.areas)}</span><div className="barra"><i style={{ width: v * 10 + '%' }} />{ult && p != null && <em style={{ left: p * 10 + '%' }} />}</div><b>{v}{ult && p != null && v !== p && <small> {v > p ? '+' : '−'}{Math.abs(v - p)}</small>}</b></li> })}</ul>{ult && <p className="suave">La marca vertical es tu nota de partida.</p>}</section>
}

/** De lunes a miércoles aún se puede revisar la semana anterior si quedó pendiente. */
function periodoSemanal(d: Datos) {
  const act = lunes(d.dia), ant = sumar(act, -7), w = deIso(d.dia).getDay()
  return w >= 1 && w <= 3 && ant >= lunes(d.inicio) && !d.revisiones.some(r => r.tipo === 'semanal' && r.periodo === ant) ? ant : act
}
function RevisionSemanal() {
  const d = useDatos(), [per] = useState(() => periodoSemanal(d)), previa = d.revisiones.find(r => r.tipo === 'semanal' && r.periodo === per)
  const [v, set] = useState<Partial<Revision>>(previa ?? {}), [pri, setPri] = useState<string[]>([0, 1, 2].map(i => previa?.prioridades?.[i] ?? '')), fin = sumar(per, 6) > d.dia ? d.dia : sumar(per, 6)
  const reglas = d.acciones.filter(a => a.tipo === 'regla' && enJuego(a, d.fases, d.dia)), fs = frases(d, per, fin, 1), dias = rango(per, fin).filter(x => d.activos.has(x)).length
  const campo = (k: 'funciono' | 'fallo' | 'cambio', t: string) => <Campo t={t}><textarea rows={3} value={v[k] ?? ''} onChange={e => set({ ...v, [k]: e.target.value })} /></Campo>
  async function listo() {
    const sig = sumar(per, 7), id = previa?.id ?? uid(), limpias = pri.map(p => p.trim())
    await db.transaction('rw', db.revisiones, db.tareas, async () => {
      await db.revisiones.put({ ...v, id, tipo: 'semanal', periodo: per, fecha: d.dia, prioridades: limpias })
      const max = Math.max(-1, ...(await db.tareas.toArray()).map(t => t.orden))
      for (const [i, t] of limpias.entries()) { const tid = `prioridad-${sig}-${i}`, ya = await db.tareas.get(tid)
        if (t) await db.tareas.put({ ...(ya ?? { estado: 'pendiente', orden: max + 1 + i }), id: tid, texto: t, semana: sig }); else if (ya) await db.tareas.delete(tid) }
    })
    for (const a of d.acciones.filter(a => a.registro === 'revision' && enJuego(a, d.fases, d.dia))) await marcar(a.id, 'accion', d.dia, 'hecho')
    aviso('Semana revisada'); ir('informe')
  }
  return <><Cabecera titulo="Revisión semanal" atras="informe" />
    <section className="tarjeta resumen"><h2>Del {fCorta(per)} al {fCorta(sumar(per, 6))}</h2><p className="titular">{dias ? `${frase(dias, 'día', 'días')} con actividad.` : 'No hay nada registrado esta semana.'}</p>{fs.map(f => <p key={f}>{f}</p>)}</section>
    <section className="tarjeta formulario">{campo('funciono', 'Qué funcionó')}{campo('fallo', 'Qué falló')}{campo('cambio', 'Qué cambio')}</section>
    {reglas.length > 0 && <section className="tarjeta formulario"><h2>¿He cumplido mis reglas?</h2>{reglas.map(a => <div className="campo" key={a.id}><span>{a.texto}</span><Segmentos nombre={a.texto} valor={v.reglas?.[a.id]} opciones={[['si', 'Sí'], ['medias', 'A medias'], ['no', 'No']]} poner={x => set({ ...v, reglas: { ...v.reglas, [a.id]: x } })} /></div>)}</section>}
    <section className="tarjeta formulario"><h2>3 prioridades para la semana del {fCorta(sumar(per, 7))}</h2>{pri.map((p, i) => <input key={i} value={p} aria-label={`Prioridad ${i + 1}`} placeholder={`Prioridad ${i + 1}`} onChange={e => setPri(pri.map((x, j) => j === i ? e.target.value : x))} />)}<p className="suave">Aparecerán en las tareas de esa semana.</p></section>
    <div className="margen"><Boton v="fuerte" onClick={listo}>Terminar revisión</Boton></div>
    <Anteriores tipo="semanal" /></>
}
const REAL: Record<string, string> = { si: 'Sí', casi: 'Con cambios', no: 'No' }
function AjusteMensual() {
  const d = useDatos(), per = mes(d.dia), previa = d.revisiones.find(r => r.tipo === 'mensual' && r.periodo === per), nota = d.notas.find(n => n.id === 'mes-' + per), base = d.notas.at(-1)?.valores ?? {}
  const [v, set] = useState<Partial<Revision>>(previa ?? {}), [n, setN] = useState<Record<string, number>>(nota?.valores ?? base), [nueva, setNueva] = useState('')
  return <><Cabecera titulo="Ajuste mensual" atras="informe" />
    <section className="tarjeta formulario"><h2>¿Qué nota te pones hoy?</h2>{Object.entries(n).map(([k, x]) => <label key={k} className="nota-rango"><span>{legible(k, d.areas)}</span><input type="range" min="1" max="10" value={x} onChange={e => setN({ ...n, [k]: Number(e.target.value) })} /><b>{x}</b></label>)}
      <form className="anadir" onSubmit={e => { e.preventDefault(); if (nueva.trim()) { setN({ ...n, [nueva.trim()]: 5 }); setNueva('') } }}><input value={nueva} onChange={e => setNueva(e.target.value)} placeholder="Añadir otro aspecto" aria-label="Otro aspecto" /><BIcono n="mas" nombre="Añadir aspecto" type="submit" /></form></section>
    {d.aj.test && <Ofertas notas={n} />}
    <section className="tarjeta formulario"><div className="campo"><span>¿El plan sigue siendo realista?</span><Segmentos nombre="Realista" valor={v.realista} opciones={[['si', 'Sí'], ['casi', 'Con cambios'], ['no', 'No']]} poner={x => set({ ...v, realista: x })} /></div>
      {(v.realista === 'casi' || v.realista === 'no') && <p>Baja una meta, mueve una fecha o pausa acciones. No es rendirse: es dejar un plan que puedas cumplir. <a href="#/plan">Abrir el plan</a></p>}
      <Campo t="Qué voy a cambiar"><textarea rows={3} value={v.cambio ?? ''} onChange={e => set({ ...v, cambio: e.target.value })} /></Campo></section>
    <div className="margen"><Boton v="fuerte" disabled={!v.realista} onClick={async () => { await db.revisiones.put({ ...v, id: previa?.id ?? uid(), tipo: 'mensual', periodo: per, fecha: d.dia }); if (Object.keys(n).length) await db.notas.put({ id: 'mes-' + per, fecha: d.dia, valores: n }); await poner('avisoHabitos', null); aviso('Mes ajustado'); ir('informe') }}>{v.realista ? 'Guardar ajuste' : 'Falta: si es realista'}</Boton></div>
    <Anteriores tipo="mensual" /></>
}
/** Con el plan del test: qué acción activar ahora en cada área, y qué cambiar si suele aburrirse. */
function Ofertas({ notas }: { notas: Record<string, number> }) {
  const d = useDatos(), [hechas, setHechas] = useState<string[]>([])
  const todas = d.areas.filter(a => a.estado === 'pendiente' && a.id.startsWith(PRE)).flatMap(a => {
    const suyas = d.acciones.filter(x => x.areaId === a.id), pausada = suyas.find(x => x.estado === 'pausada')
    if (pausada) return [{ a, x: pausada as Partial<Accion> & { texto: string }, nueva: false }]
    const n = nivelDe(notas[a.id] ?? 5), lib = ACCIONES[a.id.slice(PRE.length)]?.[n] ?? [], i = lib.findIndex((_, i) => !suyas.some(x => x.id === `${a.id}-${n}${i}`))
    return i < 0 || suyas.filter(x => x.estado !== 'archivada').length >= 8 ? [] : [{ a, x: { id: `${a.id}-${n}${i}`, areaId: a.id, ...aAccion(lib[i]) }, nueva: true }]
  }).filter(o => !hechas.includes(o.a.id))
  if (!todas.length) return null
  const activos = (id: string) => d.acciones.filter(x => x.areaId === id && x.tipo === 'habito' && enJuego(x, d.fases, d.dia))
  const conCambio = todas.filter(o => o.x.tipo === 'habito' && activos(o.a.id).length), cambio = d.aj.test.abandono?.includes('aburrirme') && conCambio.length ? conCambio[Number(d.dia.slice(5, 7)) % conCambio.length] : undefined, vieja = cambio && activos(cambio.a.id)[0]
  const activar = async (o: typeof todas[0]) => { await guardar('acciones', { ...(o.nueva ? o.x : { id: o.x.id }), estado: 'pendiente', ...(o.x.tipo === 'tarea' ? { fecha: sumar(d.dia, 7) } : {}) }, 'Ajuste mensual'); setHechas([...hechas, o.a.id]) }
  return <section className="tarjeta"><h2>¿Añadimos algo este mes?</h2><p className="suave">Solo si lo de ahora te sale casi solo. Una o dos cosas bastan.</p>
    {cambio && vieja && <div className="apunte"><p>Para no aburrirte en {cambio.a.nombre}, puedes cambiar «{vieja.texto}» por «{cambio.x.texto}».</p><Boton onClick={async () => { await activar(cambio); await guardar('acciones', { id: vieja.id, estado: 'pausada', orden: 1000 + d.acciones.length }, 'Ajuste mensual'); aviso('Cambiada') }}>Cambiar</Boton></div>}
    <ul className="lista">{todas.map(o => <li key={o.a.id} className="simple"><span>{o.x.texto}<small className="en-linea">{o.a.nombre}{o.x.frecuencia ? ` · ${o.x.frecuencia}` : ''}</small></span><Boton aria-label={`Activar: ${o.x.texto}`} onClick={async () => { await activar(o); aviso('Activada') }}>Activar</Boton></li>)}</ul></section>
}
function Anteriores({ tipo }: { tipo: Revision['tipo'] }) {
  const d = useDatos(), xs = d.revisiones.filter(r => r.tipo === tipo).sort((a, b) => b.periodo.localeCompare(a.periodo))
  if (!xs.length) return null
  return <section className="tarjeta"><h2>Anteriores</h2>{xs.map(r => <details key={r.id}><summary>{tipo === 'semanal' ? `Semana del ${fCorta(r.periodo)}` : mayus(fMes(r.periodo + '-01'))}</summary><dl>{r.realista && <><dt>Realista</dt><dd>{REAL[r.realista]}</dd></>}{r.funciono && <><dt>Funcionó</dt><dd className="pre">{r.funciono}</dd></>}{r.fallo && <><dt>Falló</dt><dd className="pre">{r.fallo}</dd></>}{r.cambio && <><dt>Cambio</dt><dd className="pre">{r.cambio}</dd></>}{!!r.prioridades?.some(Boolean) && <><dt>Prioridades</dt><dd>{r.prioridades.filter(Boolean).join('. ')}</dd></>}</dl></details>)}</section>
}
