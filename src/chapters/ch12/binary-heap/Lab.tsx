import { trace, event, list, key, arrRandom, presets } from '../../../lesson/mode'
import { ArrayStrip, cells } from '../../../viz/primitives/ArrayStrip'
import { TreeView } from '../../../viz/primitives/TreeView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { INSERT_VALUE_PRESETS } from './scenarios'
const scenarios = presets(T.HEAPIFY_PRESETS, '观察空位沿树移动，对照数组下标和堆中位置。')
function render(steps: T.BinaryHeapStep[], code: string[]) {
  const ids = T.heapIdentities(steps, code === T.HEAPSORT_CODE)
  return trace(steps, code, (s, k) => {
    const row = cells(
      s.array.map((v, i) => (i === s.holeIndex ? null : v)),
      (i) => ({
        id: i === s.holeIndex ? 'hole' : ids[k][i],
        link: String(i),
        tone: s.sortedIndices.includes(i) ? 'done' : s.heapReadyIndices.includes(i) ? 'a' : 'default',
        ring: s.focusIndex === i ? 'focus' : s.comparingIndices.includes(i) ? 'compare' : undefined,
      }),
    )
    return {
      phase: s.phaseLabel,
      title: s.arrayMove ? '移动元素并转移空位' : '核对父子堆序',
      event: event(s.arrayMove),
      vars: { 堆大小: s.heapSize, 比较: s.comparisons, 移动: s.moves, 暂存: s.backupValue ?? '—' },
      picture: (
        <>
          <TreeView
            root={row[0]?.id}
            compact
            nodes={row.slice(0, s.heapSize).map((c, i) => ({
              id: c.id,
              label: c.value ?? '空',
              tone: c.tone,
              link: c.link,
              ring: c.ring,
              children: [row[2 * i + 1]?.id, row[2 * i + 2]?.id],
              badge: 'h ' + Math.floor(Math.log2(s.heapSize / (i + 1))),
            }))}
          />
          <ArrayStrip
            held={s.holeIndex != null ? { value: s.backupValue, id: ids[k][s.holeIndex], tone: 'key' } : undefined}
            size={39}
            items={row}
            move={s.arrayMove ? [s.arrayMove.from, s.arrayMove.to, '移位'] : undefined}
          />
        </>
      ),
      legend: { a: '已成堆', done: '归位' },
    }
  })
}
const modes: Definition['modes'] = [
  {
    id: 'heapify',
    label: '建堆',
    variants: { floyd: 'Floyd', naive: '逐个插入' },
    scenarios,
    fields: [list('values', '输入序列', 2, 18)],
    random: arrRandom,
    build: ({ values = [] }, v) =>
      render(
        T.generateHeapifyTrace(values, v as T.HeapifyStrategy),
        v === 'floyd' ? T.FLOYD_HEAPIFY_CODE : T.NAIVE_HEAPIFY_CODE,
      ),
  },
  {
    id: 'insert',
    label: '插入',
    scenarios: INSERT_VALUE_PRESETS.map((p) => ({ id: 'i' + p.value, label: p.label, data: { key: p.value } })),
    fields: [key],
    build: ({ key = 95 }) => render(T.generateInsertTrace(T.DEFAULT_INSERT_HEAP, key), T.SIFT_UP_CODE),
  },
  {
    id: 'remove',
    label: '删除堆顶',
    scenarios: [{ id: 'del', label: '移走最大值', data: { values: T.DEFAULT_DELMAX_HEAP } }],
    fields: [list('values', '大顶堆', 2, 18)],
    validate: ({ values: a = [] }) =>
      a.some((n, i) => i > 0 && n > a[(i - 1) >> 1]) ? '每个父节点都应不小于孩子' : undefined,
    build: ({ values = [] }) => render(T.generateDelMaxTrace(values), T.DEL_MAX_CODE),
  },
  {
    id: 'sort',
    label: '堆排序',
    scenarios,
    fields: [list('values', '序列', 2, 18)],
    random: arrRandom,
    build: ({ values = [] }) => render(T.generateHeapSortTrace(values), T.HEAPSORT_CODE),
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
