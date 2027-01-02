import { CascadeRows, RehashRows } from '../viz/primitives/LinkedRows'
import { TONE, tones } from '../design/viz'
import { ArrayStrip } from '../viz/primitives/ArrayStrip'
import { TreeView } from '../viz/primitives/TreeView'
import { StringAlign } from '../viz/primitives/StringAlign'
import { PlaneView, NumberLine } from '../viz/primitives/PlaneView'
import { Chart, Heatmap } from '../viz/primitives/Chart'
import { useTracePlayer } from '../viz/player/useTracePlayer'
import { useMemo } from 'react'
import { PlaybackBar } from '../viz/player/PlaybackBar'
import { Narration } from '../viz/lab/Narration'
import { VizCanvas } from '../viz/lab/VizCanvas'
import { glossary } from '../content/glossary'
export default function Gallery() {
  const frames = useMemo(
    () =>
      [
        <ArrayStrip
          held={{ id: 8, value: 4, tone: 'key' }}
          items={[1, 2, 3, null]}
          pointers={{ lo: 1, hi: 4 }}
          spans={[[0, 2, 'L', 'a']]}
        />,
        <TreeView
          root={1}
          nodes={[
            { id: 1, label: 6, badge: 'BF 1', children: [2, 3] },
            { id: 2, label: 4, ring: 'focus' },
            { id: 3, label: 8, ghost: true },
          ]}
        />,
        <TreeView
          root={1}
          nodes={[
            {
              id: 1,
              keys: [
                { id: 2, value: 5 },
                { id: 3, value: 8 },
              ],
            },
          ]}
        />,
        <StringAlign text={['A', 'B', 'A']} pattern={['A', 'B']} table={[-1, 0]} at={1} j={1} />,
        <PlaneView points={[{ x: 40, y: 67, id: 'A' }]} query={{ x1: 12, x2: 62, y1: 18, y2: 78 }} />,
        <NumberLine
          spans={[
            [2, 7, 'A'],
            [4, 6, 'B'],
          ]}
          point={3}
        />,
        <Chart x={[1, 2, 3]} series={[{ label: '实测', tone: 'a', values: [2, 4, 6] }]} label="规模" />,
        <Heatmap values={[[0, 0.4, 0.6, 0.8, 1]]} />,
        <ArrayStrip items={[1, 2, 3, 4, 5, 6]} cols={3} />,
        <ArrayStrip items={[1, null, { value: '已删', id: 3, tone: 'muted' }]} arrows={[0, 2]} />,
        <CascadeRows
          parent={{
            values: [
              { id: 'a', y: 5 },
              { id: 'b', y: 9 },
            ],
            pos: 0,
          }}
          left={{ values: [{ id: 'a', y: 5 }], pos: 0 }}
          right={{ values: [{ id: 'b', y: 9 }], pos: -1 }}
          dir="both"
        />,
        <RehashRows
          old={[{ index: 0, key: 2, state: 'occupied' }]}
          next={[
            { index: 0, key: null, state: 'empty' },
            { index: 1, key: 2, state: 'occupied' },
          ]}
          migrated={[0]}
          current={1}
        />,
      ].map((picture, i) => ({
        picture,
        phase: '组件',
        title: [
          '数组',
          '二叉树',
          '多路树',
          '字符串',
          '平面',
          '数轴',
          '曲线',
          '热力图',
          '网格',
          '桶',
          '级联',
          '重散列',
        ][i],
        detail: '第 ' + (i + 1) + ' 种可视化',
        code: ['// Gallery'],
        codeLines: [1],
        vars: { i },
        event: 'key' as const,
      })),
    [],
  )
  const p = useTracePlayer(frames, 0, [], false, () => {})
  return (
    <div className="catalog">
      <h1>组件陈列</h1>
      <div className="chips">
        {tones.map((t) => (
          <span key={t} style={{ background: TONE[t].fill, color: TONE[t].text }}>
            {t} {getComputedStyle(document.documentElement).getPropertyValue('--viz-' + t + '-fill')}
          </span>
        ))}
      </div>
      <ArrayStrip
        items={tones.map((t, i) => ({
          id: t,
          tone: t,
          value: i,
          ring: i === 1 ? 'focus' : i === 2 ? 'compare' : i === 3 ? 'violation' : undefined,
        }))}
      />
      <div className="lab">
        <h3 className="toolbar">播放器与可视化原语</h3>
        <div className="hint">点击下方名称可定位组件</div>
        <VizCanvas p={p} options={[]} />
        <PlaybackBar p={p} />
        <Narration p={p} />
      </div>
      <div className="jump">
        {frames.map((s, i) => (
          <button key={s.title} onClick={() => p.seek(i)}>
            {s.title}
          </button>
        ))}
      </div>
      <section>
        <h2>术语表</h2>
        {Object.entries(glossary).map(([k, v]) => (
          <p key={k}>
            <strong>{k}</strong>　{v}
          </p>
        ))}
      </section>
    </div>
  )
}
