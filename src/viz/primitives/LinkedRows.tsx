import { elbow } from '../layout/elbow'
import { Art } from './common'
import { Tile, type Cell } from './ArrayStrip'
import { TONE, edge, ink } from '../../design/viz'

type Entry = { id: string; y: number }
type Row = { values: Entry[]; pos: number }

export function CascadeRows({ parent, left, right, dir }: { parent: Row; left: Row; right: Row; dir: string }) {
  const d = 37,
    w = Math.max(230, (parent.values.length + 1) * d + 40)
  const x = (row: Row, i: number) => w / 2 + (i + 1 - row.values.length / 2) * d
  return (
    <Art w={w} h={202} label="父向量下传到两个子向量">
      {[left, right].map((row, k) => {
        const active = dir === 'both' || dir === (k === 0 ? 'left' : 'right')
        return (
          <path
            key={k}
            d={elbow(x(parent, parent.pos), 101 + (k ? 16 : -16), x(row, row.pos), k ? 151 : 51, 0, 5)}
            fill="none"
            stroke={active ? ink : edge}
            strokeWidth={active ? 2 : 1.25}
            markerEnd="url(#viz-arrow)"
          />
        )
      })}
      {[left, parent, right].map((row, k) => (
        <g key={k}>
          <text x={12} y={37 + k * 68} fontSize={13}>
            {['左', '父', '右'][k]}
          </text>
          {[{ id: 'sentinel', y: -Infinity }, ...row.values].map(({ id, y }, i) => (
            <Tile
              key={id}
              x={x(row, i - 1)}
              y={33 + k * 68}
              w={32}
              h={30}
              cell={{
                id,
                value: i ? y : '−∞',
                link: i ? id : undefined,
                tone: row.pos === i - 1 ? (k === 1 ? 'key' : 'a') : 'default',
                ring: k === 1 && row.pos === i - 1 ? 'focus' : undefined,
              }}
            />
          ))}
        </g>
      ))}
    </Art>
  )
}

type Bucket = { index: number; key: number | null; state: string }
export function RehashRows({
  old,
  next,
  migrated,
  current,
}: {
  old: Bucket[]
  next: Bucket[]
  migrated: number[]
  current: number | null
}) {
  const cols = Math.min(14, Math.max(old.length, next.length)),
    d = 42
  const bottom = 48 + Math.ceil(old.length / cols) * 66 + 34
  const x = (i: number) => 37 + (i % cols) * d
  const at = (i: number, k: number) => (k ? bottom : 48) + 66 * Math.floor(i / cols)
  const entries: { x: number; y: number; cell: Cell }[] = []
  for (const [k, row] of [old, next].entries())
    for (const [i, b] of row.entries()) {
      if (b.key == null || (!k && migrated.includes(i))) continue
      entries.push({
        x: x(i),
        y: at(i, k),
        cell: {
          id: b.key,
          value: b.key,
          tone: k ? 'a' : 'default',
          ring: k && i === current ? 'focus' : undefined,
        },
      })
    }
  return (
    <Art label="重散列迁移" w={cols * d + 32} h={bottom + Math.ceil(next.length / cols) * 66}>
      {[old, next].map((row, k) => (
        <g key={k}>
          <text fontWeight="600" fontSize={13} x={36} y={at(0, k) - 31}>
            {k ? '新表' : '旧表'}
          </text>
          {row.map((b, i) => (
            <g key={i}>
              <rect
                width={36}
                height={36}
                rx={5}
                stroke={edge}
                fill={b.state === 'tombstone' ? 'url(#viz-hatch)' : TONE.muted.fill}
                x={x(i) - 18}
                y={at(i, k) - 18}
              />
              <text fontSize={11} x={x(i)} y={at(i, k) + 33}>
                {i}
              </text>
            </g>
          ))}
        </g>
      ))}
      {entries.map(({ x, y, cell }) => (
        <Tile key={cell.id} cell={cell} x={x} y={y} w={36} />
      ))}
    </Art>
  )
}
