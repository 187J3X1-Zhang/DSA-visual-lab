import assert from 'node:assert/strict'
import { layout, keyTracks, type Branch } from '../src/viz/layout/tree'
import { elbow } from '../src/viz/layout/elbow'

function treePositions(nodes: Branch[], compact = false) {
  const { pos, w } = layout(nodes, 0, compact)
  assert.equal(pos.size, nodes.length)
  for (const p of pos.values()) {
    assert(p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= w)
    for (const q of pos.values()) if (p !== q && p.y === q.y) assert(Math.abs(q.x - p.x) >= (p.w + q.w) / 2)
    for (const id of p.node.children ?? []) {
      const child = id != null ? pos.get(id) : null
      if (child) assert.equal(elbow(p.x, p.y, child.x, child.y).replace(/[^A-Z]/g, ''), 'MVHQV')
    }
  }
  return [...pos.values()].sort((a, b) => a.y - b.y || a.x - b.x)
}

for (const compact of [false, true]) {
  for (const kind of ['balanced', 'left', 'right', 'zigzag']) {
    const nodes = Array.from({ length: kind === 'balanced' ? 15 : 7 }, (_, id) => ({
      id,
      label: id,
      children:
        kind === 'balanced'
          ? [id * 2 + 1, id * 2 + 2]
          : kind === 'left' || (kind === 'zigzag' && id % 2)
            ? [id + 1, null]
            : [null, id + 1],
    }))
    const a = treePositions(nodes, compact)
    const byDepth = new Map<number, number>()
    for (const p of a) {
      const child = a.find((q) => q.node.id === p.node.children?.find((id) => id != null))
      if (child) byDepth.set(p.y, Math.abs(child.x - p.x))
    }
    const lengths = Array.from(byDepth.values())
    for (let i = 1; i < lengths.length; i++) assert(lengths[i] < lengths[i - 1], kind + ' ' + lengths)
  }
  treePositions(
    Array.from({ length: 17 }, (_, id) => ({
      id,
      label: 'key' + id,
      children: [id * 3 + 1, id * 3 + 2, id * 3 + 3],
    })),
    compact,
  )
}
const tracks = keyTracks([0, 1, 2, 3, 4, 5, 6].map((i) => ({ id: i, key: i, depth: [2, 1, 2, 0, 2, 1, 2][i] })))
assert(tracks.get(3)! - tracks.get(2)! > tracks.get(1)! - tracks.get(0)!)
console.log('Checked elbow paths, tapered spacing, key alignment and same-level clearance.')
