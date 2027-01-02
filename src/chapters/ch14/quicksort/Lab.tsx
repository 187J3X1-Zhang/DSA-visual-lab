import { trace, event, list, choice, seed, arrRandom } from '../../../lesson/mode'
import { ArrayStrip, cells } from '../../../viz/primitives/ArrayStrip'
import { TreeView } from '../../../viz/primitives/TreeView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { QS_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'sort',
    label: '栈调度',
    variants: { sedgewick: '短区间优先', naive: '朴素' },
    scenarios: QS_PRESETS.map((p) => ({ ...p, data: { values: p.values, strategy: p.strategy, seed: 42 } })),
    fields: [
      list('values', '序列', 2, 24),
      choice('strategy', '选轴策略', { first: '首元素', median3: '三数取中', random: '随机', worst: '偏斜' }),
      seed,
    ],
    random: arrRandom,
    build({ values = [], strategy, seed }, v) {
      return trace(
        T.generateQuickSortTrace(values, v as T.QuickSortStackMode, strategy as T.QuickSortPivotStrategy, seed),
        v === 'naive' ? T.QUICKSORT_NAIVE_CODE : T.QUICKSORT_ITERATIVE_CODE,
        (s) => ({
          title: s.activeInterval ? '划分并压入任务' : '检查任务栈',
          phase: s.activeInterval ? '区间划分' : '任务栈',
          event: event(s.stack.length === s.peakStackSize),
          vars: { 栈深: s.stack.length, 峰值: s.peakStackSize, 比较: s.totalComparisons, 移动: s.totalMoves },
          picture: (
            <>
              <ArrayStrip
                items={cells(s.array, (i) => ({
                  tone: s.fixedMask[i] ? 'done' : 'default',
                  ring: s.lastPivotRank === i ? 'focus' : undefined,
                }))}
                spans={s.activeInterval ? [[...s.activeInterval, '本轮', 'a']] : []}
              />
              <TreeView
                root={s.treeNodes[0]?.id}
                compact
                nodes={s.treeNodes.map((n) => ({
                  id: n.id,
                  label: n.pivotValue ?? n.lo + '–' + n.hi,
                  tone: n.status === 'done' ? 'done' : 'default',
                  children: ['L', 'G'].map(
                    (side) =>
                      s.treeNodes.find(
                        (c) => c.side === side && c.depth === n.depth + 1 && c.lo >= n.lo && c.hi <= n.hi,
                      )?.id,
                  ),
                }))}
              />
              <div className="formula">
                栈底　{s.stack.map((f) => '[' + f.lo + ', ' + f.hi + ')').join('　') || '空'}　栈顶
              </div>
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
