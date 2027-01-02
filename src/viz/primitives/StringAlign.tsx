import { motion } from 'motion/react'
import { Art, Arrow, useMove } from './common'
import { Tile } from './ArrayStrip'
import { TONE } from '../../design/viz'
export function StringAlign({
  text = [],
  pattern,
  offset = 0,
  at,
  j,
  fail = false,
  table,
  tag = 'next',
  jump,
  match = 0,
}: {
  text?: string[]
  pattern: string[]
  offset?: number
  at?: number
  j?: number
  fail?: boolean
  table?: (number | null)[]
  tag?: string
  jump?: number
  match?: number
}) {
  const move = useMove(),
    d = 36,
    x = (i: number) => 70 + d * i
  const oldOffset = fail && at != null && j != null ? at - j : offset
  const shifted = fail && oldOffset !== offset
  const color = fail ? 'error' : 'done'
  const w = x(Math.max(text.length, pattern.length + offset)) + 16
  return (
    <Art w={w} h={table ? 254 : shifted ? 200 : 162} label="字符对齐和比较">
      {text.map((v, i) => (
        <g key={'t' + i}>
          <text x={x(i)} y={18} fontSize={12}>
            {i}
          </text>
          <Tile
            w={32}
            x={x(i)}
            y={47}
            cell={{
              id: i,
              value: v,
              tone: i === at ? color : i >= offset && i < offset + match ? 'done' : undefined,
              ring: i === at ? 'focus' : undefined,
            }}
          />
        </g>
      ))}
      {at != null && <path stroke={TONE[color].solid} strokeWidth="2" d={`M${x(at)} 69v20`} />}
      <g fontSize={12}>
        <text x={25} y={51}>
          {text.length ? 'T' : 'j'}
        </text>
        <text x={25} y={shifted ? 149 : 115}>
          P
        </text>
        {table && (
          <text x={25} y={shifted ? 196 : 163}>
            {tag}
          </text>
        )}
      </g>
      {shifted && (
        <g>
          <Tile
            x={x(at!)}
            y={101}
            w={28}
            cell={{ id: 'miss', value: pattern[j!], tone: 'error', ring: 'compare' }}
          />
          <text x={x(at!) + 36} y={105} fontSize="12" fill={TONE.error.text}>
            失配
          </text>
        </g>
      )}
      <motion.g initial={false} animate={{ x: offset * d, y: shifted ? 34 : 0 }} transition={move}>
        {pattern.map((v, i) => (
          <g key={'p' + i}>
            {!text.length && (
              <text x={x(i)} y={54} fontSize="13">
                {i}
              </text>
            )}
            <Tile
              w={32}
              x={x(i)}
              y={110}
              cell={{
                id: i,
                value: v,
                tone: i === j && !shifted ? color : i < match ? 'done' : 'default',
                ring: i === (shifted ? jump : j) ? 'compare' : undefined,
              }}
            />
          </g>
        ))}
        {table?.map((v, i) => (
          <Tile
            key={'n' + i}
            w={32}
            x={x(i)}
            y={159}
            cell={{ id: i, value: v ?? '·', tone: i === j ? 'key' : 'muted' }}
          />
        ))}
        {jump != null && j != null && jump !== j && (
          <g transform="translate(0 360) scale(1 -1)">
            <Arrow x={x(j)} u={x(jump)} y={179} v={179} />
          </g>
        )}
      </motion.g>
    </Art>
  )
}
