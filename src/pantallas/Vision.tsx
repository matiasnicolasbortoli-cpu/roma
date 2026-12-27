import { useEffect, useRef, useState } from 'react'
import { useDatos } from '../datos'
import { poner, type Vision as V } from '../db'
import { anadirFotos, fotosDe, leerArchivo } from '../copias'
import { borrar, guardar, reordenar } from '../mutaciones'
import { aviso, BIcono, Boton, Cabecera, Campo, cx, Hoja, Segmentos } from '../ui/base'
import { Icono } from '../ui/Icono'
import { useImagen } from '../ui/imagen'
import { Chips } from './Registrar'

const PLAZOS = ['2027', '3 años', '10 años']
const encuadre = (v: Pick<V, 'x' | 'y' | 'zoom'>) => ({ objectPosition: `${v.x}% ${v.y}%`, transform: `scale(${v.zoom})`, transformOrigin: `${v.x}% ${v.y}%` })

export function Vision() {
  const d = useDatos(), [filtro, setFiltro] = useState<string>(), [ed, setEd] = useState<Partial<V> | null>(null), [pase, setPase] = useState<{ n: number; solo?: boolean } | null>(null), [org, setOrg] = useState(false), [prog, setProg] = useState('')
  const fotos = useRef<HTMLInputElement>(null), archivo = useRef<HTMLInputElement>(null)
  const todas = d.vision.filter(v => v.estado !== 'archivada')
  const areas = d.areas.filter(a => todas.some(v => v.areaId === a.id)), plazos = PLAZOS.filter(p => todas.some(v => v.plazo === p))
  const xs = filtro ? todas.filter(v => v.plazo === filtro || v.areaId === filtro) : todas
  async function subir(fs: { blob: Blob; titulo?: string }[]) {
    setProg(`Guardando ${fs.length === 1 ? 'la foto' : `0 de ${fs.length}`}`)
    const r = await anadirFotos(fs, n => setProg(`Guardando ${n} de ${fs.length}`)); setProg('')
    aviso(r.fallos ? `${r.n} añadidas. ${r.fallos} no se han podido abrir.` : r.n === 1 ? 'Foto añadida' : `${r.n} fotos añadidas`)
  }
  async function importar(f?: File) {
    if (!f) return
    try { const l = await leerArchivo(f); if (l.clase !== 'imagenes') throw new Error('Este archivo no es una carpeta de fotos preparada. Las copias se importan en Ajustes.'); await subir(fotosDe(l)) } catch (e: any) { setProg(''); aviso(e.message) }
  }
  const entradas = <><input ref={fotos} type="file" accept="image/*" multiple hidden onChange={e => { const f = [...e.target.files!]; e.target.value = ''; if (f.length) subir(f.map(blob => ({ blob }))) }} />
    <input ref={archivo} type="file" accept=".zip,application/zip" hidden onChange={e => { const f = e.target.files![0]; e.target.value = ''; importar(f) }} /></>
  return <>
    <Cabecera titulo="Visión">{todas.length > 0 && <><BIcono n="orden" nombre={org ? 'Terminar de mover' : 'Mover imágenes'} aria-pressed={org} onClick={() => { setOrg(!org); setFiltro(undefined) }} /><BIcono n="play" nombre="Pasar a pantalla completa" onClick={() => setPase({ n: 0, solo: true })} disabled={!xs.length} /></>}<BIcono n="foto" nombre="Subir fotos" onClick={() => fotos.current!.click()} /></Cabecera>
    {entradas}{prog && <p className="progreso" role="status">{prog}</p>}
    {!todas.length ? <div className="vision-vacia"><div className="huecos" aria-hidden><i /><i /><i /><i /></div><h2>¿Cómo se ve la vida que quieres?</h2><p>Sube fotos de lo que sueñas conseguir. Serán lo primero que veas al abrir la app.</p>
      <Boton v="fuerte" icono="foto" onClick={() => fotos.current!.click()}>Subir mis primeras fotos</Boton><Boton v="texto" onClick={() => setEd({ clase: 'texto', tam: 'ancha' })}>Escribir una frase</Boton></div>
      : <>{(plazos.length > 0 || areas.length > 0) && !org && <div className="filtros"><button aria-pressed={!filtro} onClick={() => setFiltro(undefined)}>Todo</button>{plazos.map(p => <button key={p} aria-pressed={filtro === p} onClick={() => setFiltro(p)}>{p}</button>)}{areas.map(a => <button key={a.id} aria-pressed={filtro === a.id} onClick={() => setFiltro(a.id)}>{a.nombre}</button>)}</div>}
        {org && <p className="margen suave">Arrastra cada imagen a su sitio.</p>}
        <Mural xs={xs} org={org} tocar={v => setPase({ n: xs.indexOf(v) })} />
        <div className="margen fila-botones"><Boton icono="mas" onClick={() => setEd({ clase: 'texto', tam: 'ancha' })}>Frase o nota</Boton></div></>}
    <div className="margen"><Boton v="texto" onClick={() => archivo.current!.click()}>Importar fotos preparadas en el ordenador (.zip)</Boton></div>
    {ed && <EditarVision x={ed} cerrar={() => setEd(null)} />}
    {pase && <Carrete xs={xs} desde={pase.n} solo={pase.solo} cerrar={() => setPase(null)} />}
  </>
}

/** Mosaico de dos columnas sin huecos: antes de una pieza ancha y al final, la columna corta se estira. */
function colocar(xs: V[]) {
  const alto = [0, 0], ult: (number | null)[] = [null, null]
  const r = xs.map(() => ({ c: 1, n: 1, f: 0, h: 0 }))
  const igualar = () => {
    const c = alto[0] < alto[1] ? 0 : 1, falta = alto[1 - c] - alto[c]
    if (falta) { const u = ult[c]; if (u != null) r[u].h += falta; else r[ult[1 - c]!].n = 2 }
    alto[0] = alto[1] = Math.max(...alto); ult[0] = ult[1] = null
  }
  xs.forEach((v, i) => {
    const h = v.tam === 'alta' ? 6 : v.tam === 'grande' ? 8 : 4
    if (v.tam === 'ancha' || v.tam === 'grande') { igualar(); r[i] = { c: 1, n: 2, f: alto[0], h }; alto[0] = alto[1] += h }
    else { const c = alto[1] < alto[0] ? 1 : 0; r[i] = { c: c + 1, n: 1, f: alto[c], h }; alto[c] += h; ult[c] = i }
  })
  igualar()
  return r.map(p => ({ gridColumn: `${p.n === 2 ? 1 : p.c} / span ${p.n}`, gridRow: `${p.f + 1} / span ${p.h}` }))
}
function Mural({ xs, org, tocar }: { xs: V[]; org: boolean; tocar: (v: V) => void }) {
  const [orden, setOrden] = useState<string[] | null>(null), [mov, setMov] = useState<string | null>(null), ultimo = useRef('')
  const lista = orden ? orden.map(id => xs.find(x => x.id === id)).filter((x): x is V => !!x) : xs
  const sitios = colocar(lista)
  useEffect(() => { setOrden(null) }, [xs])
  const mover = (e: React.PointerEvent) => {
    if (!mov) return
    if (e.clientY < 90) scrollBy(0, -12); else if (e.clientY > innerHeight - 130) scrollBy(0, 12)
    const sobre = document.elementsFromPoint(e.clientX, e.clientY).map(x => (x as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id).find(x => x && x !== mov)
    if (!sobre) { ultimo.current = ''; return }
    if (sobre === ultimo.current) return // evita que dos piezas se intercambien sin parar
    ultimo.current = sobre
    const o = lista.map(x => x.id), a = o.indexOf(mov), b = o.indexOf(sobre)
    o.splice(a, 1); o.splice(b, 0, mov); setOrden(o)
  }
  const soltar = () => { if (mov) { setMov(null); ultimo.current = ''; if (orden) reordenar('vision', orden) } }
  return <div className={cx('mural', org && 'moviendo')} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
    {lista.map((v, i) => <Pieza key={v.id} v={v} style={sitios[i]} mov={mov === v.id} onPointerDown={e => { if (org) { e.currentTarget.releasePointerCapture?.(e.pointerId); setMov(v.id) } }} onClick={() => !org && tocar(v)} />)}</div>
}
function Pieza({ v, mov, ...p }: { v: V; mov: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const u = useImagen(v.clase === 'imagen' ? v.id : undefined), t = v.titulo || v.frase
  return <button {...p} data-id={v.id} className={cx('pieza', v.clase, mov && 'mov')} aria-label={t || 'Imagen sin título'}>
    {v.clase === 'imagen' ? <>{u && <img src={u} alt="" style={encuadre(v)} draggable={false} />}{t && <span className="banda"><b>{t}</b></span>}</> : <span className="frase"><b>{v.frase}</b>{v.titulo}</span>}</button>
}

function EditarVision({ x, cerrar }: { x: Partial<V>; cerrar: () => void }) {
  const d = useDatos(), [v, set] = useState<Partial<V>>({ x: 50, y: 50, zoom: 1, ...x }), [seguro, setSeguro] = useState(false), u = useImagen(x.clase === 'imagen' ? x.id : undefined, false)
  const pon = (y: Partial<V>) => set(a => ({ ...a, ...y })), nuevo = !x.id, foto = x.clase === 'imagen', arr = useRef<{ x: number; y: number } | null>(null)
  const i = d.vision.findIndex(a => a.id === x.id), esPortada = d.aj.portada === x.id
  const LIM = (n: number) => Math.max(0, Math.min(100, n))
  const paso = (p: number) => { const o = d.vision.map(a => a.id);[o[i], o[i + p]] = [o[i + p], o[i]]; reordenar('vision', o) }
  return <Hoja titulo={foto ? 'Imagen' : 'Frase o nota'} cerrar={cerrar} pie={<Boton v="fuerte" disabled={!foto && !v.frase?.trim()} onClick={async () => { await guardar('vision', v); aviso('Guardado'); cerrar() }}>Guardar</Boton>}>
    {foto && <><div className={cx('recorte', v.tam)} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); arr.current = { x: e.clientX, y: e.clientY } }} onPointerUp={() => { arr.current = null }} onPointerCancel={() => { arr.current = null }}
      onPointerMove={e => { if (!arr.current) return; const r = e.currentTarget.getBoundingClientRect(), dx = e.clientX - arr.current.x, dy = e.clientY - arr.current.y; arr.current = { x: e.clientX, y: e.clientY }
        set(a => ({ ...a, x: LIM(a.x! - dx / r.width * 130 / a.zoom!), y: LIM(a.y! - dy / r.height * 130 / a.zoom!) })) }}>{u && <img src={u} alt="" style={encuadre(v as V)} draggable={false} />}</div>
      <label className="campo"><span>Ampliar. Arrastra la foto para encuadrarla.</span><input type="range" min="1" max="4" step="0.05" value={v.zoom} onChange={e => pon({ zoom: Number(e.target.value) })} /></label></>}
    <div className="campo"><span>Tamaño en el mural</span><Segmentos nombre="Tamaño" valor={v.tam} opciones={[['normal', 'Pequeña'], ['alta', 'Alta'], ['ancha', 'Ancha'], ['grande', 'Grande']]} poner={tam => pon({ tam })} /></div>
    <Campo t={foto ? 'Frase' : 'Texto'}><textarea rows={foto ? 2 : 4} value={v.frase ?? ''} onChange={e => pon({ frase: e.target.value })} /></Campo>
    <Campo t={foto ? 'Título' : 'Firma o detalle (opcional)'}><input value={v.titulo ?? ''} onChange={e => pon({ titulo: e.target.value })} /></Campo>
    <div className="campo"><span>Plazo</span><Chips opc={PLAZOS} valor={v.plazo} poner={p => pon({ plazo: p === v.plazo ? undefined : p })} /></div>
    <Campo t="Área"><select value={v.areaId ?? ''} onChange={e => pon({ areaId: e.target.value || undefined })}><option value="">Ninguna</option>{d.areas.filter(a => a.estado !== 'archivada').map(a => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></Campo>
    {!nuevo && <div className="fila-botones">{foto && <Boton aria-pressed={esPortada} onClick={() => { poner('portada', esPortada ? null : x.id); aviso(esPortada ? 'Quitada de Hoy' : 'Será la primera en Hoy') }}>{esPortada ? 'Quitar de Hoy' : 'Poner la primera en Hoy'}</Boton>}
      <Boton icono="subir" disabled={i < 1} onClick={() => paso(-1)}>Antes</Boton><Boton icono="bajar" disabled={i >= d.vision.length - 1} onClick={() => paso(1)}>Después</Boton>
      <Boton v="peligro" onClick={async () => { if (!seguro) return setSeguro(true); await borrar('vision', x); if (esPortada) await poner('portada', null); aviso('Borrada'); cerrar() }}>{seguro ? 'Sí, borrar para siempre' : 'Borrar'}</Boton></div>}
  </Hoja>
}

/** Carrete a pantalla completa: se pasa con el dedo y también puede avanzar solo. */
export function Carrete({ xs, desde, solo, cerrar }: { xs: V[]; desde: number; solo?: boolean; cerrar: () => void }) {
  const [i, setI] = useState(desde), [auto, setAuto] = useState(!!solo), [ed, setEd] = useState(false), ref = useRef<HTMLDialogElement>(null), tira = useRef<HTMLDivElement>(null)
  const ira = (n: number, suave = true) => { const t = tira.current!; t.scrollTo({ left: n * t.clientWidth, behavior: suave ? 'smooth' : 'instant' }) }
  useEffect(() => { const r = ref.current!; r.showModal(); ira(desde, false); return () => r.close() }, [])
  useEffect(() => {
    if (!auto) return
    let w: any, vivo = true
    ;(navigator as any).wakeLock?.request('screen').then((x: any) => { vivo ? w = x : x.release() }).catch(() => {})
    return () => { vivo = false; w?.release() }
  }, [auto])
  useEffect(() => { if (!auto || ed || xs.length < 2) return; const t = setTimeout(() => ira((i + 1) % xs.length), 7000); return () => clearTimeout(t) }, [i, auto, ed, xs.length])
  useEffect(() => { if (!xs.length) cerrar() }, [xs.length])
  const v = xs[Math.min(i, xs.length - 1)]
  if (!v) return <dialog ref={ref} />
  return <dialog ref={ref} className="carrete" aria-label="Fotos a pantalla completa" onCancel={e => { if (e.target === ref.current) { e.preventDefault(); cerrar() } }}
    onKeyDown={e => { if (e.key === 'ArrowRight') ira(Math.min(i + 1, xs.length - 1)); if (e.key === 'ArrowLeft') ira(Math.max(i - 1, 0)) }}>
    <div className="tira" ref={tira} tabIndex={0} aria-label="Desliza para pasar de foto" onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{xs.map((x, k) => <Escena key={x.id} v={x} cerca={Math.abs(k - i) <= 1} />)}</div>
    <div className="mandos"><button aria-label="Cerrar" onClick={cerrar}><Icono n="cerrar" /></button><span>{i + 1} de {xs.length}</span>
      {xs.length > 1 && <button aria-label={auto ? 'Pausar' : 'Pasar solas'} onClick={() => setAuto(!auto)}><Icono n={auto ? 'pausa' : 'play'} /></button>}<button aria-label="Editar" onClick={() => setEd(true)}><Icono n="editar" /></button></div>
    {ed && <EditarVision x={v} cerrar={() => setEd(false)} />}
  </dialog>
}
function Escena({ v, cerca }: { v: V; cerca: boolean }) {
  const d = useDatos(), u = useImagen(cerca && v.clase === 'imagen' ? v.id : undefined, false), area = d.areas.find(a => a.id === v.areaId)?.nombre, pie = [v.plazo, area].filter(Boolean).join(' · ')
  return <div className={cx('escena', v.clase)}>{u && <img src={u} alt={v.titulo ?? ''} />}{(v.frase || v.titulo || pie) && <div className="banda"><b>{v.clase === 'texto' ? v.frase : v.titulo || v.frase}</b>{v.clase === 'texto' ? v.titulo && <span>{v.titulo}</span> : v.titulo && v.frase && <span>{v.frase}</span>}{pie && <small>{pie}</small>}</div>}</div>
}
