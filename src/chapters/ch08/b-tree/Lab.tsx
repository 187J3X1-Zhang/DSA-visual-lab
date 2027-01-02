import { trace, event, list, num } from '../../../lesson/mode'
import { MultiwayTreeView } from '../../../viz/primitives/TreeView'
import { operationField, checkOperations, runOps } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { BTREE_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'multi',
    label: '多路查找与更新',
    scenarios: BTREE_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: '观察父分隔键和相邻兄弟如何共同维持节点容量。',
      data: { values: p.initKeys, order: p.order, ops: (p.op.type === 'insert' ? '+' : '-') + p.op.key },
    })),
    fields: [num('order', '阶数', 3, 5), list('values', '初始关键码', 1, 28), operationField],
    validate: (v) => checkOperations(v),
    build({ values = [], order = 3, ops = '' }) {
      const steps = runOps(T.buildBTreeFromKeys(order as T.BTreeOrder, values), ops, T.generateBTreeTrace)
      return trace(
        steps,
        (s) =>
          ({ insert: T.BTREE_INSERT_CODE, remove: T.BTREE_REMOVE_CODE, search: T.BTREE_SEARCH_CODE })[
            s.codeSection
          ],
        (s) => ({
          title: s.caseTag ? '调整节点容量' : '定位关键码',
          phase: s.caseTag ?? '查找',
          event: event(s.caseTag),
          codeId: s.codeSection,
          vars: { 阶数: order, 关键码: s.totalKeys, 树高: s.height, 磁盘访问: s.diskIOs, 比较: s.ramComparisons },
          picture: (
            <>
              <MultiwayTreeView
                transfers={s.arrowHints}
                nodes={s.nodes.map((n) => ({
                  id: n.id,
                  children: n.childIds,
                  keys: n.keys.map((k, i) => ({
                    id: k,
                    value: k,
                    tone: n.highlightKeyIndex === i ? 'key' : 'default',
                  })),
                  path: s.visitedNodeIds.includes(n.id),
                  top: n.tagText ?? undefined,
                  ring: ['overflow', 'underflow'].includes(n.status)
                    ? 'violation'
                    : n.status === 'visiting'
                      ? 'focus'
                      : undefined,
                }))}
                root={s.rootId}
              />
              {s.arrowHints.map((a, i) => (
                <div key={i} className="formula">
                  {a.label}
                </div>
              ))}
            </>
          ),
        }),
      )
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
