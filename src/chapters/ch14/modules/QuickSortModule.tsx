import { useMemo, useState } from 'react';
import { Layers, Shuffle, Sparkles, TrendingUp, Grid3X3 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  QUICKSORT_ITERATIVE_CODE,
  QUICKSORT_NAIVE_CODE,
  generateQuickSortTrace,
  type QuickSortPivotStrategy,
  type QuickSortStackMode,
} from '../algorithms/quicksortTrace';

const QS_PRESETS = [
  {
    id: 'balanced',
    label: '常规乱序（14 元素）',
    values: [9, 3, 14, 1, 7, 12, 5, 11, 2, 8, 13, 4, 10, 6],
    strategy: 'median3' as QuickSortPivotStrategy,
  },
  {
    id: 'stress',
    label: '偏斜划分压力测试（16 元素）',
    values: [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    strategy: 'worst' as QuickSortPivotStrategy,
  },
  {
    id: 'sorted',
    label: '已升序 + 首元素作轴点',
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    strategy: 'first' as QuickSortPivotStrategy,
  },
];

type ProofTab = 'stack' | 'depth' | 'backward';

export function QuickSortModule() {
  const [values, setValues] = useState<number[]>(QS_PRESETS[1].values);
  const [stackMode, setStackMode] = useState<QuickSortStackMode>('sedgewick');
  const [pivotStrategy, setPivotStrategy] = useState<QuickSortPivotStrategy>('worst');
  const [seed, setSeed] = useState(42);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Proof lab states
  const [proofTab, setProofTab] = useState<ProofTab>('stack');
  const [indStage, setIndStage] = useState<0 | 1 | 2>(0);
  const [lambda, setLambda] = useState(0.5);
  const [bwN, setBwN] = useState(8);
  const [bwPair, setBwPair] = useState<[number, number]>([2, 6]);

  const trace = useMemo(
    () => generateQuickSortTrace(values, stackMode, pivotStrategy, seed),
    [values, stackMode, pivotStrategy, seed],
  );

  const counterTrace = useMemo(
    () =>
      generateQuickSortTrace(
        values,
        stackMode === 'sedgewick' ? 'naive' : 'sedgewick',
        pivotStrategy,
        seed,
      ),
    [values, stackMode, pivotStrategy, seed],
  );

  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];
  const n = values.length;

  const sedgewickPeak =
    stackMode === 'sedgewick'
      ? trace[trace.length - 1]?.peakStackSize ?? 0
      : counterTrace[counterTrace.length - 1]?.peakStackSize ?? 0;
  const naivePeak =
    stackMode === 'naive'
      ? trace[trace.length - 1]?.peakStackSize ?? 0
      : counterTrace[counterTrace.length - 1]?.peakStackSize ?? 0;

  const finalTreeHeight = useMemo(() => {
    const last = trace[trace.length - 1];
    if (!last || last.treeNodes.length === 0) return 0;
    return last.treeNodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0) + 1;
  }, [trace]);

  const treeByDepth = useMemo(() => {
    if (!step) return [];
    const maxD = step.treeNodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0);
    const rows: typeof step.treeNodes[] = Array.from({ length: maxD + 1 }, () => []);
    for (const nd of step.treeNodes) rows[nd.depth].push(nd);
    return rows;
  }, [step]);

  const bwSummary = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < bwN; i++) {
      for (let j = i + 1; j < bwN; j++) {
        sum += 2 / (j - i + 1);
      }
    }
    const approx = 2 * bwN * Math.log(bwN);
    return { exact: sum, approx };
  }, [bwN]);

  const depthMetrics = useMemo(() => {
    const pSingle = lambda;
    const pMed3 = (lambda * (3 - lambda * lambda)) / 2;
    const factor = 1 / Math.log2(2 / (1 + lambda));
    const expDepthSingle = factor / pSingle;
    const expDepthMed3 = factor / pMed3;
    return { pSingle, pMed3, factor, expDepthSingle, expDepthMed3 };
  }, [lambda]);

  return (
    <AlgorithmPageShell
      sectionCode="14-A3 · A4 · A5"
      title="快速排序：轴点树、栈空间优化与后向分析"
      subtitle="Quicksort · 最坏 O(log n) 栈深 · 递归深度概率 · 期望 1.386 n log₂ n"
      coreIdea="把一趟划分不断递归应用于左右两侧的子区间，所有被选出的轴点会自然组织成一棵二叉树。为了让最坏情况下的额外栈空间不超过 O(log n)，可以在迭代入栈时采用“较大子区间先入栈、较小子区间先处理”的顺序；而在分析平均比较次数时，从已经排好序的结果倒推（称为后向分析），可以非常直接地算出任意两个元素发生比较的概率恰好是 2/(j−i+1)。"
      complexityMetrics={[
        { label: '期望比较次数', formula: '1.386\\,n\\log_2 n', note: '等价于 2 n ln n，且以极高概率成立', tone: 'good' },
        { label: '期望移动次数', formula: '0.462\\,n\\log_2 n', note: '大约只有比较次数的三分之一', tone: 'good' },
        { label: '最坏时间复杂度', formula: 'O(n^2)', note: '仅在每次都选到极值轴点时发生', tone: 'warn' },
        { label: '最坏辅助栈空间', formula: 'O(\\log n)', note: '经由 Sedgewick 入栈顺序严格保证', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStackMode('sedgewick');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  stackMode === 'sedgewick'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Sedgewick 策略（大先入、小先算）
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStackMode('naive');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  stackMode === 'naive'
                    ? 'bg-white text-red-700 shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                朴素策略（固定先压右、先算左）
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {QS_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setValues(p.values);
                    setPivotStrategy(p.strategy);
                    setStepIndex(0);
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  const arr = Array.from({ length: 14 }, (_, i) => i + 1).sort(
                    () => Math.random() - 0.5,
                  );
                  setValues(arr);
                  setSeed((s) => s + 7);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                随机数组
              </button>
            </div>
          </div>

          {/* Pivot strategy & live contrast: Tree Height vs Stack Depth */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[var(--ink-secondary)]">轴点选取方式：</span>
              {(
                [
                  { id: 'random', label: '随机选取' },
                  { id: 'median3', label: '三者取中' },
                  { id: 'first', label: '固定首元素' },
                  { id: 'worst', label: '偏斜对抗（右侧只留 2 个）' },
                ] as { id: QuickSortPivotStrategy; label: string }[]
              ).map((ps) => (
                <button
                  key={ps.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPivotStrategy(ps.id);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3 py-1 border text-sm transition ${
                    pivotStrategy === ps.id
                      ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                  }`}
                >
                  {ps.label}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm">
              <span className="text-slate-700 font-semibold">
                递归树总高：{finalTreeHeight}
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <span className="text-blue-800 font-semibold">
                Sedgewick 峰值栈深：{sedgewickPeak}
              </span>
              <span className="text-[var(--border-strong)]">|</span>
              <span className="text-red-700 font-semibold">
                朴素峰值栈深：{naivePeak}
              </span>
            </div>
          </div>

          {/* Main Visual Stage: Partition Call Tree + Live Stack */}
          {step && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left 8 cols */}
              <div className="lg:col-span-8 rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前数组状态与轴点调用树
                  </span>
                  <span className="font-mono text-sm text-[var(--ink-secondary)]">
                    累计比较 {step.totalComparisons} 次 · 移动 {step.totalMoves} 次
                  </span>
                </div>

                {/* Larger Array Strip inside horizontal scroll */}
                <div className="overflow-x-auto pb-1">
                  <div
                    className="grid gap-1.5 min-w-[720px]"
                    style={{ gridTemplateColumns: `repeat(${n}, minmax(44px, 1fr))` }}
                  >
                    {step.array.map((val, idx) => {
                      const isPivotNow = step.lastPivotRank === idx;
                      const inActive =
                        step.activeInterval &&
                        idx >= step.activeInterval[0] &&
                        idx < step.activeInterval[1];
                      const isFixed = step.fixedMask[idx];
                      return (
                        <div key={idx} className="flex flex-col items-center">
                          <div
                            className={`algo-tile flex h-12 w-full items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                              isPivotNow
                                ? 'bg-red-600 text-white border-red-700 scale-105 shadow-xs'
                                : isFixed
                                  ? 'bg-blue-50 text-blue-900 border-blue-300'
                                  : inActive
                                    ? 'bg-red-50 text-red-900 border-red-300'
                                    : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                            }`}
                          >
                            {val}
                          </div>
                          <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                            {isPivotNow ? <strong className="text-red-700">↑轴</strong> : idx}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Stacked Partition Tree */}
                <div className="space-y-2 pt-3 border-t border-[var(--border-soft)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>调用树分层视图（红块代表已落位的轴点，带 # 号的深蓝/深红块代表栈内待处理区间）</span>
                    <span className="font-mono font-semibold text-[var(--ink-secondary)]">
                      当前树高：{treeByDepth.length} · 当前栈深：{step.stack.length}
                    </span>
                  </div>
                  <div className="space-y-1.5 overflow-x-auto pb-1">
                    {treeByDepth.map((row, depth) => (
                      <div key={depth} className="relative h-9 w-full min-w-[560px]">
                        {row.map((nd) => {
                          const leftPct = (nd.lo / n) * 100;
                          const widthPct = ((nd.hi - nd.lo) / n) * 100;
                          const stackPos = step.stack.findIndex((f) => f.id === nd.id);
                          const isQueued = stackPos !== -1;

                          let bgClass = 'bg-slate-200/75 border-slate-300 text-slate-700';
                          if (nd.status === 'done') {
                            bgClass =
                              nd.side === 'L'
                                ? 'bg-blue-50 border-blue-300 text-blue-900'
                                : nd.side === 'G'
                                  ? 'bg-red-50 border-red-300 text-red-900'
                                  : 'bg-blue-100 border-blue-300 text-blue-950';
                          } else if (isQueued) {
                            bgClass =
                              nd.side === 'L'
                                ? 'bg-blue-600 border-blue-700 text-white shadow-xs'
                                : 'bg-blue-800 border-blue-900 text-white shadow-xs';
                          }

                          return (
                            <div
                              key={nd.id}
                              style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                              className={`absolute top-0 bottom-0 rounded-md border flex items-center justify-center font-mono text-xs font-bold ${bgClass}`}
                              title={`[${nd.lo}, ${nd.hi})`}
                            >
                              {isQueued && <span>#{stackPos + 1}</span>}
                              {nd.pivotRank !== undefined && (
                                <div
                                  style={{
                                    left: `${((nd.pivotRank - nd.lo) / (nd.hi - nd.lo)) * 100}%`,
                                    width: `${(1 / (nd.hi - nd.lo)) * 100}%`,
                                  }}
                                  className="absolute top-0 bottom-0 rounded-sm bg-red-600 text-white flex items-center justify-center text-xs font-bold shadow-xs"
                                >
                                  {nd.pivotValue}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 4 cols: Live Task Stack */}
              <div className="lg:col-span-4 rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                      <Layers className="h-4 w-4 text-[var(--algo-accent)]" />
                      待处理任务栈（{step.stack.length} 项）
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      ⌊log₂n⌋ = {Math.floor(Math.log2(Math.max(1, n)))}
                    </span>
                  </div>

                  {/* Live contrast strip: Tree height vs Peak stack depth */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                      <div className="text-[var(--ink-muted)]">调用树高（最坏 Θ(n)）</div>
                      <div className="text-base font-bold text-slate-800 mt-0.5">{treeByDepth.length} 层</div>
                    </div>
                    <div
                      className={`rounded-lg border px-2.5 py-2 ${
                        stackMode === 'sedgewick'
                          ? 'border-blue-200 bg-blue-50/70'
                          : 'border-red-200 bg-red-50/70'
                      }`}
                    >
                      <div className="text-[var(--ink-muted)]">峰值栈深</div>
                      <div
                        className={`text-base font-bold mt-0.5 ${
                          stackMode === 'sedgewick' ? 'text-blue-900' : 'text-red-800'
                        }`}
                      >
                        {step.peakStackSize} 帧
                      </div>
                    </div>
                  </div>

                  <div className="min-h-[200px] rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-3 flex flex-col justify-end gap-2">
                    {step.stack.length === 0 ? (
                      <div className="my-auto text-center text-sm text-[var(--ink-muted)]">
                        栈为空，所有子区间已处理完毕
                      </div>
                    ) : (
                      [...step.stack].reverse().map((frame, revIdx) => {
                        const isTop = revIdx === 0;
                        const size = frame.hi - frame.lo;
                        return (
                          <div
                            key={frame.id}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-sm ${
                              isTop
                                ? 'border-red-400 bg-red-50 text-red-900 font-semibold shadow-2xs'
                                : 'border-[var(--border-soft)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            <span>
                              {isTop ? '→ 栈顶 ' : `#${step.stack.length - revIdx} `}
                              [{frame.lo}, {frame.hi})
                            </span>
                            <span className="rounded bg-white px-2 py-0.5 text-xs">
                              长 {size}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[var(--border-soft)] p-3 text-sm text-[var(--ink-secondary)] leading-7">
                  截至当前峰值栈深：<strong className="font-mono text-[var(--ink-primary)]">{step.peakStackSize}</strong>。
                  {stackMode === 'sedgewick'
                    ? '即便偏斜划分把调用树拉得很深，由于每次先处理较短一侧，待处理的大任务留在栈底，栈高始终被锁死在 ⌊log₂ n⌋ 以内。'
                    : '由于不比较两侧长短，当大区间在左侧时，右侧的小区间会一层层堆积在栈里，峰值栈深直逼 O(n)。'}
                </div>
              </div>
            </div>
          )}

          {/* Step caption */}
          {step && (
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 text-base text-[var(--ink-primary)] leading-8">
              {step.caption}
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
            title={
              stackMode === 'sedgewick'
                ? '参考代码：Sedgewick 迭代贪心快排（C++）'
                : '参考代码：朴素迭代快排（固定先压右、先算左）'
            }
            lines={stackMode === 'sedgewick' ? QUICKSORT_ITERATIVE_CODE : QUICKSORT_NAIVE_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              难点一：为什么递归树高仍可达 O(n)，但栈深却严格不超过 O(log n)？
            </h3>
            <p className="leading-8">
              <strong>递归树高度</strong>衡量的是“划分链条的最长路径”，它只取决于轴点选得好不好；如果每次划分都极度偏斜，树高依然会达到 <MathFormula tex="\Theta(n)" />（运行时间退化为 <MathFormula tex="O(n^2)" />）。
            </p>
            <p className="leading-8">
              而<strong>任务栈深度</strong>衡量的是“同一时刻挂在内存里尚未开始处理的子区间个数”。采用 Sedgewick 顺序——<strong>较大子区间先入栈，较小子区间立即处理</strong>——后，栈里每多压一层待办任务，当前处理规模至少减半（<MathFormula tex="\le \lfloor n/2 \rfloor" />）。因此哪怕递归树高达 <MathFormula tex="n" /> 层，栈中同时驻留的任务帧也绝不超过 <MathFormula tex="\log_2 n" />。
            </p>
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              为什么实际工程中快速排序通常比归并、堆排序更快？
            </h3>
            <p className="leading-8">
              如果只看平均比较次数，快速排序大约需要 <MathFormula tex="1.386\,n\log_2 n" /> 次，略高于归并排序的 <MathFormula tex="1.0\,n\log_2 n" />。但实际运行时间还要看<strong>数据移动次数</strong>与<strong>内存访问局部性</strong>。
            </p>
            <p className="leading-8">
              快速排序的元素移动次数大约只有比较次数的三分之一（<MathFormula tex="0.462\,n\log_2 n" />）；更重要的是，它在扫描时几乎一直沿着连续内存顺序读写，轴点本身可以常驻 CPU 寄存器，对硬件高速缓存非常友好。相比之下，堆排序的下滤操作需要在数组索引 <code className="font-mono text-sm">i</code> 与 <code className="font-mono text-sm">2i+1</code> 之间大跨度跳跃，缓存命中率明显偏低。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3.5">
            {(
              [
                { id: 'stack', label: '证明 1 · 栈空间 O(log n) 归纳分析', icon: Layers },
                { id: 'depth', label: '证明 2 · 递归深度与三者取中曲线', icon: TrendingUp },
                { id: 'backward', label: '证明 3 · 后向分析与五大排序对照', icon: Grid3X3 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = proofTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProofTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-[var(--algo-accent)] text-white shadow-xs'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* PROOF LAB 1: Sedgewick O(log n) Inductive Proof */}
          {proofTab === 'stack' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  用数学归纳法来证明这一性质非常简洁：假设对任意长度 <MathFormula tex="m < n" /> 的序列，算法所需栈空间都不超过 <MathFormula tex="\log_2 m" />。现在考察长度为 <MathFormula tex="n" /> 的序列，按执行顺序分三个阶段来查看栈的占用情况：
                </p>
                <div className="inline-flex flex-wrap rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                  {(['阶段 X · 完成首次划分', '阶段 V · 先处理较短的 V', '阶段 U · 再处理较长的 U'] as const).map(
                    (lbl, i) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setIndStage(i as 0 | 1 | 2)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                          indStage === i
                            ? 'bg-white text-[var(--algo-accent)] shadow-2xs font-semibold'
                            : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-5">
                <div className="flex h-11 w-full rounded-lg overflow-hidden font-mono text-sm font-bold text-white">
                  <div
                    className={`flex items-center justify-center transition-all ${
                      indStage === 2 ? 'bg-blue-800 ring-2 ring-blue-300' : 'bg-blue-700/85'
                    }`}
                    style={{ width: '64%' }}
                  >
                    较长子任务 U（u ≤ n − 1）
                  </div>
                  <div className="flex items-center justify-center bg-red-600 w-10 shrink-0">
                    p
                  </div>
                  <div
                    className={`flex items-center justify-center transition-all ${
                      indStage === 1
                        ? 'bg-blue-500 ring-2 ring-blue-300'
                        : indStage === 2
                          ? 'bg-blue-100 text-blue-900'
                          : 'bg-blue-500/85'
                    }`}
                    style={{ width: '32%' }}
                  >
                    {indStage === 2 ? 'V 已全部完成' : '较短子任务 V（v ≤ ⌊n/2⌋）'}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <div className="rounded-xl bg-white border border-[var(--border-soft)] p-5 space-y-2.5 text-sm sm:text-base leading-8">
                    {indStage === 0 && (
                      <>
                        <div className="font-semibold text-[var(--ink-primary)]">
                          阶段 X：首次划分把数组拆成 <MathFormula tex="n = u + 1 + v" />
                        </div>
                        <ul className="list-disc pl-5 space-y-1.5 text-[var(--ink-secondary)]">
                          <li>
                            放在栈顶、准备优先处理的子任务 <strong className="text-blue-700">V 一定是较轻的那一半</strong>：长度满足 <MathFormula tex="v \le \lfloor n/2 \rfloor" />。
                          </li>
                          <li>
                            压在栈底等待的子任务 <strong className="text-blue-950">U 至少减少了一个轴点</strong>：长度满足 <MathFormula tex="u \le n - 1 < n" />。
                          </li>
                        </ul>
                      </>
                    )}
                    {indStage === 1 && (
                      <>
                        <div className="font-semibold text-blue-900">
                          阶段 V：先完整排好较短的 V（此时 U 只在栈底占 1 格）
                        </div>
                        <p className="text-[var(--ink-secondary)]">
                          根据归纳假设，单独排完长度为 <MathFormula tex="v" /> 的序列最多需要 <MathFormula tex="\log_2 v" /> 的栈空间。再加上栈底一直躺着的那 1 个任务 U，这一阶段的峰值空间不会超过：
                        </p>
                        <MathFormula
                          display
                          tex="1 + \log_2 v \;\le\; 1 + \log_2(n/2) \;=\; \log_2 n"
                        />
                      </>
                    )}
                    {indStage === 2 && (
                      <>
                        <div className="font-semibold text-blue-950">
                          阶段 U：V 排完后栈帧全部释放，再取出 U 开始排序
                        </div>
                        <p className="text-[var(--ink-secondary)]">
                          此时与 V 有关的栈帧已经全部弹出，栈里只剩下 U 自己。再次应用归纳假设，排完长度为 <MathFormula tex="u \le n - 1" /> 的 U 最多需要：
                        </p>
                        <MathFormula
                          display
                          tex="\log_2 u \;\le\; \log_2(n - 1) \;<\; \log_2 n"
                        />
                      </>
                    )}
                  </div>

                  {/* Stack depth diagram */}
                  <div className="rounded-xl bg-white border border-[var(--border-soft)] p-5 space-y-3">
                    <div className="text-sm font-medium text-[var(--ink-secondary)]">
                      该阶段的栈空间占用示意
                    </div>
                    <div className="flex items-end gap-4 h-46 pt-2">
                      <div className="flex-1 flex flex-col justify-end h-full">
                        <div
                          className="rounded-t-lg bg-blue-500 text-white font-mono text-sm font-semibold flex items-center justify-center transition-all duration-300"
                          style={{ height: indStage === 1 ? '75%' : indStage === 0 ? '28%' : '0%' }}
                        >
                          {indStage === 1 ? 'log₂(n/2)' : indStage === 0 ? 'V（栈顶）' : ''}
                        </div>
                        <div
                          className="rounded-b-lg bg-blue-800 text-white font-mono text-sm font-semibold flex items-center justify-center transition-all duration-300"
                          style={{ height: indStage === 2 ? '92%' : '25%' }}
                        >
                          {indStage === 2 ? 'log₂(n − 1)' : '1 格（U 暂存）'}
                        </div>
                      </div>
                      <div className="w-36 text-sm font-mono text-[var(--ink-secondary)] border-l-2 border-dashed border-red-400 pl-3 h-full flex flex-col justify-between">
                        <span className="text-red-700 font-bold">上界 log₂ n</span>
                        <span>
                          {indStage === 0 && '当前：2 格'}
                          {indStage === 1 && '峰值 ≤ log₂ n'}
                          {indStage === 2 && '峰值 < log₂ n'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 2: Good Pivot & Median-of-Three */}
          {proofTab === 'depth' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  快速排序并不要求每次都恰好切在正中间。只要轴点落在中间宽度占总长比例为 <MathFormula tex="\lambda" /> 的区域内（称为<strong>好轴点</strong>），子问题规模就会按固定比例缩小。拖动滑块调节 <MathFormula tex="\lambda" />，可以看到从“随机选 1 个”升级为“任选 3 个取中位数（三者取中）”后，命中好轴点的概率提升有多显著。
                </p>
                <span className="font-mono text-sm font-bold text-blue-900 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                  居中带宽度 λ = {lambda.toFixed(2)}
                </span>
              </div>

              <input
                type="range"
                min={0.1}
                max={0.95}
                step={0.05}
                value={lambda}
                onChange={(e) => setLambda(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
              />

              {/* Central band */}
              <div className="flex h-12 w-full rounded-xl overflow-hidden font-mono text-sm font-semibold text-white">
                <div
                  className="bg-slate-600 flex items-center justify-center transition-all"
                  style={{ width: `${((1 - lambda) / 2) * 100}%` }}
                >
                  {((1 - lambda) / 2 >= 0.16) && `偏侧 (${(((1 - lambda) / 2) * 100).toFixed(0)}%)`}
                </div>
                <div
                  className="bg-red-600 flex items-center justify-center transition-all"
                  style={{ width: `${lambda * 100}%` }}
                >
                  好轴点区域：宽 λ = {(lambda * 100).toFixed(0)}%
                </div>
                <div
                  className="bg-slate-600 flex items-center justify-center transition-all"
                  style={{ width: `${((1 - lambda) / 2) * 100}%` }}
                >
                  {((1 - lambda) / 2 >= 0.16) && `偏侧 (${(((1 - lambda) / 2) * 100).toFixed(0)}%)`}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-sm font-medium text-[var(--ink-secondary)] mb-2">
                    好轴点命中率：<span className="text-red-600 font-semibold">三者取中 P(λ) = λ(3−λ²)/2</span> 对比{' '}
                    <span className="text-slate-600">单次随机 P = λ</span>
                  </div>
                  <svg viewBox="0 0 350 240" className="w-full h-60">
                    {/* Axes: Y at x=56, X at y=194 */}
                    <line x1="56" y1="194" x2="334" y2="194" stroke="#cbd5e1" strokeWidth="1.6" />
                    <line x1="56" y1="20" x2="56" y2="194" stroke="#cbd5e1" strokeWidth="1.6" />
                    {/* Single random diagonal */}
                    <line
                      x1="56"
                      y1="194"
                      x2="330"
                      y2="24"
                      stroke="#94a3b8"
                      strokeWidth="2.2"
                      strokeDasharray="6 4"
                    />
                    {/* Median-of-3 curve */}
                    <path
                      d={Array.from({ length: 41 }, (_, idx) => {
                        const x = idx / 40;
                        const y = (x * (3 - x * x)) / 2;
                        const sx = 56 + x * 274;
                        const sy = 194 - y * 170;
                        return `${idx === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
                      }).join(' ')}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="3.2"
                    />
                    {/* Active vertical indicator */}
                    <line
                      x1={56 + lambda * 274}
                      y1="194"
                      x2={56 + lambda * 274}
                      y2={194 - depthMetrics.pMed3 * 170}
                      stroke="#1d4ed8"
                      strokeDasharray="4 3"
                      strokeWidth="1.8"
                    />
                    <circle cx={56 + lambda * 274} cy={194 - depthMetrics.pSingle * 170} r="5.5" fill="#64748b" />
                    <circle cx={56 + lambda * 274} cy={194 - depthMetrics.pMed3 * 170} r="6.5" fill="#dc2626" />
                    <text x="46" y="29" fontSize="14" textAnchor="end" fill="#334866" fontFamily="Consolas, 'SimSun', monospace">1.0</text>
                    <text x="46" y="114" fontSize="14" textAnchor="end" fill="#334866" fontFamily="Consolas, 'SimSun', monospace">0.5</text>
                    <text x="46" y="199" fontSize="14" textAnchor="end" fill="#334866" fontFamily="Consolas, 'SimSun', monospace">0</text>
                    <text x="193" y="220" fontSize="14.5" textAnchor="middle" fill="#334866" fontFamily="Consolas, 'SimSun', monospace">λ = 0.5</text>
                    <text x="330" y="220" fontSize="14.5" textAnchor="end" fill="#334866" fontFamily="Consolas, 'SimSun', monospace">1.0</text>
                  </svg>
                </div>

                <div className="space-y-3 text-sm leading-7">
                  <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-secondary)]">单次随机命中好轴点概率：</span>
                      <strong className="font-mono">{(depthMetrics.pSingle * 100).toFixed(1)}%</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-red-700 font-medium">三者取中命中好轴点概率：</span>
                      <strong className="font-mono text-red-700">
                        {(depthMetrics.pMed3 * 100).toFixed(2)}%
                      </strong>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[var(--border-soft)]">
                      <span className="text-[var(--ink-secondary)]">任意路径上好轴点上限 <MathFormula tex="d(n,\lambda)" />：</span>
                      <strong className="font-mono">
                        {depthMetrics.factor.toFixed(2)} · log₂ n
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--ink-secondary)]">期望递归深度（单随机 / 三者取中）：</span>
                      <strong className="font-mono text-blue-900">
                        {depthMetrics.expDepthSingle.toFixed(2)} / {depthMetrics.expDepthMed3.toFixed(2)} log₂ n
                      </strong>
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 leading-7 text-[var(--ink-secondary)] space-y-2">
                    <div className="font-semibold text-blue-950">
                      高概率结论与 Chernoff 尾界直觉（取 λ = 0.5）：
                    </div>
                    <p>
                      每命中 1 次好轴点，子区间至多缩为原来的 <MathFormula tex="3/4" />，因此任何路径只需收集 <MathFormula tex="d(n)=\log_{4/3} n \approx 2.41\log_2 n" /> 个好轴点即可触底。
                      若走了 <MathFormula tex="D(n)=4d(n)\approx 9.64\log_2 n" /> 步（每次命中率 <MathFormula tex="1/2" />，期望命中 <MathFormula tex="2d(n)" /> 次）却连一半都未达到（少于 <MathFormula tex="d(n)" /> 次），由 <strong>Chernoff 尾界</strong>，这种大幅偏离期望的坏事件概率呈指数衰减至 <MathFormula tex="\le n^{-1.343}" />；再对全部 <MathFormula tex="n" /> 个叶子取联合上界，整棵树深度不超过 <MathFormula tex="D(n)" /> 的概率至少为 <MathFormula tex="1 - n\cdot n^{-1.343} = 1 - n^{-0.343}" />（<MathFormula tex="n=10^6" /> 时超 99.1%）。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 3: Backward Analysis Matrix + Comparison Table */}
          {proofTab === 'backward' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  直接列递推式求解快排的期望比较次数较为繁琐，<strong>后向分析（Backward Analysis）</strong>提供了一种更直观的思路：先假想数组已经排好序，记作 <MathFormula tex="\{a_0, a_1, \dots, a_{n-1}\}" />。由于每一对元素在整个排序过程中<strong>最多只会直接比较一次</strong>，总比较次数的期望就等于所有元素对发生比较的概率之和。点击下方矩阵中的任意一格，观察 <MathFormula tex="(a_i, a_j)" /> 发生比较的条件。
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-[var(--ink-secondary)]">矩阵规模 n：</span>
                  {[6, 8, 10].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setBwN(sz);
                        setBwPair([1, Math.min(sz - 2, 5)]);
                      }}
                      className={`rounded-md px-2.5 py-1 font-mono border ${
                        bwN === sz
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive sorted array strip for (i, j) */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前考察的元素对：
                    <span className="text-red-700 font-mono">
                      {' '}
                      (a<sub>{bwPair[0]}</sub>, a<sub>{bwPair[1]}</sub>)
                    </span>
                    ，闭区间内共有 <MathFormula tex={`j - i + 1 = ${bwPair[1] - bwPair[0] + 1}`} /> 个元素
                  </span>
                  <span className="rounded-full bg-red-50 border border-red-200 px-3 py-1 font-mono font-bold text-red-700">
                    发生比较的概率 P({bwPair[0]}, {bwPair[1]}) = 2 / {bwPair[1] - bwPair[0] + 1} ≈{' '}
                    {((2 / (bwPair[1] - bwPair[0] + 1)) * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="rounded-lg border border-blue-200 bg-blue-50/55 px-4 py-2.5 text-sm leading-7 text-blue-950">
                  <strong>核心条件化一步：</strong>
                  在 <MathFormula tex={`[a_{${bwPair[0]}}, \\dots, a_{${bwPair[1]}}]`} /> 之外选出的任何轴点，都会把两者一起分进同一侧子区间，丝毫不影响它们的命运；<strong>唯有第一个落入闭区间 <MathFormula tex={`[a_{${bwPair[0]}}..a_{${bwPair[1]}}]`} /> 内的轴点</strong>，才一锤定音决定它们是立刻比较，还是从此永不相见。
                </div>

                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: bwN }, (_, idx) => {
                    const [i, j] = bwPair;
                    const isEnd = idx === i || idx === j;
                    const isMid = idx > i && idx < j;
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col items-center rounded-lg border px-3 py-2 font-mono text-sm ${
                          isEnd
                            ? 'bg-red-600 text-white border-red-700 font-bold shadow-xs'
                            : isMid
                              ? 'bg-blue-100 text-blue-950 border-blue-400 font-semibold'
                              : 'bg-white text-[var(--ink-muted)] border-[var(--border-soft)]'
                        }`}
                      >
                        <span>
                          a<sub>{idx}</sub>
                        </span>
                        <span className="text-xs mt-0.5">
                          {isEnd ? '先选中→比较' : isMid ? '先选中→分开' : '不影响'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm leading-7">
                  <div className="rounded-lg bg-white border border-[var(--border-soft)] p-3">
                    <span className="font-semibold text-slate-700">1. 选到区间之外的元素：</span>
                    <MathFormula tex="a_i" /> 与 <MathFormula tex="a_j" /> 会一起被分到同一侧子数组里，后续命运不受影响。
                  </div>
                  <div className="rounded-lg bg-blue-50/70 border border-blue-200 p-3">
                    <span className="font-semibold text-blue-950">2. 先选到两者之间的元素：</span>
                    该轴点会立刻把 <MathFormula tex="a_i" /> 分到左边、把 <MathFormula tex="a_j" /> 分到右边，之后两者各自排序，再也不会发生比较。
                  </div>
                  <div className="rounded-lg bg-red-50/70 border border-red-200 p-3">
                    <span className="font-semibold text-red-900">3. 先选到端点 a<sub>{bwPair[0]}</sub> 或 a<sub>{bwPair[1]}</sub>：</span>
                    另一个元素会立刻与该轴点比较。在闭区间 {bwPair[1] - bwPair[0] + 1} 个等概率候选中恰有 2 个有利情形，故概率为{' '}
                    <MathFormula tex={`\\frac{2}{${bwPair[1] - bwPair[0] + 1}}`} />。
                  </div>
                </div>
              </div>

              {/* Upper-triangular probability matrix */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 overflow-x-auto pb-1">
                  <div className="inline-grid gap-1.5" style={{ gridTemplateColumns: `repeat(${bwN + 1}, minmax(54px, 1fr))` }}>
                    <div className="text-xs font-mono text-[var(--ink-muted)] flex items-center justify-center">
                      i \ j
                    </div>
                    {Array.from({ length: bwN }, (_, j) => (
                      <div key={j} className="text-xs font-mono font-bold text-center text-[var(--ink-muted)]">
                        a<sub>{j}</sub>
                      </div>
                    ))}
                    {Array.from({ length: bwN }, (_, i) => (
                      <div key={`row-${i}`} className="contents">
                        <div className="text-xs font-mono font-bold flex items-center justify-center text-[var(--ink-muted)]">
                          a<sub>{i}</sub>
                        </div>
                        {Array.from({ length: bwN }, (_, j) => {
                          if (j <= i) {
                            return (
                              <div
                                key={`${i}-${j}`}
                                className="h-11 rounded bg-[var(--surface-subtle)] opacity-45"
                              />
                            );
                          }
                          const p = 2 / (j - i + 1);
                          const selected = bwPair[0] === i && bwPair[1] === j;
                          return (
                            <button
                              key={`${i}-${j}`}
                              type="button"
                              onClick={() => setBwPair([i, j])}
                              className={`h-11 rounded font-mono text-xs transition ${
                                selected
                                  ? 'bg-red-600 text-white font-bold ring-2 ring-red-300'
                                  : 'text-blue-950 hover:ring-1 hover:ring-blue-500'
                              }`}
                              style={
                                selected
                                  ? undefined
                                  : { backgroundColor: `rgba(29, 78, 216, ${0.1 + p * 0.42})` }
                              }
                            >
                              2/{j - i + 1}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 space-y-3 text-sm leading-7">
                  <div className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                    <Sparkles className="h-4 w-4 text-[var(--algo-accent)]" />
                    对矩阵上三角直接求和
                  </div>
                  <MathFormula
                    display
                    tex="E[\text{comp}] = \sum_{j=1}^{n-1}\sum_{i=0}^{j-1} \frac{2}{j-i+1} \approx 2n\ln n \approx 1.386\,n\log_2 n"
                  />
                  <div className="font-mono text-sm text-[var(--ink-secondary)] space-y-1">
                    <div>
                      当 n = {bwN} 时矩阵精确求和：<strong>{bwSummary.exact.toFixed(2)}</strong> 次
                    </div>
                    <div>
                      渐近近似值 2n ln n：<strong>{bwSummary.approx.toFixed(2)}</strong> 次
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[var(--border-soft)] text-sm text-[var(--ink-secondary)] leading-7 space-y-1.5">
                    <div>
                      <strong>关于移动次数为何仅约为比较次数的 1/3：</strong>
                    </div>
                    <p>
                      设单趟划分选出的轴点最终排名为 <MathFormula tex="k" />，则数组左侧共 <MathFormula tex="k" /> 个槽位，而比轴点大的元素共有 <MathFormula tex="n-1-k" /> 个。由于随机排列下每个大元素落入左侧的概率为 <MathFormula tex="\frac{k}{n-1}" />，期望有 <MathFormula tex="\frac{k(n-1-k)}{n-1}" /> 个“错位大元素”必须搬到右侧，右侧错位小元素同理（双向对称，单向搬运即配对交换）。对 <MathFormula tex="k=0\dots n-1" /> 等概率求平均，单趟期望移动次数恰好为 <MathFormula tex="\frac{1}{n}\sum_{k=0}^{n-1}\frac{2k(n-1-k)}{n-1} = \frac{n-2}{3}" />（相比每趟 <MathFormula tex="n-1" /> 次比较，恰为 <MathFormula tex="\frac{1}{3}" />），故全程期望移动次数约 <MathFormula tex="0.462\,n\log_2 n" />。
                    </p>
                  </div>
                </div>
              </div>

              {/* Classic sorting comparison table */}
              <div className="pt-4 border-t border-[var(--border-soft)] space-y-3">
                <div className="text-base font-semibold text-[var(--ink-primary)]">
                  五种常见排序算法的综合性能对照
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm leading-7 border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                        <th className="py-2.5 pr-4 whitespace-nowrap">算法</th>
                        <th className="py-2.5 pr-4 whitespace-nowrap">比较次数</th>
                        <th className="py-2.5 pr-4 whitespace-nowrap">移动次数</th>
                        <th className="py-2.5 whitespace-nowrap">缓存局部性</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)] text-sm">
                      <tr>
                        <td className="py-2.5 pr-4 font-mono font-semibold">insertionSort</td>
                        <td className="py-2.5 pr-4 font-mono">O(n) ~ O(n²)，期望 O(n²)</td>
                        <td className="py-2.5 pr-4 font-mono">O(n) ~ O(n²)，期望 O(n²)</td>
                        <td className="py-2.5 text-[var(--ink-secondary)]">顺序扫描，小规模或近乎有序时表现突出</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-mono font-semibold">selectionSort</td>
                        <td className="py-2.5 pr-4 font-mono">Θ(n²)</td>
                        <td className="py-2.5 pr-4 font-mono">O(n)</td>
                        <td className="py-2.5 text-[var(--ink-secondary)]">写内存次数极少</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-mono font-semibold">heapSort</td>
                        <td className="py-2.5 pr-4 font-mono">2.0 · n log₂ n</td>
                        <td className="py-2.5 pr-4 font-mono">[1.0 ~ 3.0] · n log₂ n</td>
                        <td className="py-2.5 text-red-700">较弱：下滤过程在 [i] 与 [2i+1] 间跨步跳跃</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-mono font-semibold">mergeSort</td>
                        <td className="py-2.5 pr-4 font-mono">1.0 · n log₂ n</td>
                        <td className="py-2.5 pr-4 font-mono">[1.0 ~ 2.0] · n log₂ n</td>
                        <td className="py-2.5 text-blue-700">良好：三指针连续顺序扫描（但需 O(n) 额外空间）</td>
                      </tr>
                      <tr className="bg-blue-50/60">
                        <td className="py-2.5 pr-4 font-mono font-bold text-blue-950">quickSort</td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-blue-950">期望 1.386 · n log₂ n</td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-blue-950">期望 0.462 · n log₂ n</td>
                        <td className="py-2.5 text-blue-900 font-semibold">极佳：轴点驻留寄存器，双端连续线性扫描</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
