import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, porOrden } from './db'
import { hoy } from './fechas'
import { diasActivos, faseEn, indexar } from './logica'

async function cargar() {
  const [areas, acciones, fases, hitos, horizontes, tareas, listas, items, marcas, registros, metricas, vision, frases, datos, cambios, revisiones, notas, ajustes] = await db.transaction('r', db.tables, () => Promise.all([
    db.areas.toArray(), db.acciones.toArray(), db.fases.toArray(), db.hitos.toArray(), db.horizontes.toArray(), db.tareas.toArray(), db.listas.toArray(), db.items.toArray(), db.marcas.toArray(),
    db.registros.toArray(), db.metricas.toArray(), db.vision.toArray(), db.frases.toArray(), db.datos.toArray(), db.cambios.orderBy('ts').reverse().toArray(), db.revisiones.toArray(), db.notas.toArray(), db.ajustes.toArray()]))
  return {
    areas: porOrden(areas), acciones: porOrden(acciones), fases: [...fases].sort((a, b) => a.inicio.localeCompare(b.inicio)),
    hitos: [...hitos].sort((a, b) => a.fecha.localeCompare(b.fecha)), horizontes: porOrden(horizontes), tareas: porOrden(tareas), listas: porOrden(listas), items: porOrden(items),
    marcas, registros, metricas: porOrden(metricas), vision: porOrden(vision), frases: porOrden(frases), datos: porOrden(datos), cambios, revisiones, notas: [...notas].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    aj: Object.fromEntries(ajustes.map(a => [a.k, a.v])) as Record<string, any>,
  }
}
function calcular(d: Awaited<ReturnType<typeof cargar>>, dia: string) {
  const ix = indexar(d.marcas), inicio: string = d.aj.inicio ?? dia
  return { ...d, dia, ix, inicio, fase: faseEn(d.fases, dia), activos: diasActivos(d.marcas, d.registros), ctx: { fases: d.fases, ix, revisiones: d.revisiones, inicio } }
}
export type Datos = ReturnType<typeof calcular>
const Contexto = createContext<Datos>(null!)
export const useDatos = () => useContext(Contexto)

export function Proveedor({ children }: { children: ReactNode }) {
  const [dia, setDia] = useState(hoy())
  useEffect(() => { // si la app sigue abierta de un día para otro, cambia de día sola
    const f = () => setDia(hoy())
    const t = setInterval(f, 60_000); document.addEventListener('visibilitychange', f)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [])
  const d = useLiveQuery(cargar)
  const v = useMemo(() => d && calcular(d, dia), [d, dia])
  return v ? <Contexto value={v}>{children}</Contexto> : <div className="arranque"><img src="./coliseo.svg" alt="" width="104" height="83" /><b>Roma</b></div>
}

export function useRuta() {
  const [h, set] = useState(location.hash)
  useEffect(() => { const f = () => { set(location.hash); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
}
export const ir = (r: string) => { location.hash = '/' + r }
