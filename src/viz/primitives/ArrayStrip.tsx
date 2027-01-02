import { useContext, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Art, Arrow, View, RingMark, useLink, useMove } from './common'
import { ink, TONE, type Ring, type Tone } from '../../design/viz'
export type Value = string | number | null
export interface Cell {
  id: string | number
  value: Value
  tag?: string
  tone?: Tone
  ring?: Ring
  changed?: boolean
  link?: string
}
type Slot = Cell | Value
export type Span = [number, number, string, Tone?]
type Ptr = Record<string, number | null | undefined>
export function cells(a: Value[], style: (i: number) => Partial<Cell> = () => ({})): Cell[] {
  const counts = new Map<Value, number>()
  return a.map((value, i) => {
    let rank = counts.get(value) ?? 0
    counts.set(value, rank + 1)
    return { id: String(value) + '-' + rank, value, ...style(i) }
  })
}
export function Tile({
  cell: c,
  w = 48,
  h = w,
  x,
  y,
}: {
  cell: Cell
  w?: number
  h?: number
  x: number
  y: number
}) {
  const move = useMove(),
    { hover } = useContext(View),
    link = useLink()
  const t = TONE[c.tone ?? 'default'],
    ring = c.link && hover === c.link ? 'focus' : c.ring
  return (
    <motion.g
      initial={false}
      animate={{ x, y: y - (ring === 'focus' ? 4 : 0) }}
      transition={move}
      {...(c.link ? link(c.link) : {})}
      data-active={ring === 'focus' || undefined}
    >
      <rect
        className={c.changed ? 'flash' : ''}
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={Math.min(8, h * 0.16)}
        fill={c.tone === 'muted' ? 'url(#viz-hatch)' : t.fill}
        stroke={t.stroke}
        strokeWidth="1.5"
        strokeDasharray={c.value == null ? '4 3' : undefined}
      />
      <text
        dy=".35em"
        fontSize={Math.min(17, h * 0.46, (w * 1.38) / (String(c.value ?? '').length + (c.tag ? 1 : 0)))}
        fontWeight={600}
        fill={t.text}
      >
        {c.value ?? '空'}
        {c.tag && (
          <tspan fontSize="11" dy="5">
            {c.tag}
          </tspan>
        )}
      </text>
      <RingMark w={w} h={h} r={8} ring={ring} />
    </motion.g>
  )
}
export function RangeBracket({
  x,
  u,
  y,
  label,
  tone = 'default',
}: {
  x: number
  u: number
  y: number
  label: string
  tone?: Tone
}) {
  return (
    <g stroke={TONE[tone].solid} strokeWidth={1.5} fill="none">
      <path d={`M${x} ${y} v6 H${u} v-6`} />
      <text stroke="none" fill={TONE[tone].text} fontSize={12} x={(x + u) / 2} y={y + 23}>
        {label}
      </text>
    </g>
  )
}
export function Pointer({ x, y, label }: { x: number; y: number; label: string }) {
  const w = Math.max(28, label.length * 7 + 12)
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} fill={ink}>
      <path strokeWidth={1.75} d="M0 4V20M-4 9L0 4L4 9" fill="none" />
      <rect x={-w / 2} y={20} width={w} height={21} rx={5} fill="var(--color-surface)" />
      <text stroke="none" className="mono" y={34} fontSize={12} fontWeight={600}>
        {label}
      </text>
    </g>
  )
}
interface RowProps {
  cut?: number
  items: Slot[]
  pointers?: Ptr
  spans?: Span[]
  held?: Cell
  move?: [number, number, string?]
  size?: number
  cols?: number
  indices?: boolean
  label?: string
  extra?: ReactNode
  arrows?: number[]
}
export function ArrayStrip({
  items,
  pointers = {},
  spans = [],
  held,
  move,
  size,
  cols = items.length || 1,
  indices = true,
  label = '数组',
  extra,
  arrows = [],
  cut,
}: RowProps) {
  const n = items.length,
    w = size ?? (n <= 10 ? 56 : n <= 16 ? 48 : 36),
    d = w + 6
  const grouped = new Map<number, string[]>()
  for (const [s, i] of Object.entries(pointers))
    if (i != null && i >= 0 && i <= n) grouped.set(i, [...(grouped.get(i) ?? []), s])
  const ptr = grouped.size > 0,
    head = held ? 104 : move || arrows.length ? 62 : indices ? 25 : 10
  const h = w + (ptr ? 50 : 8) + (spans.length ? 32 : 0) + (indices ? 26 : 4)
  const x = (i: number) => 30 + w / 2 + (i % cols) * d,
    y = (i: number) => head + w / 2 + Math.floor(i / cols) * h
  const data = items.map((c, i): Cell => (typeof c === 'object' && c !== null ? c : { id: 'slot' + i, value: c }))
  const placed = data.map((c, i) => ({ c, x: x(i), y: y(i) }))
  if (held) placed.push({ c: held, x: x(0), y: w / 2 + 4 })
  return (
    <Art
      w={cols * d + 54 + (grouped.has(n) ? 42 : 0)}
      h={head + Math.max(1, Math.ceil(n / cols)) * h - (indices ? 14 : 0)}
      label={label}
    >
      {indices &&
        items.map((_, i) => (
          <text key={'i' + i} x={x(i)} y={y(i) - w / 2 - 11} fill="var(--color-ink-3)" fontSize={12}>
            {i}
          </text>
        ))}
      {held && (
        <>
          <path stroke="var(--edge)" d={`M${x(0)} ${w + 6}v22`} strokeDasharray="3 3" />
          <text x={x(0) + w / 2 + 24} y={w / 2 + 9} fontSize="13">
            暂存
          </text>
        </>
      )}
      {placed.map(({ c, x, y }) => (
        <Tile key={c.id} cell={c} w={w} x={x} y={y} />
      ))}
      {cut != null && (
        <path stroke={TONE.key.solid} strokeWidth={2.4} d={'M' + (27 + d * cut) + ' 3V' + (head + w + 8)} />
      )}
      {spans.map(
        ([a, b, s, t]) =>
          b > a &&
          a >= 0 &&
          b <= n && (
            <RangeBracket
              key={s + a}
              x={x(a) - w / 2}
              u={x(b - 1) + w / 2}
              y={y(0) + w / 2 + 9}
              tone={t}
              label={s + ' · ' + (b - a)}
            />
          ),
      )}
      {[...grouped].map(([i, names]) => (
        <Pointer
          key={i}
          x={i === n ? x(i - 1) + d : x(i)}
          y={y(Math.min(n - 1, i)) + w / 2 + (spans.length ? 35 : 4)}
          label={names.join(' ')}
        />
      ))}
      {move && move[0] !== move[1] && (
        <Arrow
          x={x(move[0])}
          y={y(0) - w / 2 - 21}
          u={x(move[1])}
          v={y(0) - w / 2 - 21}
          label={move[2]}
          swap={move[2] === '交换'}
        />
      )}
      {arrows
        .slice(1)
        .map(
          (i, j) =>
            i !== arrows[j] && (
              <Arrow key={j} x={x(arrows[j])} y={head - 18} u={x(i)} v={head - 18} label={String(j + 1)} />
            ),
        )}
      {extra}
    </Art>
  )
}
export const GridView = ArrayStrip
export const BucketStrip = ArrayStrip
