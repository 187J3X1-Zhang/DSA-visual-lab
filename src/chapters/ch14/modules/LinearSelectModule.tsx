import { useMemo, useState } from 'react';
import { Shuffle, AlertTriangle, CheckCircle2, Grid2X2 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  LINEAR_SELECT_CODE,
  generateLinearSelectTrace,
} from '../algorithms/linearSelectTrace';

const BFPRT_PRESETS = [
  {
    id: '25',
    label: '25 元素（5×5 标准网格）',
    values: [29, 12, 44, 7, 31, 18, 5, 40, 22, 15, 36, 9, 27, 3, 48, 19, 33, 11, 25, 42, 14, 38, 8, 21, 30],
    k: 12,
  },
  {
    id: '35',
    label: '35 元素（7×5 网格）',
    values: [
      41, 17, 63, 8, 29, 54, 12, 36, 71, 22, 49, 5, 33, 60, 14, 46, 26, 68, 10, 39,
      57, 19, 44, 3, 31, 65, 24, 51, 15, 37, 73, 27, 58, 6, 34,
    ],
    k: 17,
  },
];

export function LinearSelectModule() {
  const [values, setValues] = useState<number[]>(BFPRT_PRESETS[0].values);
  const [k, setK] = useState(BFPRT_PRESETS[0].k);
  const [Q, setQ] = useState(5);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200);

  const [proofQ, setProofQ] = useState(5);

  const clampedK = Math.max(0, Math.min(values.length - 1, k));
  const trace = useMemo(
    () => generateLinearSelectTrace(values, clampedK, Q),
    [values, clampedK, Q],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const proofData = useMemo(() => {
    const alpha = 1 / proofQ + 0.75;
    const converges = alpha < 1;
    const prefactor = proofQ + 1 / proofQ + 3;
    const totalCoeff = converges ? prefactor / (1 - alpha) : Infinity;
    const exactElim = (proofQ + 1) / (4 * proofQ);
    const exactAlpha = 1 / proofQ + (1 - exactElim);
    const layers = Array.from({ length: 8 }, (_, d) => ({
      depth: d,
      ratio: Math.pow(alpha, d),
    }));
    return { alpha, converges, prefactor, totalCoeff, exactElim, exactAlpha, layers };
  }, [proofQ]);

  const maxColHeight = step
    ? Math.max(...step.columns.map((c) => c.items.length), 1)
    : Q;

  return (
    <AlgorithmPageShell
      sectionCode="14-B4"
      title="线性选取（BFPRT）：中位数的中位数与 Q = 5 阈值"
      subtitle="LinearSelect · 即使在最坏情况下也严格保持 O(n)"
      coreIdea="快速选取之所以在最坏情况下会退化，是因为随机挑的轴点可能离中位数太远。线性选取（BFPRT）的做法是不再靠运气，而是把数组按每 5 个元素分成一列，各自排好序取出中位数，再递归找出这些中位数的中位数 M 作为轴点。通过二维网格排布可以证明，至少有四分之一的元素小于等于 M、至少四分之一大于等于 M，从而保证每一轮最多保留 3n/4 的规模。"
      complexityMetrics={[
        { label: '最坏时间复杂度', formula: 'O(n)', note: '完全确定性线性，不依赖随机性', tone: 'good' },
        { label: '单轮排除下界', formula: '\\ge n / 4', note: '剩余待查区间最多只剩 3n/4', tone: 'good' },
        { label: '线性收敛条件', formula: '\\frac{1}{Q} + \\frac{3}{4} < 1', note: '满足条件的最小奇数为 Q = 5', tone: 'good' },
        { label: '实际常数因子', formula: '\\text{偏大}', note: '理论意义重大，工程中多用快速选取', tone: 'warn' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {BFPRT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setValues(p.values);
                    setK(p.k);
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
                  const arr = Array.from({ length: 25 }, (_, i) => i * 2 + 1).sort(
                    () => Math.random() - 0.5,
                  );
                  setValues(arr);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                <Shuffle className="h-3.5 w-3.5" />
                随机 25 个数
              </button>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <span className="text-[var(--ink-secondary)]">每组大小 Q：</span>
              {[3, 5, 7].map((qv) => (
                <button
                  key={qv}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setQ(qv);
                    setProofQ(qv);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3 py-1 font-mono border text-sm transition ${
                    Q === qv
                      ? qv === 3
                        ? 'bg-red-600 text-white border-red-600 font-bold'
                        : 'bg-blue-600 text-white border-blue-600 font-bold'
                      : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                  }`}
                >
                  Q={qv}
                </button>
              ))}
            </div>
          </div>

          {/* Target k slider */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
            <span className="font-semibold text-[var(--ink-primary)]">目标位置 k（从 0 计）：</span>
            <input
              type="range"
              min={0}
              max={values.length - 1}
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

          {/* 2D Column Matrix Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 sm:p-6 space-y-5">
              {/* Phase header */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3.5 py-1 font-mono font-semibold text-blue-950">
                    <Grid2X2 className="h-4 w-4" />
                    递归层 #{step.depth + 1} · 当前规模 n = {step.activeArray.length} · 查找第 {step.targetK} 号
                  </span>
                  {step.momValue !== undefined && (
                    <span className="rounded-full bg-red-100 border border-red-300 px-3 py-1 font-mono font-bold text-red-900">
                      中位数的中位数 M = {step.momValue}
                    </span>
                  )}
                </div>

                {step.phase === 'grid-proof' && (
                  <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded bg-blue-600" />
                      确定 ≤ M（{step.guaranteedLECount} 个 ≥ n/4）
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded bg-red-100 border border-red-400" />
                      确定 ≥ M（{step.guaranteedGECount} 个 ≥ n/4）
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3.5 w-3.5 rounded bg-slate-200 border border-slate-300" />
                      大小不确定
                    </span>
                  </div>
                )}
              </div>

              {/* Strengthened banner: conceptual proof visualization ONLY, NOT sorted at runtime */}
              {(step.phase === 'grid-proof' || step.phase === 'partition') && (
                <div className="rounded-xl border border-red-200 bg-red-50/75 px-4 py-2.5 text-sm leading-7 text-red-950">
                  <strong>注意（纯理论证明视角，运行时并不对列排序）：</strong>
                  算法实际执行时<strong>并不会</strong>按各列中位数重排这些列（否则会额外耗费 <MathFormula tex="O(n\log n)" /> 时间）。此处只是在逻辑上把各列按中位数从左到右摆好，用来直观证明：左下角蓝色块至少有 <MathFormula tex="\ge n/4" /> 个元素确定 <MathFormula tex="\le M" />，右上角浅红块至少有 <MathFormula tex="\ge n/4" /> 个元素确定 <MathFormula tex="\ge M" />。
                </div>
              )}

              {/* Larger 2D Column Grid */}
              <div className="overflow-x-auto pb-2">
                <div className="inline-flex min-w-full items-stretch justify-center gap-3.5 px-2">
                  {step.phase !== 'split' && step.phase !== 'base-case' && (
                    <div className="flex flex-col items-center justify-between self-stretch py-2 pb-8 text-xs font-mono text-[var(--ink-secondary)] shrink-0">
                      <span>大 ↑</span>
                      <span className="rounded bg-blue-100 border border-blue-300 px-2 py-0.5 text-blue-950 font-bold">
                        中位行 →
                      </span>
                      <span>小 ↓</span>
                    </div>
                  )}

                  {step.columns.map((col, cIdx) => {
                    const isProof = step.phase === 'grid-proof' || step.phase === 'partition';
                    const momRank = step.momColRank ?? -1;

                    return (
                      <div key={cIdx} className="flex flex-col items-center gap-2">
                        <div className="flex flex-col gap-2">
                          {Array.from({ length: maxColHeight }, (_, revRow) => {
                            const rIdx = maxColHeight - 1 - revRow;
                            if (rIdx >= col.items.length) {
                              return <div key={rIdx} className="h-13 w-16" />;
                            }
                            const val = col.items[rIdx];
                            const isMedianCell =
                              step.phase !== 'split' && rIdx === col.medianIndex;
                            const isMoMCell =
                              (step.phase === 'find-mom' || isProof) &&
                              col.isMoMCol &&
                              rIdx === col.medianIndex;
                            const isBaseHit =
                              step.phase === 'base-case' && rIdx === step.targetK;

                            let cls =
                              'bg-white border-[var(--border-soft)] text-[var(--ink-primary)]';
                            if (isBaseHit) {
                              cls =
                                'bg-red-600 text-white border-red-700 ring-3 ring-red-300 scale-105';
                            } else if (isMoMCell) {
                              cls =
                                'bg-red-600 text-white border-red-700 ring-3 ring-red-300 scale-105 shadow-sm';
                            } else if (isProof && momRank >= 0) {
                              if (cIdx <= momRank && rIdx <= col.medianIndex) {
                                cls = 'bg-blue-600 text-white border-blue-700';
                              } else if (cIdx >= momRank && rIdx >= col.medianIndex) {
                                cls = 'bg-red-100 text-red-950 border-red-400';
                              } else {
                                cls = 'bg-slate-100 text-slate-500 border-slate-300';
                              }
                            } else if (isMedianCell) {
                              cls =
                                'bg-blue-100 text-blue-950 border-blue-400 font-extrabold';
                            }

                            return (
                              <div
                                key={rIdx}
                                className={`algo-tile flex h-13 w-16 items-center justify-center rounded-xl border font-mono text-base font-bold ${cls}`}
                              >
                                {val}
                              </div>
                            );
                          })}
                        </div>
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {isProof && col.isMoMCol ? (
                            <strong className="text-red-700">↑ M 列</strong>
                          ) : (
                            `第 ${cIdx + 1} 组`
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3-way Partition Bar — overflow-safe labels above + min-width segments */}
              {step.phase === 'partition' && step.L && step.E && step.G && (
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      以 M = {step.momValue} 为界的三路划分结果（当前查找局部第 {step.targetK} 号）
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span
                        className={`rounded-md px-2 py-0.5 border ${
                          step.chosenBranch === 'L'
                            ? 'bg-blue-600 text-white border-blue-700 font-bold'
                            : 'bg-blue-50 text-blue-900 border-blue-300'
                        }`}
                      >
                        L 小于区：{step.L.length} 个{step.chosenBranch === 'L' ? '（继续查）' : ''}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 border ${
                          step.chosenBranch === 'E'
                            ? 'bg-blue-900 text-white border-blue-950 font-bold'
                            : 'bg-blue-100 text-blue-950 border-blue-400'
                        }`}
                      >
                        E 等于区：{step.E.length} 个{step.chosenBranch === 'E' ? '（命中）' : ''}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 border ${
                          step.chosenBranch === 'G'
                            ? 'bg-red-600 text-white border-red-700 font-bold'
                            : 'bg-red-50 text-red-900 border-red-300'
                        }`}
                      >
                        G 大于区：{step.G.length} 个{step.chosenBranch === 'G' ? '（继续查）' : ''}
                      </span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <div className="flex h-12 w-full min-w-[320px] rounded-lg overflow-hidden font-mono text-sm font-bold">
                      <div
                        style={{ flexGrow: Math.max(1, step.L.length) }}
                        className={`min-w-[88px] px-2 whitespace-nowrap flex items-center justify-center ${
                          step.chosenBranch === 'L'
                            ? 'bg-blue-600 text-white ring-2 ring-inset ring-white'
                            : 'bg-blue-50 text-blue-900 border-r border-blue-200'
                        }`}
                      >
                        L ({step.L.length}){step.chosenBranch === 'L' ? ' ←' : ''}
                      </div>
                      <div
                        style={{ flexGrow: Math.max(1, step.E.length) }}
                        className={`min-w-[88px] px-2 whitespace-nowrap flex items-center justify-center ${
                          step.chosenBranch === 'E'
                            ? 'bg-blue-900 text-white ring-2 ring-inset ring-white'
                            : 'bg-blue-100 text-blue-950 border-r border-blue-300'
                        }`}
                      >
                        E ({step.E.length}){step.chosenBranch === 'E' ? ' ★' : ''}
                      </div>
                      <div
                        style={{ flexGrow: Math.max(1, step.G.length) }}
                        className={`min-w-[88px] px-2 whitespace-nowrap flex items-center justify-center ${
                          step.chosenBranch === 'G'
                            ? 'bg-red-600 text-white ring-2 ring-inset ring-white'
                            : 'bg-red-50 text-red-900'
                        }`}
                      >
                        G ({step.G.length}){step.chosenBranch === 'G' ? ' ←' : ''}
                      </div>
                    </div>
                  </div>
                </div>
              )}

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
            title="参考算法框架：linearSelect（BFPRT）"
            lines={LINEAR_SELECT_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-4">
          <p className="leading-8">
            为了彻底消除快速选取在最坏情况下的退化风险，我们需要找到一种办法，用线性时间挑出一个<strong>保证不会太偏</strong>的轴点。BFPRT 算法的设计思路十分自然：既然直接求整个数组的中位数就是原问题本身，那我们就先做一次“粗略抽样”：
          </p>
          <ol className="list-decimal pl-5 space-y-3 leading-8">
            <li>
              <strong>分组并各自排序：</strong>把数组按每组 <MathFormula tex="Q" /> 个元素（通常取 5）排成若干列。每一列只有 5 个数，排序只需常数次比较，因此把所有列都排好序总共只需要 <MathFormula tex="O(n)" /> 时间。
            </li>
            <li>
              <strong>收集局部中位数并递归求解：</strong>取出每一列正中间的元素，组成一个长度为 <MathFormula tex="n/Q" /> 的新数组 <MathFormula tex="X" />，然后递归调用算法本身，找出 <MathFormula tex="X" /> 的中位数 <MathFormula tex="M" />（即“中位数的中位数”）。
            </li>
            <li>
              <strong>用二维网格验证淘汰下界（仅用于证明，运行时不重排列）：</strong>如上方第 4 步动画所示，在概念上把所有列按局部中位数从小到大排列。排在 <MathFormula tex="M" /> 左侧（含 <MathFormula tex="M" /> 所在列）至少有一半的列（约 <MathFormula tex="\frac{n}{2Q}" /> 列），而在每一列中，中位数下方（含中位数）至少有 <MathFormula tex="\frac{Q+1}{2}" /> 个元素（简化估计为 <MathFormula tex="\ge \frac{Q}{2}" />）。左下角这片蓝色区域里的所有元素都通过传递性确定 <MathFormula tex="\le M" />，简化下界为 <MathFormula tex="\frac{n}{2Q}\times\frac{Q}{2}=\frac{n}{4}" />（精确占比为 <MathFormula tex="\frac{Q+1}{4Q}" />）。同理，右上角浅红区域也至少有 <MathFormula tex="\frac{n}{4}" /> 个元素确定 <MathFormula tex="\ge M" />，故单轮剩余规模绝不超过 <MathFormula tex="\frac{3}{4}n" />。
            </li>
          </ol>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                交互证明：为什么分组大小必须取到 Q = 5？（试试看 Q = 3 会发生什么）
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                结合每一层的两次递归调用（一次求中位数的中位数，规模 <MathFormula tex="n/Q" />；一次在剩余侧继续查找，采用教材简化的 <MathFormula tex="3n/4" /> 上界），总时间满足递推式：
                <MathFormula tex="T(n) = (Q + \tfrac{1}{Q} + 3)n + T(\tfrac{n}{Q}) + T(\tfrac{3n}{4})" />。
                点击下方按钮切换 <MathFormula tex="Q" />，观察递归树每层总工作量的公比 <MathFormula tex="\alpha(Q) = \frac{1}{Q} + \frac{3}{4}" /> 是逐层衰减还是逐层膨胀。
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {[3, 5, 7, 9].map((qv) => (
                <button
                  key={qv}
                  type="button"
                  onClick={() => setProofQ(qv)}
                  className={`rounded-lg px-3.5 py-1.5 font-mono text-sm font-semibold transition ${
                    proofQ === qv
                      ? qv === 3
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-blue-600 text-white shadow-xs'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  Q = {qv}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 space-y-3">
              <div
                className={`rounded-xl border p-4 space-y-2.5 text-sm leading-7 ${
                  proofData.converges
                    ? 'border-blue-200 bg-blue-50/55 text-blue-950'
                    : 'border-red-200 bg-red-50/60 text-red-950'
                }`}
              >
                <div className="flex items-center gap-2 font-bold text-base">
                  {proofData.converges ? (
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  )}
                  <span>
                    {proofData.converges
                      ? '级数收敛：最坏时间严格为 O(n)'
                      : '级数不收敛：无法保持线性 O(n)'}
                  </span>
                </div>
                <div className="font-mono text-sm">
                  教材简化公比 α({proofQ}) = 1/{proofQ} + 3/4 ={' '}
                  <strong>{proofData.alpha.toFixed(4)}</strong>{' '}
                  {proofData.converges ? '< 1' : '> 1'}
                </div>
                <p>
                  {proofQ === 3 &&
                    '当 Q = 3 时，教材简化界给出 1/3 + 3/4 = 13/12 > 1；即使改用更紧的精确块数占比 (Q+1)/(4Q) = 1/3（剩余至多 2n/3），公比也恰好是 1/3 + 2/3 = 1，每层工作量不减反平，总复杂度退化为 O(n log n)。'}
                  {proofQ === 5 &&
                    'Q = 5 是让 1/Q + 3/4 < 1 成立的最小奇数。每一层工作量按 0.95 倍等比缩小，无穷等比级数之和收敛到 1/(1 − 0.95) = 20，故总时间严格保持线性 O(n)。'}
                  {proofQ > 5 &&
                    `当 Q = ${proofQ} 时，虽然每层衰减更快（公比 ${proofData.alpha.toFixed(3)}，级数倍数为 ${(1 / (1 - proofData.alpha)).toFixed(1)}），但单层组内排序的线性系数 (${proofData.prefactor.toFixed(1)}) 也同步变大。综合估算总系数约为 ${proofData.totalCoeff.toFixed(0)}n。`}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 text-sm text-[var(--ink-secondary)] leading-7 space-y-1.5">
                <div className="font-mono">
                  单层线性系数 (Q + 1/Q + 3) = <strong>{proofData.prefactor.toFixed(2)}</strong>
                  <br />
                  {proofData.converges
                    ? `级数总放大倍数 1/(1−α) = ${(1 / (1 - proofData.alpha)).toFixed(2)}，总上界约 ${proofData.totalCoeff.toFixed(0)}·n`
                    : '等比级数不收敛，复杂度退化为超线性'}
                </div>
                <div className="pt-2 border-t border-[var(--border-soft)] text-xs leading-6">
                  <strong>注（教材简化界 vs 精确网格计数）：</strong>
                  教材为书写简洁取下界 <MathFormula tex="n/4 = 25\%" />；若精确统计每列中位数及以下 <MathFormula tex="\frac{Q+1}{2}" /> 格，渐近占比为 <MathFormula tex="\frac{Q+1}{4Q}" />（当前 Q={proofQ} 为 {(proofData.exactElim * 100).toFixed(1)}%，5×5 网格实有 9/25 = 36% 个蓝格；而 Q=3 时精确公比 <MathFormula tex="\frac{1}{3}+\frac{2}{3}=1 \Rightarrow O(n\log n)" />，因此 Q=5 仍是临界阈值）。
                </div>
              </div>
            </div>

            <div className="md:col-span-7 rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--ink-primary)]">
                  递归树各层总工作量比例 α(Q)^d（第 0 层记为 1.00n）
                </span>
                <span className="font-mono text-sm text-[var(--ink-muted)]">
                  α = {proofData.alpha.toFixed(3)}
                </span>
              </div>
              <div className="space-y-2.5">
                {proofData.layers.map((layer) => {
                  const maxScale = proofData.converges ? 1.05 : Math.pow(proofData.alpha, 7);
                  const wPct = Math.min(100, (layer.ratio / maxScale) * 100);
                  return (
                    <div key={layer.depth} className="flex items-center gap-3 font-mono text-sm">
                      <span className="w-20 shrink-0 text-[var(--ink-muted)]">第 {layer.depth} 层</span>
                      <div className="flex-1 h-6 rounded bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded transition-all duration-300 ${
                            proofData.converges ? 'bg-blue-600' : 'bg-red-600'
                          }`}
                          style={{ width: `${wPct}%` }}
                        />
                      </div>
                      <span
                        className={`w-26 shrink-0 text-right font-semibold ${
                          proofData.converges ? 'text-blue-900' : 'text-red-700'
                        }`}
                      >
                        {layer.ratio.toFixed(3)}n
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      }
    />
  );
}
