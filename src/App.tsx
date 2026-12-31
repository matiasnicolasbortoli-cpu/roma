import { useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { ir, Proveedor, useDatos, useRuta } from './datos'
import { poner, type Dato, type Metrica } from './db'
import { exportarCopia } from './copias'
import { dif } from './fechas'
import { guardar, guardarRegistro } from './mutaciones'
import { hashPin } from './pin'
import { Avisos, Boton, Campo, Hoja, Numero } from './ui/base'
import { Icono } from './ui/Icono'
import { Hoy } from './pantallas/Hoy'
import { Plan } from './pantallas/Plan'
import { Registrar } from './pantallas/Registrar'
import { Test } from './pantallas/Test'
import { Vision } from './pantallas/Vision'
import { Informe } from './pantallas/Informe'
import { Ajustes, BorrarTodo, Importar } from './pantallas/Ajustes'

export const App = () => <><Proveedor><Marco /></Proveedor><Avisos /><Actualizar /></>

function Actualizar() {
  const { needRefresh: [hay, set], updateServiceWorker } = useRegisterSW()
  return hay ? <div className="actualizar"><span>Hay una versión nueva. Tus datos no se tocan.</span><Boton v="fuerte" onClick={() => updateServiceWorker(true)}>Actualizar</Boton><Boton v="texto" onClick={() => set(false)}>Luego</Boton></div> : null
}
function useTema(t: string) {
  useEffect(() => {
    const q = matchMedia('(prefers-color-scheme: dark)')
    const f = () => { const o = t === 'oscuro' || (t !== 'claro' && q.matches); document.documentElement.dataset.tema = o ? 'oscuro' : 'claro'
      document.querySelector('meta[name=theme-color]')!.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--tarjeta').trim()) }
    f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f)
  }, [t])
}
const TABS = [['', 'Hoy', 'hoy'], ['plan', 'Plan', 'plan'], ['registrar', 'Registrar', 'mas'], ['vision', 'Visión', 'vision'], ['informe', 'Informe', 'informe']]
function Marco() {
  const d = useDatos(), r = useRuta(), tab = r[0] ?? '', [abierta, setAbierta] = useState(false), oculta = useRef(0), nombre = d.aj.nombre ?? 'Roma'
  useTema(d.aj.tema ?? 'claro')
  useEffect(() => { document.title = nombre }, [nombre])
  useEffect(() => { const f = () => { if (document.hidden) oculta.current = Date.now(); else if (oculta.current && Date.now() - oculta.current > 60_000) setAbierta(false) }
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  if (d.aj.pin && !abierta) return <Candado pin={d.aj.pin} nombre={nombre} abrir={() => setAbierta(true)} />
  if (tab === 'test' && !d.areas.length) return <Test ruta={r.slice(1)} />
  if (!d.areas.length && !d.aj.inicio) return <Bienvenida nombre={nombre} empezado={!!d.aj.testBorrador} />
  const copiaVieja = dif(d.dia, d.aj.ultimaCopia ?? d.inicio) >= 14 && d.aj.copiaLuego !== d.dia
  return <><main key={tab}>
    {copiaVieja && tab === '' && <section className="tarjeta nota"><p>Hace {dif(d.dia, d.aj.ultimaCopia ?? d.inicio)} días que no guardas una copia de tus datos.</p><div className="fila-botones"><Boton onClick={async () => { await exportarCopia(); await poner('copiaHecha', true) }}>Guardar copia</Boton><Boton v="texto" onClick={() => poner('copiaLuego', d.dia)}>Mañana</Boton></div></section>}
    {!d.areas.length && (tab === '' || tab === 'plan') && <section className="tarjeta nota"><p>Todavía no tienes un plan. Un test de 3 minutos te propone uno a tu medida.</p><div className="fila-botones"><Boton onClick={() => ir('test/1')}>Hacer el test</Boton></div></section>}
    {tab === 'plan' ? <Plan ruta={r.slice(1)} /> : tab === 'registrar' ? <Registrar /> : tab === 'vision' ? <Vision /> : tab === 'informe' ? <Informe ruta={r.slice(1)} /> : tab === 'ajustes' ? <Ajustes /> : <Hoy key={d.dia} />}</main>
    <nav className="tabs" aria-label="Apartados">{TABS.map(([k, t, i]) => <a key={k} href={'#/' + k} className={k === 'registrar' ? 'central' : undefined} aria-current={tab === k ? 'page' : undefined}><span><Icono n={i} /></span>{t}</a>)}</nav>
    {d.aj.pedirDatos && <DatosQueFaltan />}</>
}
function Bienvenida({ nombre, empezado }: { nombre: string; empezado: boolean }) {
  const instalada = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
  return <main className="bienvenida"><img src="./coliseo.svg" alt="" width="104" height="83" /><h1>{nombre}</h1><p>Tu plan del año, lo que haces cada día y lo que quieres conseguir, en un solo sitio.</p>
    {!instalada && <p className="aviso-instalar">Instálala antes de empezar. En iPhone, los datos de Safari no pasan a la app instalada.</p>}
    <Boton v="fuerte" onClick={() => ir('test/1')}>{empezado ? 'Seguir con el test' : 'Crear mi plan con un test'}</Boton><small className="bajo-boton">Unos 3 minutos. Podrás cambiarlo todo.</small>
    <Importar principal /><Boton v="texto" onClick={async () => { await poner('ultimaCopia', new Date().toLocaleDateString('sv')); await poner('inicio', new Date().toLocaleDateString('sv')) }}>Empezar con la app vacía</Boton><small>Todo se guarda solo en este dispositivo.</small></main>
}
function Candado({ pin, nombre, abrir }: { pin: { sal: string; hash: string }; nombre: string; abrir: () => void }) {
  const [v, set] = useState(''), [mal, setMal] = useState(false), [olvido, setOlvido] = useState(false)
  return <main className="bienvenida"><Icono n="candado" t={40} /><h1>{nombre}</h1><form onSubmit={async e => { e.preventDefault(); if (await hashPin(v, pin.sal) === pin.hash) abrir(); else { setMal(true); set('') } }}>
    <input className="pin" type="password" inputMode="numeric" autoComplete="off" autoFocus aria-label="PIN" value={v} onChange={e => { setMal(false); set(e.target.value.replace(/\D/g, '')) }} /><p className="error" role="alert">{mal && 'Ese PIN no es. Prueba otra vez.'}</p><Boton v="fuerte" type="submit" disabled={v.length < 4}>Entrar</Boton></form>
    <Boton v="texto" onClick={() => setOlvido(true)}>He olvidado el PIN</Boton>{olvido && <BorrarTodo sinCopia cerrar={() => setOlvido(false)} />}</main>
}

/** Pregunta una vez los valores que el plan trae vacíos. Todo se puede saltar. */
function DatosQueFaltan() {
  const d = useDatos(), [ms] = useState(() => d.metricas.filter(m => m.inicio == null || m.meta == null)), [ds] = useState(() => d.datos.filter(x => (x.grupo === 'gasto' && x.importe == null) || (x.grupo === 'dato' && !x.valor)))
  const [v, set] = useState<Record<string, any>>({}), cerrar = () => poner('pedirDatos', false)
  if (!ms.length && !ds.length) { cerrar(); return null }
  const num = (k: string, t: string) => <Campo key={k} t={t}><Numero valor={v[k]} poner={n => set(a => ({ ...a, [k]: n }))} /></Campo>, u = (m: Metrica) => m.unidad ? ` (${m.unidad})` : ''
  async function listo() {
    for (const m of ms) { const i = v['i' + m.id], g = v['m' + m.id]
      if (i != null || g != null) await guardar('metricas', { id: m.id, ...(i != null ? { inicio: i } : {}), ...(g != null ? { meta: g } : {}) }, 'Dato que faltaba')
      if (i != null && m.fuente === 'peso') await guardarRegistro({ tipo: 'peso', fecha: d.dia, datos: { valor: i } }) }
    for (const x of ds) if (v[x.id] != null && v[x.id] !== '') await guardar('datos', { id: x.id, ...(x.grupo === 'dato' ? { valor: v[x.id] } : { importe: v[x.id] }) } as Partial<Dato>)
    cerrar()
  }
  return <Hoja titulo="Datos que faltan" cerrar={cerrar} pie={<><Boton v="fuerte" onClick={listo}>Guardar</Boton><Boton v="texto" onClick={cerrar}>Ahora no</Boton></>}><p>Rellena solo lo que sepas. El resto lo tienes en Plan, dentro de Base.</p>
    {ms.map(m => <div className="par" key={m.id}>{m.inicio == null && num('i' + m.id, `${m.nombre} ahora${u(m)}`)}{m.meta == null && num('m' + m.id, `${m.nombre}, meta${u(m)}`)}</div>)}
    {ds.filter(x => x.grupo === 'gasto').length > 0 && <h3>Gastos al mes, en euros</h3>}<div className="par">{ds.filter(x => x.grupo === 'gasto').map(x => num(x.id, x.nombre))}</div>
    {ds.filter(x => x.grupo === 'dato').map(x => <Campo key={x.id} t={x.nombre}><input value={v[x.id] ?? ''} onChange={e => set({ ...v, [x.id]: e.target.value })} /></Campo>)}</Hoja>
}
