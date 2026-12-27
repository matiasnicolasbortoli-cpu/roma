// Fechas como texto AAAA-MM-DD en hora local: así un día es siempre el mismo día.
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const deIso = (s: string) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12) }
export const hoy = () => iso(new Date())
export const sumar = (s: string, dias: number) => { const d = deIso(s); d.setDate(d.getDate() + dias); return iso(d) }
export const sumarMeses = (s: string, n: number) => { const d = deIso(s); return iso(new Date(d.getFullYear(), d.getMonth() + n, 1, 12)) }
export const dif = (a: string, b: string) => Math.round((deIso(a).getTime() - deIso(b).getTime()) / 864e5)
export const lunes = (s: string) => sumar(s, -((deIso(s).getDay() + 6) % 7))
export const mes = (s: string) => s.slice(0, 7)
export const finDeMes = (s: string) => { const d = deIso(s); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)) }
export const rango = (desde: string, hasta: string) => { const r: string[] = []; for (let d = desde; d <= hasta; d = sumar(d, 1)) r.push(d); return r }

const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('es-ES', o); return (s: string) => x.format(deIso(s)) }
export const fLarga = f({ weekday: 'long', day: 'numeric', month: 'long' })
export const fCorta = f({ day: 'numeric', month: 'short' })
export const fMedia = f({ day: 'numeric', month: 'short', year: 'numeric' })
export const fMes = f({ month: 'long', year: 'numeric' })
export const fMesCorto = f({ month: 'short' })
export const mayus = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const relativa = (s: string) => {
  const n = dif(s, hoy())
  if (n === 0) return 'hoy'
  if (n === 1) return 'mañana'
  if (n === -1) return 'ayer'
  return n > 0 ? `en ${n} días` : `hace ${-n} días`
}
