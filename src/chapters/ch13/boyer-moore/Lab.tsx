import { trace, event, str } from '../../../lesson/mode'
import { Art, Arrow } from '../../../viz/primitives/common'
import { StringAlign } from '../../../viz/primitives/StringAlign'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { BM_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'match',
    label: '后向匹配',
    scenarios: BM_PRESETS.map((p) => ({ ...p, data: { text: p.text, pattern: p.pattern } })),
    fields: [str('text', '主串', 28), str('pattern', '模式串', 14)],
    validate: (v) =>
      Array.from(v.pattern!).length > Array.from(v.text!).length ? '模式串不能长于主串' : undefined,
    variants: { 'bm-bc-gs': 'BC + GS', 'bm-bc': '仅 BC' },
    build({ text = '', pattern = '' }, v) {
      const variant = v as T.BmVariant
      return trace(T.generateBmTrace(text, pattern, variant), T.BM_CODE[variant], (s) => ({
        phase: s.phase === 'mismatch-shift' ? '失配' : '从右比较',
        title:
          s.phase === 'mismatch-shift' ? '选择安全位移' : s.phase === 'found' ? '报告匹配位置' : '从右边比较字符',
        event: event(s.chosenShift),
        vars: { i: s.i, j: s.j, 比较: s.comparisons, 位移: s.chosenShift ?? 0 },
        picture: (
          <>
            <StringAlign
              text={s.text}
              pattern={s.pattern}
              offset={s.align}
              at={s.activeTextIdx}
              j={s.activePatIdx}
              fail={s.phase === 'mismatch-shift'}
              table={v === 'bm-bc' ? undefined : s.gs}
              tag="gs"
            />
            <div className="formula">bc　{s.bcEntries.map((b) => b.char + '=' + b.lastIndex).join('　')}</div>
            {s.chosenShift && (
              <Art w={470} h={120} label="候选位移">
                {[s.effectiveShiftBC, ...(v === 'bm-bc' ? [] : [s.shiftGS])].map(
                  (n, i) =>
                    n != null && (
                      <Arrow
                        key={i}
                        x={30}
                        y={54 + i * 56}
                        u={30 + (400 * n) / s.chosenShift!}
                        v={54 + i * 56}
                        label={(i ? 'GS ' : 'BC ') + n}
                        tone={n === s.chosenShift ? 'default' : 'muted'}
                      />
                    ),
                )}
              </Art>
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
