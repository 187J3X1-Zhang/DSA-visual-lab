import { trace, event, num, str } from '../../../lesson/mode'
import { ArrayStrip } from '../../../viz/primitives/ArrayStrip'
import { StringAlign } from '../../../viz/primitives/StringAlign'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { KR_PRESETS } from './scenarios'
const modes: Definition['modes'] = [
  {
    id: 'match',
    label: '窗口匹配',
    scenarios: KR_PRESETS.map((p) => ({ ...p, data: { text: p.text, pattern: p.pattern, modulus: p.modulus } })),
    fields: [str('text', '主串', 26), str('pattern', '模式串', 12), num('modulus', '模数', 2, 997)],
    validate: (v) =>
      Array.from(v.pattern!).length > Array.from(v.text!).length ? '模式串不能长于主串' : undefined,
    build({ text = '', pattern = '', modulus = 97 }) {
      return trace(T.generateKarpRabinTrace(text, pattern, modulus), T.KARP_RABIN_CODE, (s) => {
        const r = s.rollDetail
        return {
          phase: r ? '滚动更新' : '指纹筛选',
          title: r
            ? '更新窗口指纹'
            : s.phase === 'spurious-hit'
              ? '排除伪命中'
              : s.phase === 'found'
                ? '确认命中'
                : '比较当前窗口',
          event: event(s.phase === 'spurious-hit' || s.phase === 'compare-hash-hit'),
          vars: {
            进制: s.radix,
            模数: s.modulus,
            窗口: s.hashT,
            模式: s.hashP,
            核对: s.charChecks,
            伪命中: s.spuriousHits,
          },
          picture: (
            <>
              <StringAlign
                text={s.text}
                pattern={s.pattern}
                offset={s.windowStart}
                j={s.verifyOffset ?? undefined}
                at={s.verifyOffset != null ? s.windowStart + s.verifyOffset : undefined}
                fail={s.phase === 'spurious-hit'}
                match={s.verifiedCount}
              />
              <div className="formula">
                {r
                  ? `((${r.oldHash} − ${r.outVal} × ${s.highWeightS}) × ${s.radix} + ${r.inVal}) mod ${s.modulus} = ${r.newHash}`
                  : `H(T) = ${s.hashT}　H(P) = ${s.hashP}`}
              </div>
              <ArrayStrip
                size={34}
                items={s.windowHistory.map((h) => ({
                  id: h.index,
                  value: h.hash,
                  tone: h.hash === s.hashP ? 'key' : 'muted',
                }))}
              />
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
