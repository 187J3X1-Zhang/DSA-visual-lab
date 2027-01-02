import { trace, event, list, rank, rankCheck } from '../../../lesson/mode'
import { ArrayStrip, cells } from '../../../viz/primitives/ArrayStrip'
import { NumberLine } from '../../../viz/primitives/PlaneView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { UNION_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'union',
    label: '联合选取',
    variants: { short: '短数组优先', first: '固定 A' },
    scenarios: UNION_PRESETS.map((p) => ({ ...p, data: { A: p.A, B: p.B, k: p.k } })),
    fields: [list('A', '有序数组 A', 1, 22), list('B', '有序数组 B', 1, 22), rank],
    validate: (v) =>
      rankCheck(v) ??
      ([v.A!, v.B!].some((a) => a.some((n, i) => i && n < a[i - 1])) ? '两个数组均需升序' : undefined),
    build({ A = [], B = [], k = 0 }, v) {
      const steps = T.generateUnionSelectTrace(A, B, k, v === 'short')
      const decisions = trace(steps, T.UNION_SELECT_CODE, (s) => ({
        phase: '二分切口',
        title: s.relation === 'intersect' ? '确定较小右端点' : '收缩切口范围',
        event: event(s.relation === 'intersect'),
        vars: { ka: s.ka, kb: s.kb, 'ka+kb': s.ka + s.kb, k: s.k, lo: s.lo, hi: s.hi },
        picture: (
          <>
            <ArrayStrip
              size={34}
              items={cells(s.A, (i) => ({ tone: i < s.ka ? 'a' : 'default' }))}
              cut={s.ka}
              pointers={{ ka: s.ka }}
              spans={[[s.lo, Math.min(s.A.length, s.hi + 1), '候选']]}
            />
            <ArrayStrip
              size={34}
              items={cells(s.B, (i) => ({ tone: i < s.kb ? 'b' : 'default' }))}
              cut={s.kb}
              pointers={{ kb: s.kb }}
            />
            <NumberLine
              spans={[
                [s.sa, s.ta, 'A'],
                [s.sb, s.tb, 'B'],
              ]}
              point={s.result}
            />
          </>
        ),
      }))
      const first = steps[0]
      const code = T.UNION_SELECT_CODE
      return [
        {
          title: '确定切口范围',
          phase: '准备',
          code,
          codeLines: [2, 3],
          detail:
            (first.swapped ? '交换数组，让较短的数组排在上方。' : '') +
            '要找合并后下标为 ' +
            k +
            ' 的元素。上方数组有 ' +
            first.A.length +
            ' 个数，下方有 ' +
            first.B.length +
            ' 个，先确定上方切口可落在哪些位置。',
          vars: { k, lo: first.lo, hi: first.hi },
          picture: (
            <>
              <ArrayStrip size={34} items={cells(first.A)} />
              <ArrayStrip size={34} items={cells(first.B)} />
            </>
          ),
        },
        ...steps.flatMap((s, i) => {
          const f = decisions[i]
          return [
            {
              ...f,
              title: '让两侧切口配对',
              codeLines: [4, 5],
              event: event(i === 0),
              detail:
                '第 ' +
                s.iteration +
                ' 轮，取上方切口 ka = ' +
                s.ka +
                '。下方切口 kb = ' +
                s.k +
                ' − ' +
                s.ka +
                ' = ' +
                s.kb +
                '。接下来比较切口两侧紧邻的值，空端用无穷作哨兵。',
              invariant: '左侧共 ' + s.ka + ' + ' + s.kb + ' = ' + s.k + ' 个元素。',
              picture: (
                <>
                  <ArrayStrip
                    size={34}
                    items={cells(s.A, (j) => ({ tone: j < s.ka ? 'a' : 'default' }))}
                    cut={s.ka}
                    pointers={{ ka: s.ka }}
                  />
                  <ArrayStrip
                    size={34}
                    items={cells(s.B, (j) => ({ tone: j < s.kb ? 'b' : 'default' }))}
                    cut={s.kb}
                    pointers={{ kb: s.kb }}
                  />
                </>
              ),
            },
            { ...f, codeLines: s.relation === 'intersect' ? [6, 7, 8] : s.relation === 'A_right' ? [6] : [7] },
          ]
        }),
      ]
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
