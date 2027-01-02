import type { Tone, Ring } from '../../design/viz'
import type { Cell } from '../primitives/ArrayStrip'

export type Id = string | number
export interface Branch {
  id: Id
  label?: string | number
  children?: (Id | null | undefined)[]
  tone?: Tone
  ring?: Ring
  badge?: string
  top?: string
  path?: boolean
  ghost?: boolean
  keys?: Cell[]
  link?: string
}
export function layout(nodes: Branch[], root: Id, compact: boolean) {
  const map = new Map(nodes.map((n) => [n.id, n])),
    pos = new Map<Id, { x: number; y: number; node: Branch; w: number }>()
  let maxY = 0
  const r = compact ? 16 : 20
  // The depth limits the desired arm length, while the subtree outlines
  // below enforce clearance even for long labels and asymmetric branches.
  function height(id: Id): number {
    const kids = map.get(id)?.children ?? []
    return Math.max(0, ...kids.map((k) => (k != null && map.has(k) ? 1 + height(k) : 0)))
  }
  const depth = height(root)
  function arm(level: number, oneChild: boolean) {
    const lift = (depth - level - 1) / Math.max(1, depth - 1)
    if (oneChild) return (compact ? 21 : 27) + lift * (compact ? 21 : 40)
    const leaf = compact ? 23 : 35
    const spread = compact ? 40 : 90
    return leaf + Math.max(0, lift) ** 1.45 * spread
  }
  // Each subtree reserves a horizontal interval on every occupied level.
  // Pack siblings against these outlines so that even single-child chains remain disjoint.
  type Block = { x: number; ids: Id[]; left: number[]; right: number[] }
  function visit(id: Id, level: number): Block {
    const node = map.get(id)!
    const y = 40 + level * (compact ? 68 : 84)
    maxY = Math.max(maxY, y)
    const w = node.keys
      ? Math.max(38, node.keys.length * 35 + 6)
      : Math.max(2 * r, String(node.label).length * 9 + 14)
    const children = node.children ?? [],
      cs = children.filter((x): x is Id => x != null && map.has(x))
    const left: number[] = [],
      right: number[] = [],
      ids: Id[] = []
    const roots: number[] = []
    for (const child of cs) {
      const block = visit(child, level + 1)
      const clearance = ids.length
        ? Math.max(...block.left.slice(0, right.length).map((l, i) => right[i] - l + (compact ? 14 : 24)))
        : 0
      const previous = roots.at(-1)
      const minimum = (2 * arm(level, false)) / Math.max(1, cs.length - 1)
      const shift = previous == null ? 0 : Math.max(clearance, previous + minimum - block.x)
      block.left.forEach((l, i) => {
        left[i] = Math.min(left[i] ?? Infinity, l + shift)
        right[i] = Math.max(right[i] ?? -Infinity, block.right[i] + shift)
      })
      for (const key of block.ids) pos.get(key)!.x += shift
      ids.push(...block.ids)
      roots.push(block.x + shift)
    }
    let x = roots.length ? (roots[0] + roots.at(-1)!) / 2 : 0
    if (cs.length === 1 && children.length === 2) x += (children[0] === cs[0] ? 1 : -1) * arm(level, true)
    pos.set(id, { x, y, node, w })
    const extent = Math.max(w / 2, (node.badge?.length ?? 0) * 3.7)
    return { x, ids: [id, ...ids], left: [x - extent, ...left], right: [x + extent, ...right] }
  }
  if (map.has(root)) visit(root, 0)
  const left = Math.min(0, ...[...pos.values()].map((n) => n.x - n.w / 2))
  const right = Math.max(0, ...[...pos.values()].map((n) => n.x + n.w / 2))
  const w = Math.max(140, right - left + 48)
  for (const p of pos.values()) p.x += (w - (right - left)) / 2 - left
  return { pos, w, h: maxY + 54, r }
}

// Both representations of a red-black tree share key positions. Add room
// around separators near the root without breaking the in-order alignment.
export function keyTracks(nodes: { id: number; key: number; depth: number }[]) {
  const ordered = [...nodes].sort((a, b) => a.key - b.key)
  const depth = Math.max(1, ...ordered.map((n) => n.depth))
  const tracks = new Map<Id, number>()
  let x = 32
  for (const [i, node] of ordered.entries()) {
    if (i) {
      const level = Math.min(ordered[i - 1].depth, node.depth)
      x += 46 + Math.round(24 * ((depth - level) / depth) ** 2)
    }
    tracks.set(node.id, x)
  }
  return tracks
}
