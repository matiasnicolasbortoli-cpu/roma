import { useEffect, useState } from 'react'
import { db } from '../db'

// Las fotos se leen solo cuando hacen falta. El mural usa la versión pequeña; el carrete, la grande.
const urls = new Map<string, Promise<string | undefined>>()
const url = (id: string, mini: boolean) => {
  const k = id + (mini ? '|m' : '')
  let p = urls.get(k)
  if (!p) urls.set(k, p = db.imagenes.get(id).then(i => i && URL.createObjectURL(new Blob([mini ? i.mini : i.datos], { type: i.mime }))))
  return p
}
export const olvidarImagenes = () => { for (const p of urls.values()) p.then(u => u && URL.revokeObjectURL(u)); urls.clear() }
export function useImagen(id?: string, mini = true) {
  const [u, set] = useState<string>()
  useEffect(() => { let vivo = true; set(undefined); if (id) url(id, mini).then(x => vivo && set(x)); return () => { vivo = false } }, [id, mini])
  return u
}
