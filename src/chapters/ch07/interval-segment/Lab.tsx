import { trace, event, num, str, dice } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { View } from '../../../viz/primitives/common'
import { NumberLine } from '../../../viz/primitives/PlaneView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const scenarios = T.INTERVAL_PRESETS.map((p) => ({
  id: p.id,
  label: p.label,
  hint: p.description,
  data: { key: p.defaultQx },
}))
const modes: Definition['modes'] = [
  {
    id: 'stab',
    label: '穿刺查询',
    variants: { interval: '区间树', segment: '线段树' },
    scenarios,
    fields: [{ ...num('key', '查询点', 0, 100), kind: 'decimal' }],
    random: () => ({ key: dice(1, 99)[0] }),
    build({ key = 40 }, v, id) {
      const data = T.INTERVAL_PRESETS.find((p) => p.id === id)!.intervals
      const a = T.buildIntervalTree(data),
        b = T.buildSegmentTree(data)
      const is = v === 'interval'
      const steps: (T.IntervalQueryStep | T.SegQueryStep)[] = is
        ? T.generateIntervalQueryTrace(a, key)
        : T.generateSegQueryTrace(b, key)
      return trace(steps, is ? T.INTERVAL_QUERY_CODE : T.SEG_QUERY_CODE, (s, i) => ({
        title: s.hitIds.length > (steps[i - 1]?.hitIds.length ?? 0) ? '报告覆盖区间' : '定位查询分支',
        phase: is ? '扫描端点' : '沿路径收集',
        event: event(s.hitIds.length > (steps[i - 1]?.hitIds.length ?? 0)),
        vars: { 查询点: key, 命中: s.hitIds.length, 路径: s.pathNodeIds.length },
        picture: (
          <>
            <NumberLine
              centers={is ? Object.fromEntries(a.nodes.map((n) => [n.id, n.xMid])) : {}}
              spans={data.map((a) => [a.l, a.r, a.id])}
              active={s.hitIds}
              point={key}
            />
            <View.Consumer>
              {({ hover }) => (
                <TreeView
                  compact
                  root={(is ? a : b).rootId}
                  nodes={(is ? a : b).nodes.map((n) => ({
                    id: n.id,
                    label: 'xMid' in n ? n.xMid : n.eiLo + '–' + n.eiHi,
                    children: [n.leftId, n.rightId],
                    path: s.pathNodeIds.some((i) => i === n.id),
                    ring:
                      n.id === s.currentNodeId ||
                      ('storedIds' in n ? n.storedIds.includes(hover) : n.leftList.some((p) => p.id === hover))
                        ? 'focus'
                        : undefined,
                    badge: 'storedIds' in n ? n.storedIds.join(' ') : n.leftList.map((p) => p.id).join(' '),
                  }))}
                />
              )}
            </View.Consumer>
          </>
        ),
      }))
    },
  },
  {
    id: 'store',
    label: '规范分解',
    scenarios: T.INTERVAL_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: '把选中的区间存入完全覆盖的最高节点。',
      data: { text: p.defaultSegId },
    })),
    fields: [str('text', '区间编号', 3)],
    build({ text }, _, id) {
      const a = T.INTERVAL_PRESETS.find((p) => p.id === id)!.intervals,
        t = T.buildSegmentTree(a),
        c = a.find((i) => i.id === text)
      if (!c) throw Error('请选择 ' + a.map((p) => p.id).join('、') + ' 中的一个')
      return trace(T.generateSegInsertTrace(t, c), T.SEG_INSERT_CODE, (s) => ({
        title: '分解区间 ' + c.id,
        phase: '区间存储',
        event: event(s.storedNodeIds.includes(s.currentNodeId!)),
        vars: { 起点: c.l, 终点: c.r, 已存: s.storedNodeIds.length },
        picture: (
          <TreeView
            compact
            root={t.rootId}
            nodes={t.nodes.map((n) => ({
              id: n.id,
              label: n.eiLo + '–' + n.eiHi,
              children: [n.leftId, n.rightId],
              ring: n.id === s.currentNodeId ? 'focus' : undefined,
              tone: s.storedNodeIds.includes(n.id) ? 'done' : 'default',
            }))}
          />
        ),
      }))
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
