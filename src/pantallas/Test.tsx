import { useState, type ReactNode } from 'react'
import { ir, useDatos } from '../datos'
import { poner, uid } from '../db'
import { leerFrecuencia } from '../plan'
import type { AccionBase } from '../acciones'
import { AREAS, NIVELES } from '../areas'
import { ABANDONOS, areaBase, claveDato, empezar, leerDeIA, metricasDe, minutosDe, nombreArea, notaDe, proponer, sugeridas, textoParaIA, TIEMPOS, VACIO, type Borrador, type Propia, type Propuesta } from '../test'
import { aviso, BIcono, Boton, Campo, cx, Hoja, Numero, Segmentos } from '../ui/base'
import { textoFrecuencia } from '../ui/Editor'

const PASOS = 8
const sin = <T,>(xs: T[], x: T) => xs.filter(y => y !== x)

export function Test({ ruta }: { ruta: string[] }) {
  const d = useDatos(), [b, setB] = useState<Borrador>(() => ({ ...VACIO, ...d.aj.testBorrador }))
  const [propia, setPropia] = useState<Propia | null>(null), [guardando, setGuardando] = useState(false)
  // Lo obligatorio manda: no se puede llegar más allá de lo que falta por elegir.
  const tope = b.areas.length < 3 || b.areas.length > 8 ? 3 : b.prio.length < 2 || b.prio.length > 3 ? 5 : PASOS + 1
  const paso = Math.max(1, Math.min(tope, Number(ruta[0]) || 1))
  const guardar = (x: Borrador) => { setB(x); poner('testBorrador', x) }
  // Cambiar una respuesta vuelve a calcular el plan.
  const pon = (x: Partial<Borrador>) => guardar({ ...b, ...x, plan: undefined })
  const quitar = (id: string): Partial<Borrador> => { const { [id]: _, ...notas } = b.notas; return { areas: sin(b.areas, id), prio: sin(b.prio, id), notas } }
  const atras = () => paso === 1 ? ir('') : ir('test/' + (paso - 1)), sig = () => ir('test/' + (paso + 1))
  const conPregunta = b.prio.filter(id => areaBase(id))
  const P = (t: string, ayuda: string, cuerpo: ReactNode, listo = true, saltar = false, falta = '') => <>
    <h1>{t}</h1><p className="ayuda">{ayuda}</p>{cuerpo}
    <div className="pie"><Boton v="fuerte" disabled={!listo} onClick={sig}>{listo ? paso === PASOS ? 'Ver mi plan' : 'Seguir' : falta}</Boton>{saltar && <Boton v="texto" onClick={sig}>Saltar</Boton>}</div></>
  const idioma = <Campo t="Qué idioma practicas" ayuda="Será el nombre de su botón en Registrar."><input value={b.idioma} maxLength={20} onChange={e => pon({ idioma: e.target.value })} /></Campo>
  const sug = paso === 5 ? sugeridas(b) : []

  return <main className="test"><div className="avance"><BIcono n="atras" nombre="Atrás" onClick={atras} /><div className="barra" role="img" aria-label={paso > PASOS ? 'Tu plan' : `Paso ${paso} de ${PASOS}`}><i style={{ width: `${paso / (PASOS + 1) * 100}%` }} /></div><small>{paso > PASOS ? 'Tu plan' : `${paso} de ${PASOS}`}</small></div>
    <div className="paso" key={paso}>
    {paso === 1 && P('¿Cómo te llamas?', 'Es solo para saludarte. Todo se guarda en este móvil.', <input aria-label="Tu nombre" value={b.nombre} maxLength={24} autoComplete="given-name" enterKeyHint="next" onChange={e => pon({ nombre: e.target.value })} onKeyDown={e => e.key === 'Enter' && sig()} />, !!b.nombre.trim(), true, 'Seguir')}
    {paso === 2 && P('¿Qué te haría decir «ha sido un gran año»?', 'Una frase basta. Será el centro de tu plan y podrás cambiarla.', <textarea rows={3} aria-label="Tu gran año" value={b.meta} maxLength={200} onChange={e => pon({ meta: e.target.value })} />, !!b.meta.trim(), true, 'Seguir')}
    {paso === 3 && P('¿Qué áreas quieres trabajar?', 'Elige de 3 a 8. Con pocas se avanza mejor.', <>
      <div className="opciones-test" role="group" aria-label="Áreas">{AREAS.map(a => { const si = b.areas.includes(a.id); return <button key={a.id} aria-pressed={si} disabled={!si && b.areas.length >= 8} onClick={() => pon(si ? quitar(a.id) : { areas: [...b.areas, a.id] })}>{a.nombre}</button> })}
        {b.propias.map(p => <button key={p.id} aria-pressed onClick={() => setPropia(p)}>{p.nombre}<small>Tocar para editar</small></button>)}
        <button className="nueva" disabled={b.areas.length >= 8} onClick={() => setPropia({ id: 'p' + uid(), nombre: '', acciones: [] })}>Crear un área propia</button></div>
      {b.areas.some(a => a === 'entreno' || a === 'correr') && <p className="apunte">Si tienes una lesión o una enfermedad, consulta con un médico antes de empezar a entrenar o correr.</p>}</>,
      b.areas.length >= 3, false, `Elige ${3 - b.areas.length} más`)}
    {paso === 4 && P('¿Cómo está hoy cada una?', '1 es muy mal, 5 regular y 10 como quiero estar. No hay nota mala: es tu punto de partida.', <>
      {b.areas.map(id => <label key={id} className="nota-test"><span>{nombreArea(b, id)}</span><b>{notaDe(b, id)}</b><input type="range" min="1" max="10" value={notaDe(b, id)} onChange={e => pon({ notas: { ...b.notas, [id]: Number(e.target.value) } })} /></label>)}
      {b.areas.includes('mente') && notaDe(b, 'mente') <= 2 && <p className="apunte">Si llevas tiempo así, hablarlo con alguien de confianza o con un profesional ayuda más que cualquier app.</p>}</>)}
    {paso === 5 && P('¿Cuáles son tus prioridades?', 'Elige 2 o 3. Tus notas más bajas llevan la marca «Sugerida», pero decides tú.',
      <div className="opciones-test una" role="group" aria-label="Prioridades">{b.areas.map(id => { const si = b.prio.includes(id); return <button key={id} aria-pressed={si} disabled={!si && b.prio.length >= 3} onClick={() => pon({ prio: si ? sin(b.prio, id) : [...b.prio, id] })}><span>{nombreArea(b, id)}{sug.includes(id) && <small>Sugerida</small>}</span><b>{notaDe(b, id)}</b></button> })}</div>,
      b.prio.length >= 2, false, `Elige ${2 - b.prio.length} más`)}
    {paso === 6 && P('¿Dónde estás y adónde quieres llegar?', 'Solo en tus prioridades. Si no lo sabes, sáltalo y rellénalo otro día.', <>
      {!conPregunta.length && !b.areas.includes('idiomas') && <p>Tus prioridades son áreas propias, así que aquí no falta nada.</p>}
      {conPregunta.map(id => { const a = areaBase(id)!, dato = (k: string, x: object) => pon({ datos: { ...b.datos, [k]: { ...b.datos[k], ...x } } })
        return <section key={id} className="bloque-dato"><h2>{a.nombre}</h2>
          {id === 'idiomas' && idioma}
          {a.modos && <Segmentos nombre="Qué buscas" valor={b.modos[id]} opciones={a.modos} poner={x => pon({ modos: { ...b.modos, [id]: x } })} />}
          {metricasDe(a, b).filter(m => (m.hoy || m.meta) && (!m.modo || m.modo === b.modos[id])).map(m => { const k = claveDato(id, m)
            const campo = (c: 'hoy' | 'meta') => m[c] && <Campo t={m[c]!}>{m.escala ? <select value={b.datos[k]?.[c] ?? ''} onChange={e => dato(k, { [c]: e.target.value ? Number(e.target.value) : null })}><option value="">Elegir</option>{NIVELES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}</select>
              : <Numero valor={b.datos[k]?.[c]} poner={n => dato(k, { [c]: n })} />}</Campo>
            return <div className="par" key={k}>{campo('hoy')}{campo('meta')}</div> })}</section> })}
      {b.areas.includes('idiomas') && !b.prio.includes('idiomas') && <section className="bloque-dato"><h2>Idiomas</h2>{idioma}</section>}</>, true, true)}
    {paso === 7 && P('¿Cuánto tiempo tienes de verdad a la semana?', 'Piensa en una semana normal, no en la mejor.',
      <div className="opciones-test una" role="group" aria-label="Tiempo">{TIEMPOS.map((t, i) => <button key={t} aria-pressed={b.tiempo === i} onClick={() => pon({ tiempo: i as 0 | 1 | 2 })}>{t}</button>)}</div>, b.tiempo != null, true, 'Elige una')}
    {paso === 8 && P('¿Qué te suele hacer abandonar?', 'Elige una o dos. Roma ajusta el plan a eso.',
      <div className="opciones-test una" role="group" aria-label="Motivos">{ABANDONOS.map(([k, t]) => { const si = b.abandono.includes(k); return <button key={k} aria-pressed={si} disabled={!si && b.abandono.length >= 2} onClick={() => pon({ abandono: si ? sin(b.abandono, k) : [...b.abandono, k] })}>{t}</button> })}</div>, b.abandono.length > 0, true, 'Elige al menos una')}
    {paso > PASOS && <Final b={b} guardar={guardar} guardando={guardando} listo={async x => { setGuardando(true); try { await empezar(x); navigator.storage?.persist?.().catch(() => {}); ir(''); aviso('Tu plan está listo') } catch (e: any) { aviso(e.message); setGuardando(false) } }}
      descanso={() => { pon({ areas: [...b.areas, 'descanso'] }); ir('test/4') }} />}
    </div>
    {propia && <EditarPropia p={propia} esNueva={!b.areas.includes(propia.id)} cerrar={() => setPropia(null)}
      guardar={p => { pon({ propias: [...b.propias.filter(x => x.id !== p.id), p], areas: b.areas.includes(p.id) ? b.areas : [...b.areas, p.id] }); setPropia(null) }}
      borrar={() => { pon({ ...quitar(propia.id), propias: b.propias.filter(x => x.id !== propia.id) }); setPropia(null) }} />}
  </main>
}

function CamposAccion({ x, set, n }: { x: AccionBase; set: (x: AccionBase) => void; n?: number }) {
  const f = leerFrecuencia(x.frecuencia), sufijo = n && n > 1 ? ` (${n})` : ''
  const frec = (periodo: string, veces: number) => set({ ...x, frecuencia: textoFrecuencia({ periodo, veces: Math.min(31, Math.max(1, Math.round(veces))) }) })
  return <><Campo t={'Qué vas a hacer' + sufijo}><textarea rows={2} value={x.texto} maxLength={160} onChange={e => set({ ...x, texto: e.target.value })} /></Campo>
    {x.tipo === 'habito' && <><Segmentos nombre={'Se repite' + sufijo} valor={f.periodo} opciones={[['dia', 'Cada día'], ['semana', 'Por semana'], ['mes', 'Al mes']]} poner={p => frec(p, f.veces ?? 1)} />
      {f.periodo !== 'dia' && <Campo t={'Cuántas veces' + sufijo}><select value={f.veces ?? 1} onChange={e => frec(f.periodo ?? 'semana', Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7].map(v => <option key={v}>{v}</option>)}</select></Campo>}</>}
    <Campo t={'Versión para un día malo' + sufijo}><input value={x.minimo ?? ''} maxLength={100} onChange={e => set({ ...x, minimo: e.target.value })} /></Campo></>
}
const NUEVA: AccionBase = { texto: '', tipo: 'habito', frecuencia: '1 por semana' }

function EditarPropia({ p, esNueva, cerrar, guardar, borrar }: { p: Propia; esNueva: boolean; cerrar: () => void; guardar: (p: Propia) => void; borrar: () => void }) {
  const [nombre, setNombre] = useState(p.nombre), [xs, setXs] = useState<AccionBase[]>(p.acciones.length ? p.acciones : [NUEVA]), [m, setM] = useState(p.metrica ?? { nombre: '', hoy: null as number | null, meta: null as number | null })
  const buenas = xs.filter(x => x.texto.trim()).map(x => ({ ...x, texto: x.texto.trim(), minimo: x.minimo?.trim() || undefined })), ok = nombre.trim() && buenas.length
  return <Hoja titulo="Área propia" cerrar={cerrar} pie={<><Boton v="fuerte" disabled={!ok} onClick={() => guardar({ id: p.id, nombre: nombre.trim(), acciones: buenas, metrica: m.nombre.trim() ? { ...m, nombre: m.nombre.trim() } : undefined })}>{ok ? 'Guardar área' : !nombre.trim() ? 'Falta: nombre' : 'Falta: qué vas a hacer'}</Boton>{!esNueva && <Boton v="texto" onClick={borrar}>Quitar esta área</Boton>}</>}>
    <Campo t="Cómo se llama" ayuda="Por ejemplo: fe, viajes o voluntariado."><input value={nombre} maxLength={28} onChange={e => setNombre(e.target.value)} /></Campo>
    {xs.map((x, i) => <CamposAccion key={i} x={x} n={i + 1} set={y => setXs(xs.map((z, j) => j === i ? y : z))} />)}
    {xs.length < 3 && <Boton onClick={() => setXs([...xs, NUEVA])}>Añadir otra acción</Boton>}
    <details><summary>Medir algo (opcional)</summary><div className="formulario tarjeta-dentro"><Campo t="Qué mides"><input value={m.nombre} maxLength={40} onChange={e => setM({ ...m, nombre: e.target.value })} /></Campo>
      <div className="par"><Campo t="Hoy"><Numero valor={m.hoy} poner={hoy => setM({ ...m, hoy })} /></Campo><Campo t="Meta"><Numero valor={m.meta} poner={meta => setM({ ...m, meta })} /></Campo></div></div></details>
  </Hoja>
}

const horas = (m: number) => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`
function Final({ b, guardar, listo, guardando, descanso }: { b: Borrador; guardar: (b: Borrador) => void; listo: (b: Borrador) => void; guardando: boolean; descanso: () => void }) {
  const [ed, setEd] = useState<Propuesta | null>(null), [ia, setIa] = useState(false)
  const plan = b.plan ?? proponer(b), poner = (plan: Propuesta[]) => guardar({ ...b, plan }), activas = plan.filter(x => x.activa), min = minutosDe(plan)
  const cambia = (x: Propuesta) => poner(plan.some(y => y.id === x.id) ? plan.map(y => y.id === x.id ? x : y) : [...plan, x])
  const orden = [...b.prio, ...b.areas.filter(a => !b.prio.includes(a))]
  const cuando = (x: Propuesta) => x.tipo === 'tarea' ? 'Una vez' : x.tipo === 'regla' ? `Regla. ${x.frecuencia ?? ''}` : x.frecuencia
  return <><h1>Este es tu plan para empezar</h1><p className="ayuda">{activas.length} {activas.length === 1 ? 'acción' : 'acciones'}{min > 0 && `, unas ${horas(min)} a la semana`}. Quita, cambia o añade lo que quieras.</p>
    {b.abandono.includes('cansancio') && !b.areas.includes('descanso') && b.areas.length < 8 && <div className="apunte"><p>Dices que el cansancio te hace abandonar. ¿Añadimos el área Descanso?</p><Boton onClick={descanso}>Añadir Descanso</Boton></div>}
    {orden.map(id => { const suyas = plan.filter(x => x.areaId === id), si = suyas.filter(x => x.activa), no = suyas.filter(x => !x.activa)
      return <section key={id} className="bloque-dato" aria-label={nombreArea(b, id)}><div className="titulo-fila"><h2>{nombreArea(b, id)}</h2>{b.prio.includes(id) && <small>Prioridad</small>}</div>
        {!si.length && <p className="suave">Empieza en pausa. Puedes activar algo ahora o más adelante.</p>}
        <ul className="lista">{si.map(x => <li key={x.id}><button className="fila" aria-label={`Editar: ${x.texto}`} onClick={() => setEd(x)}><span>{x.texto}<small>{cuando(x)}{x.minimo ? ` · Mínima: ${x.minimo.charAt(0).toLowerCase() + x.minimo.slice(1)}` : ''}</small></span></button><BIcono n="cerrar" nombre={`Quitar: ${x.texto}`} onClick={() => cambia({ ...x, activa: false })} /></li>)}</ul>
        <details><summary>{no.length ? `Para más adelante (${no.length})` : 'Añadir algo'}</summary><ul className="lista">{no.map(x => <li key={x.id}><span className="fila"><span>{x.texto}<small>{cuando(x)}</small></span></span><BIcono n="mas" nombre={`Empezar ya: ${x.texto}`} onClick={() => cambia({ ...x, activa: true })} /></li>)}</ul>
          {suyas.length < 8 && <Boton v="texto" onClick={() => setEd({ ...NUEVA, id: `a-${id}-${uid()}`, areaId: id, activa: true })}>Escribir una mía</Boton>}</details></section> })}
    {b.areas.includes('entreno') && <label className="interruptor"><span>Seguir también mi peso</span><input type="checkbox" checked={b.peso} onChange={e => guardar({ ...b, peso: e.target.checked })} /></label>}
    <div className="pie"><Boton v="fuerte" disabled={!activas.length || guardando} onClick={() => listo({ ...b, plan })}>{activas.length ? 'Empezar con este plan' : 'Activa al menos una acción'}</Boton><Boton v="texto" onClick={() => setIa(true)}>Hacerlo más a medida con mi IA</Boton></div>
    {ed && <EditarPropuesta x={ed} cerrar={() => setEd(null)} guardar={x => { cambia(x); setEd(null) }} />}
    {ia && <ConIA b={{ ...b, plan }} cerrar={() => setIa(false)} usar={p => { poner(p); setIa(false); aviso('Plan actualizado. Revísalo antes de empezar.'); scrollTo(0, 0) }} />}</>
}
function EditarPropuesta({ x, cerrar, guardar }: { x: Propuesta; cerrar: () => void; guardar: (x: Propuesta) => void }) {
  const [v, set] = useState<AccionBase>(x), igual = v.texto === x.texto && v.frecuencia === x.frecuencia
  // Si cambia lo que se hace o cuánto, el tiempo estimado y la marca automática dejan de valer.
  return <Hoja titulo={x.texto ? 'Cambiar acción' : 'Nueva acción'} cerrar={cerrar} pie={<Boton v="fuerte" disabled={!v.texto.trim()} onClick={() => guardar({ ...x, ...v, texto: v.texto.trim(), minimo: v.minimo?.trim() || undefined, min: igual ? v.min : reescala(x, v), ...(v.texto === x.texto ? {} : { registro: undefined, registroMin: undefined }) })}>Guardar</Boton>}><CamposAccion x={v} set={set} /></Hoja>
}
const porSemana = (f?: string) => { const l = leerFrecuencia(f); return l.periodo === 'dia' ? 7 : (l.veces ?? 1) / (l.periodo === 'mes' ? 4 : 1) }
const reescala = (x: AccionBase, v: AccionBase) => x.min && v.texto === x.texto ? Math.round(x.min * porSemana(v.frecuencia) / porSemana(x.frecuencia)) : undefined

function ConIA({ b, cerrar, usar }: { b: Borrador; cerrar: () => void; usar: (p: Propuesta[]) => void }) {
  const [txt] = useState(() => textoParaIA(b)), [r, setR] = useState(''), [error, setError] = useState('')
  return <Hoja titulo="Más a medida con mi IA" cerrar={cerrar} pie={<Boton v="fuerte" disabled={!r.trim()} onClick={() => { try { usar(leerDeIA(r, b)) } catch (e: any) { setError(e.message) } }}>Usar este plan</Boton>}>
    <p className="apunte">Tus áreas, notas y metas saldrán de este móvil: las verá la IA en la que pegues el texto. Tu nombre no va incluido.</p>
    <h3>1. Copia tus respuestas</h3><textarea rows={5} readOnly value={txt} aria-label="Texto para la IA" onFocus={e => e.target.select()} />
    <Boton onClick={async () => { try { await navigator.clipboard.writeText(txt); aviso('Texto copiado') } catch { aviso('No he podido copiarlo. Selecciona el texto y cópialo a mano.') } }}>Copiar texto</Boton>
    <h3>2. Pégalo en Claude o ChatGPT</h3><p>Contesta si te pregunta algo y copia su respuesta final.</p>
    <h3>3. Pega aquí la respuesta</h3><textarea rows={5} value={r} aria-label="Respuesta de la IA" onChange={e => { setR(e.target.value); setError('') }} />
    <p className={cx('error')} role="alert">{error}</p></Hoja>
}
