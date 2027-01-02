import { keyTracks } from '../../../viz/layout/tree'
import { trace, event } from '../../../lesson/mode'
import { TreeView, MultiwayTreeView } from '../../../viz/primitives/TreeView'
import { Figure, View } from '../../../viz/primitives/common'
import { operationField, checkOperations, runOps } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const options = ['隐藏节点标注', '隐藏多路树']
const modes: Definition['modes'] = [
  {
    id: 'rb',
    label: '插删复衡',
    scenarios: T.RB_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: p.shortDesc,
      data: { ops: (p.op.type === 'insert' ? '+' : '-') + p.op.key },
    })),
    fields: [operationField],
    validate: (v) => checkOperations(v, false),
    build({ ops = '' }, _, id) {
      const base = T.RB_PRESETS.find((p) => p.id === id)!.initialTree
      const steps = runOps(base, ops, (tree, o) =>
        T.generateRedBlackTrace(tree, { type: o.type === 'insert' ? 'insert' : 'remove', key: o.key }),
      )
      return trace(
        steps,
        (s) => (s.codeSection === 'insert' ? T.RB_INSERT_CODE : T.RB_REMOVE_CODE),
        (s) => {
          const tracks = keyTracks(s.nodes)
          return {
            phase: s.caseTag ?? '检查',
            title: s.rotationArrow ? '旋转并调整颜色' : s.caseTag?.includes('BB') ? '修复双黑' : '检查红黑性质',
            event: event(s.rotationArrow || s.caseTag?.includes('-')),
            codeId: s.codeSection,
            vars: { 黑高: s.treeBlackHeight, 树高: s.treeHeight, 旋转: s.rotationsCount, 染色: s.recolorsCount },
            picture: (
              <>
                <Figure title="红黑树">
                  <TreeView
                    ranks={tracks}
                    root={s.rootId}
                    nodes={s.nodes.map((n) => ({
                      id: n.id,
                      label: n.key,
                      tone: n.color === 'R' ? 'rb-red' : 'rb-black',
                      badge: 'bh ' + n.blackHeight,
                      top: n.roleLabel ?? undefined,
                      ring: n.isViolation ? 'violation' : undefined,
                      children: [n.lcId, n.rcId],
                    }))}
                  />
                </Figure>
                <View.Consumer>
                  {(v) =>
                    !v.options.includes('隐藏多路树') && (
                      <Figure title="对应的 (2,4) 树">
                        <MultiwayTreeView
                          ranks={tracks}
                          root={s.b24RootId}
                          nodes={s.b24Nodes.map((n) => ({
                            id: n.id,
                            children: n.childIds,
                            keys: n.entries.map((e) => ({
                              id: e.id,
                              link: String(e.id),
                              value: e.key,
                              tone: e.color === 'R' ? 'rb-red' : 'rb-black',
                            })),
                            ring: ['underflow', 'overflow'].includes(n.status) ? 'violation' : undefined,
                          }))}
                        />
                      </Figure>
                    )
                  }
                </View.Consumer>
              </>
            ),
          }
        },
      )
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: options }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
