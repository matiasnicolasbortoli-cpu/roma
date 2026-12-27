import { useEffect, useRef, useState } from 'react'
import { num } from '../logica'
import { fCorta } from '../fechas'

function useAncho() {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(320)
  useEffect(() => { const o = new ResizeObserver(([e]) => set(e.contentRect.width)); o.observe(ref.current!); return () => o.disconnect() }, [])
  return [ref, Math.max(w, 160)] as const
}
const techo = (m: number) => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 5, 10].map(k => k * p).find(x => x >= m)! }

/** Barras de una sola serie. Al tocar una columna se ve su valor. */
export function Barras({ datos, unidad, titulo }: { datos: { et: string; v: number }[]; unidad: string; titulo: string }) {
  const [ref, w] = useAncho(), [sel, setSel] = useState(datos.length - 1)
  const H = 132, B = 22, max = techo(Math.max(...datos.map(d => d.v))), paso = (w - 26) / datos.length, an = Math.min(24, paso - 6)
  const y = (v: number) => 8 + (H - 8) * (1 - v / max), s = datos[sel] ?? datos.at(-1)!
  return <figure className="grafica" ref={ref as any}>
    <figcaption><span>{titulo}</span><b>{num(s.v)} {unidad}<small> · semana del {s.et}</small></b></figcaption>
    <svg width={w} height={H + B} role="img" aria-label={`${titulo}: ${datos.map(d => `${d.et}, ${num(d.v)}`).join('; ')}`} onPointerLeave={() => setSel(datos.length - 1)}>
      {[0, max / 2, max].map(v => <g key={v}><line x1="0" x2={w - 26} y1={y(v)} y2={y(v)} className="rejilla" /><text x={w} y={y(v) + 4} textAnchor="end">{num(v)}</text></g>)}
      {datos.map((d, i) => { const x = paso * i + (paso - an) / 2, t = y(d.v), h = H - t, r = Math.min(4, h)
        return <g key={i} onPointerEnter={() => setSel(i)} onPointerDown={() => setSel(i)}>
          <rect x={paso * i} y="0" width={paso} height={H + B} fill="transparent" />
          {d.v > 0 && <path className={sel === i ? 'marca sel' : 'marca'} d={`M${x},${H}v${-(h - r)}q0,${-r} ${r},${-r}h${an - 2 * r}q${r},0 ${r},${r}v${h - r}z`} />}
          {(i % 2 === datos.length % 2 || datos.length < 6 ? false : true) && <text x={paso * (i + .5)} y={H + 17} textAnchor="middle">{d.et}</text>}
        </g> })}
    </svg></figure>
}

/** Línea de una sola serie con meta opcional. */
export function Linea({ datos, unidad, titulo, meta }: { datos: { f: string; v: number }[]; unidad: string; titulo: string; meta?: number | null }) {
  const [ref, w] = useAncho(), [sel, setSel] = useState<number | null>(null)
  const H = 140, B = 22, D = 34, A = w - D
  const vs = [...datos.map(d => d.v), ...(meta != null ? [meta] : [])]
  let lo = Math.min(...vs), hi = Math.max(...vs)
  if (lo >= 0 && lo < hi * .6) lo = 0
  const m = (hi - lo || Math.abs(hi) || 1) * .1; hi += m; if (lo) lo -= m
  const x = (i: number) => datos.length === 1 ? A / 2 : 6 + (A - 12) * i / (datos.length - 1), y = (v: number) => 6 + (H - 6) * (1 - (v - lo) / (hi - lo))
  const i = sel ?? datos.length - 1, s = datos[i]
  const mover = (e: React.PointerEvent<SVGSVGElement>) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left
    setSel(Math.max(0, Math.min(datos.length - 1, Math.round((px - 6) / (A - 12) * (datos.length - 1)) || 0))) }
  return <figure className="grafica" ref={ref as any}>
    <figcaption><span>{titulo}</span><b>{num(s.v)} {unidad}<small> · {fCorta(s.f)}</small></b></figcaption>
    <svg width={w} height={H + B} role="img" aria-label={`${titulo}: ${datos.map(d => `${fCorta(d.f)}, ${num(d.v)}`).join('; ')}`} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}>
      <line x1="0" x2={A} y1={H} y2={H} className="rejilla" /><text x={w} y={H + 1} textAnchor="end">{num(lo)}</text>
      {meta != null && <><line x1="0" x2={A} y1={y(meta)} y2={y(meta)} className="meta" /><text x="0" y={y(meta) < 20 ? y(meta) + 14 : y(meta) - 5}>Meta {num(meta)}</text></>}
      <path className="linea" d={datos.map((d, k) => `${k ? 'L' : 'M'}${x(k)},${y(d.v)}`).join('')} />
      {sel != null && <line x1={x(i)} x2={x(i)} y1="0" y2={H} className="rejilla" />}
      <circle className="punto" cx={x(i)} cy={y(s.v)} r="5" />
      <text x="0" y={H + 17}>{fCorta(datos[0].f)}</text>{datos.length > 1 && <text x={A} y={H + 17} textAnchor="end">{fCorta(datos.at(-1)!.f)}</text>}
    </svg></figure>
}
