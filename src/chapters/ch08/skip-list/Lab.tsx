import { trace, event, num, seed } from '../../../lesson/mode'
import { Tile } from '../../../viz/primitives/ArrayStrip'
import { Art } from '../../../viz/primitives/common'
import { TONE } from '../../../design/viz'
import { operationField, checkOperations, runOps } from '../../../lesson/operations'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const modes: Definition['modes'] = [
  {
    id: 'towers',
    label: '跳转表',
    scenarios: [
      { id: 'search-classic', label: '多层查找 10', data: { ops: '?10', h: 0, seed: 42 } },
      { id: 'insert-grow', label: '新建 6 层高塔', data: { ops: '+11', h: 6, seed: 42 } },
      { id: 'remove-cleanup', label: '删除最高塔', data: { ops: '-13', h: 0, seed: 42 } },
      { id: 'coin', label: '连续抛硬币', data: { ops: '+11', h: 0, seed: 19 } },
    ],
    fields: [operationField, num('h', '塔高（0 为抛硬币）', 0, 8), seed],
    validate: (v) => checkOperations(v),
    build({ ops = '', h = 0, seed = 42 }) {
      const steps = runOps(T.DEFAULT_SKIPLIST_DATA, ops, (data, o) =>
        T.generateSkipListTrace(
          data,
          o.type === 'insert'
            ? { type: 'insert', key: o.key, heightMode: h ? 'manual' : 'coin', manualHeight: h, seed: seed++ }
            : { type: o.type, key: o.key },
        ),
      )
      return trace(
        steps,
        (s) =>
          ({ search: T.SKIPLIST_SEARCH_CODE, insert: T.SKIPLIST_INSERT_CODE, remove: T.SKIPLIST_REMOVE_CODE })[
            s.codeSection
          ],
        (s) => {
          const y = (l: number) => 32 + 46 * (s.maxLevel - l),
            x = (c: number) => 28 + c * 54
          return {
            phase: s.caseTag ?? '查找',
            title: s.coinFlips.length ? '确定新塔高度' : '沿阶梯路径前进',
            codeId: s.codeSection,
            event: event(s.coinFlips.length || s.towers.some((t) => t.status === 'found')),
            vars: {
              水平: s.horizontalSteps,
              下降: s.verticalSteps,
              层数: s.maxLevel,
              抛币: s.coinFlips.map((c) => (c === 'H' ? '正' : '反')).join(' ') || '—',
            },
            picture: (
              <Art label="跳转表与查找路径" w={s.towers.length * 54 + 4} h={y(0) + 30}>
                {s.towers.flatMap((t) =>
                  Array.from({ length: t.height }, (_, l) => (
                    <Tile
                      key={t.label + '-' + l}
                      x={x(t.colIndex)}
                      y={y(l)}
                      w={40}
                      h={31}
                      cell={{
                        id: t.label,
                        value: t.label,
                        tone: t.isSentinel ? 'muted' : t.status === 'normal' ? 'default' : 'a',
                        ring: t.colIndex === s.activeCol && l === s.activeLevel ? 'focus' : undefined,
                      }}
                    />
                  )),
                )}
                {s.pathSegments.map((p, i) => (
                  <path
                    key={i}
                    stroke={TONE.key.solid}
                    strokeWidth={2.5}
                    d={`M${x(p.fromCol)} ${y(p.fromLevel) + 14}H${x(p.toCol)}V${y(p.toLevel) + 14}`}
                    fill="none"
                  />
                ))}
              </Art>
            ),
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
