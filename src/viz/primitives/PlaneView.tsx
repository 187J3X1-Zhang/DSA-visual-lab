import { useContext } from 'react'
import { View, Art, useLink } from './common'
import { TONE, ink, edge } from '../../design/viz'
type Box = { x1: number; x2: number; y1: number; y2: number }
type Point = { x: number; y: number; id: string }
const x = (v: number) => 25 + v * 3.4,
  y = (v: number) => 365 - v * 3.4
export function PlaneView({
  points,
  query,
  hits = [],
  cuts = [],
  box,
  related = {},
}: {
  points: Point[]
  query?: Box
  hits?: Point[]
  box?: Box
  related?: Record<string, string[]>
  cuts?: { a: number; b: number; u: number; v: number; active: boolean }[]
}) {
  const { hover } = useContext(View),
    link = useLink()
  const rect = (b: Box) => ({ x: x(b.x1), y: y(b.y2), width: (b.x2 - b.x1) * 3.4, height: (b.y2 - b.y1) * 3.4 })
  return (
    <Art w={390} h={390} label="点集与查询范围" max={1}>
      {[0, 20, 40, 60, 80, 100].map((n) => (
        <g key={n} fontSize="11">
          <path d={`M${x(n)} 25V365M25 ${y(n)}H365`} fill="none" stroke="var(--color-line)" />
          <text x={11} y={y(n) + 3}>
            {n}
          </text>
          <text x={x(n)} y={380}>
            {n}
          </text>
        </g>
      ))}
      {cuts.map((c, i) => (
        <line
          key={i}
          x1={x(c.a)}
          x2={x(c.u)}
          y1={y(c.b)}
          y2={y(c.v)}
          stroke={c.active ? ink : edge}
          strokeWidth={c.active ? 2.5 : 1.3}
        />
      ))}
      {query && (
        <rect {...rect(query)} fill={TONE.a.solid} fillOpacity=".14" stroke={TONE.a.solid} strokeWidth={1.6} />
      )}
      {box && <rect {...rect(box)} fill="none" stroke={ink} strokeWidth={2} strokeDasharray="5 3" />}
      {points
        .filter((p) => Number.isFinite(p.x))
        .map((p) => (
          <g key={p.id} {...link(p.id)}>
            <circle
              cx={x(p.x)}
              cy={y(p.y)}
              r="5"
              stroke={ink}
              fill={hits.some((h) => h.id === p.id) ? TONE.done.solid : ink}
            />
            {(hover === p.id || related[hover]?.includes(p.id)) && (
              <circle cx={x(p.x)} cy={y(p.y)} r="9" stroke={ink} strokeWidth={2} fill="none" />
            )}
            <text x={x(p.x) + 10} y={y(p.y) - 6} fontSize="12">
              {p.id}
            </text>
          </g>
        ))}
    </Art>
  )
}
export function NumberLine({
  spans,
  point,
  active = [],
  centers = {},
}: {
  spans: [number, number, string][]
  point?: number
  active?: string[]
  centers?: Record<string, number>
}) {
  const { hover } = useContext(View),
    link = useLink()
  const mid = centers[hover]
  const v = spans.flatMap(([a, b]) => [a, b]).filter(Number.isFinite)
  if (point != null) v.push(point)
  const lo = Math.min(...v),
    hi = Math.max(...v),
    map = (n: number) => (Number.isFinite(n) ? 64 + (410 * (n - lo)) / (hi - lo || 1) : n < 0 ? 36 : 504)
  return (
    <Art w={540} h={spans.length * 26 + 64} label="区间与数轴">
      <path d="M30 32H512" stroke={edge} />
      {spans.map(([a, b, id], i) => (
        <g key={id} {...link(id)} transform={`translate(0 ${i * 26 + 56})`} fontSize={12}>
          <text x={14} y={4}>
            {id}
          </text>
          <path
            d={`M${map(a)} 0H${map(b)}`}
            stroke={active.includes(id) ? TONE.done.solid : TONE.a.solid}
            strokeWidth={hover === id ? 9 : 5}
            strokeLinecap="round"
          />
          <text x={map(a) - 18} y={4}>
            {Number.isFinite(a) ? a : '−∞'}
          </text>
          <text x={map(b) + 18} y={4}>
            {Number.isFinite(b) ? b : '+∞'}
          </text>
        </g>
      ))}
      {mid != null && (
        <path
          strokeDasharray="4 3"
          d={'M' + map(mid) + ' 27 v' + (spans.length * 26 + 30)}
          strokeWidth={2}
          stroke={TONE.key.solid}
        />
      )}
      {point != null && (
        <g>
          <text x={map(point)} y={21} fontSize={14}>
            {point}
          </text>
          <path stroke={ink} strokeWidth={2} d={`M${map(point)} 25v${spans.length * 26 + 32}`} />
        </g>
      )}
    </Art>
  )
}
