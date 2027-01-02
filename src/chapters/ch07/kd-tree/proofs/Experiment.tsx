import { buildKdTree, generateKdQueryTrace } from '../trace'
const sizes = Array.from({ length: 12 }, (_, i) => (i + 1) * 8)
const boundary = sizes.map((n) => {
  const tree = buildKdTree(
    Array.from({ length: n }, (_, i) => ({ id: String(i), x: (i * 37) % 101, y: (i * 71) % 101 })),
  )
  const last = generateKdQueryTrace(tree, { x1: 0, x2: 100, y1: 35, y2: 65 }, false).at(-1)!
  return last.visitedCount
})
import { Chart } from '../../../../viz/primitives/Chart'
import { useMemo, useState } from 'react'
import { TrendingUp, SlidersHorizontal } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { SplittingLines } from './SplittingLines'

type ProofTab = 'grandparent' | 'grid-dim'
export default function Experiment() {
  const [proofTab, setProofTab] = useState<ProofTab>('grandparent')
  const [lineY, setLineY] = useState<number>(62)
  const [leftCutY, setLeftCutY] = useState<number>(42)
  const [rightCutY, setRightCutY] = useState<number>(70)
  const [gridK, setGridK] = useState<number>(8)
  const [gridInset, setGridInset] = useState<number>(1)
  const grandProof = useMemo(() => {
    const hitLeftBottom = lineY < leftCutY
    const hitLeftTop = lineY >= leftCutY
    const hitRightBottom = lineY < rightCutY
    const hitRightTop = lineY >= rightCutY
    const hitCount =
      (hitLeftBottom ? 1 : 0) + (hitLeftTop ? 1 : 0) + (hitRightBottom ? 1 : 0) + (hitRightTop ? 1 : 0)
    return { hitLeftBottom, hitLeftTop, hitRightBottom, hitRightTop, hitCount }
  }, [lineY, leftCutY, rightCutY])
  const gridStats = useMemo(() => {
    const clampedInset = Math.min(gridInset, Math.floor((gridK - 2) / 2))
    const innerSpan = Math.max(0, gridK - 2 * clampedInset - 2)
    const totalCells = gridK * gridK
    const interiorCount = innerSpan * innerSpan
    const boundaryCount =
      gridK - 2 * clampedInset >= 2 ? (gridK - 2 * clampedInset) * (gridK - 2 * clampedInset) - interiorCount : 0
    const exteriorCount = totalCells - interiorCount - boundaryCount
    return { clampedInset, totalCells, interiorCount, boundaryCount, exteriorCount }
  }, [gridK, gridInset])
  return (
    <div className="proof">
      <Chart
        x={sizes}
        label="点数 n · 查询水平带 35 ≤ y ≤ 65"
        series={[
          { tone: 'a', label: '访问节点数', values: boundary },
          { tone: 'b', label: '√n 量级参考，非精确上界', values: sizes.map(Math.sqrt), dashed: true },
        ]}
      />
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-line)] pb-3.5">
          <button
            type="button"
            onClick={() => setProofTab('grandparent')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              proofTab === 'grandparent'
                ? 'bg-[var(--color-ink)] text-white '
                : 'bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            证明 1 · “由祖及孙” Q(n) = 2Q(n/4) + O(1) 交互沙盒
          </button>
          <button
            type="button"
            onClick={() => setProofTab('grid-dim')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              proofTab === 'grid-dim'
                ? 'bg-[var(--color-ink)] text-white '
                : 'bg-[var(--color-surface-2)] text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            证明 2 · 最坏情况 √n×√n 网格与 d 维退化曲线
          </button>
        </div>
        {proofTab === 'grandparent' && (
          <SplittingLines
            lineY={lineY}
            setLineY={setLineY}
            leftCutY={leftCutY}
            setLeftCutY={setLeftCutY}
            rightCutY={rightCutY}
            setRightCutY={setRightCutY}
            grandProof={grandProof}
          />
        )}
        {proofTab === 'grid-dim' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm sm:text-base font-semibold text-[var(--color-ink)]">
                  最坏情况 <MathFormula tex="\sqrt{n} \times \sqrt{n}" /> 网格计数器
                </span>
                <div className="flex gap-1.5">
                  {[4, 6, 8, 10].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setGridK(k)
                        setGridInset(Math.min(gridInset, Math.max(0, Math.floor((k - 2) / 2))))
                      }}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                        gridK === k
                          ? 'border-line bg-ink text-white'
                          : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)]'
                      }`}
                    >
                      {k}×{k}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-3 text-xs text-[var(--color-ink-2)]">
                <span>调整查询框边距：</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, Math.floor((gridK - 2) / 2))}
                  value={gridStats.clampedInset}
                  onChange={(e) => setGridInset(Number(e.target.value))}
                  className="flex-1 h-1.5 accent-[var(--color-ink)] cursor-pointer"
                />
                <span className="font-mono">总格数 n = {gridStats.totalCells}</span>
              </label>
              <div className="max-w-[260px] mx-auto">
                <svg viewBox="0 0 240 240" className="w-full aspect-square">
                  {(() => {
                    const cell = 220 / gridK
                    const pad = 10
                    const lo = gridStats.clampedInset
                    const hi = gridK - 1 - gridStats.clampedInset
                    const cells = []
                    for (let r = 0; r < gridK; r++) {
                      for (let c = 0; c < gridK; c++) {
                        const insideBox = r >= lo && r <= hi && c >= lo && c <= hi
                        const strictlyInside = r > lo && r < hi && c > lo && c < hi
                        const fill = strictlyInside
                          ? 'var(--viz-a-solid)'
                          : insideBox
                            ? 'var(--viz-error-solid)'
                            : 'var(--color-surface-2)'
                        cells.push(
                          <rect
                            key={`${r}-${c}`}
                            x={pad + c * cell}
                            y={pad + r * cell}
                            width={cell - 1.5}
                            height={cell - 1.5}
                            fill={fill}
                            rx={2}
                          />,
                        )
                      }
                    }
                    const rectX = pad + (lo + 0.45) * cell
                    const rectW = Math.max(0, (hi - lo + 0.1) * cell)
                    return (
                      <>
                        {cells}
                        <rect
                          x={rectX}
                          y={rectX}
                          width={rectW}
                          height={rectW}
                          fill="none"
                          stroke="var(--color-surface)"
                          strokeWidth="2.8"
                          strokeDasharray="5 3"
                        />
                      </>
                    )
                  })()}
                </svg>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink">边界穿过（递归）</div>
                  <div className="text-base font-bold text-ink">{gridStats.boundaryCount}</div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink">内部打包 (#1)</div>
                  <div className="text-base font-bold text-ink">{gridStats.interiorCount}</div>
                </div>
                <div className="rounded-lg bg-surface-2 border border-line p-2">
                  <div className="text-ink-2">外部排除 (#2)</div>
                  <div className="text-base font-bold text-ink-2">{gridStats.exteriorCount}</div>
                </div>
              </div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                即使把内部整块打包输出，查询框四条边依然会切过 <MathFormula tex="\Theta(\sqrt{n})" />{' '}
                个边缘单元格，这说明 <MathFormula tex="O(\sqrt{n})" /> 上界在二维情形下是紧的。
              </p>
            </div>
            <div className="lg:col-span-6 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-5 space-y-4">
              <div className="text-sm sm:text-base font-semibold text-[var(--color-ink)]">
                高维退化曲线：
                <MathFormula tex="O(n^{1 - 1/d})" />（<MathFormula tex="d = 2, 3, 4" /> 对比线性扫描）
              </div>
              <div className="rounded-lg border border-[var(--color-line)] bg-white p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono font-semibold">
                  <span className="text-ink-2">--- 线性 O(n)</span>
                  <span className="text-ink">━━ d=4: n^(3/4)</span>
                  <span className="text-[var(--viz-error-solid)]">━━ d=3: n^(2/3)</span>
                  <span className="text-ink">━━ d=2: n^(1/2)</span>
                </div>
                <svg viewBox="0 0 440 255" className="w-full h-[245px]">
                  <line x1={54} y1={212} x2={384} y2={212} stroke="var(--viz-a-solid)" strokeWidth="1.6" />
                  <line x1={54} y1={22} x2={54} y2={212} stroke="var(--viz-a-solid)" strokeWidth="1.6" />
                  {[
                    { d: 99, label: 'n', color: 'var(--viz-a-solid)', dash: '5 4', exp: 1 },
                    { d: 4, label: 'd=4', color: 'var(--viz-error-text)', dash: undefined, exp: 0.75 },
                    { d: 3, label: 'd=3', color: 'var(--viz-error-solid)', dash: undefined, exp: 2 / 3 },
                    { d: 2, label: 'd=2', color: 'var(--viz-a-solid)', dash: undefined, exp: 0.5 },
                  ].map((curve) => {
                    const pts = Array.from({ length: 41 }, (_, i) => {
                      const t = i / 40
                      const nVal = 1 + t * 99
                      const yRatio = Math.pow(nVal, curve.exp) / 100
                      const sx = 54 + t * 322
                      const sy = 212 - yRatio * 182
                      return `${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`
                    }).join(' ')
                    const endY = 212 - (Math.pow(100, curve.exp) / 100) * 182
                    return (
                      <g key={curve.label}>
                        <path
                          d={pts}
                          fill="none"
                          stroke={curve.color}
                          strokeWidth={curve.d === 99 ? 2 : 2.8}
                          strokeDasharray={curve.dash}
                        />
                        <text
                          x={384}
                          y={endY + 5}
                          fontSize="14"
                          fontWeight="700"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill={curve.color}
                        >
                          {curve.label}
                        </text>
                      </g>
                    )
                  })}
                  <text
                    x={46}
                    y={32}
                    textAnchor="end"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--color-ink-2)"
                  >
                    100
                  </text>
                  <text
                    x={46}
                    y={122}
                    textAnchor="end"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--color-ink-2)"
                  >
                    50
                  </text>
                  <text
                    x={46}
                    y={216}
                    textAnchor="end"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--color-ink-2)"
                  >
                    0
                  </text>
                  <text
                    x={215}
                    y={240}
                    textAnchor="middle"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--viz-a-text)"
                  >
                    数据规模 n（1 → 100）
                  </text>
                </svg>
              </div>
              <div className="overflow-x-auto rounded-lg border border-[var(--color-line)] bg-white">
                <table className="w-full text-sm leading-7 border-collapse">
                  <thead className="bg-[var(--color-surface-2)] text-left text-xs text-[var(--color-ink-3)]">
                    <tr>
                      <th className="px-3 py-1.5">维度 d</th>
                      <th className="px-3 py-1.5">递推式</th>
                      <th className="px-3 py-1.5">查询复杂度</th>
                      <th className="px-3 py-1.5 text-right">n = 10⁶ 时估算</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)] font-mono text-xs text-[var(--color-ink-2)]">
                    <tr>
                      <td className="px-3 py-1.5 font-bold text-ink">d = 2</td>
                      <td className="px-3 py-1.5">2·Q(n/4) + O(1)</td>
                      <td className="px-3 py-1.5">O(n¹/²)</td>
                      <td className="px-3 py-1.5 text-right font-semibold">1,000</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-bold text-ink">d = 3</td>
                      <td className="px-3 py-1.5">4·Q(n/8) + O(1)</td>
                      <td className="px-3 py-1.5">O(n²/³)</td>
                      <td className="px-3 py-1.5 text-right font-semibold">10,000</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-bold text-ink">d = 4</td>
                      <td className="px-3 py-1.5">8·Q(n/16) + O(1)</td>
                      <td className="px-3 py-1.5">O(n³/⁴)</td>
                      <td className="px-3 py-1.5 text-right font-semibold">31,623</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                在 <MathFormula tex="d" /> 维空间中，连续沿 <MathFormula tex="d" /> 个坐标轴各切一刀得到{' '}
                <MathFormula tex="2^d" /> 个子区域，一条超平面边界至多穿透其中 <MathFormula tex="2^{d-1}" />{' '}
                个，故递推式为 <MathFormula tex="Q(n) = 2^{d-1} Q(n/2^d) + O(1) = O(n^{1 - 1/d})" />
                。随着维度升高，线性空间优势虽仍在，但剪枝效率会迅速逼近全表扫描。
              </p>
            </div>
          </div>
        )}
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-5 leading-8">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">一、由粗而细的交替中位数剖分</h3>
            <p className="leading-8">
              为了在只占用 <MathFormula tex="O(n)" />{' '}
              空间的前提下支持二维范围查询，kd-树把一维二叉搜索树的“一分为二”推广到二维平面：偶数层用竖直线按{' '}
              <MathFormula tex="x" /> 坐标中位数切分，奇数层用水平线按 <MathFormula tex="y" />{' '}
              坐标中位数切分，并约定每个子区域均为左闭右开、下闭上开。
            </p>
            <p className="leading-8">
              因为每一步都按点数的中位数均分，无论点集多么偏斜聚集，树高始终严格控制在{' '}
              <MathFormula tex="O(\log n)" />
              ；且同一层的所有子区域无缝铺满整个平面、彼此互不相交。预处理每一层用线性时间选出中位数并划分，总构造时间为{' '}
              <MathFormula tex="T(n) = 2T(n/2) + O(n) = O(n\log n)" />。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">二、三种递归基与紧致包围盒优化</h3>
            <p className="leading-8">
              查询矩形 <MathFormula tex="R" /> 时，算法从根出发逐层试探：如果某个节点对应的区域完全落入{' '}
              <MathFormula tex="R" /> 内部（<strong>递归基 #1</strong>），就直接把整棵子树打包报告；如果区域与{' '}
              <MathFormula tex="R" /> 毫无交集（<strong>递归基 #2</strong>），便整棵剪除；只有当区域被{' '}
              <MathFormula tex="R" /> 的边界切开时才继续向下递归，直至叶节点做单点判别（<strong>递归基 #0</strong>
              ）。
            </p>
            <p className="leading-8">
              在工程上有一个非常实用的改进：每个节点原有的剖分区域往往包含大片不含任何数据点的空白边缘。若为每个节点额外记录其内部实际数据点的
              <strong>最小紧致包围盒（Bounding Box）</strong>，原本仅仅因为空白边缘碰上 <MathFormula tex="R" />{' '}
              而被迫展开的子树会立刻触发递归基 #2 提前剪枝，而原本边缘伸出 <MathFormula tex="R" />{' '}
              外、实则内部点全在 <MathFormula tex="R" /> 里的子树也能立刻触发递归基 #1
              整批输出，在保持线性空间的同时显著减少实际访问节点数。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
