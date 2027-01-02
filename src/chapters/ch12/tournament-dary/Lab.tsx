import { trace, event, list, dice, presets } from '../../../lesson/mode'
import { ArrayStrip } from '../../../viz/primitives/ArrayStrip'
import { TreeView } from '../../../viz/primitives/TreeView'
import { Figure } from '../../../viz/primitives/common'
import * as T from './trace'
import { lazy } from 'react'
import { content } from './content'
import { LessonPage } from '../../../lesson/LessonPage'
import type { Definition } from '../../../lesson/types'
export { content }
const modes: Definition['modes'] = [
  {
    id: 'match',
    label: '锦标赛',
    variants: { both: '对比', winner: '胜者树', loser: '败者树' },
    scenarios: presets(T.TOURNAMENT_PRESETS, '移走冠军后，只需要沿原路径重赛。'),
    fields: [list('values', '选手', 8, 8)],
    random: () => ({ values: dice(8, 60) }),
    build({ values = [] }, v) {
      return trace(T.generateTournamentTrace(values), T.TOURNAMENT_CODE, (s) => {
        const show = (loser: boolean) => {
          const a = [...(loser ? s.loserInternal : s.winnerInternal), ...s.leaves],
            path = loser ? s.loserPath : s.winnerPath
          return (
            <Figure title={loser ? '败者树 · 冠军 ' + (s.loserChampion ?? '—') : '胜者树'}>
              <TreeView
                root={0}
                compact
                nodes={a.map((k, i) => ({
                  id: i,
                  label: k ?? '−∞',
                  children: [i * 2 + 1, i * 2 + 2],
                  path: path.includes(i < 7 ? 'I' + i : 'L' + (i - 7)),
                  tone: k == null ? 'muted' : i < 7 ? 'a' : 'default',
                  ring: (i < 7 ? s.activeInternal === i : s.activeLeaf === i - 7) ? 'focus' : undefined,
                }))}
              />
            </Figure>
          )
        }
        return {
          phase: s.phaseLabel,
          title: s.activeLeaf != null ? '更新叶子并重赛' : '向上比较获胜者',
          event: event(s.activeInternal === 0),
          vars: {
            比较: s.comparisons,
            胜者访问: s.winnerNodesVisited,
            败者访问: s.loserNodesVisited,
            已输出: s.output.length,
          },
          picture: (
            <>
              <div className={v === 'both' ? 'paired comparison' : 'figure'}>
                {v !== 'loser' && show(false)}
                {v !== 'winner' && show(true)}
              </div>
              <div className="formula">输出　{s.output.join('　') || '—'}</div>
            </>
          ),
        }
      })
    },
  },
  {
    id: 'dary',
    label: '多叉堆',
    variants: { siftUp: '上滤', siftDown: '下滤' },
    scenarios: [3, 2, 4].map((d) => ({
      id: 'd' + d,
      label: d + ' 叉堆',
      hint: '比较树高与每一层选择孩子的代价。',
      data: { d },
    })),
    build({ d = 3 }, v) {
      return trace(T.generateDaryTrace(d, v as T.DaryOperation).steps, T.DARY_CODE, (s) => ({
        phase: s.phaseLabel,
        title: '比较相邻两层',
        event: event(s.arrow),
        vars: { 分叉: d, 比较: s.comparisons, 高度: s.height, 移动: s.moves },
        picture: (
          <>
            <TreeView
              root={0}
              compact
              nodes={s.array.slice(0, s.heapSize).map((k, i) => ({
                id: i,
                label: i === s.holeIndex ? '空' : k,
                children: Array.from({ length: d }, (_, j) => i * d + j + 1),
                ring: s.focusIndex === i ? 'focus' : s.comparingIndices.includes(i) ? 'compare' : undefined,
              }))}
            />
            <ArrayStrip size={32} items={s.array} pointers={{ 空: s.holeIndex }} />
          </>
        ),
      }))
    },
  },
]
export const lab: Definition = { modes, proof: lazy(() => import('./proofs/Experiment')), options: [] }
export default function Lesson() {
  return <LessonPage lab={lab} content={content} />
}
