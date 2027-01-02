import { trace, event, str } from '../../../lesson/mode'
import { BucketStrip } from '../../../viz/primitives/ArrayStrip'
import { RehashRows } from '../../../viz/primitives/LinkedRows'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import type { Values } from '../../../lesson/types'
const parse = (ops: string) =>
  ops
    .trim()
    .split(/[\s，,]+/)
    .map((x): T.HashOp =>
      x === 'R'
        ? { kind: 'rehash' }
        : { kind: x[0] === '+' ? 'put' : x[0] === '-' ? 'remove' : 'get', key: +x.slice(1) },
    )
const modes: Definition['modes'] = [
  {
    id: 'hash',
    label: '散列表',
    scenarios: T.HASH_LAZY_PRESETS.map((p) => ({
      id: p.id,
      label: p.label,
      hint: p.hint,
      data: {
        ops: p.ops
          .map((o) => (o.kind === 'rehash' ? 'R' : { put: '+', remove: '-', get: '?' }[o.kind] + o.key))
          .join(' '),
      },
    })),
    fields: [str('ops', '操作序列', 120, '+15 插入，-15 删除，?15 查询，R 重散列。用空格分隔。')],
    validate: ({ ops = '' }: Values) =>
      !/^([+?-]\d{1,3}|R)([ ，,]+([+?-]\d{1,3}|R))*$/.test(ops) ||
      parse(ops).length > 14 ||
      (ops.match(/R/g)?.length ?? 0) > 2
        ? '至多 14 个操作、2 次重散列，关键码 0–999'
        : undefined,
    build({ ops = '' }, _, id) {
      const p = T.HASH_LAZY_PRESETS.find((p) => p.id === id)!,
        b = p.seedKeys ? T.buildSeededSnapshot(p.initialM, p.seedKeys) : T.createEmptySnapshot(p.initialM)
      return trace(
        T.generateHashLazyTrace(b, parse(ops)).steps,
        (s) => T.HASHTABLE_CODE[s.codePanel],
        (s) => ({
          phase: s.opLabel,
          title: {
            ready: '读取当前操作',
            phase1: s.outcome === 'hit' ? '找到目标关键码' : '比较桶中的关键码',
            phase2:
              s.outcome === 'miss'
                ? '遇到从未用过的空桶'
                : s.outcome === 'hit'
                  ? '在墓碑之后找到目标'
                  : s.activeIndex != null && s.buckets[s.activeIndex].state === 'tombstone'
                    ? '跨过墓碑继续查找'
                    : '沿探查路径继续查找',
            apply: '应用操作',
            done: '核对散列表',
            'rehash-alloc': '分配新表',
            'rehash-move': '重新计算散列位置',
            'rehash-done': '完成重散列',
          }[s.phase],
          event: event(['apply', 'phase2', 'rehash-move'].includes(s.phase)),
          codeId: s.codePanel,
          vars: { 表长: s.M, 有效: s.N, 曾用: s.U, 装填率: (s.N / s.M).toFixed(2) },
          picture: (
            <>
              {s.oldTable ? (
                <RehashRows
                  old={s.oldTable.buckets}
                  next={s.buckets}
                  migrated={s.oldTable.migratedIndices}
                  current={s.activeIndex}
                />
              ) : (
                <BucketStrip
                  items={s.buckets.map((b) => ({
                    id: b.key ?? 'empty' + b.index,
                    value: b.state === 'tombstone' ? '已删' : b.key,
                    tone: b.state === 'tombstone' ? 'muted' : b.state === 'occupied' ? 'a' : 'default',
                    ring: s.activeIndex === b.index ? 'focus' : undefined,
                  }))}
                  pointers={{ r: s.rPtr, s: s.sPtr }}
                  arrows={s.probedIndices}
                />
              )}
              <div className="meter">
                曾用 {s.U} / {s.M}　重散列阈值 ½
                <div>
                  <progress aria-label="曾用桶比例" max={s.M} value={s.U} />
                </div>
              </div>
            </>
          ),
          legend: { a: '占用', muted: '墓碑' },
        }),
      )
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
