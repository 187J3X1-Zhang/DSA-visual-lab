import { trace, event, list, rank, rankCheck, dice, presets } from '../../../lesson/mode'
import { ArrayStrip, GridView } from '../../../viz/primitives/ArrayStrip'
import { Figure } from '../../../viz/primitives/common'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { BFPRT_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'bfprt',
    label: '分组选取',
    variants: { '3': '三元组', '5': '五元组', '7': '七元组' },
    scenarios: presets(BFPRT_PRESETS, '比较完整组和尾组的贡献，逐轮缩小目标范围。')
      .map((s) => ({ ...s, variant: '5' }))
      .concat([
        {
          id: 'tail',
          label: '尾组只有一个数',
          variant: '5',
          hint: '尾组会改变本轮实际可排除的数量。',
          data: { values: [2, 3, 4, 5, 6, 1], k: 5 },
        },
      ]),
    fields: [list('values', '序列', 2, 45), rank],
    validate: rankCheck,
    random: ({ values = [], k }) => ({ values: dice(values.length, 98), k }),
    build({ values = [], k = 0 }, variant) {
      const Q = +variant
      const frames = trace(
        T.generateLinearSelectTrace(values, k, Q),
        T.LINEAR_SELECT_CODE.map((l) => l.replace('Q = 5', 'Q = ' + Q)),
        (s) => {
          const grid = s.phase === 'grid-proof' || s.phase === 'partition',
            cols = s.columns.length
          return {
            title: {
              split: '划分为小组',
              'sort-cols': '组内排序',
              'find-mom': '选出代表的中位数',
              'grid-proof': '统计可保证的数量',
              partition: '执行三路划分',
              'base-case': '直接选取答案',
            }[s.phase],
            phase: '递归层 ' + s.depth,
            event: event(grid),
            vars: {
              规模: s.activeArray.length,
              目标: s.targetK,
              组长: Q,
              M: s.momValue ?? '—',
              '≤ M': s.guaranteedLECount ?? '—',
              '≥ M': s.guaranteedGECount ?? '—',
            },
            picture: (
              <>
                <GridView
                  size={39}
                  indices={false}
                  cols={cols}
                  items={Array.from({ length: Q }, (_, r) =>
                    s.columns.map((c, j) => {
                      const v = c.items[r],
                        mid = r === c.medianIndex
                      return {
                        id:
                          c.colIndex +
                          '-' +
                          (v == null ? 'nil' + r : v + '-' + c.items.slice(0, r).filter((t) => t === v).length),
                        value: v ?? '',
                        tone:
                          v == null
                            ? ('muted' as const)
                            : mid && s.phase !== 'split'
                              ? ('key' as const)
                              : grid && j <= s.momColRank! && r < c.medianIndex
                                ? ('a' as const)
                                : grid && j >= s.momColRank! && r > c.medianIndex
                                  ? ('b' as const)
                                  : ('default' as const),
                        ring: mid && c.isMoMCol ? ('focus' as const) : undefined,
                      }
                    }),
                  ).flat()}
                />
                {s.medians.length > 0 && (
                  <Figure title={s.phase === 'base-case' ? '选取结果' : '各组中位数'}>
                    <ArrayStrip indices={false} size={36} items={s.medians} />
                  </Figure>
                )}
                {grid && (
                  <div className="formula">
                    至少 {s.guaranteedLECount} 个 ≤ {s.momValue}　至少 {s.guaranteedGECount} 个 ≥ {s.momValue}
                  </div>
                )}
              </>
            ),
          }
        },
      )
      if (frames.length > 1) return frames
      const code = frames[0].code
      const start = {
        code,
        codeLines: [1],
        title: '读入序列与目标下标',
        phase: '准备',
        detail:
          '序列有 ' +
          values.length +
          ' 个元素，目标下标为 ' +
          k +
          '。先比较序列长度与组长 ' +
          Q +
          '，决定是否需要分组。',
        vars: { n: values.length, k, Q },
        picture: <ArrayStrip items={values} />,
      }
      return [
        start,
        {
          ...start,
          codeLines: [2],
          title: '判断递归基',
          phase: '直接选取',
          event: event(true),
          detail:
            '当前 n = ' +
            values.length +
            '，满足 n ≤ ' +
            Q +
            '，整段都能装入一组。将这组数据排序后就可以按下标取值。',
          picture: <ArrayStrip items={values} spans={[[0, values.length, '整组', 'a']]} />,
        },
        frames[0],
      ]
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
