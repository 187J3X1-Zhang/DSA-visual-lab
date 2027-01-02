import { trace, event, list, dice, arrRandom, presets } from '../../../lesson/mode'
import { ArrayStrip } from '../../../viz/primitives/ArrayStrip'
import { Figure } from '../../../viz/primitives/common'
import { NumberLine } from '../../../viz/primitives/PlaneView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const valid = (v: number[], max: number) => (v.some((i) => i < 0 || i > max) ? '数值范围为 0–' + max : undefined)
const modes: Definition['modes'] = [
  {
    id: 'count',
    label: '计数排序',
    variants: { backward: '逆序回填', forward: '正序回填' },
    fields: [list('values', '待排序列', 2, 16)],
    validate: (v) => valid(v.values!, 20),
    random: () => ({ values: dice(10, 5) }),
    scenarios: presets(T.COUNTING_PRESETS, '跟踪同值元素的下标，比较两种回填方向。'),
    build({ values = [] }, v) {
      return trace(
        T.generateCountingSortTrace(values, v as T.CountingScanDirection),
        T.COUNTING_SORT_CODE,
        (s) => ({
          phase: '计数排序',
          title: {
            init: '读取序列',
            count: '累计频数',
            prefix: '累加桶的末位置',
            place: '回填当前元素',
            done: '检查稳定性',
          }[s.phase],
          event: event(s.activeOutputIdx != null && s.activeOutputIdx % 3 === 0),
          vars: {
            元素: values.length,
            桶: s.counts.length,
            输出: s.activeOutputIdx ?? '—',
            稳定: s.stabilityPreserved == null ? '待定' : s.stabilityPreserved ? '是' : '否',
          },
          picture: (
            <>
              <ArrayStrip size={37} items={s.input} pointers={{ i: s.activeInputIdx }} />
              <Figure title="桶计数与前缀和">
                <ArrayStrip size={34} items={s.counts} pointers={{ 桶: s.activeBucketIdx }} />
              </Figure>
              <Figure title="输出序列">
                <ArrayStrip size={37} items={s.output} pointers={{ 写: s.activeOutputIdx }} />
              </Figure>
            </>
          ),
        }),
      )
    },
  },
  {
    id: 'gap',
    label: '最大缝隙',
    fields: [list()],
    scenarios: presets(T.MAXGAP_PRESETS, '跳过空桶，检查相邻非空桶之间的距离。'),
    random: arrRandom,
    build({ values = [] }) {
      return trace(T.generateMaxGapTrace(values), T.MAXGAP_CODE, (s) => ({
        phase: '最大缝隙',
        title: s.phase === 'scan' ? '比较相邻桶的间隔' : '记录桶内极值',
        event: event(s.currGap),
        vars: { 点数: values.length, 桶数: s.buckets.length, 最大间距: s.bestGap?.size ?? 0 },
        picture: (
          <>
            <ArrayStrip items={s.values} pointers={{ 当前: s.activePointIndex }} />
            {s.buckets.length > 0 && (
              <NumberLine
                spans={s.buckets.map((b) => [b.rangeStart, b.rangeEnd, String(b.index)])}
                active={[String(s.activeBucketIndex)]}
                point={s.values[s.activePointIndex ?? -1]}
              />
            )}
            <ArrayStrip items={s.buckets.map((b) => (b.points.length ? b.min + '~' + b.max : null))} />
          </>
        ),
      }))
    },
  },
  {
    id: 'radix',
    label: '基数排序',
    fields: [list()],
    validate: (v) => valid(v.values!, 9999),
    scenarios: presets(T.RADIX_PRESETS, '从个位起稳定分配和收集。'),
    random: () => ({ values: dice(9, 999) }),
    build({ values = [] }) {
      const steps = T.generateRadixSortTrace(values)
      return trace(steps, T.RADIX_SORT_CODE, (s, i) => ({
        phase: s.digitPlaceName,
        title: s.phase === 'collect' ? '按桶号依次收集' : '按当前数位分桶',
        event: event(s.phase === 'pass-end'),
        vars: { 趟号: s.passIndex + 1, 总趟数: s.totalPasses },
        picture: (
          <>
            {steps
              .slice(0, i)
              .filter((t) => t.phase === 'pass-end')
              .map((t) => (
                <ArrayStrip key={t.passIndex} size={34} indices={false} items={t.array} />
              ))}
            <ArrayStrip size={42} items={s.array} pointers={{ i: s.activeArrayIdx }} />
            <ArrayStrip
              size={42}
              items={s.buckets.map((b) => b.join(' ') || null)}
              pointers={{ 桶: s.activeBucketIdx }}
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
