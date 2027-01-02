import { useContext } from 'react'
import { motion } from 'motion/react'
import { elbow } from '../layout/elbow'
import { TONE, edge, paper } from '../../design/viz'
import { Art, RingMark, useLink, useMove, View } from './common'
import { Tile } from './ArrayStrip'
import { layout, type Id, type Branch } from '../layout/tree'
export type { Branch } from '../layout/tree'
export function TreeView({
  nodes,
  root,
  inorder = false,
  compact,
  label = '树结构',
  transfers = [],
  ranks,
}: {
  nodes: Branch[]
  root?: Id | null
  inorder?: boolean
  compact?: boolean
  label?: string
  transfers?: { fromNodeId: Id; toNodeId: Id }[]
  ranks?: Map<Id, number>
}) {
  const { hover, options } = useContext(View),
    move = useMove(),
    link = useLink()
  if (root == null || !nodes.some((n) => n.id === root)) return <div className="empty">空树</div>
  const { pos, w, h, r } = layout(nodes, root, compact ?? nodes.length > 14)
  const all = [...pos.values()]
  const track = (id: Id) => ranks!.get(id)!
  if (ranks)
    for (const item of all) {
      const ids = item.node.keys?.map((c) => c.id) ?? [item.node.id]
      if (!ids.length || !ids.every((id) => ranks.has(id))) continue
      item.x = (track(ids[0]) + track(ids.at(-1)!)) / 2
      item.w = Math.max(item.w, track(ids.at(-1)!) - track(ids[0]) + 38)
    }
  const keys = all.flatMap(
    ({ node, x, y }) =>
      node.keys?.map((c, i) => ({
        c,
        x: ranks && ranks.has(c.id) ? track(c.id) : x + 35 * (i - (node.keys!.length - 1) / 2),
        y,
      })) ?? [],
  )
  const order: Branch[] = []
  function walk(id: Id | null | undefined) {
    const n = id == null ? null : pos.get(id)?.node
    if (n) {
      walk(n.children?.[0])
      order.push(n)
      walk(n.children?.[1])
    }
  }
  if (inorder) walk(root)
  const natural = ranks ? Math.max(140, 32 + Math.max(0, ...ranks.values())) : w
  const width = Math.max(natural, order.length * 38 + 20)
  return (
    <Art w={width} h={h + (inorder ? 46 : 0)} label={label}>
      <g transform={`translate(${(width - natural) / 2} 0)`}>
        {all.flatMap(({ node, x, y }) =>
          node.children?.map((cid) => {
            const child = cid == null ? null : pos.get(cid)
            if (!child) return null
            const strong = child.node.path && node.path
            return (
              <motion.path
                data-tree-edge=""
                key={'edge' + cid}
                initial={false}
                animate={{ d: elbow(x, y, child.x, child.y) }}
                transition={move}
                fill="none"
                stroke={strong ? 'var(--color-accent)' : edge}
                strokeWidth={strong ? 2.5 : 1.55}
                strokeDasharray={child.node.ghost ? '4 3' : undefined}
              />
            )
          }),
        )}
        {transfers.map(({ fromNodeId, toNodeId }, i) => {
          const a = pos.get(fromNodeId),
            b = pos.get(toNodeId)
          if (!a || !b || a === b) return null
          const side = Math.sign(b.x - a.x) || 1
          const dy = Math.sign(b.y - a.y)
          const start = a.y + dy * (r + 2),
            end = b.y - dy * (r + 4)
          const cx = (a.x + b.x) / 2 + side * 26
          return (
            <path
              key={'move' + i}
              d={['M', a.x, start, 'Q', cx, (start + end) / 2, b.x, end].join(' ')}
              stroke={TONE.key.solid}
              strokeWidth={2}
              fill="none"
              strokeDasharray="4 2"
              markerEnd="url(#viz-arrow)"
            />
          )
        })}
        {all.map(({ node: n, x, y, w }) => {
          const tone = TONE[n.tone ?? 'default'],
            id = n.link ?? String(n.id),
            focus = hover === id
          const round = w <= 2 * r && !n.keys ? r : 7
          return (
            <motion.g
              key={n.id}
              initial={move.duration ? { opacity: 0, scale: 0.8, x, y } : false}
              animate={{ x, y, opacity: 1, scale: 1 }}
              transition={move}
              {...link(id)}
              data-branch={n.id}
              data-active={n.ring === 'focus' || undefined}
              aria-label={String(n.label ?? n.keys?.map((k) => k.value))}
            >
              <rect
                x={-w / 2}
                y={-r}
                width={w}
                height={r * 2}
                rx={round}
                fill={n.tone === 'muted' ? 'url(#viz-hatch)' : tone.fill}
                stroke={tone.stroke}
                strokeDasharray={n.ghost ? '4 3' : undefined}
                strokeWidth={1.65}
              />
              <RingMark w={w} h={r * 2} r={round} ring={focus ? 'focus' : n.ring} />
              {!n.keys && (
                <text dy=".35em" fontWeight="600" fontSize={r === 16 ? 13 : 15} fill={tone.text}>
                  {n.label}
                </text>
              )}
              {n.top && (
                <text className="node-tag" x={n.top.length <= 2 ? -15 : 0} y={-r - 10}>
                  {n.top}
                </text>
              )}
              {n.badge && !options.includes('隐藏节点标注') && (
                <text
                  className="node-tag"
                  x={
                    n.children?.some((c) => c != null && pos.has(c)) && n.badge.length <= 5
                      ? n.badge.length * 3.9 + 6
                      : 0
                  }
                  y={r + 13}
                >
                  {n.badge}
                </text>
              )}
            </motion.g>
          )
        })}
        {keys.map(({ c, x, y }) => (
          <Tile key={c.id} cell={c} x={x} y={y} w={32} h={28} />
        ))}
      </g>
      {inorder &&
        order.map((n, i) => (
          <g key={n.id} {...link(String(n.id))}>
            <rect
              x={width / 2 - 19 * order.length + i * 38 + 1}
              y={h + 1}
              rx="5"
              width={36}
              height={30}
              fill={hover === String(n.id) ? TONE.key.fill : paper}
              stroke={edge}
            />
            <text x={width / 2 - 19 * order.length + i * 38 + 19} y={h + 21} fontSize={13}>
              {n.label}
            </text>
          </g>
        ))}
    </Art>
  )
}
export const MultiwayTreeView = TreeView
