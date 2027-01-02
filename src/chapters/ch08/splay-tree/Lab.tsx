import { trace, event, list } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { Figure } from '../../../viz/primitives/common'
import { operations, operationField, checkOperations } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import type { Values, Scenario } from '../../../lesson/types'
const scenarios: Scenario[] = [
  {
    id: 'chain-seq',
    label: '沿左链顺序访问',
    data: { values: [7, 6, 5, 4, 3, 2, 1], ops: '?1 ?2 ?3 ?4 ?5 ?6 ?7' },
  },
  { id: 'chain-single', label: '折叠八节点长链', data: { values: [8, 7, 6, 5, 4, 3, 2, 1], ops: '?1' } },
  { id: 'insert-graft', label: '插入与嫁接', data: { values: [40, 20, 60, 10, 30, 50, 70, 25], ops: '+28' } },
  { id: 'remove-merge', label: '删除与合并', data: { values: [40, 20, 60, 10, 30, 50, 70, 45, 55], ops: '-40' } },
]
function show(s: T.SplayTraceStep) {
  return (
    <TreeView
      compact={s.treeHeight >= 6}
      root={s.rootId}
      nodes={s.nodes.map((n) => ({
        id: n.id,
        label: n.key,
        children: [n.lcId, n.rcId],
        path: s.visitedIds.includes(n.id),
        ring: s.focusV === n.id ? 'focus' : undefined,
        tone: [s.focusP, s.focusG].includes(n.id) ? 'key' : 'default',
        badge: 's ' + n.subtreeSize,
      }))}
    />
  )
}
const modes: Definition['modes'] = [
  {
    id: 'splay',
    label: '伸展',
    variants: { double: '双层', single: '逐层', both: '对比' },
    scenarios,
    fields: [list('values', '初始序列', 1, 16), operationField],
    validate: (v: Values) => checkOperations(v),
    build({ values = [], ops = '' }, v) {
      const base = T.buildBSTData(values),
        cmds = operations(ops),
        steps = T.generateSplayTrace(base, cmds, v === 'single' ? 'single' : 'double').steps,
        b = T.generateSplayTrace(base, cmds, 'single').steps
      // Match the same operation even if the two strategies use different rotation counts.
      const compare = steps.map((s, i) => {
        const group = b.filter((t) => t.opLabel === s.opLabel)
        const src = steps.filter((t) => t.opLabel === s.opLabel)
        const j = Math.round((src.indexOf(s) * (group.length - 1)) / Math.max(src.length - 1, 1))
        return group[j] ?? b[Math.min(i, b.length - 1)]
      })
      return trace(steps, v === 'single' ? T.SPLAY_SINGLE_CODE : T.SPLAY_DOUBLE_CODE, (s, i) => ({
        phase: s.opLabel,
        title: s.splayTag ? '执行伸展调整' : '访问目标节点',
        event: event(s.rotationArrow),
        vars: {
          ...(v === 'both' ? { 逐层树高: compare[i].treeHeight, 逐层旋转: compare[i].cumulativeRotations } : {}),
          树高: s.treeHeight,
          旋转: s.cumulativeRotations,
          势能: +s.totalPotential.toFixed(2),
        },
        picture: (
          <>
            <div className={v === 'both' ? 'paired comparison' : 'figure'}>
              <Figure title={v === 'single' ? '逐层伸展' : '双层伸展'}>{show(s)}</Figure>
              {v === 'both' && <Figure title="逐层伸展">{show(compare[i])}</Figure>}
            </div>
            {s.detachedLeftNodes.length > 0 && (
              <TreeView
                root={s.detachedLeftRootId}
                nodes={s.detachedLeftNodes.map((n) => ({ id: n.id, label: n.key, children: [n.lcId, n.rcId] }))}
              />
            )}
          </>
        ),
      }))
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
