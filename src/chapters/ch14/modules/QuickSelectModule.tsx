import { useMemo, useState } from 'react';
import { Shuffle, Crosshair, BarChart3 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  QUICKSELECT_CODE,
  generateQuickSelectTrace,
  runQuickSelectMonteCarlo,
  type QuickSelectPivotMode,
} from '../algorithms/quickSelectTrace';

const DEFAULT_ARR = [24, 9, 37, 14, 5, 42, 19, 31, 8, 27, 12, 35, 16, 29, 3, 21];

export function QuickSelectModule() {
  const [values, setValues] = useState<number[]>(DEFAULT_ARR);
  const [k, setK] = useState(7);
  const [pivotMode, setPivotMode] = useState<QuickSelectPivotMode>('random');
  const [seed, setSeed] = useState(19);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1000);

  const [mcN, setMcN] = useState(200);
  const mcStats = useMemo(() => runQuickSelectMonteCarlo(mcN, 400), [mcN]);

  const maxBucketPct = useMemo(
    () => Math.max(1, ...mcStats.buckets.map((b) => (b.count / 400) * 100)),
    [mcStats],
  );

  const clampedK = Math.max(0, Math.min(values.length - 1, k));
  const trace = useMemo(
    () => generateQuickSelectTrace(values, clampedK, pivotMode, seed),
    [values, clampedK, pivotMode, seed],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];
  const n = values.length;
  const maxVal = Math.max(...values, 1);

  return (
    <AlgorithmPageShell
      sectionCode="14-B3"
      title="快速选取：单侧减治与期望 O(n) 分析"
      subtitle="QuickSelect · 借鉴快速排序的划分，但每次只深入一侧"
      coreIdea="在无序数组中找第 k 小的元素，其实不需要把整个数组都排好序。借用快速排序的一趟划分把随机轴点放到它的最终位置 mi 后，只要比较 k 与 mi 的大小关系：如果 k 恰好等于 mi 就直接结束；否则只需要沿着包含位置 k 的那一侧继续查找，把另一侧整块舍弃。因为每一轮只保留单侧子问题，期望总比较次数从 O(n log n) 下降到了线性 O(n)。"
      complexityMetrics={[
        { label: '期望时间复杂度', formula: 'O(n) < 4n', note: '理论保守上界 < 4n，实测平均约 3n 次比较', tone: 'good' },
        { label: '最好时间复杂度', formula: 'O(n)', note: '第一轮划分后轴点恰好落于目标位 k', tone: 'good' },
        { label: '最坏时间复杂度', formula: '\\Omega(n^2)', note: '每次不幸挑中极值导致只排除 1 个元素', tone: 'bad' },
        { label: '额外辅助空间', formula: 'O(1)', note: '单分支循环迭代，无需额外栈空间', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: 'random', label: '随机选轴点（期望线性）' },
                  { id: 'first', label: '固定首元素作轴点' },
                  { id: 'worst', label: '最坏对抗（每次只删 1 个）' },
                ] as { id: QuickSelectPivotMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPivotMode(m.id);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    pivotMode === m.id
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                const next = Array.from({ length: 16 }, () => Math.floor(Math.random() * 48) + 2);
                setValues(next);
                setSeed((s) => s + 11);
                setStepIndex(0);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3.5 py-2 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
            >
              <Shuffle className="h-4 w-4" />
              重新随机数组
            </button>
          </div>

          {/* Target k slider */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
              <Crosshair className="h-4 w-4 text-red-600" />
              目标位置 k（从 0 计）：
            </span>
            <input
              type="range"
              min={0}
              max={n - 1}
              value={clampedK}
              onChange={(e) => {
                setIsPlaying(false);
                setK(Number(e.target.value));
                setStepIndex(0);
              }}
              className="flex-1 min-w-[150px] h-2 accent-red-600 cursor-pointer"
            />
            <span className="rounded-lg bg-white border border-red-200 px-3 py-1 font-mono font-bold text-red-700">
              k = {clampedK}（第 {clampedK + 1} 小）
            </span>
          </div>

          {/* Main Visual Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 sm:p-6 space-y-6">
              {/* Bar visualization with clear top target arrow & bottom pivot arrow */}
              <div className="relative pt-20 pb-2 overflow-x-auto">
                <div
                  className="grid gap-2 min-w-[660px]"
                  style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
                >
                  {step.array.map((val, idx) => {
                    const isTargetCol = idx === step.k;
                    const isFound = step.phase === 'found' && idx === step.mi;
                    const isPivot = step.phase === 'partition-done' && idx === step.mi;
                    const inActive = idx >= step.lo && idx < step.hi;
                    const willBePruned =
                      step.phase === 'partition-done' &&
                      ((step.prunedSide === 'G' && idx >= step.mi && idx < step.hi) ||
                        (step.prunedSide === 'L' && idx >= step.lo && idx <= step.mi));

                    let barClass = 'bg-slate-200 text-slate-400 border-slate-300 opacity-40';
                    if (isFound) {
                      barClass = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                    } else if (isPivot) {
                      barClass = 'bg-red-600 text-white border-red-700';
                    } else if (willBePruned) {
                      barClass = 'bg-red-100 text-red-900 border-red-300 opacity-75';
                    } else if (inActive) {
                      if (step.phase === 'partition-done') {
                        barClass =
                          idx < step.mi
                            ? 'bg-blue-600 text-white border-blue-700'
                            : 'bg-blue-800 text-white border-blue-900';
                      } else {
                        barClass = 'bg-blue-600 text-white border-blue-700';
                      }
                    }

                    const hPct = Math.max(24, (val / maxVal) * 100);
                    return (
                      <div key={idx} className="flex flex-col items-center">
                        {/* Bar track container */}
                        <div className="relative flex w-full h-48 items-end justify-center">
                          {isTargetCol && (
                            <div className="absolute -top-17 bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center z-10 pointer-events-none">
                              <PointerArrow label={`k=${step.k}`} direction="down" tone="rose" />
                              <div className="w-0 flex-1 border-l-2 border-dashed border-red-500/60" />
                            </div>
                          )}
                          <div
                            style={{ height: `${hPct}%` }}
                            className={`algo-tile relative z-0 w-full rounded-t-lg border flex items-start justify-center pt-1.5 font-mono text-xs sm:text-sm font-bold ${barClass}`}
                          >
                            {val}
                          </div>
                        </div>

                        {/* Index + real upward arrow for pivot mi */}
                        <div className="mt-1.5 min-h-[58px] flex flex-col items-center justify-start font-mono text-xs text-[var(--ink-muted)]">
                          {isFound ? (
                            <PointerArrow label={`mi=k=${idx}`} tone="rose" />
                          ) : isPivot ? (
                            <PointerArrow label={`mi=${idx}`} tone="amber" />
                          ) : (
                            <span className="mt-1">{idx}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Round shrinking strip */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    各轮剩余搜索规模变化（随机选轴点呈等比缩小，最坏情况每次只减 1）
                  </span>
                  <span className="font-mono text-blue-800 font-semibold">
                    累计比较：{step.comparisons} 次（约 {(step.comparisons / n).toFixed(2)} × n）
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {step.roundSizes.length === 0 ? (
                    <span className="text-sm text-[var(--ink-muted)]">尚未开始第一轮划分</span>
                  ) : (
                    step.roundSizes.map((sz, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 font-mono text-sm text-blue-950">
                          第 {i + 1} 轮：{sz} 个
                        </span>
                        {i < step.roundSizes.length - 1 && (
                          <span className="text-[var(--ink-muted)] text-sm">→</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                <p className="text-base text-[var(--ink-primary)] leading-8">{step.caption}</p>
              </div>
            </div>
          )}

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={trace.length}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title="参考代码：quickSelect（C++）"
            lines={QUICKSELECT_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-4">
          <p className="leading-8">
            对比快速排序与快速选取，可以一眼看出复杂度从 <MathFormula tex="O(n\log n)" /> 降到 <MathFormula tex="O(n)" /> 的根源：快速排序每趟划分后<strong>左右两侧都要递归</strong>，每层总规模恒为 <MathFormula tex="n" />，共 <MathFormula tex="O(\log n)" /> 层；而快速选取每趟只沿包含目标 <MathFormula tex="k" /> 的<strong>单侧深入</strong>，子问题规模呈等比数列衰减，首项主导了整个级数之和。
          </p>
          <p className="leading-8">
            <strong>三个常见常数（2n / 3n / 4n）为何各不相同？</strong>
            若每轮轴点都理想地正好切在正中间，工作量是等比数列 <MathFormula tex="n + \frac{n}{2} + \frac{n}{4} + \cdots \le 2n" />；在真实的随机轴点下，寻找中位数的精确期望比较次数约为 <MathFormula tex="\approx 3n" />（右侧实验可见实测稳定在 <MathFormula tex="2.8n \sim 3.4n" />）；而在下方理论证明中，为了消除对目标位置 <MathFormula tex="k" /> 的依赖，我们保守地假设每次都必须走较长的那一侧，由此解不等式 <MathFormula tex="n + \frac{3}{4}cn \le cn" /> 得到干净严格的理论常数上界 <MathFormula tex="c = 4" />（即 <MathFormula tex="T(n) < 4n" />）。
          </p>
          <p className="leading-8">
            不过，由于轴点是随机猜测出来的，如果运气极端不好，每一轮都恰好挑中当前区间的极值，每次就只能排除 1 个元素，最坏情况下依然会退化到 <MathFormula tex="\Omega(n^2)" />。为了从理论上消除这种最坏情况，下一节会引入确定性的线性选取算法（BFPRT）。
          </p>
        </div>
      }
      complexityLab={
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Guess-and-verify recurrence proof */}
          <div className="lg:col-span-6 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-3.5">
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              期望线性时间的归纳证明：“先猜测、再验证”
            </h3>
            <div className="text-sm sm:text-base text-[var(--ink-secondary)] leading-8 space-y-2.5">
              <p>
                为了给平均时间找一个严格上界，我们做最保守的估计：假设每一轮目标 <MathFormula tex="k" /> 总是落在<strong>较长</strong>的那一侧（长度为 <MathFormula tex="\max\{j, n - j - 1\}" />）。因为轴点等概率落在 <MathFormula tex="n" /> 个位置上，由左右对称性可得：
              </p>
              <MathFormula
                display
                tex="T(n) \le (n - 1) + \frac{2}{n}\sum_{j=n/2}^{n-1} T(j)"
              />
              <p>
                <strong className="text-red-800">第一步（提出猜想）：</strong>
                我们猜想存在常数 <MathFormula tex="c = 4" />，使得对任意规模都有 <MathFormula tex="T(n) < 4n" />。
              </p>
              <p>
                <strong className="text-blue-900">第二步（代入归纳假设验证）：</strong>
                将 <MathFormula tex="T(j) < 4j" /> 代入右端求和式，利用等差数列求和公式 <MathFormula tex="\sum_{j=n/2}^{n-1} j \approx \frac{3n^2}{8}" />：
              </p>
              <MathFormula
                display
                tex="T(n) \le (n - 1) + \frac{2}{n}\sum_{j=n/2}^{n-1} 4j \;\approx\; (n - 1) + 3n < 4n"
              />
              <p className="text-sm leading-7 text-[var(--ink-muted)]">
                常数 <MathFormula tex="c = 4" /> 的来源十分透明：右端递归项贡献了约 <MathFormula tex="\frac{3}{4}cn" />，加上本轮划分的 <MathFormula tex="n" />，解不等式 <MathFormula tex="n + \frac{3}{4}cn \le cn" /> 恰好得到 <MathFormula tex="c \ge 4" />。
              </p>
            </div>
          </div>

          {/* Live Monte Carlo Simulator */}
          <div className="lg:col-span-6 rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[var(--algo-accent)]" />
                实时随机实验（400 次独立运行统计）
              </h3>
              <div className="flex items-center gap-1.5 text-sm">
                {[50, 200, 1000].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setMcN(sz)}
                    className={`rounded-md px-2.5 py-1 font-mono border ${
                      mcN === sz
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                    }`}
                  >
                    n={sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-blue-200 bg-blue-50/55 p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">400 次平均比较次数</div>
                <div className="font-mono text-lg font-bold text-blue-900 mt-0.5">
                  {mcStats.avgRatio.toFixed(2)} · n
                </div>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/45 p-3.5">
                <div className="text-xs text-[var(--ink-muted)]">理论上界 / 实验最差值</div>
                <div className="font-mono text-lg font-bold text-red-900 mt-0.5">
                  &lt; 4.00n / {mcStats.maxRatio.toFixed(2)}n
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              {mcStats.buckets.map((b) => {
                const pct = (b.count / 400) * 100;
                const barW = pct > 0 ? Math.max(4, Math.min(100, (pct / maxBucketPct) * 100)) : 0;
                return (
                  <div key={b.label} className="flex items-center gap-2.5 font-mono text-sm">
                    <span className="w-20 shrink-0 text-[var(--ink-muted)]">{b.label}</span>
                    <div className="flex-1 h-5 rounded bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded bg-blue-600 transition-all"
                        style={{ width: `${barW}%` }}
                      />
                    </div>
                    <span className="w-16 shrink-0 text-right text-[var(--ink-secondary)]">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-sm leading-7 text-[var(--ink-secondary)]">
              切换不同的数组规模 n = 50、200、1000 可以观察到，平均比较次数与 n 的比值始终稳定在 2.8 到 3.4 之间（近似 3n），直观印证了快速选取的线性期望复杂度。
            </p>
          </div>
        </div>
      }
    />
  );
}
