import { trace, event, list, dice } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { View } from '../../../viz/primitives/common'
import { PlaneView } from '../../../viz/primitives/PlaneView'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import type { Branch } from '../../../viz/primitives/TreeView'
const scenarios = T.KD_PRESETS.map((p) => ({
  ...p,
  hint: p.description,
  data: { rect: [p.defaultQuery.x1, p.defaultQuery.x2, p.defaultQuery.y1, p.defaultQuery.y2] },
}))
const options = ['展开所有分支', '只看平面', '只看树']
const modes: Definition['modes'] = [
  {
    id: 'query',
    label: '范围查询',
    scenarios,
    variants: { region: '剖分区域', bbox: '包围盒' },
    fields: [list('rect', '查询框 x₁ x₂ y₁ y₂', 4, 4)],
    validate: ({ rect: r = [] }) =>
      r.some((a) => a < 0 || a > 100) || r[0] >= r[1] || r[2] >= r[3] ? '范围为 0–100，左端须小于右端' : undefined,
    random: () => ({ rect: [dice(1, 40)[0], 60 + dice(1, 40)[0], dice(1, 40)[0], 60 + dice(1, 40)[0]] }),
    build({ rect = [] }, v, id) {
      const m = model(id),
        [x1, x2, y1, y2] = rect,
        q = { x1, x2, y1, y2 }
      return trace(T.generateKdQueryTrace(m, q, v === 'bbox'), T.KD_QUERY_CODE, (s) => {
        const status = s.activeNodeId === null ? 'done' : s.nodeStatus[s.activeNodeId]
        return {
          phase: '范围报告',
          title: {
            unvisited: '确定查询范围',
            recurse: '继续检查孩子',
            'report-subtree': '整批报告子树',
            prune: '剪去相离区域',
            'leaf-hit': '收录命中点',
            'leaf-miss': '排除叶节点',
            done: '汇总查询结果',
          }[status],
          event: event(['prune', 'report-subtree', 'leaf-hit'].includes(status)),
          vars: { 访问: s.visitedCount, 命中: s.hitPoints.length, 剪枝: s.pruneCount, 整批: s.reportSubtreeCount },
          picture: figure(m, s, q),
          legend: { a: '相交', default: '虚线为折叠分支', muted: '剪枝', done: '命中' },
        }
      })
    },
  },
  {
    id: 'build',
    label: '按层构造',
    scenarios,
    build(_, __, id) {
      const m = model(id)
      return trace(T.generateKdBuildTrace(m), T.KD_BUILD_CODE, (s) => ({
        phase: '按层观察',
        title: '切分当前区域',
        event: event(s.splitNodeIds.at(-1) === s.activeNodeId),
        vars: { 节点: s.createdNodeIds.length, 切分: s.splitNodeIds.length },
        invariant: '按层展示递归结果，代码逐棵递归构造。',
        picture: figure(m, s),
      }))
    },
  },
]
function model(id: string) {
  return T.buildKdTree(T.KD_PRESETS.find((p) => p.id === id)!.points)
}
function figure(m: T.KdTreeModel, s: T.KdBuildStep | T.KdQueryStep, q?: T.Rect2D) {
  const visible = m.nodes.filter((n) => !('createdNodeIds' in s) || s.createdNodeIds.includes(n.id))
  const cuts = visible
    .filter((n) => !n.isLeaf)
    .map((n) => {
      const { x1, x2, y1, y2 } = n.region,
        t = n.splitCoord!,
        v = n.splitDir === 'vertical'
      return { a: v ? t : x1, b: v ? y1 : t, u: v ? t : x2, v: v ? y2 : t, active: s.activeNodeId === n.id }
    })
  function branches(expand: boolean, hover: string) {
    const open = new Set([m.rootId])
    let curr = s.activeNodeId
    while (curr != null) {
      open.add(curr)
      curr = m.nodes[curr].parentId
    }
    const focused = visible.filter((n) => expand || n.parentId === null || open.has(n.parentId))
    return focused.map<Branch>((n) => {
      const state = 'nodeStatus' in s ? s.nodeStatus[n.id] : null
      const summary = !expand && !open.has(n.id) && !n.isLeaf
      const linked = summary && n.points.some((p) => p.id === hover)
      return {
        id: n.id,
        ghost: summary,
        label: summary
          ? n.points.length + '点'
          : n.isLeaf
            ? n.points[0].id
            : (n.splitDir === 'vertical' ? 'x' : 'y') + n.splitCoord,
        children: [n.leftId, n.rightId],
        link: n.isLeaf ? n.points[0].id : String(n.id),
        tone:
          state === 'prune' || state === 'leaf-miss'
            ? 'muted'
            : state === 'recurse'
              ? 'a'
              : state === 'leaf-hit' || state === 'report-subtree'
                ? 'done'
                : 'default',
        ring: linked || n.id === s.activeNodeId ? 'focus' : undefined,
      }
    })
  }
  return (
    <View.Consumer>
      {({ options: o, hover }) => {
        const active =
          m.nodes.find((n) => String(n.id) === hover || (n.isLeaf && n.points[0].id === hover)) ??
          m.nodes[s.activeNodeId ?? -1]
        const dual = !o.includes('只看树') && !o.includes('只看平面')
        const nodes = branches(!dual || o.includes('展开所有分支') || !q, hover)
        return (
          <div className={dual && q && !o.includes('展开所有分支') ? 'paired' : 'figure'}>
            {!o.includes('只看树') && (
              <PlaneView
                points={m.nodes[m.rootId].points}
                query={q}
                hits={'hitPoints' in s ? s.hitPoints : []}
                box={'useBBox' in s && s.useBBox ? active?.bbox : active?.region}
                cuts={cuts}
                related={Object.fromEntries(m.nodes.map((n) => [n.id, n.points.map((p) => p.id)]))}
              />
            )}
            {(!o.includes('只看平面') || o.includes('只看树')) && !!visible.length && (
              <TreeView compact nodes={nodes} root={m.rootId} />
            )}
          </div>
        )
      }}
    </View.Consumer>
  )
}
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: options }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
