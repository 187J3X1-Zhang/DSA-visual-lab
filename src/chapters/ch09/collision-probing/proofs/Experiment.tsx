import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Compass } from 'lucide-react'
import { MathFormula } from '../../../../ui/MathFormula'
import { analyzeModularClock } from '../trace'
import { Derivation } from './Derivation'
const CLOCK_MODULI = [5, 7, 11, 12, 13, 15, 17, 19, 23]
export default function Experiment() {
  const [clockM, setClockM] = useState<number>(11)
  const [clockPrefix, setClockPrefix] = useState<number>(5)
  const clockHalf = Math.floor((clockM - 1) / 2)
  const safeClockPrefix = Math.min(clockPrefix, clockHalf)
  const clockInfo = useMemo(() => analyzeModularClock(clockM, safeClockPrefix), [clockM, safeClockPrefix])
  const handleSelectClockM = (nextM: number) => {
    setClockM(nextM)
    setClockPrefix(Math.floor((nextM - 1) / 2))
  }
  const clockCx = 280
  const clockCy = 280
  const clockR = 176
  const labelR = 220
  const nodeR = clockM >= 19 ? 19 : 21
  const angleFor = (res: number) => -Math.PI / 2 + (2 * Math.PI * res) / clockM
  const posOnCircle = (res: number, radius: number) => {
    const a = angleFor(res)
    return {
      x: clockCx + radius * Math.cos(a),
      y: clockCy + radius * Math.sin(a),
      a,
    }
  }
  return (
    <div className="proof">
      <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[var(--color-ink)]" />
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">
                在模数时钟上观察正、反两个方向的落点
              </h3>
            </div>
            <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
              将桶下标 <MathFormula tex="0, 1, \dots, M-1" /> 顺时针排在模数时钟上，观察正向链{' '}
              <MathFormula tex="+k^2 \bmod M" />
              （实心蓝）与反向链 <MathFormula tex="-k^2 \bmod M" />
              （浅蓝环）在 <MathFormula tex="k = 1, \dots, \lfloor(M-1)/2\rfloor" /> 时的落点分布。
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CLOCK_MODULI.map((mVal) => {
              const isActive = clockM === mVal
              const tag = mVal === 12 || mVal === 15 ? '合数' : mVal % 4 === 3 ? '4k+3' : '4k+1'
              const tagColor = mVal === 12 || mVal === 15 ? 'text-ink-2' : mVal % 4 === 3 ? 'text-ink' : 'text-ink'
              return (
                <button
                  key={mVal}
                  type="button"
                  onClick={() => handleSelectClockM(mVal)}
                  className={`rounded-xl border px-3 py-1.5 text-sm transition ${
                    isActive
                      ? 'border-[var(--color-ink)] bg-surface-2 font-semibold text-ink '
                      : 'border-[var(--color-line)] bg-white text-[var(--color-ink-2)] hover:border-line'
                  }`}
                >
                  <span className="font-mono">M = {mVal}</span>
                  <span className={`ml-1.5 text-xs font-medium ${tagColor}`}>{tag}</span>
                </button>
              )
            })}
          </div>
          <div className="flex items-center gap-2.5 text-sm">
            <span className="text-[var(--color-ink-2)]">
              步数前缀 <MathFormula tex={`k \\le ${safeClockPrefix}`} /> / {clockHalf}
            </span>
            <input
              type="range"
              min={0}
              max={clockHalf}
              step={1}
              value={safeClockPrefix}
              onChange={(e) => setClockPrefix(Number(e.target.value))}
              className="w-32 h-2 accent-[var(--color-ink)] cursor-pointer"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[var(--color-ink-2)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full bg-ink" />
            起点 0
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full bg-[var(--viz-a-solid)]" /> 仅正向{' '}
            <MathFormula tex="+k^2 \bmod M" />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[var(--viz-a-solid)] bg-surface-2" /> 仅反向{' '}
            <MathFormula tex="-k^2 \bmod M" />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full bg-[var(--viz-error-solid)]" /> 正反冲突重叠（
            <MathFormula tex="+u^2 \equiv -v^2" />）
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-dashed border-line bg-surface-2" />
            未触及死桶
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 flex flex-col items-center">
            <svg viewBox="0 0 560 560" className="w-full max-w-[520px] h-auto">
              <circle
                cx={clockCx}
                cy={clockCy}
                r={clockR}
                fill="none"
                stroke="var(--color-line)"
                strokeWidth="2.2"
                strokeDasharray="5 4"
              />
              {clockInfo.modType === 'prime-4k1' &&
                clockInfo.collisionResidues
                  .filter((res) => res < clockM / 2)
                  .map((res) => {
                    const partner = clockM - res
                    if (!clockInfo.collisionResidues.includes(partner)) return null
                    const p1 = posOnCircle(res, clockR - nodeR - 3)
                    const p2 = posOnCircle(partner, clockR - nodeR - 3)
                    return (
                      <line
                        key={`chord-${res}`}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="var(--viz-error-solid)"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                        opacity="0.65"
                      />
                    )
                  })}
              <text
                x={clockCx}
                y={clockCy - 28}
                textAnchor="middle"
                fontSize="19"
                fontWeight="700"
                fill="var(--color-ink)"
                fontFamily="Consolas, 'SimSun', monospace"
              >
                M = {clockM}
              </text>
              <text
                x={clockCx}
                y={clockCy}
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                fill={
                  clockInfo.coveredCount === clockM
                    ? 'var(--viz-a-solid)'
                    : clockInfo.modType === 'prime-4k1'
                      ? 'var(--viz-error-text)'
                      : 'var(--viz-a-text)'
                }
                fontFamily="Consolas, 'SimSun', monospace"
              >
                已覆盖 {clockInfo.coveredCount} / {clockM} 桶
              </text>
              <text
                x={clockCx}
                y={clockCy + 24}
                textAnchor="middle"
                fontSize="14"
                fill="var(--color-ink-2)"
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {clockInfo.deadResidues.length === 0
                  ? '零重叠 · 全部覆盖'
                  : `死桶 ${clockInfo.deadResidues.length} 个`}
              </text>
              {clockInfo.nodes.map((node) => {
                const pt = posOnCircle(node.residue, clockR)
                const lbl = posOnCircle(node.residue, labelR)
                const cosA = Math.cos(lbl.a)
                const textAnchor = Math.abs(cosA) < 0.22 ? 'middle' : cosA > 0 ? 'start' : 'end'
                let fill = 'var(--color-surface-2)'
                let stroke = 'var(--color-ink-4)'
                let textColor = 'var(--viz-a-solid)'
                let dash: string | undefined = '3 2'
                let sw = 2.2
                if (node.role === 'origin') {
                  fill = 'var(--color-ink)'
                  stroke = 'var(--color-ink)'
                  textColor = 'var(--color-surface)'
                  dash = undefined
                } else if (node.role === 'forward') {
                  fill = 'var(--viz-a-solid)'
                  stroke = 'var(--viz-a-text)'
                  textColor = 'var(--color-surface)'
                  dash = undefined
                } else if (node.role === 'backward') {
                  fill = 'var(--color-surface-2)'
                  stroke = 'var(--viz-a-solid)'
                  textColor = 'var(--viz-a-text)'
                  dash = undefined
                  sw = 2.8
                } else if (node.role === 'collision') {
                  fill = 'var(--viz-error-solid)'
                  stroke = 'var(--viz-error-text)'
                  textColor = 'var(--color-surface)'
                  dash = undefined
                }
                let outerLabel = ''
                let outerColor = 'var(--viz-a-solid)'
                if (node.role === 'origin' && node.forwardKs.length === 0) {
                  outerLabel = '0'
                  outerColor = 'var(--color-ink)'
                } else if (node.role === 'forward') {
                  outerLabel = `+${node.forwardKs[0]}²`
                  outerColor = 'var(--viz-a-solid)'
                } else if (node.role === 'backward') {
                  outerLabel = `−${node.backwardKs[0]}²`
                  outerColor = 'var(--viz-a-solid)'
                } else if (node.role === 'collision') {
                  outerLabel = `+${node.forwardKs[0]}²/₋${node.backwardKs[0]}²`
                  outerColor = 'var(--viz-error-text)'
                } else {
                  outerLabel = '空'
                  outerColor = 'var(--color-ink-4)'
                }
                return (
                  <g key={node.residue}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={nodeR}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={sw}
                      strokeDasharray={dash}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 5.5}
                      textAnchor="middle"
                      fontSize={clockM >= 19 ? '14' : '15'}
                      fontWeight="700"
                      fill={textColor}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {node.residue}
                    </text>
                    <text
                      x={lbl.x}
                      y={lbl.y + 5}
                      textAnchor={textAnchor}
                      fontSize="14"
                      fontWeight="700"
                      fill={outerColor}
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {outerLabel}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="lg:col-span-6 space-y-4 text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
            {clockInfo.modType === 'prime-4k3' && (
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <CheckCircle2 className="h-5 w-5 text-ink shrink-0" />
                  <span>
                    <MathFormula tex={`M = ${clockM} = 4 \\times ${(clockM - 3) / 4} + 3`} />
                    （素数）：正反两链零重叠，覆盖全部 {clockM} 个桶
                  </span>
                </div>
                <p>
                  <strong>反证法（借费马两平方和定理推论）：</strong>
                </p>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    当 <MathFormula tex="M" /> 为奇素数时，正向链{' '}
                    <MathFormula tex="\{+k^2 \bmod M \mid 1 \le k \le \frac{M-1}{2}\}" /> 内部两两互异；同理反向链{' '}
                    <MathFormula tex="\{-k^2 \bmod M\}" /> 内部也两两互异。
                  </li>
                  <li>
                    假设正反两链存在碰撞：存在整数 <MathFormula tex="1 \le a, b \le \frac{M-1}{2}" /> 使{' '}
                    <MathFormula tex="a^2 \equiv -b^2 \pmod M" />
                    ，即 <MathFormula tex="M \mid (a^2 + b^2)" />。
                  </li>
                  <li>
                    由费马两平方和定理推论：一个正整数能写成两平方之和，当且仅当其素因子分解中所有形如{' '}
                    <MathFormula tex="4k+3" /> 的素因子均以
                    <strong>偶数次幂</strong>出现。故 <MathFormula tex="M \mid (a^2+b^2)" /> 迫使{' '}
                    <MathFormula tex="M^2 \mid (a^2+b^2)" />。
                  </li>
                  <li>
                    然而数值上界满足{' '}
                    <MathFormula
                      tex={`0 < a^2 + b^2 \\le 2\\left(\\frac{M-1}{2}\\right)^2 = \\frac{(M-1)^2}{2} < M^2`}
                    />
                    （对 <MathFormula tex={`M = ${clockM}`} />
                    ，最大仅为 <MathFormula tex={`${2 * clockHalf * clockHalf} < ${clockM * clockM}`} />
                    ），不可能被 <MathFormula tex="M^2" /> 整除，产生矛盾。
                  </li>
                </ol>
                <p className="text-ink font-medium">
                  因此起点 0、正向 <MathFormula tex={`${clockHalf}`} /> 项与反向{' '}
                  <MathFormula tex={`${clockHalf}`} /> 项互不相交，合并后正好走遍全部{' '}
                  <MathFormula tex={`1 + ${clockHalf} + ${clockHalf} = ${clockM}`} /> 个桶。
                </p>
              </div>
            )}
            {clockInfo.modType === 'prime-4k1' && clockInfo.fourK1Proof && (
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <AlertTriangle className="h-5 w-5 text-ink shrink-0" />
                  <span>
                    <MathFormula tex={`M = ${clockM} = 4 \\times ${(clockM - 1) / 4} + 1`} />
                    （素数）：正反两链捉对完全碰撞
                  </span>
                </div>
                <p>
                  由费马两平方和定理，每个 <MathFormula tex="4k+1" /> 型素数都可分解为两整数的平方和。对于{' '}
                  <MathFormula tex={`M = ${clockM}`} />：
                </p>
                <div className="rounded-lg border border-line bg-white px-4 py-3 font-mono text-sm text-ink space-y-1">
                  <div>
                    <MathFormula tex={`${clockM} = ${clockInfo.fourK1Proof.a}^2 + ${clockInfo.fourK1Proof.b}^2`} />
                  </div>
                  <div>
                    逆元{' '}
                    <MathFormula
                      tex={`${clockInfo.fourK1Proof.b}^{-1} \\equiv ${clockInfo.fourK1Proof.bInv} \\pmod{${clockM}}`}
                    />
                    ，取{' '}
                    <MathFormula
                      tex={`r \\equiv ${clockInfo.fourK1Proof.a} \\cdot ${clockInfo.fourK1Proof.bInv} \\equiv ${clockInfo.fourK1Proof.r} \\pmod{${clockM}}`}
                    />
                  </div>
                  <div>
                    验证：
                    <MathFormula
                      tex={`r^2 = ${clockInfo.fourK1Proof.r}^2 = ${clockInfo.fourK1Proof.r * clockInfo.fourK1Proof.r} \\equiv -1 \\pmod{${clockM}}`}
                    />
                  </div>
                </div>
                <p>
                  于是对每一个 <MathFormula tex="u \in \{1, \dots, (M-1)/2\}" />
                  ，令 <MathFormula tex="v \equiv \pm u r \pmod M" /> 都有{' '}
                  <MathFormula tex="u^2 + v^2 \equiv u^2(1 + r^2) \equiv 0 \pmod M" />
                  ，导致<strong>每一个非零正向落点都与某个反向落点重合</strong>
                  ，完整试探仍有 {clockHalf} 个桶不可达：
                </p>
                <div className="flex flex-wrap gap-2">
                  {clockInfo.fourK1Proof.pairs.map((p) => (
                    <span
                      key={p.u}
                      className="rounded-md border border-line bg-white px-2.5 py-1 font-mono text-xs text-ink"
                    >
                      +{p.u}² ≡ −{p.v}² ≡ {p.residue} (mod {clockM})
                    </span>
                  ))}
                </div>
              </div>
            )}
            {clockInfo.modType === 'composite' && (
              <div className="rounded-xl border border-line bg-surface-2 p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <AlertTriangle className="h-5 w-5 text-ink shrink-0" />
                  <span>
                    <MathFormula tex={`M = ${clockM}`} />
                    （合数）：二次剩余严重匮乏，大量死桶不可达
                  </span>
                </div>
                <p>
                  M = {clockM} 是合数。完整双向试探只能覆盖 {analyzeModularClock(clockM, clockHalf).coveredCount}{' '}
                  个桶。15 虽可写成 4 × 3 + 3，却只能覆盖 9 个桶，不能省略素数条件。
                </p>
                <p>
                  当前前缀尚未到达的{' '}
                  <strong>
                    {clockInfo.deadResidues.length} 个桶（
                    {clockInfo.deadResidues.map((x) => `[${x}]`).join('、')}）
                  </strong>{' '}
                  可在拖动滑杆后继续核对。
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      <Derivation />
    </div>
  )
}
