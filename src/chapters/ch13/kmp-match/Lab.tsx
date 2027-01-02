import { trace, event, str, dice } from '../../../lesson/mode'
import { StringAlign } from '../../../viz/primitives/StringAlign'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
import { MATCH_PRESETS, NEXT_PRESETS } from './scenarios'
const pattern = str('pattern', '模式串', 12)
const modes: Definition['modes'] = [
  {
    id: 'match',
    label: '模式匹配',
    scenarios: MATCH_PRESETS.map((p) => ({ ...p, data: { text: p.text, pattern: p.pattern } })),
    variants: { kmp: 'KMP', 'kmp-improved': '改进', bf: '蛮力' },
    fields: [str('text', '主串', 22), pattern],
    validate: (v) =>
      Array.from(v.pattern!).length > Array.from(v.text!).length ? '模式串长度不能超过主串' : undefined,
    random: () => {
      const text = dice(15, 3)
        .map((x) => 'ABC'[x - 1])
        .join('')
      return { text, pattern: text.slice(8, 13) }
    },
    build({ text = '', pattern = '' }, variant) {
      const v = variant as T.KmpVariant
      return trace(T.generateKmpMatchTrace(text, pattern, v), T.KMP_MATCH_CODE[v], (s) => {
        const miss = s.phase === 'compare-mismatch',
          done = s.phase === 'found'
        return {
          phase: miss ? '失配' : done ? '命中' : '匹配',
          title: {
            init: '对齐两个字符串',
            found: '报告匹配位置',
            'not-found': '排除剩余起点',
            'compare-mismatch': v === 'bf' ? '回退主串指针' : '沿 next 跳转',
            'compare-match': '推进匹配指针',
            'compare-wildcard': '跨过哨兵位置',
          }[s.phase],
          event: event(miss || done),
          vars: {
            i: s.i,
            j: s.j,
            位移: s.shiftDelta,
            比较: s.comparisons,
            ...(v === 'bf' ? {} : { '2i−j': s.kAfter }),
          },
          picture: (
            <StringAlign
              text={s.text}
              pattern={s.pattern}
              offset={s.align}
              at={s.activeTextIdx}
              j={miss ? s.jBefore : s.activePatIdx}
              table={v === 'bf' ? undefined : s.nextTable}
              match={s.j}
              fail={miss}
              jump={miss && v !== 'bf' ? s.j : undefined}
            />
          ),
          legend: { done: '匹配', error: '失配', key: '回退入口' },
        }
      })
    },
  },
  {
    id: 'next',
    label: '构造 next',
    scenarios: NEXT_PRESETS.map((p) => ({
      ...p,
      hint: '观察前后缀的长度怎样决定下一项。',
      data: { pattern: p.pattern },
    })),
    variants: { basic: '基础', improved: '改进' },
    fields: [pattern],
    validate: (v) => (Array.from(v.pattern!).length < 2 ? '构造至少需要 2 个字符' : undefined),
    build({ pattern = '' }, v) {
      return trace(
        T.generateBuildNextTrace(pattern, v === 'improved'),
        T.BUILD_NEXT_CODE[v as 'basic' | 'improved'],
        (s) => ({
          phase: s.phase === 'fallback' ? '回退' : '构表',
          title:
            s.phase === 'fallback' ? '回退候选前缀' : s.phase === 'match-copy' ? '跳过重复失配' : '计算下一项',
          event: event(s.writtenIndex != null || s.phase === 'fallback'),
          vars: { j: s.j, t: s.t, 前缀长度: s.prefixLen },
          picture: (
            <StringAlign
              pattern={s.pattern}
              table={s.next}
              j={s.writtenIndex ?? s.j}
              match={s.prefixLen}
              fail={s.phase === 'fallback'}
            />
          ),
        }),
      )
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
