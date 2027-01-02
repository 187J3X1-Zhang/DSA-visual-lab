import { CascadeRows } from '../../../viz/primitives/LinkedRows'
import { trace, event, list } from '../../../lesson/mode'
import { ArrayStrip } from '../../../viz/primitives/ArrayStrip'
import { TreeView } from '../../../viz/primitives/TreeView'
import { Figure } from '../../../viz/primitives/common'
import { PlaneView } from '../../../viz/primitives/PlaneView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const modes: Definition['modes'] = [
  {
    id: 'range',
    label: '正交查询',
    variants: { cascade: '级联', mlst: '普通', vine: '一维' },
    scenarios: T.RANGE_2D_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: p.description,
      data: { rect: [p.defaultRect.x1, p.defaultRect.x2, p.defaultRect.y1, p.defaultRect.y2] },
    })),
    fields: [list('rect', '边界 x₁ x₂ y₁ y₂', 4, 4)],
    validate: ({ rect: r = [] }) =>
      r.some((a) => a < 0 || a > 100) || r[0] > r[1] || r[2] > r[3] ? '边界须在 0–100 内且按升序排列' : undefined,
    build({ rect = [] }, v, id) {
      const p = T.RANGE_2D_PRESETS.find((p) => p.id === id)!,
        t = T.buildRangeTree(p.points),
        [x1, x2, y1, y2] = rect,
        q = { x1, x2, y1, y2 }
      const steps: (T.Vine1DStep | T.MlstStep | T.CascadeStep)[] =
        v === 'vine'
          ? T.generateVine1DTrace(t, x1, x2)
          : v === 'mlst'
            ? T.generateMlstTrace(t, q)
            : T.generateCascadeTrace(t, q)
      return trace(steps, v === 'vine' ? T.VINE_1D_CODE : v === 'mlst' ? T.MLST_CODE : T.CASCADE_CODE, (s) => {
        const a =
          'activeNodeId' in s
            ? s.activeNodeId
            : 'activeTreeNodeId' in s
              ? (s.activeTreeNodeId ?? s.parentNodeId)
              : s.activeSubtreeId
        const accepted = 'acceptedIds' in s ? s.acceptedIds : s.canonicalIds
        const n = t.nodes.find((n) => n.id === a),
          row = (k: number | null) => t.nodes.find((n) => n.id === k)?.yVec.map((e) => e.point.y) ?? []
        const vector = (k: number | null, pos: number) => ({
          pos,
          values: t.nodes.find((n) => n.id === k)?.yVec.map((e) => e.point) ?? [],
        })
        const parent = 'parentNodeId' in s ? t.nodes[s.parentNodeId] : undefined
        return {
          phase: v === 'vine' ? '边界路径' : v === 'mlst' ? '独立查找' : '分散级联',
          title:
            s.phase === 'cascade-step'
              ? '传递向量位置'
              : s.phase === 'report-canon'
                ? '报告规范子树'
                : '筛选候选子树',
          event: event(['cascade-step', 'report-canon', 'select-subtree', 'lca'].includes(s.phase)),
          vars: {
            子树: accepted.length,
            ...('binaryComps' in s
              ? { 级联比较: s.binaryComps, 普通比较: s.mlstBaselineComps, 跳转: s.shortcutHops }
              : 'totalBinaryComps' in s
                ? { 比较: s.totalBinaryComps }
                : { 左路径: s.leftPath.length }),
          },
          picture: (
            <>
              <div className={'hitPoints' in s ? 'paired' : 'figure'}>
                {'hitPoints' in s && <PlaneView points={p.points} query={q} hits={s.hitPoints} />}
                <TreeView
                  root={t.rootId}
                  compact
                  nodes={t.nodes.map((n) => ({
                    id: n.id,
                    label: n.isSentinel ? '−∞' : (n.point?.id ?? n.key),
                    link: n.point?.id,
                    children: [n.leftId, n.rightId],
                    tone: accepted.includes(n.id) ? 'a' : 'default',
                    path: s.leftPath.includes(n.id) || s.rightPath.includes(n.id),
                    ring: n.id === a ? 'focus' : undefined,
                  }))}
                />
              </div>
              {parent && 'parentYIdx' in s ? (
                <Figure title="关联向量 · 沿指针下传 y 的位置">
                  <CascadeRows
                    parent={vector(parent.id, s.parentYIdx)}
                    left={vector(parent.leftId, s.leftYIdx)}
                    right={vector(parent.rightId, s.rightYIdx)}
                    dir={s.highlightDir}
                  />
                </Figure>
              ) : (
                n &&
                n.yVec.length > 0 && (
                  <Figure title="关联向量 · 按 y 递增">
                    <ArrayStrip
                      size={32}
                      items={row(n.id)}
                      pointers={{
                        y: 'parentYIdx' in s ? s.parentYIdx : 'activeYIndex' in s ? s.activeYIndex : null,
                      }}
                    />
                  </Figure>
                )
              )}
            </>
          ),
        }
      })
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
