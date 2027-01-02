import { trace, event, list, dice } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { operationField, checkOperations, runOps } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import type { Branch } from '../../../viz/primitives/TreeView'
const a = [36, 27, 58, 6, 53, 69, 46, 40, 64]
const modes: Definition['modes'] = [
  {
    id: 'bst',
    label: '查找与更新',
    scenarios: [
      {
        id: 'slide-search',
        label: '查找 40',
        hint: '先把 40 和根节点 36 比较。每走一步，就能排除另一侧整棵子树。',
        data: { values: a, ops: '?40' },
      },
      {
        id: 'two-child-root',
        label: '删除根节点 36',
        hint: '根有两个孩子。到右子树找最小的 40，它正好能接替 36。',
        data: { values: a, ops: '-36' },
      },
      {
        id: 'one-child',
        label: '删除单分支 69',
        hint: '69 只有一个孩子 64。删掉 69 后，让 64 接到原来的位置。',
        data: { values: a, ops: '-69' },
      },
      {
        id: 'degenerate',
        label: '升序插入',
        hint: '从 12 开始，后来的数总比前面的大。每次插入都要沿右边多走一步。',
        data: { values: [12], ops: '+24 +36 +48 +60 +72' },
      },
    ],
    fields: [list('values', '初始插入顺序', 1, 18), operationField],
    validate: (v) => checkOperations(v),
    random: (v) => ({ ...v, ops: '+' + dice(1, 88)[0] }),
    build({ values = [], ops = '' }) {
      const steps = runOps(T.buildBstFromKeys(values), ops, (base, o) => {
        const r = {
          insert: T.generateBstInsertTrace,
          remove: T.generateBstRemoveTrace,
          search: T.generateBstSearchTrace,
        }[o.type](base, o.key)
        return { steps: r.steps, finalData: r.finalTree }
      })
      return trace(
        steps,
        (s) => T.BST_CODE[s.operation === 'sequence' ? 'insert' : s.operation],
        (s) => {
          const g = s.ghost,
            focus = s.updatingHeightId ?? s.xId
          const nodes: Branch[] = Object.values(s.tree.nodes).map((n) => ({
            id: n.id,
            label: n.key,
            children: ['lc', 'rc'].map((k) => (g?.parentId === n.id && g.side === k ? g.id : n[k as 'lc' | 'rc'])),
            path: s.visitedIds.includes(n.id),
            tone: s.swappedPair?.includes(n.id) ? 'key' : s.visitedIds.includes(n.id) ? 'a' : 'default',
            ring: focus === n.id ? 'focus' : undefined,
            top: s.sId === n.id ? '后继' : undefined,
          }))
          if (g) nodes.push({ id: g.id, ghost: true, label: '∅' })
          return {
            phase: { search: '查找', insert: '插入', remove: '删除', sequence: '建树' }[s.operation],
            title: s.swappedPair
              ? '交换后继值'
              : s.updatingHeightId
                ? '更新祖先高度'
                : g
                  ? '定位空链接'
                  : '检查当前节点',
            event: event(s.swappedPair || s.rewireArrow || g || s.outcome !== 'running'),
            vars: { 目标: s.targetKey, 比较: s.comparisons, 树高: T.getTreeHeight(s.tree), 规模: s.tree.size },
            picture: (
              <TreeView
                transfers={s.swappedPair ? [{ fromNodeId: s.swappedPair[1], toNodeId: s.swappedPair[0] }] : []}
                nodes={nodes}
                root={s.tree.rootId ?? g?.id}
                inorder
              />
            ),
            legend: { a: '查找路径', key: '交换', default: '下方为中序' },
          }
        },
      )
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
