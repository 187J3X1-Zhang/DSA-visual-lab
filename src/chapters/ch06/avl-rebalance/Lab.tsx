import { trace, event, list } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { View } from '../../../viz/primitives/common'
import { operationField, checkOperations, runOps } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }

import { AVL_CODE } from './trace'
const A = [30, 15, 50, 10, 20, 40, 60, 35]
const options = ['隐藏节点标注', '显示中序序列']
const modes: Definition['modes'] = [
  {
    id: 'avl',
    label: '插入与删除',
    scenarios: [
      {
        id: 'insert-multi-lr',
        label: '插入 38 · LR 双旋',
        hint: '从新叶子 38 向上看。修好最先失衡的 40 后，再看上方两个祖先的高度差。',
        data: { values: A, ops: '+38' },
      },
      {
        id: 'insert-rl-t03',
        label: '插入 45 · RL 双旋',
        hint: '先记下四棵子树 T0 到 T3 从左到右的次序。旋转后，看看每棵子树接到了谁的下面。',
        data: { values: [30, 15, 55, 10, 20, 42, 65, 36, 48, 70], ops: '+45' },
      },
      {
        id: 'insert-ll',
        label: '插入 32 · LL 单旋',
        hint: '插入 32 后，较高的一侧连续向左。一次右旋就能让这棵子树恢复原来的高度。',
        data: { values: A, ops: '+32' },
      },
      {
        id: 'remove-fib-cascade',
        label: '删除 12 · 级联复衡',
        hint: '删除 12 后，第一次修复让子树变矮了一层。继续往上走，还会遇到第二处失衡。',
        data: { values: breadth(), ops: '-12' },
      },
      {
        id: 'remove-tie-break',
        label: '删除 45 · 等高选择',
        hint: '删除 45 后，较高一侧的两个孩子等高。选和父节点同侧的那个孩子，一次旋转就能恢复平衡。',
        data: { values: [50, 30, 60, 15, 45, 55, 70, 10, 20], ops: '-45' },
      },
    ],
    fields: [list('values', '初始插入顺序', 1, 18), operationField],
    validate: (v) => checkOperations(v, false),
    random: (v) => ({ ...v, ops: '+' + (Math.floor(Math.random() * 80) + 1) }),
    build({ values = [], ops = '' }) {
      const steps = runOps(T.buildAvlFromKeys(values), ops, (tree, o) => {
        const r = (o.type === 'insert' ? T.generateAvlInsertTrace : T.generateAvlRemoveTrace)(tree, o.key)
        return { steps: r.steps, finalData: r.finalTree }
      })
      let turns = 0
      return trace(
        steps,
        (s) => (s.rotation?.phase === 'identify' ? AVL_CODE.rotate : AVL_CODE[s.operation]),
        (s) => {
          const rot = s.rotation,
            after = rot?.phase === 'restructured'
          if (!s.rotationsSoFar) turns = 0
          if (after) turns += rot.isDouble ? 2 : 1
          const ids = rot ? [rot.t0Id, rot.t1Id, rot.t2Id, rot.t3Id] : []
          const labels = rot ? [rot.gId, rot.pId, rot.vId] : []
          const nodes = Object.values(s.tree.nodes).map((n) => ({
            id: n.id,
            label: n.key,
            children: [n.lc, n.rc],
            top: ids.includes(n.id) ? 'T' + ids.indexOf(n.id) : ['g', 'p', 'v'][labels.indexOf(n.id)],
            path: s.pathIds.includes(n.id),
            badge: 'BF ' + n.balFac,
            ring:
              Math.abs(n.balFac) > 1
                ? ('violation' as const)
                : n.id === (s.gId ?? s.xId)
                  ? ('focus' as const)
                  : undefined,
            tone: labels.includes(n.id)
              ? ('key' as const)
              : n.id === s.xId
                ? ('a' as const)
                : ('default' as const),
          }))
          return {
            phase: rot ? '复衡' : s.outcome === 'running' ? '回溯' : '结束',
            title: rot
              ? (after ? '完成 ' : '识别 ') + rot.caseType + ' 型重构'
              : s.outcome === 'running'
                ? '检查祖先的平衡'
                : '核对平衡结果',
            event: event(rot),
            codeId: rot?.phase === 'identify' ? 'rotate' : s.operation,
            codeLines:
              rot?.phase === 'identify' ? [2, 3, 7 + ['LL', 'LR', 'RL', 'RR'].indexOf(rot.caseType)] : s.codeLines,
            vars: { 目标: s.targetKey, 树高: T.getAvlTreeHeight(s.tree), 重构: s.rotationsSoFar, 基本旋转: turns },
            picture: (
              <View.Consumer>
                {(v) => (
                  <>
                    <TreeView nodes={nodes} root={s.tree.rootId} inorder={v.options.includes('显示中序序列')} />
                    {rot && (
                      <div className="formula">
                        {ids.map((id, i) => (
                          <span key={i} className="subtree">
                            <svg viewBox="0 0 38 34" width={38} height={34}>
                              <path
                                d="M19 1L37 33H1Z"
                                fill="var(--color-surface)"
                                stroke="var(--edge)"
                                strokeDasharray={id == null ? '3 2' : undefined}
                              />
                              <text x={19} y={27} textAnchor="middle" fontSize={11}>
                                T{i}
                              </text>
                            </svg>
                            {[rot.aKey, rot.bKey, rot.cKey][i]}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </View.Consumer>
            ),
            legend: { default: 'BF 平衡因子', key: '重构节点', error: '失衡' },
          }
        },
      )
    },
  },
]
function breadth() {
  const t = T.buildFibAvlNumeric(4),
    queue = [t.rootId!],
    keys: number[] = []
  for (const id of queue) {
    const n = t.nodes[id]
    keys.push(n.key)
    if (n.lc != null) queue.push(n.lc)
    if (n.rc != null) queue.push(n.rc)
  }
  return keys
}
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: options }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
