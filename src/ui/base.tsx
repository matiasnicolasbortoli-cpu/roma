import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icono } from './Icono'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

type PB = ButtonHTMLAttributes<HTMLButtonElement> & { v?: 'fuerte' | 'suave' | 'texto' | 'peligro'; icono?: string }
export const Boton = ({ v = 'suave', icono, children, className, ...p }: PB) =>
  <button type="button" {...p} className={cx('boton', v, className)}>{icono && <Icono n={icono} t={20} />}{children}</button>
export const BIcono = ({ n, nombre, className, ...p }: { n: string; nombre: string } & ButtonHTMLAttributes<HTMLButtonElement>) =>
  <button type="button" aria-label={nombre} title={nombre} {...p} className={cx('bicono', className)}><Icono n={n} t={22} /></button>

export function Cabecera({ titulo, sub, atras, children }: { titulo: string; sub?: string; atras?: string; children?: ReactNode }) {
  return <header className="cabecera">
    {atras != null && <a className="bicono" href={'#/' + atras} aria-label="Volver atrás"><Icono n="atras" /></a>}
    <h1>{titulo}{sub && <small>{sub}</small>}</h1><div className="acciones">{children}</div>
  </header>
}
export function Segmentos<T extends string>({ valor, opciones, poner, nombre }: { valor: T | undefined; opciones: (T | [T, string])[]; poner: (v: T) => void; nombre: string }) {
  return <div className="segmentos" role="group" aria-label={nombre}>{opciones.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]
    return <button type="button" key={k} aria-pressed={valor === k} onClick={() => poner(k)}>{t}</button> })}</div>
}
export const Cifra = ({ n, u, t }: { n: ReactNode; u?: string; t: string }) => <div className="cifra"><span>{t}</span><b>{n}{u && <small> {u}</small>}</b></div>
export const Barra = ({ v, t }: { v: number | null; t: string }) => <div className="barra" role="img" aria-label={t}><i style={{ width: `${Math.round((v ?? 0) * 100)}%` }} /></div>
export const Vacio = ({ titulo, children }: { titulo: string; children?: ReactNode }) => <div className="vacio"><b>{titulo}</b>{children}</div>

/** Hoja que sube desde abajo. Se cierra con Escape, tocando fuera o con el botón atrás de Android. */
export function Hoja({ titulo, cerrar, children, pie }: { titulo: string; cerrar: () => void; children: ReactNode; pie?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), c = useRef(cerrar)
  c.current = cerrar
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    document.documentElement.classList.add('con-hoja')
    return () => { d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('con-hoja') }
  }, [])
  return createPortal(<dialog ref={ref} className="hoja" aria-label={titulo} onCancel={e => { if (e.target === ref.current) { e.preventDefault(); c.current() } }} onPointerDown={e => { if (e.target === ref.current) c.current() }}>
    <div className="hoja-dentro">
      <header><h2>{titulo}</h2><BIcono n="cerrar" nombre="Cerrar" onClick={cerrar} /></header>
      <div className="hoja-cuerpo">{children}</div>
      {pie && <footer>{pie}</footer>}
    </div>
  </dialog>, document.body)
}

export const Campo = ({ t, ayuda, children }: { t: string; ayuda?: string; children: ReactNode }) => <label className="campo"><span>{t}</span>{children}{ayuda && <small>{ayuda}</small>}</label>
/** Número con coma o punto decimal, cómodo con el teclado del móvil. */
export function Numero({ valor, poner, ...p }: { valor: number | null | undefined; poner: (n: number | null) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [t, setT] = useState(valor == null ? '' : String(valor).replace('.', ','))
  useEffect(() => { setT(a => leerNum(a) === (valor ?? null) ? a : valor == null ? '' : String(valor).replace('.', ',')) }, [valor])
  return <input {...p} inputMode="decimal" autoComplete="off" value={t} onChange={e => { const s = e.target.value.replace(/[^\d.,-]/g, ''); setT(s); poner(leerNum(s)) }} />
}
const leerNum = (s: string) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? n : null }

let avisar: (t: string, deshacer?: () => void) => void = () => {}
export const aviso = (t: string, deshacer?: () => void) => avisar(t, deshacer)
export function Avisos() {
  const [a, set] = useState<{ t: string; d?: () => void; k: number } | null>(null)
  useEffect(() => { avisar = (t, d) => set({ t, d, k: Date.now() }) }, [])
  useEffect(() => { if (a) { const t = setTimeout(() => set(null), a.d ? 5000 : 3000); return () => clearTimeout(t) } }, [a])
  return <div className="avisos" role="status">{a && <div key={a.k}>{a.t}{a.d && <button onClick={() => { a.d!(); set(null) }}>Deshacer</button>}</div>}</div>
}
