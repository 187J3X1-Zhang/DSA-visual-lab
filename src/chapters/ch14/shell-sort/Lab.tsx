import { trace, event, list, arrRandom, presets } from '../../../lesson/mode'
import { GridView, cells } from '../../../viz/primitives/ArrayStrip'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { SHELL_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'shell',
    label: '增量排序',
    variants: { ps: 'Hibbard', shell: 'Shell', pratt: 'Pratt', sedgewick: 'Sedgewick' },
    scenarios: presets(SHELL_PRESETS, '同一列按插入排序调整，换步长时重新排成矩阵。'),
    fields: [list('values', '序列', 2, 30)],
    random: arrRandom,
    build({ values = [] }, v) {
      return trace(T.generateShellSortTrace(values, v as T.ShellSeqId), T.SHELLSORT_CODE, (s) => ({
        title: s.phase === 'insert' ? '在同列中插入' : s.phase === 'done' ? '核对最终顺序' : '按增量重排矩阵',
        phase: '增量 ' + s.d,
        event: event(s.phase === 'pass-start' || s.phase === 'pass-end'),
        vars: { 增量: s.d, 逆序: s.inversions, 移动: s.moves, 比较: s.comparisons },
        picture: (
          <>
            <div className="formula">{s.sequence.join('　→　')}</div>
            <GridView
              items={cells(s.array, (i) => ({
                id: s.ids[i],
                changed: s.movedIndices?.includes(i),
                tone: i % s.d === s.activeCol ? 'a' : 'default',
                ring: i === s.insertedIndex ? 'focus' : undefined,
              }))}
              cols={s.d === 1 ? s.array.length : Math.max(1, s.d)}
              size={s.d < 3 ? 29 : 40}
              indices={s.d >= 3}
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
