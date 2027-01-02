import { trace, event, list, dice, presets } from '../../../lesson/mode'
import { ArrayStrip, cells } from '../../../viz/primitives/ArrayStrip'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { MAJ_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'vote',
    label: '多数表决',
    scenarios: presets(MAJ_PRESETS, '记录每轮抵消，再检查候选者的真实频率。'),
    fields: [list('values', '序列', 2, 20)],
    random: () => ({ values: dice(12, 3) }),
    build({ values = [] }) {
      return trace(T.generateMajorityTrace(values), T.MAJORITY_CODE, (s) => ({
        phase: s.phase === 'verify' ? '验证' : '抵消',
        title:
          s.phase === 'done'
            ? '判断是否严格过半'
            : s.phase === 'verify'
              ? '统计候选的真实频率'
              : s.counter
                ? '更新净票数'
                : '抵消不同元素',
        event: event(s.counter === 0 || s.phase === 'done'),
        vars: { 候选: s.maj ?? '—', 计数: s.counter, 核验: s.verifyCount, 总数: values.length },
        picture: (
          <>
            <div className="formula">
              候选 {s.maj ?? '—'}　净票数 {s.counter}
            </div>
            <ArrayStrip
              items={cells(s.array, (i) => ({
                tone:
                  s.phase === 'candidate' && i < s.activePrefixStart
                    ? 'muted'
                    : s.array[i] === s.maj
                      ? 'key'
                      : 'default',
                ring: s.cursor === i ? 'focus' : undefined,
              }))}
              pointers={{ i: s.cursor }}
              spans={s.phase === 'candidate' && s.activePrefixStart ? [[0, s.activePrefixStart, '已抵消']] : []}
            />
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
