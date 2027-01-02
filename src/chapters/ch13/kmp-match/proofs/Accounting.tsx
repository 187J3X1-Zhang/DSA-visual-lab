import type { AccountingRow } from '../trace'
import type { Dispatch, SetStateAction } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
export function Accounting({
  setAccountingShifted,
  accountingShifted,
  accountingData,
  textStr,
}: {
  setAccountingShifted: Dispatch<SetStateAction<boolean>>
  accountingShifted: boolean
  accountingData: {
    rows: AccountingRow[]
    n: number
    matchCountByCol: number[]
    failCountRawByCol: number[]
    failCountShiftedByCol: number[]
    maxRawFailInOneCol: number
    maxShiftedFailInOneCol: number
  }
  textStr: string
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] px-4 py-3">
        <p className="text-sm sm:text-base leading-7 text-[var(--color-ink-2)]">
          成功的比对每推进一次就把 <MathFormula tex="i" /> 右移一格，每个文本位置至多承受 1
          次成功比对。至于可能在同一列堆积的红色失配块，把每次失配水平
          <strong>左移并记账</strong>
          到当趟对齐起点 <MathFormula tex="T[i - j]" /> 上，就能直观看到任意两枚红块绝不会落进同一列。
        </p>
        <div className="inline-flex shrink-0 rounded-lg border border-[var(--color-line)] bg-white p-1">
          <button
            type="button"
            onClick={() => setAccountingShifted(false)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              !accountingShifted ? 'bg-ink text-white' : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
            }`}
          >
            原始失配位置 T[i]
          </button>
          <button
            type="button"
            onClick={() => setAccountingShifted(true)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              accountingShifted ? 'bg-ink text-white' : 'text-[var(--color-ink-2)] hover:text-[var(--color-ink)]'
            }`}
          >
            左移记账至 T[i − j]
          </button>
        </div>
      </div>
      <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface-2)] p-4 overflow-x-auto">
        {(() => {
          const n = Math.max(1, accountingData.n)
          const unit = 48
          const padL = 86
          const padR = 28
          const rowH = 44
          const topPad = 24
          const rows = accountingData.rows
          const totalRows = Math.max(1, rows.length)
          const svgW = Math.max(620, padL + n * unit + padR)
          const tapeY = topPad + totalRows * rowH + 16
          const svgH = tapeY + 100
          return (
            <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="mx-auto">
              {Array.from({ length: n }, (_, col) => (
                <line
                  key={col}
                  x1={padL + col * unit + unit / 2}
                  y1={topPad}
                  x2={padL + col * unit + unit / 2}
                  y2={tapeY}
                  stroke="var(--color-line)"
                  strokeWidth="1.2"
                />
              ))}
              {rows.map((row, rIdx) => {
                const y = topPad + (totalRows - 1 - rIdx) * rowH
                const barH = 26
                const startX = padL + row.alignStart * unit
                return (
                  <g key={row.rowIndex}>
                    <text
                      x={padL - 12}
                      y={y + 18}
                      textAnchor="end"
                      fontSize="14.5"
                      fontWeight="600"
                      fill="var(--viz-a-text)"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      趟 {rIdx + 1}
                    </text>
                    {row.reusedLen > 0 && (
                      <rect
                        x={startX + 3}
                        y={y}
                        width={row.reusedLen * unit - 6}
                        height={barH}
                        rx={6}
                        fill="var(--color-surface-2)"
                        stroke="var(--viz-a-solid)"
                        strokeWidth="1.5"
                        strokeDasharray="4 2"
                      />
                    )}
                    {row.matchedCols.map((col) => (
                      <rect
                        key={col}
                        x={padL + col * unit + 3}
                        y={y}
                        width={unit - 6}
                        height={barH}
                        rx={6}
                        fill="var(--viz-a-solid)"
                      />
                    ))}
                    {row.failCol !== undefined &&
                      (() => {
                        const rawX = padL + row.failCol * unit + 3
                        const destX = padL + row.alignStart * unit + 3
                        const shifted = accountingShifted && row.failCol > row.alignStart
                        return (
                          <g>
                            {shifted ? (
                              <>
                                <rect
                                  x={rawX}
                                  y={y}
                                  width={unit - 6}
                                  height={barH}
                                  rx={6}
                                  fill="var(--viz-error-fill)"
                                  stroke="var(--viz-error-stroke)"
                                  strokeWidth="1.4"
                                  strokeDasharray="4 2"
                                />
                                <line
                                  x1={rawX + (unit - 6) / 2}
                                  y1={y - 7}
                                  x2={destX + (unit - 6) / 2 + 6}
                                  y2={y - 7}
                                  stroke="var(--viz-error-text)"
                                  strokeWidth="2"
                                  strokeDasharray="4 2"
                                  markerEnd="url(#viz-arrow)"
                                />
                                <rect
                                  x={destX}
                                  y={y - 2}
                                  width={unit - 6}
                                  height={barH}
                                  rx={6}
                                  fill="var(--viz-error-solid)"
                                  stroke="var(--viz-error-text)"
                                  strokeWidth="1.5"
                                />
                              </>
                            ) : (
                              <rect
                                x={rawX}
                                y={y}
                                width={unit - 6}
                                height={barH}
                                rx={6}
                                fill="var(--viz-error-solid)"
                              />
                            )}
                          </g>
                        )
                      })()}
                  </g>
                )
              })}
              <rect x={padL} y={tapeY} width={n * unit} height={36} rx={8} fill="var(--viz-a-solid)" />
              {Array.from(textStr).map((ch, col) => {
                const cx = padL + col * unit + unit / 2
                const failCnt = accountingShifted
                  ? accountingData.failCountShiftedByCol[col]
                  : accountingData.failCountRawByCol[col]
                const okCnt = accountingData.matchCountByCol[col]
                return (
                  <g key={col}>
                    <text
                      x={cx}
                      y={tapeY + 23}
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="700"
                      fill="var(--color-surface)"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {ch}
                    </text>
                    <text
                      x={cx}
                      y={tapeY + 58}
                      textAnchor="middle"
                      fontSize="14.5"
                      fontWeight="700"
                      fill={failCnt > 1 ? 'var(--viz-error-text)' : 'var(--viz-a-text)'}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {okCnt}+{failCnt}
                    </text>
                  </g>
                )
              })}
              <text
                x={padL - 12}
                y={tapeY + 23}
                textAnchor="end"
                fontSize="14.5"
                fontWeight="700"
                fill="var(--viz-a-solid)"
              >
                文本 T
              </text>
              <text
                x={padL - 12}
                y={tapeY + 58}
                textAnchor="end"
                fontSize="14.5"
                fontWeight="600"
                fill="var(--viz-a-text)"
              >
                成+败
              </text>
            </svg>
          )
        })()}
      </div>
      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm sm:text-base leading-7 text-ink">
        <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-ink" />
        <span>
          {accountingShifted
            ? `完成左移记账后，单列最多承受 ${accountingData.maxShiftedFailInOneCol} 次失配（始终 ≤ 1），加上每列至多 1 次成功比对，全部比对次数必然受限于 2n。这是因为每次失配后对齐起点 i − j 严格单调递增，每枚落桶的红块都有互不重复的专属列号。`
            : `未左移前，同一主串位置 T[i] 最多承受了 ${accountingData.maxRawFailInOneCol} 次连续失配，难以直接按列封顶。切换到「左移记账至 T[i − j]」，即可把堆积在同一列的失配平摊到各自互异的对齐起点。`}
        </span>
      </div>
    </div>
  )
}
