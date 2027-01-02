import { trace, event, list, arrRandom, presets } from '../../../lesson/mode'
import { ArrayStrip } from '../../../viz/primitives/ArrayStrip'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { PRESETS } from './scenarios'
import type { Span, Cell } from '../../../viz/primitives/ArrayStrip'
const modes: Definition['modes'] = [
  {
    id: 'partition',
    label: '快速划分',
    scenarios: presets(PRESETS, '').map((s) => (s.id === 'lgu-slide' ? { ...s, variant: 'LGU' } : s)),
    fields: [list()],
    random: arrRandom,
    variants: { LUG: 'LUG', DUP: 'DUP', LGU: 'LGU' },
    build({ values = [] }, variant) {
      const v = variant as T.PartitionVariant
      return trace(T.generatePartitionTrace(values, v), T.PARTITION_CODE[v], (s, i) => {
        const end = s.finalPivotIndex != null,
          held = !end && v !== 'LGU',
          hole = s.holeIndex
        const spans: Span[] = []
        for (const r of ['L', 'U', 'G'] as const) {
          const a = s.regions.indexOf(r)
          if (a !== -1)
            spans.push([a, s.regions.lastIndexOf(r) + 1, r, r === 'L' ? 'a' : r === 'G' ? 'b' : 'default'])
        }
        const reversed = end
          ? s.items.filter(
              (c) =>
                c &&
                s.items.some(
                  (p) => p && p.value === c.value && (p.id - c.id) * (s.items.indexOf(p) - s.items.indexOf(c)) < 0,
                ),
            )
          : []
        const row: Cell[] = s.items.map((item, k) =>
          item
            ? {
                ...item,
                tone:
                  s.regions[k] === 'L'
                    ? 'a'
                    : s.regions[k] === 'G'
                      ? 'b'
                      : s.regions[k] === 'P'
                        ? 'key'
                        : 'default',
                ring:
                  k === (s.movedTo ?? s.activeCompareIndex)
                    ? 'focus'
                    : reversed.includes(item)
                      ? 'compare'
                      : undefined,
              }
            : { value: null, id: 'hole' },
        )
        const moved = s.movedTo != null
        const action = s.swappedPair
          ? '交换两个元素'
          : moved
            ? '填补空位'
            : i === 0
              ? held
                ? '暂存轴点'
                : '选定末尾轴点'
              : end
                ? '确定轴点位置'
                : '比较当前元素'
        return {
          title: action,
          phase: end ? '归位' : i === 0 ? '准备' : '扫描',
          tag: moved ? 'fill-' + i : undefined,
          event: event(end || moved || s.swappedPair),
          detail: s.caption + (reversed.length ? ' 虚线圈出的同值元素先后次序改变，说明划分不稳定。' : ''),
          invariant: end
            ? s.invariantText
            : v === 'LGU'
              ? 'L 严格小于轴点，G 大于或等于轴点。'
              : 'L ≤ ' +
                s.pivot.value +
                '，G ≥ ' +
                s.pivot.value +
                '，未知区剩 ' +
                s.regions.filter((r) => r === 'U').length +
                ' 格。',
          vars: {
            lo: s.lo,
            hi: s.hi,
            轴点: s.pivot.value,
            ...(s.k == null ? {} : { k: s.k }),
            比较: s.comparisons,
            移动: s.moves,
          },
          picture: (
            <ArrayStrip
              items={row}
              pointers={{ lo: s.lo, hi: s.hi, k: s.k }}
              spans={spans}
              held={held ? { ...s.pivot, tone: 'key' } : undefined}
              move={
                moved ? [s.movedFrom!, s.movedTo!, '填位'] : s.swappedPair ? [...s.swappedPair, '交换'] : undefined
              }
            />
          ),
          legend: {
            key: '轴点',
            ...(s.regions.includes('U') ? { default: '未知区' } : {}),
            ...(s.regions.includes('L') ? { a: '左区' } : {}),
            ...(s.regions.includes('G') ? { b: '右区' } : {}),
            ...(hole != null ? { muted: '虚线为空位' } : {}),
          },
        }
      })
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
