import { trace, event, list, seed, rank, rankCheck, dice, arrRandom } from '../../../lesson/mode'
import { ArrayStrip, cells } from '../../../viz/primitives/ArrayStrip'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { DEFAULT_ARR } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'select',
    label: '快速选取',
    scenarios: [
      {
        id: 'default',
        label: '乱序 16 个数',
        hint: '每轮只保留包含目标位置的一侧。',
        data: { values: DEFAULT_ARR, k: 7, seed: 19 },
      },
      {
        id: 'equal',
        label: '全部相等',
        hint: '观察两路划分在重复值上的最坏情况。',
        data: { values: Array(9).fill(3), k: 8, seed: 19 },
      },
    ],
    variants: { random: '随机', first: '首元素', worst: '最坏' },
    fields: [list('values', '序列', 2, 30), rank, seed],
    validate: rankCheck,
    random: (v) => ({ ...arrRandom(v), seed: dice(1, 10000)[0] }),
    build({ values = [], k = 0, seed }, v) {
      return trace(
        T.generateQuickSelectTrace(values, k, v as T.QuickSelectPivotMode, seed),
        T.QUICKSELECT_CODE,
        (s) => ({
          phase: '第 ' + s.round + ' 轮',
          title: s.phase === 'found' ? '返回目标元素' : s.phase === 'init' ? '标记目标秩' : '剪去无关区间',
          event: event(s.prunedSide || s.phase === 'found'),
          vars: { k, 轴点: s.pivotValue, 位置: s.mi, 比较: s.comparisons },
          picture: (
            <ArrayStrip
              items={cells(s.array, (i) => ({
                tone: i === s.mi ? 'key' : i < s.lo || i >= s.hi ? 'muted' : 'default',
                ring: i === k ? 'focus' : undefined,
              }))}
              spans={[[s.lo, s.hi, '候选']]}
              pointers={{ k, mi: s.mi }}
            />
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
