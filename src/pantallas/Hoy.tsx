import { useMemo, useState } from 'react'
import { ir, useDatos } from '../datos'
import { uid, poner, type Accion, type Tarea, type Valor, type Vision } from '../db'
import { dif, fCorta, fLarga, lunes, mayus, relativa, sumar } from '../fechas'
import { constancia, cuenta, diasParado, enJuego, habitosDeHoy, paraVolver, tareasSemana } from '../logica'
import { alternarUnaVez, guardar, marcar } from '../mutaciones'
import { aviso, BIcono, Boton, Cabecera, cx, Segmentos } from '../ui/base'
import { Editor, type Edicion } from '../ui/Editor'
import { Icono } from '../ui/Icono'
import { useImagen } from '../ui/imagen'
import { Carrete } from './Vision'

export function Hoy() {
  const d = useDatos()
  const [dia, setDia] = useState(d.dia), [todas, setTodas] = useState(false), [suelta, setSuelta] = useState(''), [ed, setEd] = useState<Edicion | null>(null), [pasadas, setPasadas] = useState(false)
  const esHoy = dia === d.dia
  const frases = d.frases.filter(f => f.estado !== 'archivada')
  const [azar] = useState(Math.random)
  const frase = frases[Math.floor(azar * frases.length)]
  const fotos = d.vision.filter(v => v.estado !== 'archivada').sort((a, b) => Number(b.id === d.aj.portada) - Number(a.id === d.aj.portada)), [foto, setFoto] = useState<number | null>(null)

  const parado = diasParado(d.activos, d.inicio, d.dia)
  const guardado = d.aj.volver as { fecha: string; ids: string[]; visto?: boolean } | undefined
  const volver = esHoy && (guardado?.fecha === d.dia ? !guardado.visto && guardado.ids : parado >= (d.aj.volverTras ?? 3) && paraVolver(d.acciones, d.ix, d.fases, d.dia))
  const { diarios, semana } = useMemo(() => habitosDeHoy(d.acciones, d.ix, d.fases, dia), [d, dia])
  if (volver && volver.length) return <Volver ids={volver} dias={parado} />

  const marca = (id: string) => d.ix.get(id)?.get(dia)
  const pendSem = semana.filter(a => cuenta(a, d.ix, dia) < (a.veces ?? 1) || marca(a.id)), hechasSem = semana.filter(a => !pendSem.includes(a))
  const verSem = todas ? pendSem : pendSem.slice(0, Math.max(4, pendSem.filter(a => marca(a.id)).length))
  const delPlan = d.acciones.filter(a => a.tipo === 'tarea' && a.fecha && (enJuego(a, d.fases, dia) || marca(a.id)))
  const proximas = delPlan.filter(a => marca(a.id) || (a.fecha! >= dia && dif(a.fecha!, dia) <= 7))
  const vencidas = esHoy ? delPlan.filter(a => a.fecha! < dia && !marca(a.id)) : []
  const sem = tareasSemana(d.tareas, dia)
  const sueltas = d.tareas.filter(t => t.fecha === dia && t.estado !== 'archivada' && t.estado !== 'pausada')
  const hitos = d.hitos.filter(h => h.estado === 'pendiente' && h.fecha >= dia && dif(h.fecha, dia) <= 14)
  const pesados = d.acciones.filter(a => a.tipo === 'habito' && a.periodo === 'dia' && enJuego(a, d.fases, d.dia))
  const con = constancia(d.activos, d.inicio, d.dia)
  const flojo = (a: Accion) => { // ayer tocaba y no se hizo: hoy se destaca la versión mínima
    const ayer = sumar(dia, -1), m = d.ix.get(a.id)?.get(ayer)
    return a.periodo === 'dia' && ayer >= d.inicio && enJuego(a, d.fases, ayer) && (!m || m.valor === 'no')
  }
  const l = lunes(dia), empiezaEn = d.fase ? dif(d.fase.inicio, d.dia) : 0

  return <>
    <Cabecera titulo={d.aj.persona ? `Hola, ${d.aj.persona}` : 'Hola'} sub={mayus(fLarga(d.dia))}><BIcono n="ajustes" nombre="Ajustes" className="redondo" onClick={() => ir('ajustes')} /></Cabecera>
    {fotos.length ? <div className="galeria" role="group" aria-label="Mi visión">{fotos.slice(0, 12).map((v, i) => <Foto key={v.id} v={v} abrir={() => setFoto(i)} />)}</div>
      : <a className="galeria-vacia" href="#/vision"><b>Aquí van tus sueños</b><span>Sube las fotos de lo que quieres conseguir y te recibirán cada día.</span><i><Icono n="foto" t={20} />Subir fotos</i></a>}
    {foto != null && <Carrete xs={fotos} desde={foto} cerrar={() => setFoto(null)} />}
    <nav className="semana" aria-label="Elegir día">
      <BIcono n="atras" nombre="Semana anterior" onClick={() => setDia(sumar(dia, -7))} />
      {Array.from({ length: 7 }, (_, i) => sumar(l, i)).map(x => <button key={x} disabled={x > d.dia} aria-pressed={x === dia} aria-label={fLarga(x) + (d.activos.has(x) ? ', con actividad' : '')} onClick={() => setDia(x)}>
        <span>{fLarga(x).charAt(0).toUpperCase()}</span><b className={cx(d.activos.has(x) && 'activo')}>{Number(x.slice(8))}</b></button>)}
      <BIcono n="sig" nombre="Semana siguiente" disabled={sumar(l, 7) > d.dia} onClick={() => setDia(sumar(dia, 7) > d.dia ? d.dia : sumar(dia, 7))} />
    </nav>

    {esHoy && (d.fase || frase || !d.aj.test || d.aj.meta?.texto) && <section className="fase"><div>{!d.fase && d.aj.test && d.aj.meta?.texto && <><small>Mi gran año</small><h2>{d.aj.meta.texto}</h2></>}{d.fase && <><h2>{d.fase.nombre}<small>{empiezaEn > 0 ? `empieza ${relativa(d.fase.inicio)}` : `hasta el ${fCorta(d.fase.fin)}`}</small></h2><p>{d.fase.foco}</p></>}
        {frase && <blockquote>{frase.texto}</blockquote>}</div>
    </section>}

    {esHoy && <section className="tarjeta constancia"><div className="cifra"><span>Tu constancia</span><b>{con.n}<small> {con.total === 1 ? 'de 1 día' : `de los últimos ${con.total} días`}</small></b></div>
      <div className="puntos" aria-hidden>{Array.from({ length: 28 }, (_, i) => sumar(d.dia, i - 27)).map(x => <i key={x} className={cx(d.activos.has(x) && 'si', x < sumar(d.dia, 1 - con.total) && 'fuera')} />)}</div></section>}

    {esHoy && pesados.length > 5 && d.aj.avisoHabitos !== pesados.length && <section className="tarjeta nota"><p>Llevas {pesados.length} hábitos diarios a la vez. Con 5 o menos es más fácil mantenerlos. Quizá puedas pausar "{pesados.at(-1)!.texto}".</p>
      <div className="fila-botones"><Boton onClick={() => { const a = pesados.at(-1)!; guardar('acciones', { id: a.id, estado: 'pausada' }, 'Demasiados hábitos diarios'); aviso('Pausado', () => guardar('acciones', { id: a.id, estado: a.estado })) }}>Pausar ese</Boton><Boton v="texto" onClick={() => poner('avisoHabitos', pesados.length)}>Seguir con todos</Boton></div></section>}

    {diarios.length > 0 && <Grupo t={esHoy ? 'Cada día' : mayus(relativa(dia))} extra={`${diarios.filter(a => marca(a.id) && marca(a.id)!.valor !== 'no').length} de ${diarios.length}`}>{diarios.map(a => <Elemento key={a.id} x={a} clase="accion" dia={dia} resalta={flojo(a)} />)}</Grupo>}

    <Grupo t="Tareas">
      {proximas.map(a => <Elemento key={a.id} x={a} clase="accion" dia={dia} sub={`Fecha: ${relativa(a.fecha!)}`} />)}
      {sem.map(t => <Elemento key={t.id} x={t} clase="tarea" dia={dia} sub="Esta semana" />)}
      {sueltas.map(t => <Elemento key={t.id} x={t} clase="tarea" dia={dia} />)}
      <li><form className="anadir" onSubmit={e => { e.preventDefault(); const t = suelta.trim(); if (t) { guardar('tareas', { id: uid(), texto: t, fecha: dia }); setSuelta('') } }}>
        <input value={suelta} onChange={e => setSuelta(e.target.value)} placeholder="Añadir una tarea para este día" aria-label="Nueva tarea" enterKeyHint="done" /><BIcono n="mas" nombre="Añadir tarea" type="submit" /></form></li>
    </Grupo>

    {pendSem.length > 0 && <Grupo t="Esta semana, cuando puedas">{verSem.map(a => <Elemento key={a.id} x={a} clase="accion" dia={dia} />)}
      {pendSem.length > verSem.length && <li><Boton v="texto" onClick={() => setTodas(true)}>Ver {pendSem.length - verSem.length} más</Boton></li>}</Grupo>}
    {hechasSem.length > 0 && <Grupo t="Objetivo cumplido">{hechasSem.map(a => <Elemento key={a.id} x={a} clase="accion" dia={dia} />)}</Grupo>}

    {vencidas.length > 0 && <section className="tarjeta"><button className="fila" aria-expanded={pasadas} onClick={() => setPasadas(!pasadas)}><span>{vencidas.length === 1 ? 'Una tarea del plan pasó' : `${vencidas.length} tareas del plan pasaron`} de fecha<small>Sin prisa: hazla, cámbiale la fecha o archívala.</small></span><Icono n={pasadas ? 'subir' : 'bajar'} t={18} /></button>
      {pasadas && <ul className="lista">{vencidas.map(a => <li key={a.id}><button className="fila" onClick={() => setEd({ tabla: 'acciones', x: a })}><span>{a.texto}<small>Era para el {fCorta(a.fecha!)}</small></span><Icono n="editar" t={18} /></button></li>)}</ul>}</section>}

    {hitos.length > 0 && <Grupo t="Próximos hitos">{hitos.map(h => <li key={h.id}><button className="fila" onClick={() => setEd({ tabla: 'hitos', x: h })}><span>{h.texto}<small>{mayus(relativa(h.fecha))}, {fCorta(h.fecha)}</small></span></button></li>)}</Grupo>}
    {ed && <Editor {...ed} cerrar={() => setEd(null)} />}
  </>
}

function Foto({ v, abrir }: { v: Vision; abrir: () => void }) {
  const u = useImagen(v.clase === 'imagen' ? v.id : undefined), t = v.titulo || v.frase
  return <button className={cx('foto', v.clase)} onClick={abrir} aria-label={t || 'Ver foto'}>{u && <img src={u} alt="" style={{ objectPosition: `${v.x}% ${v.y}%` }} />}
    {v.clase === 'texto' ? <span className="frase"><b>{v.frase}</b>{v.titulo}</span> : (t || v.plazo) && <span className="banda"><b>{t || v.plazo}</b>{t && (v.titulo && v.frase || v.plazo) && <span>{v.titulo && v.frase ? v.frase : v.plazo}</span>}</span>}</button>
}
const Grupo = ({ t, extra, children }: { t: string; extra?: string; children: React.ReactNode }) => <section className="tarjeta"><div className="titulo-fila"><h2>{t}</h2>{extra && <small>{extra}</small>}</div><ul className="lista">{children}</ul></section>

const ANIMO = ['¡Bien hecho!', 'Uno menos. ¡Sigue así!', '¡Así se hace!', 'Tu yo de diciembre te lo agradece.']
function celebrar(v: Valor) {
  navigator.vibrate?.(v === 'hecho' ? [14, 40, 22] : 14) // en iPhone las webs no pueden vibrar: queda la animación
  aviso(v === 'minimo' ? 'La mínima también cuenta. ¡Bien!' : ANIMO[Math.floor(Math.random() * ANIMO.length)])
}
const TXT: Record<Valor, string> = { hecho: 'Hecho', minimo: 'Versión mínima', no: 'Hoy no' }
function Elemento({ x, clase, dia, sub, resalta }: { x: Accion | Tarea; clase: 'accion' | 'tarea'; dia: string; sub?: string; resalta?: boolean }) {
  const d = useDatos(), [abierto, setAbierto] = useState(false), [ed, setEd] = useState(false)
  const a = clase === 'accion' ? x as Accion : null, m = d.ix.get(x.id)?.get(dia)
  const unaVez = !a || a.tipo === 'tarea', hechoAntes = unaVez && x.estado === 'conseguida' && m?.valor !== 'hecho'
  const v: Valor | undefined = hechoAntes ? 'hecho' : m?.valor
  const pon = (n: Valor | null) => {
    if (hechoAntes) { alternarUnaVez(x.id, clase, false); return }
    marcar(x.id, clase, dia, n); setAbierto(false)
    if (n && n !== 'no') celebrar(n)
  }
  const min = a && !a.privado ? a.minimo : undefined
  const info = a && a.tipo === 'habito' && a.periodo !== 'dia' && a.diaFijo == null ? `${cuenta(a, d.ix, dia)} de ${a.veces} ${a.periodo === 'mes' ? 'este mes' : 'esta semana'}` : sub
  return <li className={cx('elemento', v, resalta && !v && 'resalta')}>
    <div className="linea">
      <button className="marca-boton" aria-pressed={!!v && v !== 'no'} aria-label={`${v && v !== 'no' ? 'Desmarcar' : 'Marcar como hecho'}: ${x.texto}`} onClick={() => pon(v && v !== 'no' ? null : 'hecho')}><i>{v === 'hecho' ? <Icono n="ok" t={20} /> : v === 'minimo' ? <Icono n="menos" t={20} /> : null}</i></button>
      <button className="cuerpo" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><span>{x.texto}</span><small>{[v && v !== 'hecho' && TXT[v], info, resalta && !v && min && `Hoy basta con: ${min}`].filter(Boolean).join(' · ')}</small></button>
      {!v && <button className="minima" onClick={() => pon('minimo')} aria-label={`Versión mínima: ${x.texto}`}>Mínima</button>}
    </div>
    {abierto && <div className="opciones">{min && <p>Versión mínima: {min}</p>}
      <Segmentos nombre="Cómo ha ido" valor={v} opciones={[['hecho', 'Hecho'], ['minimo', 'Mínima'], ['no', 'Hoy no']]} poner={n => pon(n === v ? null : n)} />
      <Boton v="texto" onClick={() => a ? ir('plan/accion/' + a.id) : setEd(true)}>{a ? 'Ver la ficha' : 'Editar tarea'}</Boton></div>}
    {ed && <Editor tabla="tareas" x={x} cerrar={() => setEd(false)} />}
  </li>
}

function Volver({ ids, dias }: { ids: string[]; dias: number }) {
  const d = useDatos()
  const as = ids.map(id => d.acciones.find(a => a.id === id)).filter((a): a is Accion => !!a)
  const hechas = as.filter(a => { const m = d.ix.get(a.id)?.get(d.dia); return m && m.valor !== 'no' }).length
  const recordar = (visto: boolean) => poner('volver', { fecha: d.dia, ids, visto })
  const con = constancia(d.activos, d.inicio, d.dia)
  return <div className="volver">
    <h1>Qué bien verte de vuelta</h1>
    <p>{hechas === as.length ? '¡Hecho! Volver es lo más difícil, y ya lo has conseguido.' : `${dias >= 3 ? `Han pasado ${dias} días. ` : ''}No tienes nada que recuperar. Hoy basta con estas tres cosas pequeñas.`}</p>
    <ul className="lista tarjeta">{as.map(a => { const si = !!d.ix.get(a.id)?.get(d.dia) && d.ix.get(a.id)!.get(d.dia)!.valor !== 'no'
      return <li key={a.id} className={cx('elemento', si && 'minimo')}><div className="linea"><button className="marca-boton" aria-pressed={si} aria-label={a.texto} onClick={async () => { await recordar(false); marcar(a.id, 'accion', d.dia, si ? null : 'minimo'); if (!si) navigator.vibrate?.([14, 40, 22]) }}><i>{si && <Icono n="ok" t={20} />}</i></button>
        <span className="cuerpo"><span>{a.privado ? a.texto : a.minimo ?? a.texto}</span><small>{a.privado ? '' : a.texto}</small></span></div></li> })}</ul>
    <p className="suave">Lo que hiciste sigue ahí: {con.n} de los últimos {con.total} días con actividad.</p>
    <Boton v={hechas === as.length ? 'fuerte' : 'suave'} onClick={() => recordar(true)}>Ver el día completo</Boton>
  </div>
}
