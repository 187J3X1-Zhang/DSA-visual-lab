import { trace, event, key } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { Figure } from '../../../viz/primitives/common'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { INSERT_CHOICES } from './scenarios'
import type { Branch } from '../../../viz/primitives/TreeView'
function show(s: T.LeftistStep, n: T.LeftistNodeSnap | null) {
  const nodes: Branch[] = []
  function walk(p: T.LeftistNodeSnap | null) {
    if (!p) return
    nodes.push({
      id: p.id,
      label: p.val,
      children: [p.left?.id, p.right?.id],
      badge: 'npl ' + p.npl,
      path: [...s.spineAIds, ...s.spineBIds].includes(p.id),
      tone: p.origin === 'A' ? 'a' : 'b',
      ring: p.id === s.activeNodeId ? 'focus' : (p.left?.npl ?? 0) < (p.right?.npl ?? 0) ? 'violation' : undefined,
    })
    walk(p.left)
    walk(p.right)
  }
  walk(n)
  return <TreeView root={n?.id} nodes={nodes} />
}
function render(steps: T.LeftistStep[], code: string[]) {
  return trace(
    steps,
    (s) => (s.phase !== 'init' ? T.LEFTIST_MELD_CODE : code),
    (s) => ({
      phase: s.phaseLabel,
      title: s.flippedNodeId ? '交换左右孩子' : s.phase === 'phase2' ? '回溯更新空路径长' : '沿右侧链合并',
      event: event(s.flippedNodeId || s.mergeAction === 'attach-b'),
      vars: { 右链A: s.spineAIds.length, 右链B: s.spineBIds.length, 根: s.treeA?.val ?? '—' },
      picture: (
        <>
          <Figure title={s.labelA}>{show(s, s.treeA)}</Figure>
          {s.treeB && <Figure title={s.labelB}>{show(s, s.treeB)}</Figure>}
        </>
      ),
    }),
  )
}
const modes: Definition['modes'] = [
  {
    id: 'merge',
    label: '合并',
    scenarios: T.LEFTIST_MELD_PRESETS.map((p) => ({ id: p.id, label: p.label, hint: p.description, data: {} })),
    build: (_, __, id) => render(T.generateLeftistMeldTrace(id), T.LEFTIST_MELD_CODE),
  },
  {
    id: 'insert',
    label: '插入',
    scenarios: INSERT_CHOICES.map((p) => ({ id: 'i' + p.value, label: p.label, data: { key: p.value } })),
    fields: [key],
    build: ({ key = 20 }) => render(T.generateLeftistInsertTrace(key), T.LEFTIST_INSERT_CODE),
  },
  {
    id: 'delete',
    label: '删除堆顶',
    scenarios: [{ id: 'del', label: '合并原根的两个孩子', data: {} }],
    build: () => render(T.generateLeftistDelMaxTrace(), T.LEFTIST_DELMAX_CODE),
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
