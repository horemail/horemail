import { useState } from 'react'

export interface Point {
  label: string
  value: number
}

const niceMax = (v: number) => {
  if (v <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(v))
  return Math.ceil(v / (step / 2)) * (step / 2)
}

/** Grafik SVG ringan: garis (area) atau batang, dengan nilai saat disorot/fokus. */
export function Chart({ data, type, color, label }: { data: Point[]; type: 'area' | 'bar'; color: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...data.map((d) => d.value), 1))
  const W = 100
  const H = 40
  const slot = W / data.length
  const x = (i: number) => slot * i + slot / 2
  const y = (v: number) => H - (v / max) * (H - 2)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.value)}`).join(' ')
  const active = hover ?? data.length - 1
  return (
    <figure>
      <figcaption className="mb-2 flex items-baseline justify-between gap-2 text-xs text-muted">
        <span>{data[active]!.label}</span>
        <span className="font-display text-base font-extrabold text-ink tabular-nums">{data[active]!.value}</span>
      </figcaption>
      <div className="flex gap-2">
        <div className="flex h-32 flex-col justify-between text-right text-[10px] text-muted tabular-nums">
          <span>{max}</span><span>{max / 2}</span><span>0</span>
        </div>
        <div className="relative h-32 min-w-0 flex-1">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="size-full overflow-visible" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
            {[1, H / 2 + 1, H].map((gy) => <line key={gy} x1="0" x2={W} y1={gy} y2={gy} stroke="var(--line)" vectorEffect="non-scaling-stroke" />)}
            {type === 'bar'
              ? data.map((d, i) => <rect key={i} x={x(i) - slot * 0.32} width={slot * 0.64} y={y(d.value)} height={H - y(d.value)} rx="0.6" fill={color} opacity={i === active ? 1 : 0.55} />)
              : (
                <>
                  <path d={`${line} L${x(data.length - 1)},${H} L${x(0)},${H} Z`} fill={color} opacity="0.14" />
                  <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </>
              )}
          </svg>
          {type === 'area' && (
            <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface" style={{ left: `${x(active)}%`, top: `${(y(data[active]!.value) / H) * 100}%`, background: color }} />
          )}
          <div className="absolute inset-0 flex" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => <button key={i} type="button" aria-label={`${d.label}: ${d.value}`} className="h-full flex-1 cursor-crosshair" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} />)}
          </div>
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-7 text-[10px] text-muted">
        <span>{data[0]!.label}</span><span>{data[Math.floor(data.length / 2)]!.label}</span><span>{data[data.length - 1]!.label}</span>
      </div>
    </figure>
  )
}

export function BarList({ items, color }: { items: Point[]; color: string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li key={it.label} className="text-xs">
          <div className="mb-0.5 flex justify-between gap-2"><span className="truncate">{it.label}</span><b className="tabular-nums">{it.value}</b></div>
          <div className="h-1.5 rounded-full bg-surface-2"><div className="h-full rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  )
}
