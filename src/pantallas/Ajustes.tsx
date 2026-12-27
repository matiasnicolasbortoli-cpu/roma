import { useEffect, useRef, useState } from 'react'
import { ir, useDatos } from '../datos'
import { db, poner, type Tabla } from '../db'
import { exportarCalendario, exportarCopia, leerArchivo, restaurar, type Leida } from '../copias'
import { fMedia } from '../fechas'
import { guardar } from '../mutaciones'
import { importarPlan } from '../plan'
import { hashPin } from '../pin'
import { aviso, Boton, Cabecera, Campo, Hoja, Segmentos } from '../ui/base'
import { ListaEditable } from '../ui/Editor'
import { olvidarImagenes } from '../ui/imagen'

const persistido = () => navigator.storage?.persisted?.() ?? Promise.resolve(false)
export function Ajustes() {
  const d = useDatos(), [pers, setPers] = useState<boolean>(), [uso, setUso] = useState<number>(), [nombre, setNombre] = useState(d.aj.nombre ?? 'Roma'), [pin, setPin] = useState(false), [borrar, setBorrar] = useState(false), [arch, setArch] = useState(false)
  useEffect(() => { persistido().then(setPers); navigator.storage?.estimate?.().then(e => setUso(e.usage)) }, [])
  const archivados = (['acciones', 'areas', 'fases', 'hitos', 'horizontes', 'tareas', 'listas', 'items', 'metricas', 'vision', 'frases', 'datos'] as Tabla[]).flatMap(t => (d as any)[t].filter((x: any) => x.estado === 'archivada').map((x: any) => ({ t, x })))
  return <><Cabecera titulo="Ajustes" atras="" />
    <section className="tarjeta formulario"><h2>A tu gusto</h2><Campo t="Cómo te llamo"><input defaultValue={d.aj.persona ?? ''} maxLength={24} onBlur={e => poner('persona', e.target.value.trim())} /></Campo><Campo t="Nombre de la app" ayuda="Cambia dentro de la app. El nombre bajo el icono se elige al instalarla."><input value={nombre} maxLength={24} onChange={e => setNombre(e.target.value)} onBlur={() => poner('nombre', nombre.trim() || 'Roma')} /></Campo>
      <div className="campo"><span>Tema</span><Segmentos nombre="Tema" valor={d.aj.tema ?? 'claro'} opciones={[['auto', 'Como el móvil'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]} poner={x => poner('tema', x)} /></div></section>
    <ListaEditable titulo="Mis frases" tabla="frases" xs={d.frases} nueva={{}} pinta={f => <span>{f.texto}</span>} />
    <section className="tarjeta formulario"><h2>Copia de seguridad</h2><p>Tus datos están solo en este móvil. Si borras la app o los datos del navegador, se pierden. Guarda una copia en Archivos o Drive cada dos semanas.</p>
      <p className="suave">Última copia: {d.aj.copiaHecha ? fMedia(d.aj.ultimaCopia) : 'ninguna todavía'}. {uso != null && `Espacio usado: ${Math.max(1, Math.round(uso / 1e6))} MB.`}</p>
      <Boton v="fuerte" onClick={async () => { await exportarCopia(); await poner('copiaHecha', true) }}>Guardar copia de todo</Boton><Importar />
      <p className="suave">{pers ? 'El navegador ha aceptado conservar tus datos aunque falte espacio.' : 'El navegador todavía no garantiza conservar tus datos si falta espacio.'}</p>
      {pers === false && <Boton onClick={async () => { const r = await navigator.storage?.persist?.(); setPers(!!r); aviso(r ? 'Datos protegidos' : 'El navegador no lo permite todavía. Instala la app y prueba otra vez.') }}>Pedir que los conserve</Boton>}</section>
    <section className="tarjeta formulario"><h2>Calendario</h2><p>La app no envía avisos. Puedes pasar tus hitos al calendario del móvil, que te avisará el día antes.</p><Boton onClick={exportarCalendario} disabled={!d.hitos.length}>Exportar hitos al calendario</Boton></section>
    <section className="tarjeta formulario"><h2>PIN</h2><p>Evita que alguien que coja tu móvil vea la app. Es una barrera visual: no cifra los datos.</p>{d.aj.pin ? <div className="fila-botones"><Boton onClick={() => setPin(true)}>Cambiar PIN</Boton><Boton onClick={() => { poner('pin', null); aviso('PIN quitado') }}>Quitar PIN</Boton></div> : <Boton onClick={() => setPin(true)}>Poner un PIN</Boton>}</section>
    <section className="tarjeta"><button className="fila" onClick={() => setArch(true)}><span>Archivados<small>{archivados.length} {archivados.length === 1 ? 'elemento' : 'elementos'}</small></span></button><button className="fila" onClick={() => ir('plan/historial')}><span>Cambios del plan</span></button><button className="fila peligro" onClick={() => setBorrar(true)}><span>Borrar todos los datos</span></button></section>
    {pin && <PonerPin cerrar={() => setPin(false)} />}{borrar && <BorrarTodo cerrar={() => setBorrar(false)} />}
    {arch && <Hoja titulo="Archivados" cerrar={() => setArch(false)}>{!archivados.length && <p>No hay nada archivado.</p>}<ul className="lista">{archivados.map(({ t, x }) => <li key={t + x.id} className="simple"><span>{x.texto ?? x.nombre ?? x.titulo ?? x.frase}</span><Boton v="texto" onClick={() => { guardar(t, { id: x.id, estado: 'pendiente' }); aviso('Recuperado') }}>Recuperar</Boton></li>)}</ul></Hoja>}</>
}

/** Un solo botón: reconoce si el archivo es el plan o una copia completa. */
export function Importar({ principal }: { principal?: boolean }) {
  const d = useDatos(), ref = useRef<HTMLInputElement>(null), [l, setL] = useState<Leida | null>(null), [pegar, setPegar] = useState(false), [txt, setTxt] = useState(''), [error, setError] = useState('')
  const hay = d.areas.length + d.registros.length + d.marcas.length + d.vision.length + d.tareas.length + d.listas.length > 0
  async function leer(b?: Blob) {
    if (!b) return
    setError('')
    try { const x = await leerArchivo(b); if (x.clase === 'imagenes') throw new Error('Estas son fotos para el mural. Impórtalas desde Visión.')
      if (x.clase === 'plan') { if (d.areas.length) throw new Error('Ya tienes un plan cargado. Para empezar de cero, guarda una copia y borra antes los datos.'); await importarPlan(x.plan); setPegar(false); aviso('Plan cargado'); ir(''); pedirPersistencia() }
      else if (hay) setL(x); else await aplicar(x) } catch (e: any) { setError(e.message) }
  }
  async function aplicar(x: Leida) { try { await restaurar(x); olvidarImagenes(); setL(null); aviso('Copia restaurada'); ir(''); pedirPersistencia() } catch { setError('La copia está dañada. No he cambiado nada.'); setL(null) } }
  return <><input ref={ref} type="file" accept=".json,.zip,application/json,application/zip" hidden onChange={e => { const f = e.target.files![0]; e.target.value = ''; leer(f) }} />
    <Boton v={principal ? 'fuerte' : 'suave'} onClick={() => ref.current!.click()}>{principal ? 'Importar mi plan' : 'Importar una copia'}</Boton>{principal && <Boton v="texto" onClick={() => setPegar(true)}>Pegar el texto del plan</Boton>}
    {error && !pegar && <p className="error" role="alert">{error}</p>}
    {pegar && <Hoja titulo="Pegar el plan" cerrar={() => setPegar(false)} pie={<Boton v="fuerte" disabled={!txt.trim()} onClick={() => leer(new Blob([txt]))}>Cargar plan</Boton>}><Campo t="Abre plan-inicial.json, copia todo y pégalo aquí"><textarea rows={8} value={txt} onChange={e => setTxt(e.target.value)} /></Campo>{error && <p className="error" role="alert">{error}</p>}</Hoja>}
    {l && <Hoja titulo="Sustituir todos los datos" cerrar={() => setL(null)}><p>Vas a cambiar todo lo que hay en la app por la copia del {l.creada ? new Date(l.creada).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' }) : 'archivo'}. Lo de ahora se perderá si no guardas antes una copia.</p><Boton v="fuerte" onClick={exportarCopia}>Guardar antes lo que tengo</Boton><Boton v="peligro" onClick={() => aplicar(l)}>Sustituir por la copia</Boton></Hoja>}</>
}
const pedirPersistencia = () => { navigator.storage?.persist?.().catch(() => {}) }

function PonerPin({ cerrar }: { cerrar: () => void }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), ok = /^\d{4,8}$/.test(a) && a === b, e = (f: (s: string) => void) => (x: React.ChangeEvent<HTMLInputElement>) => f(x.target.value.replace(/\D/g, '').slice(0, 8))
  return <Hoja titulo="PIN" cerrar={cerrar} pie={<Boton v="fuerte" disabled={!ok} onClick={async () => { const sal = crypto.randomUUID(); await poner('pin', { sal, hash: await hashPin(a, sal) }); aviso('PIN activado'); cerrar() }}>{a && b && a !== b ? 'No coinciden' : 'Activar PIN'}</Boton>}>
    <Campo t="PIN de 4 a 8 cifras"><input type="password" inputMode="numeric" autoComplete="off" value={a} onChange={e(setA)} /></Campo><Campo t="Repítelo"><input type="password" inputMode="numeric" autoComplete="off" value={b} onChange={e(setB)} /></Campo><p>Si lo olvidas, tendrás que borrar los datos y recuperar una copia de seguridad.</p></Hoja>
}
export function BorrarTodo({ cerrar, sinCopia }: { cerrar: () => void; sinCopia?: boolean }) {
  const [t, setT] = useState('')
  return <Hoja titulo="Borrar todos los datos" cerrar={cerrar}><p>Se borrarán el plan, los registros y las fotos de este móvil. No se puede deshacer.</p>{!sinCopia && <Boton v="fuerte" onClick={exportarCopia}>Guardar antes una copia</Boton>}
    <Campo t="Escribe BORRAR para confirmar"><input value={t} autoCapitalize="characters" onChange={e => setT(e.target.value)} /></Campo>
    <Boton v="peligro" disabled={t.trim().toUpperCase() !== 'BORRAR'} onClick={async () => { await db.transaction('rw', db.tables, async () => { for (const x of db.tables) await x.clear() }); olvidarImagenes(); cerrar(); ir('') }}>Borrar todo</Boton></Hoja>
}
