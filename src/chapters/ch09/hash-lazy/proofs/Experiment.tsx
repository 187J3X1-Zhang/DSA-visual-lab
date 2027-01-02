import { useMemo, useState } from 'react'
import { MathFormula } from '../../../../ui/MathFormula'
import { birthdayCollisionProb, expectedProbes } from '../trace'
import { ResizeCosts } from './ResizeCosts'
export default function Experiment() {
  const [bpM, setBpM] = useState(365)
  const [bpN, setBpN] = useState(23)
  const [lambdaVal, setLambdaVal] = useState(0.5)
  const bpCurve = useMemo(() => {
    const maxN = Math.min(bpM, Math.max(60, Math.round(Math.sqrt(bpM) * 3.8)))
    const pts: { n: number; p: number }[] = []
    for (let n = 1; n <= maxN; n++) {
      pts.push({ n, p: birthdayCollisionProb(bpM, n) })
    }
    const halfN = pts.find((pt) => pt.p >= 0.5)?.n ?? maxN
    const currP = birthdayCollisionProb(bpM, bpN)
    return { maxN, pts, halfN, currP }
  }, [bpM, bpN])
  const probeStats = useMemo(() => expectedProbes(lambdaVal), [lambdaVal])
  const curveGeometry = useMemo(() => {
    const w = 680
    const h = 325
    const padL = 74
    const padR = 26
    const padT = 26
    const padB = 54
    const plotW = w - padL - padR
    const plotH = h - padT - padB
    const yMax = 10
    const toX = (lam: number) => padL + ((lam - 0.05) / 0.9) * plotW
    const toY = (val: number) => padT + plotH - (Math.min(yMax, val) / yMax) * plotH
    const samples: number[] = []
    for (let i = 5; i <= 95; i += 2) samples.push(i / 100)
    const buildPath = (fn: (lam: number) => number) =>
      samples
        .map((lam, idx) => {
          const v = fn(lam)
          return `${idx === 0 ? 'M' : 'L'} ${toX(lam).toFixed(1)} ${toY(v).toFixed(1)}`
        })
        .join(' ')
    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      yMax,
      toX,
      toY,
      paths: {
        linearUnsucc: buildPath((l) => expectedProbes(l).linearUnsucc),
        linearSucc: buildPath((l) => expectedProbes(l).linearSucc),
        uniformUnsucc: buildPath((l) => expectedProbes(l).uniformUnsucc),
        uniformSucc: buildPath((l) => expectedProbes(l).uniformSucc),
        chainingSucc: buildPath((l) => expectedProbes(l).chainingSucc),
      },
    }
  }, [])
  return (
    <div className="proof">
      <div className="space-y-6">
        <div className="rounded-xl border border-[var(--color-line)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--color-ink)]">生日问题与散列表中第一次冲突</h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--color-ink-2)]">
                即便散列函数完全均匀随机，往 <MathFormula tex="M" /> 个桶中投入 <MathFormula tex="n" />{' '}
                个词条时，至少发生一次冲突的概率为{' '}
                <MathFormula tex="P_M(n) = 1 - \prod_{k=1}^{n-1}\left(1 - \frac{k}{M}\right)" />
                。当 <MathFormula tex="M = 365" /> 时，仅仅投入 <MathFormula tex="n = 23" /> 个词条（装填因子仅
                6.3%），冲突概率便已跨过 50%。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { m: 365, n: 23, label: 'M=365, n=23（经典）' },
                { m: 365, n: 50, label: 'M=365, n=50' },
                { m: 100, n: 12, label: 'M=100, n=12' },
                { m: 1000, n: 38, label: 'M=1000, n=38' },
              ].map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => {
                    setBpM(q.m)
                    setBpN(q.n)
                  }}
                  className="rounded-lg border border-[var(--color-line)] bg-[var(--color-surface-2)] px-2.5 py-1 text-xs font-mono text-[var(--color-ink-2)] hover:border-line hover:text-ink transition"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-ink-2)]">桶数组容量 M</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">{bpM}</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={1000}
                  step={5}
                  value={bpM}
                  onChange={(e) => {
                    const nextM = Number(e.target.value)
                    setBpM(nextM)
                    setBpN((prev) => Math.min(prev, nextM))
                  }}
                  className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-ink-2)]">投入词条数 n</span>
                  <span className="font-mono font-semibold text-[var(--color-ink)]">{bpN}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={bpCurve.maxN}
                  step={1}
                  value={Math.min(bpN, bpCurve.maxN)}
                  onChange={(e) => setBpN(Number(e.target.value))}
                  className="w-full h-2 accent-[var(--color-ink)] cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-3">
                  <div className="text-xs text-[var(--color-ink-3)]">装填因子 n / M</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[var(--color-ink)]">
                    {((bpN / bpM) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-line bg-surface-2 p-3">
                  <div className="text-xs text-ink">至少一次冲突概率</div>
                  <div className="mt-1 font-mono text-lg font-bold text-ink">
                    {(bpCurve.currP * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                当 <MathFormula tex={`M = ${bpM}`} /> 时，冲突概率首次达到 50% 仅需{' '}
                <strong className="font-mono text-[var(--color-ink)]">n = {bpCurve.halfN}</strong> （约为{' '}
                <MathFormula tex="1.177\sqrt{M}" />
                ）。这说明靠单纯扩大空间无法根除冲突，必须配合成熟的冲突排解机制。
              </p>
            </div>
            <div className="lg:col-span-7 overflow-x-auto">
              <svg viewBox="0 0 540 270" className="w-full h-auto max-w-[560px] mx-auto">
                {(() => {
                  const padL = 64
                  const padR = 24
                  const padT = 26
                  const padB = 50
                  const pW = 540 - padL - padR
                  const pH = 270 - padT - padB
                  const xOf = (nVal: number) => padL + ((nVal - 1) / Math.max(1, bpCurve.maxN - 1)) * pW
                  const yOf = (pVal: number) => padT + pH - pVal * pH
                  const pathD = bpCurve.pts
                    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.n).toFixed(1)} ${yOf(pt.p).toFixed(1)}`)
                    .join(' ')
                  const clampedN = Math.min(bpN, bpCurve.maxN)
                  const dotX = xOf(clampedN)
                  const dotY = yOf(bpCurve.currP)
                  const halfX = xOf(bpCurve.halfN)
                  const halfY = yOf(0.5)
                  const dotLabelRight = dotX < padL + pW - 150
                  const dotLabelY =
                    dotY < padT + 26
                      ? dotY + 24
                      : Math.abs(dotX - halfX) < 70 && Math.abs(dotY - (padT + pH - 12)) < 40
                        ? dotY - 22
                        : dotY - 12
                  return (
                    <g>
                      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                        <g key={v}>
                          <line
                            x1={padL}
                            y1={yOf(v)}
                            x2={padL + pW}
                            y2={yOf(v)}
                            stroke={v === 0.5 ? 'var(--viz-error-solid)' : 'var(--color-line)'}
                            strokeDasharray={v === 0.5 ? '5 4' : undefined}
                            strokeWidth={v === 0.5 ? 1.6 : 1}
                          />
                          <text
                            x={padL - 10}
                            y={yOf(v) + 5}
                            textAnchor="end"
                            fontSize="14"
                            fill="var(--color-ink-2)"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            {Math.round(v * 100)}%
                          </text>
                        </g>
                      ))}
                      <line
                        x1={padL}
                        y1={padT}
                        x2={padL}
                        y2={padT + pH}
                        stroke="var(--color-ink-4)"
                        strokeWidth="1.8"
                      />
                      <line
                        x1={padL}
                        y1={padT + pH}
                        x2={padL + pW}
                        y2={padT + pH}
                        stroke="var(--color-ink-4)"
                        strokeWidth="1.8"
                      />
                      <text
                        x={padL + pW / 2}
                        y={256}
                        textAnchor="middle"
                        fontSize="14.5"
                        fill="var(--viz-a-text)"
                        fontFamily="Consolas, 'SimSun', monospace"
                      >
                        词条数量 n（表长 M = {bpM}）
                      </text>
                      <line
                        x1={halfX}
                        y1={halfY}
                        x2={halfX}
                        y2={padT + pH}
                        stroke="var(--viz-error-solid)"
                        strokeDasharray="4 3"
                        strokeWidth="1.8"
                      />
                      <text
                        x={halfX + 8}
                        y={padT + pH - 10}
                        fontSize="14"
                        fontWeight="700"
                        fill="var(--viz-error-text)"
                        fontFamily="Consolas, 'SimSun', monospace"
                      >
                        50% 阈值 n={bpCurve.halfN}
                      </text>
                      <path d={pathD} fill="none" stroke="var(--viz-a-solid)" strokeWidth="3" />
                      <circle
                        cx={dotX}
                        cy={dotY}
                        r="6.5"
                        fill="var(--viz-error-solid)"
                        stroke="var(--color-surface)"
                        strokeWidth="2.2"
                      />
                      <text
                        x={dotLabelRight ? dotX + 12 : dotX - 12}
                        y={dotLabelY}
                        textAnchor={dotLabelRight ? 'start' : 'end'}
                        fontSize="14.5"
                        fontWeight="700"
                        fill="var(--viz-error-text)"
                        fontFamily="Consolas, 'SimSun', monospace"
                      >
                        n={clampedN}: {(bpCurve.currP * 100).toFixed(1)}%
                      </text>
                    </g>
                  )
                })()}
              </svg>
            </div>
          </div>
        </div>
        <ResizeCosts
          lambdaVal={lambdaVal}
          setLambdaVal={setLambdaVal}
          curveGeometry={curveGeometry}
          probeStats={probeStats}
        />
      </div>
      <details className="derivation">
        <summary>展开原理与推导</summary>
        <div className="space-y-6 leading-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">查找时越过墓碑，插入时复用它的位置</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                因为多条冲突试探链彼此交叠，删除节点不能直接恢复为空宅，否则会截断后方存活词条的探测路径。置为故居后，
                <code className="font-mono">get()</code> 见到 <code className="font-mono">used==true</code>{' '}
                便视为通路
                <strong>透明跨过</strong>；而一旦确认目标不存在，
                <code className="font-mono">put()</code>{' '}
                却可以把新词条填进靠前的故居，避免空间永久泄漏并缩短未来探测距离。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2">
              <div className="text-sm font-bold text-ink">从曾用桶的比例判断何时重建，再按有效记录数选择容量</div>
              <p className="text-sm leading-7 text-[var(--color-ink-2)]">
                <code className="font-mono">_s</code> 负责锁住首个空桶（空宅或故居），
                <code className="font-mono">_r</code>{' '}
                继续向前查重至首个空宅，一趟兼顾查找与插入落点。由于故居同样拖长失败查找的探测链，表满与否看的是有效占用{' '}
                <MathFormula tex="U/M" /> 而非存活率 <MathFormula tex="N/M" />
                ；触发重散列后重建为 <MathFormula tex="\text{primeNLT}(4N)" /> 并清零故居，保证重置后{' '}
                <MathFormula tex="U = N \le M/4" />
                ，将重建成本均匀摊还为 <MathFormula tex="O(1)" />。
              </p>
            </div>
          </div>
          <p className="leading-8">
            如果要把一组带关键码的数据存下来并随时按关键码查找，最省心的思路是用关键码直接当数组下标（例如把 8
            位校内电话号码直接当作长度 <MathFormula tex="10^8" />{' '}
            数组的下标）。但实际有效条目往往只有几万条，直接定址会浪费超过 99%
            的空间。散列表的做法是准备一个规模与实际数据量相当的桶数组{' '}
            <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">ht[0..M-1]</code>
            ，通过散列函数把任意关键码压缩到 <MathFormula tex="[0, M)" /> 范围内。
          </p>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">一、空宅、故居、非空三态与懒惰删除</h3>
            <p className="leading-8">
              当多个不同关键码映射到同一个起始桶时，封闭散列会沿试探链（例如线性试探{' '}
              <MathFormula tex="+1, +2, \dots" />
              ）顺次寻找空桶安放。为了兼顾试探链连通性与空间复用，只需增加一个布尔数组{' '}
              <code className="font-mono text-sm bg-[var(--color-surface-2)] px-1.5 py-0.5 rounded">
                used[0..M-1]
              </code>
              ，即可把每个桶精确划分为三种状态：
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>
                  空宅（<code className="font-mono">x</code>）
                </strong>
                ：<code className="font-mono">ht[i] == nullptr</code> 且{' '}
                <code className="font-mono">used[i] == false</code>
                ，从未使用过，代表试探链的真正终点。
              </li>
              <li>
                <strong>
                  故居（<code className="font-mono">+</code>，又称墓碑）
                </strong>
                ：<code className="font-mono">ht[i] == nullptr</code> 且{' '}
                <code className="font-mono">used[i] == true</code>
                ，曾经住过词条后来被删去。查找时必须越过它继续向后探测；插入时则可以重新接纳新词条。
              </li>
              <li>
                <strong>
                  非空（<code className="font-mono">*</code>）
                </strong>
                ：<code className="font-mono">ht[i] != nullptr</code> 且{' '}
                <code className="font-mono">used[i] == true</code>
                ，正在存放有效词条。
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              二、双指针单趟 <code className="font-mono">get(k)</code> 的精妙配合
            </h3>
            <p className="leading-8">
              为了避免插入新词条时先扫描一遍查重、再从头扫描一遍找空位，
              <code className="font-mono">get(k)</code> 维护两个内部位置成员 <code className="font-mono">_s</code>{' '}
              与 <code className="font-mono">_r</code>
              ，分两个阶段在一趟扫描内完成全部任务：
            </p>
            <ol className="list-decimal pl-6 space-y-2">
              <li>
                <strong>第一阶段</strong>：指针 <code className="font-mono">_s</code> 从起点{' '}
                <MathFormula tex="\text{hashCode}(k) \bmod M" /> 出发，只要遇到非空桶就比对关键码；若命中则直接令{' '}
                <code className="font-mono">_r = _s</code>{' '}
                返回，否则停在沿途第一所空桶（可能是故居，也可能是空宅）。
              </li>
              <li>
                <strong>第二阶段</strong>：令 <code className="font-mono">_r = _s</code> 继续向前推进，只要{' '}
                <code className="font-mono">used[_r]</code>{' '}
                为真就一路越过故居与非空桶继续核对，直到命中目标或遇见第一所真正的空宅。
              </li>
            </ol>
            <p className="leading-8">
              无论最终是否找到目标，试探链上的每个桶都至多只访问一次。若未命中，调用方{' '}
              <code className="font-mono">put(k, v)</code> 可以直接把新词条填入早已停好的{' '}
              <code className="font-mono">ht[_s]</code>
              ——优先复用靠前的故居，从而顺带缩短未来查找的探测距离。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--color-ink)]">
              重建以后，记录更少的表可以使用更小的容量
            </h3>
            <p className="leading-8">
              虽然懒惰删除不会增加存活词条数 <MathFormula tex="N" />
              ，但故居同样会延长不成功查找的探测链。决定探测长度的其实是「非空桶 + 故居」的总数{' '}
              <MathFormula tex="U" />
              。因此每次占用空宅使 <MathFormula tex="U" /> 增长后，都要检查 <MathFormula tex="2U > M" />
              。一旦有效装填因子超过 50%，就调用 <code className="font-mono">rehash()</code> 申请大小为{' '}
              <MathFormula tex="\text{primeNLT}(4N)" />{' '}
              的新表，将存活词条逐一重新散列迁入，同时令所有故居标记清零。若此前发生了大量删除使得{' '}
              <MathFormula tex="4N" /> 小于旧表长，重散列不仅清除了墓碑，还会顺势收缩空间。
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
