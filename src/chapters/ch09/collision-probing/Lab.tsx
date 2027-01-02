import { trace, event, list, num, dice } from '../../../lesson/mode'
import { BucketStrip, cells } from '../../../viz/primitives/ArrayStrip'
import { Figure } from '../../../viz/primitives/common'
import { Heatmap } from '../../../viz/primitives/Chart'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const modes: Definition['modes'] = [
  {
    id: 'probe',
    label: '冲突排解',
    variants: { linear: '线性', quadratic: '平方', bidirectional: '双向平方', double: '双散列', chaining: '链式' },
    scenarios: T.PROBING_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: p.hint,
      variant: p.recommendedStrategy,
      data: { values: p.keys, modulus: p.M },
    })),
    fields: [num('modulus', '表长 M', 5, 31), list('values', '关键码', 1, 18)],
    random: (v) => ({ ...v, values: dice(9, 87) }),
    build({ values = [], modulus = 11 }, v) {
      const a = v as T.ProbingStrategy
      return trace(T.generateProbingTrace(values, modulus, a), T.PROBING_CODE[a], (s) => ({
        title: {
          init: '创建空表',
          probing: '检查候选桶',
          placed: '放入当前关键码',
          'cycle-trapped': '识别探查循环',
          done: '统计探查代价',
        }[s.status],
        phase: s.currentKey == null ? '统计' : '处理 ' + s.currentKey,
        event: event(s.status === 'cycle-trapped' || s.probePath.length === 2),
        vars: { 试探: s.totalProbes, 插入: s.insertedCount, 失败: s.failedCount, 表长: s.M },
        picture: (
          <>
            <BucketStrip
              items={cells(v === 'chaining' ? s.chains.map((c) => c.join('·') || null) : s.table, (i) => ({
                ring: i === s.activeBucket ? 'focus' : undefined,
                tone: s.unreachableBuckets.includes(i)
                  ? 'muted'
                  : s.probePath.some((p) => p.bucket === i)
                    ? 'key'
                    : 'default',
              }))}
              arrows={s.probePath.map((p) => p.bucket)}
              pointers={{ 起点: s.homeBucket }}
            />
            <Figure title="桶访问热度 · 由浅到深">
              <Heatmap values={[s.visitHeat.map((n) => n / Math.max(1, ...s.visitHeat))]} />
            </Figure>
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
