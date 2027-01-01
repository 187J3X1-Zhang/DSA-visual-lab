import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  UNION_SELECT_CODE,
  fmtVal,
  generateUnionSelectTrace,
} from '../algorithms/unionSelectTrace';

const UNION_PRESETS = [
  {
    id: 'slide45',
    label: '经典双数组（14 + 17 元素）',
    A: [1, 2, 4, 6, 8, 9, 10, 12, 13, 16, 18, 19, 22, 25],
    B: [1, 3, 5, 6, 7, 9, 11, 14, 15, 17, 18, 20, 21, 22, 23, 24, 26],
    k: 17,
  },
  {
    id: 'skewed',
    label: '长度悬殊示例（4 与 16 元素）',
    A: [2, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33],
    B: [8, 16, 24, 30],
    k: 10,
  },
  {
    id: 'edge',
    label: '边界位置示例（k = 0 且含重复值）',
    A: [3, 8, 8, 15, 21, 28],
    B: [1, 4, 8, 12, 18, 25, 30],
    k: 0,
  },
];

export function UnionSelectModule() {
  const [arrA, setArrA] = useState<number[]>(UNION_PRESETS[0].A);
  const [arrB, setArrB] = useState<number[]>(UNION_PRESETS[0].B);
  const [k, setK] = useState<number>(UNION_PRESETS[0].k);
  const [autoSwap, setAutoSwap] = useState(true);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200);

  const totalLen = arrA.length + arrB.length;
  const clampedK = Math.max(0, Math.min(totalLen - 1, k));

  const trace = useMemo(
    () => generateUnionSelectTrace(arrA, arrB, clampedK, autoSwap),
    [arrA, arrB, clampedK, autoSwap],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const axisDomain = useMemo(() => {
    const all = [...arrA, ...arrB];
    const minV = Math.min(...all);
    const maxV = Math.max(...all);
    const span = Math.max(1, maxV - minV);
    const pad = Math.max(2, span * 0.14);
    return { min: minV - pad, max: maxV + pad };
  }, [arrA, arrB]);

  const toX = (v: number): number => {
    const xStart = 54;
    const xSpan = 672; // 54 .. 726
    if (v === -Infinity) return xStart;
    if (v === Infinity) return xStart + xSpan;
    const ratio = (v - axisDomain.min) / (axisDomain.max - axisDomain.min);
    const clamped = Math.max(0, Math.min(1, ratio));
    return xStart + 22 + clamped * (xSpan - 44);
  };

  return (
    <AlgorithmPageShell
      sectionCode="14-B2"
      title="联合选取：在数轴上用“双缝隙”二分查找"
      subtitle="k-th Element of Two Sorted Vectors · 减而治之 · O(log min(nA, nB))"
      coreIdea="给你两个各自已经排好序的数组 A 和 B，想找出它们合并后的第 k 号元素（从 0 开始计），并不需要真的把它们合并起来。换个角度思考：我们在 A 里切一刀留下前 ka 个数，在 B 里切一刀留下前 kb 个数，只要始终保持 ka + kb = k，并把两处切口相邻的元素区间（称为“缝隙”）放到同一根数轴上比较位置，就能通过二分查找迅速找到两缝隙相交的那个切分点。"
      complexityMetrics={[
        { label: '时间复杂度', formula: 'O(\\log\\min(n_A, n_B))', note: '以较短的数组作为二分主数组', tone: 'good' },
        { label: '额外辅助空间', formula: 'O(1)', note: '仅维护常数个边界下标', tone: 'good' },
        { label: '对比线性归并', formula: 'O(n_A + n_B)', note: '避免逐一扫描，速度呈指数级提升', tone: 'good' },
        { label: '每轮收敛速度', formula: 'hi - lo \\text{ 折半}', note: '每比较一次区间宽度减少一半', tone: 'neutral' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Presets & toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {UNION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setArrA(p.A);
                    setArrB(p.B);
                    setK(p.k);
                    setStepIndex(0);
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-[var(--ink-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoSwap}
                onChange={(e) => {
                  setIsPlaying(false);
                  setAutoSwap(e.target.checked);
                  setStepIndex(0);
                }}
                className="h-4 w-4 accent-[var(--algo-accent)] rounded"
              />
              <span>自动以较短数组为主（保证对数底更小）</span>
            </label>
          </div>

          {/* Target Rank k slider */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
            <span className="font-semibold text-[var(--ink-primary)] shrink-0">
              目标位置 k（从 0 计）：
            </span>
            <input
              type="range"
              min={0}
              max={totalLen - 1}
              value={clampedK}
              onChange={(e) => {
                setIsPlaying(false);
                setK(Number(e.target.value));
                setStepIndex(0);
              }}
              className="flex-1 min-w-[150px] h-2 accent-red-600 cursor-pointer"
            />
            <span className="font-mono font-bold text-red-700 bg-white border border-red-200 rounded-lg px-3 py-1">
              k = {clampedK} / {totalLen - 1}
            </span>
            {step && (
              <span className="font-mono text-sm text-[var(--ink-secondary)]">
                ka = {step.ka}，kb = {step.kb}（合计 {step.ka + step.kb}）
              </span>
            )}
          </div>

          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-6 space-y-6">
              {/* 1. Shared Real Number-Line Gap Visualizer */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                    <ArrowLeftRight className="h-4 w-4 text-[var(--algo-accent)]" />
                    把两个切口放到同一根数轴上比较位置
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                      step.relation === 'intersect'
                        ? 'bg-blue-100 text-blue-950 border border-blue-300'
                        : 'bg-red-100 text-red-900 border border-red-300'
                    }`}
                  >
                    {step.relation === 'A_right' && '缝隙 A 在 B 的右侧（tb < sa）→ A 的切点往左移'}
                    {step.relation === 'A_left' && '缝隙 A 在 B 的左侧（ta < sb）→ A 的切点往右移'}
                    {step.relation === 'intersect' && `两缝隙相交：较小右端点 min(ta, tb) = ${step.result}`}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 overflow-x-auto">
                  <svg viewBox="0 0 780 250" className="w-full min-w-[640px] h-64">
                    {/* Track A */}
                    <line x1="54" y1="62" x2="726" y2="62" stroke="#d4e0f0" strokeWidth="6" strokeLinecap="round" />
                    {/* Track B */}
                    <line x1="54" y1="172" x2="726" y2="172" stroke="#d4e0f0" strokeWidth="6" strokeLinecap="round" />

                    {/* Row headers */}
                    <text x="16" y="24" fontSize="14.5" fontWeight="700" fill="#1e3a8a">
                      主数组 A（共 {step.A.length} 个）{step.swapped ? ' [已自动互换]' : ''} · 缝隙 [{fmtVal(step.sa)}, {fmtVal(step.ta)}]
                    </text>
                    <text x="16" y="134" fontSize="14.5" fontWeight="700" fill="#b91c1c">
                      从数组 B（共 {step.B.length} 个） · 缝隙 [{fmtVal(step.sb)}, {fmtVal(step.tb)}]
                    </text>

                    {/* Intersection band */}
                    {step.relation === 'intersect' && (() => {
                      const leftX = toX(Math.max(step.sa, step.sb));
                      const rightX = toX(Math.min(step.ta, step.tb));
                      return (
                        <rect
                          x={leftX}
                          y="44"
                          width={Math.max(10, rightX - leftX)}
                          height="146"
                          fill="#2563eb"
                          fillOpacity="0.14"
                          stroke="#2563eb"
                          strokeWidth="1.5"
                          strokeDasharray="4 3"
                          rx="6"
                        />
                      );
                    })()}

                    {/* Gap A */}
                    {(() => {
                      const x1 = toX(step.sa);
                      const x2 = toX(step.ta);
                      const crowded = Math.abs(x2 - x1) < 110;
                      const saAnchor = x1 < 120 ? 'start' : 'end';
                      const saX = x1 < 120 ? x1 : x1 - 10;
                      const taAnchor = x2 > 660 ? 'end' : 'start';
                      const taX = x2 > 660 ? x2 : x2 + 10;
                      const taY = crowded ? 46 : 92;
                      return (
                        <g>
                          <line x1={x1} y1="62" x2={x2} y2="62" stroke="#1d4ed8" strokeWidth="10" strokeLinecap="round" opacity="0.88" />
                          <circle cx={x1} cy="62" r="6.5" fill="#1d4ed8" stroke="#fff" strokeWidth="2" />
                          <circle cx={x2} cy="62" r="6.5" fill="#dc2626" stroke="#fff" strokeWidth="2" />
                          <text
                            x={saX}
                            y="92"
                            fontSize="14"
                            fontWeight="700"
                            textAnchor={saAnchor}
                            fill="#1e3a8a"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            sa:{fmtVal(step.sa)}
                          </text>
                          <text
                            x={taX}
                            y={taY}
                            fontSize="14"
                            fontWeight="700"
                            textAnchor={taAnchor}
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            ta:{fmtVal(step.ta)}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Gap B */}
                    {(() => {
                      const x1 = toX(step.sb);
                      const x2 = toX(step.tb);
                      const crowded = Math.abs(x2 - x1) < 110;
                      const sbAnchor = x1 < 120 ? 'start' : 'end';
                      const sbX = x1 < 120 ? x1 : x1 - 10;
                      const tbAnchor = x2 > 660 ? 'end' : 'start';
                      const tbX = x2 > 660 ? x2 : x2 + 10;
                      const tbY = crowded ? 156 : 202;
                      return (
                        <g>
                          <line x1={x1} y1="172" x2={x2} y2="172" stroke="#dc2626" strokeWidth="10" strokeLinecap="round" opacity="0.82" />
                          <circle cx={x1} cy="172" r="6.5" fill="#1d4ed8" stroke="#fff" strokeWidth="2" />
                          <circle cx={x2} cy="172" r="6.5" fill="#dc2626" stroke="#fff" strokeWidth="2" />
                          <text
                            x={sbX}
                            y="202"
                            fontSize="14"
                            fontWeight="700"
                            textAnchor={sbAnchor}
                            fill="#1e3a8a"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            sb:{fmtVal(step.sb)}
                          </text>
                          <text
                            x={tbX}
                            y={tbY}
                            fontSize="14"
                            fontWeight="700"
                            textAnchor={tbAnchor}
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            tb:{fmtVal(step.tb)}
                          </text>
                        </g>
                      );
                    })()}

                    {/* Answer indicator */}
                    {step.relation === 'intersect' && step.result !== undefined && (() => {
                      const ansX = toX(step.result);
                      const ansAnchor = ansX < 130 ? 'start' : ansX > 650 ? 'end' : 'middle';
                      return (
                        <g>
                          <line
                            x1={ansX}
                            y1="42"
                            x2={ansX}
                            y2="218"
                            stroke="#dc2626"
                            strokeWidth="2.6"
                          />
                          <text
                            x={ansX}
                            y="238"
                            fontSize="15"
                            fontWeight="700"
                            textAnchor={ansAnchor}
                            fill="#b91c1c"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            ↑ 答案 x = min(ta, tb) = {step.result}
                          </text>
                        </g>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* 2. Dual Indexed Arrays with clear boundary markers */}
              <div className="space-y-4">
                {/* Array A */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-mono font-semibold text-blue-950">
                      数组 A[0..{step.A.length}) · 当前搜索范围 [{step.lo}, {step.hi}] · 切口位置 ka = {step.ka}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      蓝色为切口左侧（{step.ka} 个），浅红为切口右侧（{step.A.length - step.ka} 个）
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 overflow-x-auto pb-2 pt-2">
                    <div className="flex flex-col items-center shrink-0">
                      <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold">
                        {step.ka === 0 && (
                          <span className="rounded bg-blue-100 border border-blue-300 px-1.5 py-0.5 text-blue-900">
                            sa ↓
                          </span>
                        )}
                      </span>
                      <div className="flex items-center justify-center w-12 h-13 rounded-lg bg-slate-100 border border-slate-300 font-mono text-xs text-slate-600">
                        −∞
                      </div>
                      <span className="mt-1 font-mono text-xs text-slate-400">哨兵</span>
                    </div>

                    {step.A.map((val, idx) => {
                      const isLeft = idx < step.ka;
                      const isSa = idx === step.ka - 1;
                      const isTa = idx === step.ka;
                      const isWinner =
                        step.relation === 'intersect' &&
                        step.winnerSource === 'A' &&
                        idx === step.ka;
                      const inWindow = idx >= step.lo && idx <= step.hi;
                      return (
                        <div key={idx} className="flex items-start shrink-0">
                          {isTa && (
                            <div className="flex flex-col items-center mx-1.5">
                              <span className="h-7 mb-1" />
                              <div className="h-13 w-1.5 rounded-full bg-red-600 shadow-xs" title={`切点 ka=${step.ka}`} />
                            </div>
                          )}
                          <div className="flex flex-col items-center">
                            <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold leading-none">
                              {isSa && (
                                <span className="rounded bg-blue-100 border border-blue-300 px-1.5 py-0.5 text-blue-900">
                                  sa ↓
                                </span>
                              )}
                              {isTa && (
                                <span className="rounded bg-red-100 border border-red-300 px-1.5 py-0.5 text-red-900">
                                  ta ↓
                                </span>
                              )}
                            </span>
                            <div
                              className={`flex items-center justify-center w-13 h-13 rounded-xl border font-mono text-base font-bold ${
                                isWinner
                                  ? 'bg-red-600 text-white border-red-700 ring-2 ring-red-300 scale-105'
                                  : isLeft
                                    ? 'bg-blue-600 text-white border-blue-700'
                                    : 'bg-red-50 text-red-900 border-red-300'
                              } ${isSa || isTa ? 'ring-2 ring-red-500' : !inWindow && !isWinner ? 'opacity-60' : ''}`}
                            >
                              {val}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                              [{idx}]
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {step.ka === step.A.length && (
                      <div className="flex flex-col items-center mx-1.5">
                        <span className="h-7 mb-1" />
                        <div className="h-13 w-1.5 rounded-full bg-red-600" />
                      </div>
                    )}

                    <div className="flex flex-col items-center shrink-0">
                      <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold">
                        {step.ka === step.A.length && (
                          <span className="rounded bg-red-100 border border-red-300 px-1.5 py-0.5 text-red-900">
                            ta ↓
                          </span>
                        )}
                      </span>
                      <div className="flex items-center justify-center w-12 h-13 rounded-lg bg-slate-100 border border-slate-300 font-mono text-xs text-slate-600">
                        +∞
                      </div>
                      <span className="mt-1 font-mono text-xs text-slate-400">哨兵</span>
                    </div>
                  </div>
                </div>

                {/* Array B */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-mono font-semibold text-red-900">
                      数组 B[0..{step.B.length}) · 联动切口位置 kb = k − ka = {step.kb}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      两个数组蓝色左侧合计：{step.ka} + {step.kb} = {step.k} 个元素
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 overflow-x-auto pb-2 pt-2">
                    <div className="flex flex-col items-center shrink-0">
                      <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold">
                        {step.kb === 0 && (
                          <span className="rounded bg-blue-100 border border-blue-300 px-1.5 py-0.5 text-blue-900">
                            sb ↓
                          </span>
                        )}
                      </span>
                      <div className="flex items-center justify-center w-12 h-13 rounded-lg bg-slate-100 border border-slate-300 font-mono text-xs text-slate-600">
                        −∞
                      </div>
                      <span className="mt-1 font-mono text-xs text-slate-400">哨兵</span>
                    </div>

                    {step.B.map((val, idx) => {
                      const isLeft = idx < step.kb;
                      const isSb = idx === step.kb - 1;
                      const isTb = idx === step.kb;
                      const isWinner =
                        step.relation === 'intersect' &&
                        step.winnerSource === 'B' &&
                        idx === step.kb;
                      return (
                        <div key={idx} className="flex items-start shrink-0">
                          {isTb && (
                            <div className="flex flex-col items-center mx-1.5">
                              <span className="h-7 mb-1" />
                              <div className="h-13 w-1.5 rounded-full bg-blue-800 shadow-xs" title={`切点 kb=${step.kb}`} />
                            </div>
                          )}
                          <div className="flex flex-col items-center">
                            <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold leading-none">
                              {isSb && (
                                <span className="rounded bg-blue-100 border border-blue-300 px-1.5 py-0.5 text-blue-900">
                                  sb ↓
                                </span>
                              )}
                              {isTb && (
                                <span className="rounded bg-red-100 border border-red-300 px-1.5 py-0.5 text-red-900">
                                  tb ↓
                                </span>
                              )}
                            </span>
                            <div
                              className={`flex items-center justify-center w-13 h-13 rounded-xl border font-mono text-base font-bold ${
                                isWinner
                                  ? 'bg-red-600 text-white border-red-700 ring-2 ring-red-300 scale-105'
                                  : isLeft
                                    ? 'bg-blue-500 text-white border-blue-600'
                                    : 'bg-red-50/90 text-red-900 border-red-300'
                              } ${isSb || isTb ? 'ring-2 ring-red-500' : ''}`}
                            >
                              {val}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                              [{idx}]
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {step.kb === step.B.length && (
                      <div className="flex flex-col items-center mx-1.5">
                        <span className="h-7 mb-1" />
                        <div className="h-13 w-1.5 rounded-full bg-blue-800" />
                      </div>
                    )}

                    <div className="flex flex-col items-center shrink-0">
                      <span className="h-7 mb-1 flex items-center font-mono text-xs font-bold">
                        {step.kb === step.B.length && (
                          <span className="rounded bg-red-100 border border-red-300 px-1.5 py-0.5 text-red-900">
                            tb ↓
                          </span>
                        )}
                      </span>
                      <div className="flex items-center justify-center w-12 h-13 rounded-lg bg-slate-100 border border-slate-300 font-mono text-xs text-slate-600">
                        +∞
                      </div>
                      <span className="mt-1 font-mono text-xs text-slate-400">哨兵</span>
                    </div>
                  </div>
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
            title="参考代码：unionSelect（C++）"
            lines={UNION_SELECT_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-4">
          <p className="leading-8">
            在有序数组 <MathFormula tex="S" /> 两端补上 <MathFormula tex="-\infty" /> 与 <MathFormula tex="+\infty" /> 两个哨兵后，每个切分位置 <MathFormula tex="i" /> 都对应数轴上一段闭区间 <MathFormula tex="[S[i-1],\, S[i]]" />，称为第 <MathFormula tex="i" /> 个<strong>缝隙</strong>。同时在 <MathFormula tex="A" /> 中切在 <MathFormula tex="k_a" />、在 <MathFormula tex="B" /> 中切在 <MathFormula tex="k_b = k - k_a" />，左侧蓝色元素合计恰好 <MathFormula tex="k" /> 个。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-blue-950">
                难点一：为何两缝隙相交时，min(ta, tb) 必为第 k 号元素？
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                两缝隙 <MathFormula tex="[s_a, t_a]" /> 与 <MathFormula tex="[s_b, t_b]" /> 相交，等价于 <MathFormula tex="\max(s_a, s_b) \le \min(t_a, t_b)" />。结合两数组各自有序，意味着左侧全部 <MathFormula tex="k" /> 个数都小于等于右侧所有数。于是排序后的前 <MathFormula tex="k" /> 个位置（下标 <MathFormula tex="0 \dots k-1" />）恰好就是左侧这 <MathFormula tex="k" /> 个数，紧接其后的 0-indexed 第 <MathFormula tex="k" /> 号元素自然是右侧最小的那个边界 <MathFormula tex="\min(t_a, t_b)" />。
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <h4 className="text-base font-semibold text-red-950">
                难点二：±∞ 哨兵如何消除所有边界特判？
              </h4>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                当 <MathFormula tex="k_a = 0" />（左侧全取自 <MathFormula tex="B" />）时，左侧边界 <MathFormula tex="s_a = -\infty" /> 自动满足 <MathFormula tex="s_a \le t_b" />；当 <MathFormula tex="k_a = n_a" />（<MathFormula tex="A" /> 全部落入左侧）时，右侧边界 <MathFormula tex="t_a = +\infty" /> 自动满足 <MathFormula tex="s_b \le t_a" />。借助哨兵，无需写任何越界分支，所有位置统一用同一套缝隙相交公式即可处理。
              </p>
            </div>
          </div>

          <p className="leading-8">
            若缝隙 <MathFormula tex="A" /> 整体落在缝隙 <MathFormula tex="B" /> 的右侧（<MathFormula tex="t_b < s_a" />），说明 <MathFormula tex="A" /> 的切口偏右，下一轮在左侧折半查找；反之（<MathFormula tex="t_a < s_b" />）则在右侧折半查找。
          </p>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
            本次搜索窗口的折半收敛轨迹与方案对比
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-5 space-y-3">
              <div className="text-sm font-semibold text-[var(--ink-primary)]">
                本次查找的搜索区间收缩过程（共 {trace.length} 轮）
              </div>
              <div className="space-y-2">
                {trace.map((st) => {
                  const initWidth = Math.max(1, trace[0].hi - trace[0].lo + 1);
                  const curWidth = st.hi - st.lo + 1;
                  return (
                    <div key={st.iteration} className="flex items-center gap-2.5 font-mono text-sm">
                      <span className="w-16 text-[var(--ink-muted)]">第 {st.iteration} 轮</span>
                      <div className="flex-1 h-5 rounded bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded transition-all ${
                            st.relation === 'intersect' ? 'bg-red-600' : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.max(10, (curWidth / initWidth) * 100)}%` }}
                        />
                      </div>
                      <span className="w-32 text-right text-[var(--ink-secondary)]">
                        [{st.lo},{st.hi}] 宽 {curWidth}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)] pt-1">
                <strong>初始搜索范围的直观来源：</strong>因为 <MathFormula tex="k_b = k - k_a" /> 必须落在合法范围 <MathFormula tex="[0, n_b]" /> 内，故 <MathFormula tex="k - n_b \le k_a \le k" />；再与 <MathFormula tex="0 \le k_a \le n_a" /> 取交集，立即得到 <MathFormula tex="k_a \in [\max(k, n_b) - n_b,\, \min(k, n_a)]" />。其宽度不超过 <MathFormula tex="n_a + 1" />，每轮折半，因此以较短数组为主时总耗时严格为 <MathFormula tex="O(\log\min(n_a, n_b))" />。
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-5 space-y-3 text-sm leading-7">
              <div className="font-semibold text-[var(--ink-primary)]">
                不同思路的复杂度演进对照
              </div>
              <ul className="space-y-3 text-[var(--ink-secondary)]">
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-700">
                    原数组无序
                  </span>
                  <span>直接整体排序再取下标 <MathFormula tex="k" />：耗时 <MathFormula tex="O(n\log n)" />，做了大量多余排序。</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-700">
                    原数组无序
                  </span>
                  <span>利用二叉堆反复弹出或维护大小为 <MathFormula tex="k" /> 的堆：耗时 <MathFormula tex="O(n + k\log n)" /> 或 <MathFormula tex="O(n\log k)" />，查中位数（<MathFormula tex="k \approx n/2" />）时仍退化为 <MathFormula tex="O(n\log n)" />。</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="shrink-0 rounded bg-red-100 px-1.5 py-0.5 font-mono text-xs font-bold text-red-800">
                    两数组已有序
                  </span>
                  <span>双指针依次归并到第 <MathFormula tex="k" /> 步：耗时 <MathFormula tex="O(n_A + n_B)" />，每步只能推进 1 个元素。</span>
                </li>
                <li className="flex items-start gap-2 text-blue-950 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-1.5 text-blue-600" />
                  <span>
                    <span className="mr-1.5 rounded bg-blue-100 px-1.5 py-0.5 font-mono text-xs font-bold text-blue-900">
                      两数组已有序
                    </span>
                    <strong>数轴双缝隙二分（unionSelect）：</strong>每次直接排除一半候选切分点，耗时 <MathFormula tex="O(\log\min(n_A, n_B))" />。哪怕数组有上百万元素，也只需二十步左右。
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      }
    />
  );
}
