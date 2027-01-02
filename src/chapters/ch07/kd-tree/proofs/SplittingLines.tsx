import type { Dispatch, SetStateAction } from 'react'
import { MathFormula } from '../../../../ui/MathFormula'
export function SplittingLines({
  lineY,
  setLineY,
  leftCutY,
  setLeftCutY,
  rightCutY,
  setRightCutY,
  grandProof,
}: {
  lineY: number
  setLineY: Dispatch<SetStateAction<number>>
  leftCutY: number
  setLeftCutY: Dispatch<SetStateAction<number>>
  rightCutY: number
  setRightCutY: Dispatch<SetStateAction<number>>
  grandProof: {
    hitLeftBottom: boolean
    hitLeftTop: boolean
    hitRightBottom: boolean
    hitRightTop: boolean
    hitCount: number
  }
}) {
  return (
    <div className="space-y-5">
      <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
        查询耗时由与矩形 <MathFormula tex="R" />{' '}
        四条边相交（从而不得不向下递归）的节点总数决定。放大到单条无限长水平直线 <MathFormula tex="L" />{' '}
        来分析递归次数上界 <MathFormula tex="Q(n)" />
        ：拖动下方滑块上下移动红色水平边界线 <MathFormula tex="L" />
        ，甚至随意错开左、右孩子的水平分割线高度，观察为什么
        <strong>“由父及子”行不通，必须“由祖及孙”跨两层分析</strong>。
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 text-sm">
        <label className="space-y-1">
          <div className="flex justify-between font-medium text-ink">
            <span>拖动水平查询直线 L 高度</span>
            <span className="font-mono font-bold">y = {lineY}</span>
          </div>
          <input
            type="range"
            min={6}
            max={94}
            value={lineY}
            onChange={(e) => setLineY(Number(e.target.value))}
            className="w-full h-2 accent-[var(--viz-error-solid)] cursor-pointer"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between text-[var(--color-ink-2)]">
            <span>左孩子的水平切线</span>
            <span className="font-mono">yL = {leftCutY}</span>
          </div>
          <input
            type="range"
            min={24}
            max={76}
            value={leftCutY}
            onChange={(e) => setLeftCutY(Number(e.target.value))}
            className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
          />
        </label>
        <label className="space-y-1">
          <div className="flex justify-between text-[var(--color-ink-2)]">
            <span>右孩子的水平切线</span>
            <span className="font-mono">yR = {rightCutY}</span>
          </div>
          <input
            type="range"
            min={24}
            max={76}
            value={rightCutY}
            onChange={(e) => setRightCutY(Number(e.target.value))}
            className="w-full h-2 accent-[var(--viz-a-solid)] cursor-pointer"
          />
        </label>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-7 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 overflow-x-auto">
          <svg viewBox="0 0 580 345" className="w-full min-w-[500px] h-[335px]">
            <defs>
              <pattern
                id="kd-hatch"
                width="8"
                height="8"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="8" stroke="var(--color-ink-4)" strokeWidth="2" />
              </pattern>
            </defs>
            {(() => {
              const gx = 68
              const gy = 38
              const gw = 444
              const gh = 266
              const midX = gx + gw * 0.46
              const sy = (val: number) => gy + gh - (val / 100) * gh
              const ly = sy(leftCutY)
              const ry = sy(rightCutY)
              const qy = sy(lineY)
              const pillY = lineY > 82 ? qy + 8 : qy - 30
              const pillTextY = lineY > 82 ? qy + 25 : qy - 13
              const quads = [
                {
                  key: 'LL',
                  title: '左上孙子 (n/4)',
                  x: gx,
                  y: gy,
                  w: midX - gx,
                  h: ly - gy,
                  hit: grandProof.hitLeftTop,
                },
                {
                  key: 'LD',
                  title: '左下孙子 (n/4)',
                  x: gx,
                  y: ly,
                  w: midX - gx,
                  h: gy + gh - ly,
                  hit: grandProof.hitLeftBottom,
                },
                {
                  key: 'RL',
                  title: '右上孙子 (n/4)',
                  x: midX,
                  y: gy,
                  w: gx + gw - midX,
                  h: ry - gy,
                  hit: grandProof.hitRightTop,
                },
                {
                  key: 'RD',
                  title: '右下孙子 (n/4)',
                  x: midX,
                  y: ry,
                  w: gx + gw - midX,
                  h: gy + gh - ry,
                  hit: grandProof.hitRightBottom,
                },
              ]
              return (
                <>
                  {quads.map((q) => (
                    <g key={q.key}>
                      <rect
                        x={q.x}
                        y={q.y}
                        width={q.w}
                        height={q.h}
                        fill={q.hit ? 'var(--viz-a-solid)' : 'url(#kd-hatch)'}
                        fillOpacity={q.hit ? 0.2 : 0.3}
                        stroke={q.hit ? 'var(--viz-a-solid)' : 'var(--color-line)'}
                        strokeWidth={q.hit ? 2.2 : 1.3}
                      />
                      <text
                        x={q.x + q.w / 2}
                        y={q.y + q.h / 2 - 4}
                        textAnchor="middle"
                        fontSize="15"
                        fontWeight="700"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill={q.hit ? 'var(--viz-a-text)' : 'var(--color-ink-2)'}
                      >
                        {q.title}
                      </text>
                      <text
                        x={q.x + q.w / 2}
                        y={q.y + q.h / 2 + 18}
                        textAnchor="middle"
                        fontSize="14"
                        fontWeight="600"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill={q.hit ? 'var(--viz-a-solid)' : 'var(--viz-a-solid)'}
                      >
                        {q.hit ? '与 L 相交（递归）' : '无交（免递归）'}
                      </text>
                    </g>
                  ))}
                  <line
                    x1={midX}
                    y1={gy - 6}
                    x2={midX}
                    y2={gy + gh + 6}
                    stroke="var(--viz-a-solid)"
                    strokeWidth="3.2"
                  />
                  <text
                    x={midX}
                    y={gy - 14}
                    textAnchor="middle"
                    fontSize="14.5"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--viz-a-solid)"
                  >
                    第 1 刀：祖父垂直切分（左右各 n/2）
                  </text>
                  <line x1={gx} y1={ly} x2={midX} y2={ly} stroke="var(--viz-a-solid)" strokeWidth="2.8" />
                  <line x1={midX} y1={ry} x2={gx + gw} y2={ry} stroke="var(--viz-a-solid)" strokeWidth="2.8" />
                  <rect
                    x={gx}
                    y={gy}
                    width={gw}
                    height={gh}
                    fill="none"
                    stroke="var(--viz-a-text)"
                    strokeWidth="2"
                  />
                  <line
                    x1={22}
                    y1={qy}
                    x2={558}
                    y2={qy}
                    stroke="var(--viz-error-solid)"
                    strokeWidth="3.4"
                    markerStart="url(#viz-arrow)"
                    markerEnd="url(#viz-arrow)"
                  />
                  <rect x={16} y={pillY} width={76} height={24} rx={6} fill="var(--viz-error-solid)" />
                  <text
                    x={54}
                    y={pillTextY}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--color-surface)"
                  >
                    直线 L
                  </text>
                  <text
                    x={gx + (midX - gx) / 2}
                    y={330}
                    textAnchor="middle"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--viz-a-text)"
                  >
                    左孩子（含上下 2 孙子）
                  </text>
                  <text
                    x={midX + (gx + gw - midX) / 2}
                    y={330}
                    textAnchor="middle"
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="var(--viz-a-text)"
                  >
                    右孩子（含上下 2 孙子）
                  </text>
                </>
              )
            })()}
          </svg>
        </div>
        <div className="lg:col-span-5 space-y-3.5 text-sm sm:text-base leading-7">
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-1.5">
            <div className="font-semibold text-ink">若只看一层（由父及子）：结论太松</div>
            <p className="text-[var(--color-ink-2)] leading-7">
              水平线 <MathFormula tex="L" /> 横穿了祖父的垂直切线，因此同时与左、右 <strong>2 个孩子</strong>
              相交，只能写出 <MathFormula tex="Q(n) = 2Q(n/2) + O(1) = O(n)" />
              ，无法区分于蛮力扫描。
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink">跨看两层（由祖及孙）：恒至多 2 个孙子</span>
              <span className="rounded-full bg-ink text-white px-2.5 py-0.5 font-mono text-xs font-bold">
                当前相交 {grandProof.hitCount} / 4
              </span>
            </div>
            <p className="text-[var(--color-ink-2)] leading-7">
              下一层两个孩子都沿<strong>水平方向</strong>切分。无论直线 <MathFormula tex="L" />{' '}
              移到任何高度，它在左侧至多命中上下两孙子之一，在右侧也至多命中上下两孙子之一，合计
              <strong>至多 2 个</strong>（各含 <MathFormula tex="n/4" /> 点）：
            </p>
            <MathFormula display tex="Q(n) = 2\,Q(n/4) + O(1) = O\!\left(2^{\log_4 n}\right) = O(\sqrt{n})" />
            <p className="text-[var(--color-ink)] font-medium leading-7 pt-1 border-t border-line">
              由于查询矩形 <MathFormula tex="R" /> 共有 4 条边界线段，每条边最多穿过 <MathFormula tex="Q(n)" />{' '}
              个区域，因此整体递归访问量不超过 <MathFormula tex="4 \cdot Q(n) = O(\sqrt{n})" />。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
