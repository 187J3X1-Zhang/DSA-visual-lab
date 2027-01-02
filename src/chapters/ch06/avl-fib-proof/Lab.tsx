import { trace, event, num } from '../../../lesson/mode'
import { TreeView } from '../../../viz/primitives/TreeView'
import { Chart } from '../../../viz/primitives/Chart'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { AVL_CODE } from '../avl-rebalance/trace'
const options = ['隐藏节点标注']
const modes: Definition['modes'] = [
  {
    id: 'height',
    label: '树高与降高',
    scenarios: [4, 1, 2, 3, 5, 0].map((h) => ({
      id: 'h' + h,
      label: '高度 ' + h + ' · ' + T.FIB_TABLE_14[h].minNodes + ' 个节点',
      data: { h, key: T.FIB_TABLE_14[h].minNodes },
      hint: '先观察最小规模，再删去选中节点检验树高。',
    })),
    fields: [num('h', '高度 h', 0, 5), num('key', '删除的关键码（中序序号从 1 开始）', 1, 20)],
    validate: (v) => (v.key! > T.FIB_TABLE_14[v.h!].minNodes ? '删除序号超过树的节点数' : undefined),
    build({ h = 4, key = 1 }) {
      const bundle = T.buildFibAvlBundle(h),
        nodes = Object.values(bundle.tree.nodes),
        probe = T.runFibDeleteProbe(h, nodes.find((n) => n.key === key)!.id)!
      const render = (tree: typeof bundle.tree) => (
        <TreeView
          nodes={Object.values(tree.nodes).map((n) => ({
            id: n.id,
            label: n.key,
            children: [n.lc, n.rc],
            tone: bundle.roles[n.id] === 'left-sub' ? 'a' : bundle.roles[n.id] === 'right-sub' ? 'b' : 'key',
            ring: n.key === key ? 'focus' : undefined,
            badge: 'h ' + n.height,
          }))}
          root={tree.rootId}
        />
      )
      const facts = T.FIB_TABLE_14.slice(0, h + 1)
      return [
        {
          title: '构造最小 AVL 树',
          phase: '递推',
          detail:
            h === 0
              ? '只剩一个根时，从根到自己的路径有 0 条边，树高就是 0。删去这个节点后，得到高度为 −1 的空树。'
              : '要撑起高度 ' +
                h +
                '，一侧至少高 ' +
                (h - 1) +
                '，另一侧至少高 ' +
                (h - 2) +
                '。两边各用最少的节点，再加上根，共有 ' +
                bundle.leftSubCount +
                ' + ' +
                bundle.rightSubCount +
                ' + 1 = ' +
                nodes.length +
                ' 个。接下来删除 ' +
                key +
                '，看看树还能保持多高。',
          vars: { h, 节点: nodes.length, 满树: 2 ** (h + 1) - 1 },
          code: ['S(-1) = 0; S(0) = 1;', 'S(h) = 1 + S(h-1) + S(h-2);'],
          codeLines: [h ? 2 : 1],
          picture: (
            <>
              {render(bundle.tree)}
              <Chart
                x={facts.map((f) => f.h)}
                series={[
                  { label: '最少节点', values: facts.map((f) => f.minNodes), tone: 'a' },
                  { label: '满树', values: facts.map((f) => 2 ** (1 + f.h) - 1), tone: 'b', dashed: true },
                ]}
                label="高度 h"
              />
            </>
          ),
        },
        ...trace(probe.steps, AVL_CODE.remove, (s) => ({
          phase: '删点',
          title: '检查树高变化',
          event: event(s.rotation || s.outcome !== 'running'),
          picture: render(s.tree),
          vars: {
            节点: s.tree.size,
            原高度: h,
            当前高度: s.tree.rootId === null ? -1 : s.tree.nodes[s.tree.rootId].height,
          },
        })),
      ]
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: options }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
