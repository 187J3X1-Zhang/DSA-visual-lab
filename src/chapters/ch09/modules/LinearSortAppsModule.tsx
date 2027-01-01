import { useMemo, useState } from 'react';
import { Shuffle, CheckCircle2, AlertTriangle, BarChart3, ListOrdered, Layers } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  COUNTING_PRESETS,
  COUNTING_SORT_CODE,
  MAXGAP_CODE,
  MAXGAP_PRESETS,
  RADIX_PRESETS,
  RADIX_SORT_CODE,
  generateCountingSortTrace,
  generateMaxGapTrace,
  generateRadixSortTrace,
  type CountingScanDirection,
} from '../algorithms/linearHashSortTrace';

type AppTab = 'maxgap' | 'counting' | 'radix';

export function LinearSortAppsModule() {
  const [activeTab, setActiveTab] = useState<AppTab>('maxgap');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);

  // Tab 1: MaxGap state
  const [mgValues, setMgValues] = useState<number[]>(MAXGAP_PRESETS[0].values);
  const [mgInput, setMgInput] = useState(MAXGAP_PRESETS[0].values.join(', '));

  // Tab 2: Counting Sort state
  const [csValues, setCsValues] = useState<number[]>(COUNTING_PRESETS[0].values);
  const [csInput, setCsInput] = useState(COUNTING_PRESETS[0].values.join(', '));
  const [csScanDir, setCsScanDir] = useState<CountingScanDirection>('backward');

  // Tab 3: Radix Sort state
  const [rxValues, setRxValues] = useState<number[]>(RADIX_PRESETS[0].values);
  const [rxInput, setRxInput] = useState(RADIX_PRESETS[0].values.join(', '));

  // Proof Lab: Base-n constant log-density calculator state
  const [baseNPower, setBaseNPower] = useState(4);
  const [densityD, setDensityD] = useState(3);

  const mgTrace = useMemo(() => generateMaxGapTrace(mgValues), [mgValues]);
  const csTrace = useMemo(
    () => generateCountingSortTrace(csValues, csScanDir),
    [csValues, csScanDir],
  );
  const rxTrace = useMemo(() => generateRadixSortTrace(rxValues), [rxValues]);

  const totalSteps =
    activeTab === 'maxgap'
      ? mgTrace.length
      : activeTab === 'counting'
        ? csTrace.length
        : rxTrace.length;
  const safeIdx = Math.min(stepIndex, Math.max(0, totalSteps - 1));

  const switchTab = (next: AppTab) => {
    setIsPlaying(false);
    setActiveTab(next);
    setStepIndex(0);
  };

  // MaxGap helpers
  const applyMgValues = (next: number[]) => {
    const clean = next.slice(0, 10);
    if (clean.length < 2) return;
    setIsPlaying(false);
    setMgValues(clean);
    setMgInput(clean.join(', '));
    setStepIndex(0);
  };
  const handleMgApply = () => {
    const parsed = mgInput
      .split(/[\s,，]+/)
      .map((s) => Number(s.trim()))
      .filter((x) => Number.isFinite(x));
    if (parsed.length >= 2) applyMgValues(parsed);
  };
  const handleMgRandom = () => {
    const arr = Array.from({ length: 7 }, () => Math.floor(Math.random() * 45) + 1);
    applyMgValues(arr);
  };

  // Counting Sort helpers
  const applyCsValues = (next: number[]) => {
    const clean = next
      .slice(0, 12)
      .map((x) => Math.max(0, Math.min(7, Math.round(x))));
    if (clean.length < 2) return;
    setIsPlaying(false);
    setCsValues(clean);
    setCsInput(clean.join(', '));
    setStepIndex(0);
  };
  const handleCsApply = () => {
    const parsed = csInput
      .split(/[\s,，]+/)
      .map((s) => Number(s.trim()))
      .filter((x) => Number.isFinite(x));
    if (parsed.length >= 2) applyCsValues(parsed);
  };
  const handleCsRandom = () => {
    const arr = Array.from({ length: 10 }, () => Math.floor(Math.random() * 5));
    applyCsValues(arr);
  };

  // Radix Sort helpers
  const applyRxValues = (next: number[]) => {
    const clean = next
      .slice(0, 10)
      .map((x) => Math.max(0, Math.min(999, Math.round(x))));
    if (clean.length < 2) return;
    setIsPlaying(false);
    setRxValues(clean);
    setRxInput(clean.join(', '));
    setStepIndex(0);
  };
  const handleRxApply = () => {
    const parsed = rxInput
      .split(/[\s,，]+/)
      .map((s) => Number(s.trim()))
      .filter((x) => Number.isFinite(x));
    if (parsed.length >= 2) applyRxValues(parsed);
  };
  const handleRxRandom = () => {
    const arr = Array.from({ length: 8 }, () => Math.floor(Math.random() * 900) + 100);
    applyRxValues(arr);
  };

  const mgStep = mgTrace[Math.min(safeIdx, mgTrace.length - 1)];
  const csStep = csTrace[Math.min(safeIdx, csTrace.length - 1)];
  const rxStep = rxTrace[Math.min(safeIdx, rxTrace.length - 1)];

  // Pre-compute non-overlapping label y-offsets for enlarged MaxGap SVG (820 x 250)
  const mgPointCoords = useMemo(() => {
    const padL = 54;
    const padR = 54;
    const plotW = 820 - padL - padR;
    const span = Math.max(1e-6, mgStep.hi - mgStep.lo);
    const toX = (v: number) => padL + ((v - mgStep.lo) / span) * plotW;

    const sortedWithIdx = mgStep.values
      .map((val, origIdx) => ({ val, origIdx, x: toX(val) }))
      .sort((a, b) => a.x - b.x);

    const rowByOrig = new Map<number, number>();
    const lastXByRow = [-999, -999, -999];
    for (const item of sortedWithIdx) {
      let chosenRow = 0;
      for (let r = 0; r < 3; r++) {
        if (item.x - lastXByRow[r] >= 38) {
          chosenRow = r;
          break;
        }
        chosenRow = (r + 1) % 3;
      }
      lastXByRow[chosenRow] = item.x;
      rowByOrig.set(item.origIdx, chosenRow);
    }

    return { padL, padR, plotW, toX, rowByOrig };
  }, [mgStep.values, mgStep.lo, mgStep.hi]);

  const mgFinal = mgTrace[mgTrace.length - 1];
  const baseNValue = Math.pow(10, baseNPower);

  return (
    <AlgorithmPageShell
      sectionCode="09-D1 – D3"
      title="散列应用：最大缝隙、计数排序与基数排序"
      subtitle="MaxGap 鸽巢分桶 · 计数排序逆向稳定填回 · LSD 基数排序"
      coreIdea="基于两两比较的排序算法无法突破 Ω(n log n) 下界，但当数据落在有限值域或具备按位拆分的数位结构时，可以借助「散列分桶」直接把元素送入对应区间，跳过元素间的两两比较。以下三个经典应用展示了这一思路的威力：利用鸽巢原理在 O(n) 内求最大缝隙；借助前缀和与逆向扫描完成 O(n+M) 稳定计数排序；再以低位优先多趟稳定分桶实现 O(d(n+R)) 基数排序。"
      complexityMetrics={[
        {
          label: '最大缝隙 MaxGap',
          formula: 'O(n)',
          note: '每桶仅维护 {min, max}，突破先排序的 Ω(n log n)',
          tone: 'good',
        },
        {
          label: '计数排序时间 / 空间',
          formula: 'O(n + M)',
          note: '逆向扫描填入输出数组，严格保持排序稳定性',
          tone: 'good',
        },
        {
          label: '基数排序（LSD）',
          formula: 'O(d\\cdot(n + R))',
          note: '逐位做 d 趟稳定桶排，数学归纳保证高位完成后整体有序',
          tone: 'good',
        },
        {
          label: '常对数密度整数排序',
          formula: 'O(n)',
          note: '取值 [0, n^d) 转为 n 进制仅需 d 趟，每趟耗时 O(n)',
          tone: 'good',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* 3-Tab Application Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: 'maxgap', label: '09-D1 最大缝隙 MaxGap', icon: BarChart3 },
                  { id: 'counting', label: '09-D3 计数排序', icon: ListOrdered },
                  { id: 'radix', label: '09-D2 基数排序（LSD）', icon: Layers },
                ] as { id: AppTab; label: string; icon: typeof BarChart3 }[]
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                      activeTab === tab.id
                        ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ===================== TAB 1: MAXGAP ===================== */}
          {activeTab === 'maxgap' && (
            <div className="space-y-5">
              {/* Presets & Input */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {MAXGAP_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyMgValues(p.values)}
                      className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleMgRandom}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机点集
                  </button>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <input
                    type="text"
                    value={mgInput}
                    onChange={(e) => setMgInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleMgApply()}
                    className="w-56 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    aria-label="最大缝隙输入数组"
                  />
                  <button
                    type="button"
                    onClick={handleMgApply}
                    className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[var(--surface-subtle)]"
                  >
                    应用
                  </button>
                </div>
              </div>

              {/* Metrics ribbon */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5 text-sm font-mono">
                <div className="flex flex-wrap items-center gap-4 text-[var(--ink-secondary)]">
                  <span>
                    点数 n = <strong className="text-[var(--ink-primary)]">{mgStep.values.length}</strong>
                  </span>
                  <span>
                    边界 [lo, hi] = <strong className="text-[var(--ink-primary)]">[{mgStep.lo}, {mgStep.hi}]</strong>
                  </span>
                  <span>
                    桶宽 w = <strong className="text-blue-800">{mgStep.width.toFixed(2)}</strong>
                  </span>
                </div>
                {mgStep.bestGap && (
                  <span className="rounded-md bg-red-50 border border-red-200 px-2.5 py-0.5 text-red-800 font-semibold">
                    当前最大缝隙：{mgStep.bestGap.size}（[{mgStep.bestGap.from}, {mgStep.bestGap.to}]）
                  </span>
                )}
              </div>

              {/* Number Line SVG (820 x 250, zero label collisions) + Buckets Stage */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
                {/* 1D Number Line SVG */}
                <div className="overflow-x-auto">
                  <svg viewBox="0 0 820 250" className="w-full min-w-[640px] h-auto">
                    {(() => {
                      const axisY = 150;
                      const { padL, plotW, toX, rowByOrig } = mgPointCoords;
                      const n = mgStep.values.length;

                      return (
                        <g>
                          {/* Uniform bucket vertical bands */}
                          {mgStep.phase !== 'init' &&
                            mgStep.phase !== 'bounds' &&
                            Array.from({ length: Math.max(0, n - 1) }, (_, b) => {
                              const x1 = toX(mgStep.lo + b * mgStep.width);
                              const x2 = toX(mgStep.lo + (b + 1) * mgStep.width);
                              const activeB = mgStep.activeBucketIndex === b;
                              return (
                                <g key={`band-${b}`}>
                                  <rect
                                    x={x1}
                                    y={8}
                                    width={Math.max(1, x2 - x1)}
                                    height={158}
                                    fill={activeB ? '#dbeafe' : b % 2 === 0 ? '#f1f5f9' : '#ffffff'}
                                    opacity={activeB ? 0.75 : 0.65}
                                  />
                                  <line
                                    x1={x1}
                                    y1={8}
                                    x2={x1}
                                    y2={166}
                                    stroke="#94a3b8"
                                    strokeWidth="1.2"
                                    strokeDasharray="4 4"
                                  />
                                  <text
                                    x={(x1 + x2) / 2}
                                    y={26}
                                    textAnchor="middle"
                                    fontSize="14"
                                    fontWeight="700"
                                    fill="#475569"
                                    fontFamily="Consolas, 'SimSun', monospace"
                                  >
                                    桶[{b}]
                                  </text>
                                </g>
                              );
                            })}
                          {/* Rightmost boundary hi */}
                          <line
                            x1={padL + plotW}
                            y1={8}
                            x2={padL + plotW}
                            y2={166}
                            stroke="#94a3b8"
                            strokeWidth="1.2"
                            strokeDasharray="4 4"
                          />

                          {/* Main number axis */}
                          <line
                            x1={padL - 14}
                            y1={axisY}
                            x2={padL + plotW + 14}
                            y2={axisY}
                            stroke="#334155"
                            strokeWidth="2.4"
                          />

                          {/* Best Gap bracket (below axis, label at y=222) */}
                          {mgStep.bestGap && mgStep.bestGap.size > 0 && (
                            <g>
                              {(() => {
                                const gx1 = toX(mgStep.bestGap.from);
                                const gx2 = toX(mgStep.bestGap.to);
                                return (
                                  <>
                                    <rect
                                      x={gx1}
                                      y={axisY - 6}
                                      width={Math.max(2, gx2 - gx1)}
                                      height={12}
                                      rx={3}
                                      fill="#fca5a5"
                                      opacity="0.6"
                                    />
                                    <path
                                      d={`M ${gx1} ${axisY + 14} L ${gx1} ${axisY + 46} L ${gx2} ${axisY + 46} L ${gx2} ${axisY + 14}`}
                                      fill="none"
                                      stroke="#dc2626"
                                      strokeWidth="2.6"
                                    />
                                    <text
                                      x={(gx1 + gx2) / 2}
                                      y={222}
                                      textAnchor="middle"
                                      fontSize="15"
                                      fontWeight="700"
                                      fill="#b91c1c"
                                      fontFamily="Consolas, 'SimSun', monospace"
                                    >
                                      最大缝隙 = {mgStep.bestGap.size}
                                    </text>
                                  </>
                                );
                              })()}
                            </g>
                          )}

                          {/* Currently evaluated gap highlight (dedicated upper lane y=52 / bar y=60) */}
                          {mgStep.currGap && (
                            <g>
                              {(() => {
                                const cx1 = toX(mgStep.currGap.from);
                                const cx2 = toX(mgStep.currGap.to);
                                return (
                                  <>
                                    <path
                                      d={`M ${cx1} 72 L ${cx1} 60 L ${cx2} 60 L ${cx2} 72`}
                                      fill="none"
                                      stroke="#1d4ed8"
                                      strokeWidth="2.4"
                                    />
                                    <line
                                      x1={cx1}
                                      y1={72}
                                      x2={cx1}
                                      y2={axisY - 8}
                                      stroke="#1d4ed8"
                                      strokeWidth="1.2"
                                      strokeDasharray="3 3"
                                      opacity="0.55"
                                    />
                                    <line
                                      x1={cx2}
                                      y1={72}
                                      x2={cx2}
                                      y2={axisY - 8}
                                      stroke="#1d4ed8"
                                      strokeWidth="1.2"
                                      strokeDasharray="3 3"
                                      opacity="0.55"
                                    />
                                    <text
                                      x={(cx1 + cx2) / 2}
                                      y={52}
                                      textAnchor="middle"
                                      fontSize="14.5"
                                      fontWeight="700"
                                      fill="#1d4ed8"
                                      fontFamily="Consolas, 'SimSun', monospace"
                                    >
                                      本次间距 {mgStep.currGap.size}
                                    </text>
                                  </>
                                );
                              })()}
                            </g>
                          )}

                          {/* Data points with 3-row staggered labels at y = 132 / 110 / 88 */}
                          {mgStep.values.map((val, idx) => {
                            const px = toX(val);
                            const isActive = mgStep.activePointIndex === idx;
                            const isBound = val === mgStep.lo || val === mgStep.hi;
                            const row = rowByOrig.get(idx) ?? 0;
                            const labelY = 132 - row * 22;

                            return (
                              <g key={`${val}-${idx}`}>
                                <circle
                                  cx={px}
                                  cy={axisY}
                                  r={isActive ? 8 : 6}
                                  fill={isActive ? '#dc2626' : isBound ? '#1d4ed8' : '#2563eb'}
                                  stroke="#ffffff"
                                  strokeWidth="2.2"
                                />
                                <text
                                  x={px}
                                  y={labelY}
                                  textAnchor="middle"
                                  fontSize="14.5"
                                  fontWeight={isActive ? '700' : '600'}
                                  fill={isActive ? '#b91c1c' : '#0f172a'}
                                  fontFamily="Consolas, 'SimSun', monospace"
                                >
                                  {val}
                                </text>
                              </g>
                            );
                          })}
                        </g>
                      );
                    })()}
                  </svg>
                </div>

                {/* Bucket Cards storing ONLY {min, max} */}
                <div className="overflow-x-auto pb-1">
                  <div className="flex items-start justify-center gap-2.5 min-w-max mx-auto">
                    {mgStep.buckets.map((b) => {
                      const isActive = mgStep.activeBucketIndex === b.index;
                      const isPrev = mgStep.prevBucketIndex === b.index;
                      const empty = b.min === null;
                      return (
                        <div key={b.index} className="flex flex-col items-center w-[98px] shrink-0">
                          <span className="font-mono text-xs text-[var(--ink-muted)] mb-1">
                            桶 [{b.index}]
                          </span>
                          <div
                            className={`algo-tile w-[98px] rounded-xl border p-2 text-center ${
                              isActive
                                ? 'border-blue-600 bg-blue-50 ring-2 ring-red-500 ring-offset-1'
                                : isPrev
                                  ? 'border-blue-400 bg-blue-50/70'
                                  : empty
                                    ? 'border-dashed border-slate-300 bg-white text-slate-400'
                                    : 'border-blue-300 bg-blue-50/40'
                            }`}
                          >
                            <div className="font-mono text-xs text-[var(--ink-muted)]">
                              {b.index === mgStep.buckets.length - 1
                                ? `[${b.rangeStart.toFixed(0)}]`
                                : `[${b.rangeStart.toFixed(1)},${b.rangeEnd.toFixed(1)})`}
                            </div>
                            {empty ? (
                              <div className="my-2 text-xs font-medium text-slate-400">空桶</div>
                            ) : (
                              <div className="mt-1.5 space-y-0.5 font-mono text-xs">
                                <div className="text-blue-800 font-semibold">min: {b.min}</div>
                                <div className="text-red-700 font-semibold">max: {b.max}</div>
                              </div>
                            )}
                          </div>
                          <div className="mt-1 min-h-[44px]">
                            {isActive && <PointerArrow label="当前桶" tone="rose" />}
                            {!isActive && isPrev && <PointerArrow label="prevMax" tone="blue" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Caption */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{mgStep.caption}</p>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 2: COUNTING SORT ===================== */}
          {activeTab === 'counting' && (
            <div className="space-y-5">
              {/* Presets, stability toggle & custom input */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {COUNTING_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyCsValues(p.values)}
                      className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleCsRandom}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机序列
                  </button>
                </div>

                <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1 text-xs sm:text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCsScanDir('backward');
                      setStepIndex(0);
                    }}
                    className={`rounded-lg px-3 py-1 font-medium transition ${
                      csScanDir === 'backward'
                        ? 'bg-white text-blue-800 shadow-2xs font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    阶段 3 逆向扫描（稳定）
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCsScanDir('forward');
                      setStepIndex(0);
                    }}
                    className={`rounded-lg px-3 py-1 font-medium transition ${
                      csScanDir === 'forward'
                        ? 'bg-white text-red-800 shadow-2xs font-semibold'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    改为正向扫描（对照反例）
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-sm">
                <span className="text-[var(--ink-secondary)] shrink-0">
                  自定义键值序列（2–12 个 0–7 整数）：
                </span>
                <input
                  type="text"
                  value={csInput}
                  onChange={(e) => setCsInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCsApply()}
                  className="flex-1 min-w-[200px] rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCsApply}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-1.5 text-sm font-medium hover:bg-[var(--surface-subtle)]"
                >
                  应用输入
                </button>
              </div>

              {/* 3-Stage Counting Sort Visual Stage */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-6">
                {/* Stage Indicator Pills */}
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                  {(
                    [
                      { id: 'count', label: '1. 统计频次 O(n)' },
                      { id: 'prefix', label: '2. 前缀和确定区间 O(M)' },
                      {
                        id: 'place',
                        label:
                          csScanDir === 'backward'
                            ? '3. 逆向扫描填入输出 O(n)'
                            : '3. 正向扫描对照 O(n)',
                      },
                    ] as const
                  ).map((st) => {
                    const active = csStep.phase === st.id;
                    return (
                      <span
                        key={st.id}
                        className={`rounded-full border px-3 py-1 font-medium ${
                          active
                            ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-muted)]'
                        }`}
                      >
                        {st.label}
                      </span>
                    );
                  })}
                </div>

                {/* Row 1: Input Array A[] */}
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                    输入数组 <code className="font-mono">A[0..{csStep.input.length - 1}]</code>
                    {csStep.phase === 'place' && (
                      <span className="ml-2 text-xs font-normal text-blue-800">
                        （{csScanDir === 'backward' ? '← 正从右向左逆向扫描' : '→ 改为从左向右正向扫描'}）
                      </span>
                    )}
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start gap-2.5 min-w-max">
                      {csStep.input.map((item, idx) => {
                        const isActive = csStep.activeInputIdx === idx;
                        return (
                          <div key={item.id} className="flex flex-col items-center w-[58px] shrink-0">
                            <span className="font-mono text-xs text-[var(--ink-muted)] mb-1">
                              [{idx}]
                            </span>
                            <div
                              className={`algo-tile flex h-[54px] w-[58px] items-center justify-center rounded-xl border font-mono text-lg font-bold ${
                                isActive
                                  ? 'bg-red-600 text-white border-red-700 ring-3 ring-red-400 ring-offset-1 scale-[1.04]'
                                  : 'bg-white text-[var(--ink-primary)] border-slate-300'
                              }`}
                            >
                              {item.value}
                              {item.tag && <sub className="ml-0.5 text-xs">{item.tag}</sub>}
                            </div>
                            <div className="mt-1 min-h-[44px]">
                              {isActive && (
                                <PointerArrow
                                  label={csStep.phase === 'place' ? (csScanDir === 'backward' ? '← i' : 'i →') : 'i →'}
                                  tone="rose"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 2: Count / Prefix Array C[] */}
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                    计数 / 前缀桶数组 <code className="font-mono">C[0..{csStep.counts.length - 1}]</code>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start gap-3 min-w-max">
                      {csStep.counts.map((cnt, k) => {
                        const isActive = csStep.activeBucketIdx === k;
                        const interval = csStep.intervals?.[k];
                        return (
                          <div key={k} className="flex flex-col items-center w-[78px] shrink-0">
                            <span className="font-mono text-xs font-semibold text-blue-800 mb-1">
                              键 {k}
                            </span>
                            <div
                              className={`algo-tile flex flex-col h-[60px] w-[78px] items-center justify-center rounded-xl border font-mono ${
                                isActive
                                  ? 'bg-blue-700 text-white border-blue-800 ring-3 ring-red-400 ring-offset-1'
                                  : 'bg-blue-50/50 text-blue-950 border-blue-200'
                              }`}
                            >
                              <span className="text-lg font-bold leading-none">{cnt}</span>
                              {interval && (
                                <span
                                  className={`mt-1 text-xs leading-none ${
                                    isActive ? 'text-blue-100' : 'text-[var(--ink-muted)]'
                                  }`}
                                >
                                  [{interval.start},{interval.end})
                                </span>
                              )}
                            </div>
                            <div className="mt-1 min-h-[42px]">
                              {isActive && (
                                <PointerArrow
                                  label={
                                    csStep.phase === 'count'
                                      ? 'C[k]++'
                                      : csStep.phase === 'prefix'
                                        ? '累加'
                                        : '--C[k]'
                                  }
                                  tone="blue"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Row 3: Output Array B[] */}
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                    输出数组 <code className="font-mono">B[0..{csStep.output.length - 1}]</code>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start gap-2.5 min-w-max">
                      {csStep.output.map((item, idx) => {
                        const isActive = csStep.activeOutputIdx === idx;
                        return (
                          <div key={idx} className="flex flex-col items-center w-[58px] shrink-0">
                            <span className="font-mono text-xs text-[var(--ink-muted)] mb-1">
                              [{idx}]
                            </span>
                            <div
                              className={`algo-tile flex h-[54px] w-[58px] items-center justify-center rounded-xl border font-mono text-lg font-bold ${
                                isActive
                                  ? 'bg-blue-600 text-white border-blue-700 ring-3 ring-red-400 ring-offset-1 scale-[1.04]'
                                  : item
                                    ? 'bg-blue-50 text-blue-900 border-blue-300'
                                    : 'bg-white text-slate-300 border-dashed border-slate-300'
                              }`}
                            >
                              {item ? (
                                <>
                                  {item.value}
                                  {item.tag && <sub className="ml-0.5 text-xs">{item.tag}</sub>}
                                </>
                              ) : (
                                '·'
                              )}
                            </div>
                            <div className="mt-1 min-h-[42px]">
                              {isActive && <PointerArrow label={`填入 [${idx}]`} tone="blue" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stability Verification Banner */}
                {csStep.phase === 'done' && csStep.stabilityPreserved !== null && (
                  <div
                    className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-7 ${
                      csStep.stabilityPreserved
                        ? 'border-blue-200 bg-blue-50/75 text-blue-950'
                        : 'border-red-200 bg-red-50/80 text-red-950'
                    }`}
                  >
                    {csStep.stabilityPreserved ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-blue-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                    )}
                    <span>
                      {csStep.stabilityPreserved
                        ? '稳定性校验通过：所有重复键的下标标签仍严格保持 a → b → c 的原始先后顺序。'
                        : `稳定性遭到破坏：正向扫描使先出现的同键元素反而落入区间最右端，导致顺序反转（${csStep.inversionDetail}）。`}
                    </span>
                  </div>
                )}

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{csStep.caption}</p>
                </div>
              </div>
            </div>
          )}

          {/* ===================== TAB 3: RADIX SORT ===================== */}
          {activeTab === 'radix' && (
            <div className="space-y-5">
              {/* Direct Pedagogical Bridge Callout: Counting Sort Stability -> LSD Radix Induction */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 px-4 py-3 text-sm leading-7 text-blue-950">
                <strong>与计数排序的衔接关键：</strong>
                LSD 基数排序的每一趟按位分桶，在工程上正是以「<strong>逆向稳定计数排序</strong>」或先进先出桶实现。正因为每趟都严格保持同位相等元素的原有先后次序，处理更高一位时才不会打乱低位已排好的顺序，从而由数学归纳法保证走完最高位后全局有序！
              </div>

              {/* Presets & input */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {RADIX_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyRxValues(p.values)}
                      className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleRxRandom}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机 3 位数
                  </button>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <input
                    type="text"
                    value={rxInput}
                    onChange={(e) => setRxInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRxApply()}
                    className="w-60 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                    aria-label="基数排序输入数组"
                  />
                  <button
                    type="button"
                    onClick={handleRxApply}
                    className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-sm font-medium hover:bg-[var(--surface-subtle)]"
                  >
                    应用
                  </button>
                </div>
              </div>

              {/* LSD Visual Stage */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-6">
                {/* Pass progress & induction status */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    {Array.from({ length: rxStep.totalPasses }, (_, p) => {
                      const active = rxStep.passIndex === p && rxStep.phase !== 'done';
                      const done = rxStep.sortedLowDigits > p;
                      const names = ['个位', '十位', '百位'];
                      return (
                        <span
                          key={p}
                          className={`rounded-full border px-3 py-1 text-xs sm:text-sm font-medium ${
                            done
                              ? 'border-blue-300 bg-blue-50 text-blue-800'
                              : active
                                ? 'border-red-500 bg-red-50 text-red-900 font-semibold'
                                : 'border-[var(--border-soft)] bg-white text-[var(--ink-muted)]'
                          }`}
                        >
                          第 {p + 1} 趟：{names[p]}
                        </span>
                      );
                    })}
                  </div>
                  <span className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1 text-xs sm:text-sm font-medium text-blue-900">
                    归纳进度：
                    {rxStep.sortedLowDigits === 0
                      ? '尚未开始'
                      : `已按最低 ${rxStep.sortedLowDigits} 位严格有序`}
                  </span>
                </div>

                {/* Current Array Strip with highlighted active digit */}
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                    当前数组（高亮当前正在分桶的数位：{rxStep.digitPlaceName}）
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="flex items-start justify-center gap-2.5 min-w-max mx-auto">
                      {rxStep.array.map((val, idx) => {
                        const isActive = rxStep.activeArrayIdx === idx;
                        const padded = String(val).padStart(rxStep.totalPasses, '0');
                        const targetCharIdx = rxStep.totalPasses - 1 - rxStep.passIndex;
                        const collected =
                          rxStep.phase === 'collect' && idx < rxStep.collectedUpTo;

                        return (
                          <div key={`${idx}-${val}`} className="flex flex-col items-center w-[68px] shrink-0">
                            <span className="font-mono text-xs text-[var(--ink-muted)] mb-1">
                              [{idx}]
                            </span>
                            <div
                              className={`algo-tile flex h-[54px] w-[68px] items-center justify-center rounded-xl border font-mono text-lg font-bold tracking-wider ${
                                rxStep.phase === 'done'
                                  ? 'bg-blue-600 text-white border-blue-700'
                                  : isActive
                                    ? 'bg-red-50 text-red-950 border-red-500 ring-3 ring-red-400 ring-offset-1'
                                    : collected
                                      ? 'bg-blue-50 text-blue-900 border-blue-300'
                                      : 'bg-white text-[var(--ink-primary)] border-slate-300'
                              }`}
                            >
                              {padded.split('').map((ch, cIdx) => {
                                const isActiveDigit =
                                  rxStep.phase !== 'done' &&
                                  rxStep.phase !== 'init' &&
                                  cIdx === targetCharIdx;
                                const isSortedLow =
                                  rxStep.phase !== 'done' &&
                                  cIdx >= rxStep.totalPasses - rxStep.sortedLowDigits;
                                return (
                                  <span
                                    key={cIdx}
                                    className={
                                      isActiveDigit
                                        ? 'rounded bg-red-600 px-1 text-white mx-0.5'
                                        : isSortedLow
                                          ? 'text-blue-700 underline decoration-blue-400'
                                          : ''
                                    }
                                  >
                                    {ch}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 10 Base-10 FIFO Buckets */}
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                    十进制先进先出桶 <code className="font-mono">B[0..9]</code>
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="grid grid-cols-10 gap-2 min-w-[660px]">
                      {rxStep.buckets.map((bucket, bIdx) => {
                        const isActive = rxStep.activeBucketIdx === bIdx;
                        return (
                          <div key={bIdx} className="flex flex-col items-center">
                            <div
                              className={`w-full rounded-t-lg border px-2 py-1 text-center font-mono text-xs font-bold ${
                                isActive
                                  ? 'border-blue-600 bg-blue-700 text-white'
                                  : 'border-slate-300 bg-slate-100 text-slate-700'
                              }`}
                            >
                              桶 {bIdx}
                            </div>
                            <div
                              className={`w-full min-h-[116px] rounded-b-lg border-x border-b p-1.5 flex flex-col gap-1.5 items-center ${
                                isActive
                                  ? 'border-blue-400 bg-blue-50/50'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              {bucket.length === 0 ? (
                                <span className="my-auto font-mono text-xs text-slate-300">空</span>
                              ) : (
                                bucket.map((v, bi) => (
                                  <span
                                    key={`${v}-${bi}`}
                                    className="w-full rounded-md border border-blue-200 bg-blue-50 py-1 text-center font-mono text-xs font-bold text-blue-900"
                                  >
                                    {String(v).padStart(rxStep.totalPasses, '0')}
                                  </span>
                                ))
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4">
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{rxStep.caption}</p>
                </div>
              </div>
            </div>
          )}

          {/* Shared PlaybackBar for active tab */}
          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={totalSteps}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title={
              activeTab === 'maxgap'
                ? '参考代码：maxGap 线性分桶算法（C++）'
                : activeTab === 'counting'
                  ? '参考代码：countingSort 计数排序（C++）'
                  : '参考代码：radixSortLSD 基数排序（C++）'
            }
            lines={
              activeTab === 'maxgap'
                ? MAXGAP_CODE
                : activeTab === 'counting'
                  ? COUNTING_SORT_CODE
                  : RADIX_SORT_CODE
            }
            activeLines={
              activeTab === 'maxgap'
                ? mgStep.codeLines
                : activeTab === 'counting'
                  ? csStep.codeLines
                  : rxStep.codeLines
            }
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          <p className="leading-8">
            散列不只是用来实现词典查找，把数据按照数值或数位直接映射到一组有序编号的桶中，本身就能在许多问题上绕过元素间的两两比较，获得严格的线性时间复杂度。
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、最大缝隙（MaxGap）：鸽巢下界为何能免去桶内排序？
            </h3>
            <p className="leading-8">
              给定 <MathFormula tex="n" /> 个无序实数，常规做法是先用 <MathFormula tex="O(n\log n)" /> 排好序再顺次求相邻差值。借助桶散列，我们只需先花 <MathFormula tex="O(n)" /> 扫出最小值 <MathFormula tex="\text{lo}" /> 与最大值 <MathFormula tex="\text{hi}" />，把区间 <MathFormula tex="[\text{lo}, \text{hi})" /> 均匀切成 <MathFormula tex="n-1" /> 个宽为 <MathFormula tex="w = \frac{\text{hi} - \text{lo}}{n-1}" /> 的桶（外加承接 <MathFormula tex="\text{hi}" /> 的末尾桶）。
            </p>
            <p className="leading-8">
              由鸽巢原理，最大间隔必不小于平均间隔 <MathFormula tex="w" />（即 <MathFormula tex="w \le \text{MaxGap}" />），而同一半开桶内的两点距离严格小于 <MathFormula tex="w" />，因此<strong>答案绝不会藏在桶内</strong>！每个桶只需维护 <code className="font-mono text-sm">{'{min, max}'}</code> 两个端点，顺次比较相邻非空桶的 <code className="font-mono text-sm">curr.min - prev.max</code> 即可在 <MathFormula tex="O(n)" /> 内求得最大缝隙；相反，求最小缝隙 <MathFormula tex="\text{MinGap} \le w" /> 恰恰可能藏于同一桶内，无法沿用此技巧。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、计数排序：为什么阶段 3 必须从后向前扫描？
            </h3>
            <p className="leading-8">
              计数排序把桶排序里的动态链表简化为一个定长整数数组 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">C[0..M-1]</code>。阶段 1 统计各键出现次数；阶段 2 求前缀和后，<MathFormula tex="C[k]" /> 恰好等于所有不大于 <MathFormula tex="k" /> 的元素总数，也就是说键值 <MathFormula tex="k" /> 的元素最终应占据半开区间 <MathFormula tex="[C[k-1], C[k])" />。阶段 3 每次将 <MathFormula tex="C[k]" /> 减一再填入 <code className="font-mono">B[--C[k]]</code>，相当于从该区间的<strong>最右端向左</strong>逐格填充。只有<strong>自后向前</strong>扫描输入数组，才能保证靠后出现的相同键先占据右侧位置、靠前出现的占据左侧位置，从而严格维持稳定性。
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              三、基数排序（LSD）：低位优先如何靠稳定性拼出整体有序？
            </h3>
            <p className="leading-8">
              当关键码由多个数位组成（如十进制整数的个、十、百位，或扑克牌的花色与点数）时，低位优先基数排序从最低位开始，逐位做一趟<strong>稳定</strong>的桶排序或逆向计数排序。每一趟都会保留此前所有更低位已经排好的相对次序，因此只需走完 <MathFormula tex="d" /> 趟即可由归纳法得到整体词典序。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-6">
          {/* Proof 1: MaxGap Pigeonhole vs MinGap */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              证明一：鸽巢原理说明为何 MaxGap 不在桶内，以及为何 MinGap 无法沿用此法
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
                <div className="font-semibold text-blue-900">
                  MaxGap 的鸽巢下界（线性 <MathFormula tex="O(n)" /> 可解）
                </div>
                <p>
                  <MathFormula tex="n" /> 个点把总长 <MathFormula tex="\text{hi}-\text{lo}" /> 切出 <MathFormula tex="n-1" /> 个相邻间隔，这 <MathFormula tex="n-1" /> 个间隔的算术平均值为{' '}
                  <MathFormula tex="w = \frac{\text{hi}-\text{lo}}{n-1}" />。因为最大值绝不小于平均值，必有 <MathFormula tex="\text{MaxGap} \ge w" />。
                </p>
                <p>
                  而任意同一桶内的两点都落在半开区间 <MathFormula tex="[a, a+w)" /> 内，间距严格小于 <MathFormula tex="w" />。因此最大缝隙<strong>绝不可能藏在同一个桶里</strong>，必然横跨两个相邻非空桶的边界。
                </p>
                {mgFinal.bestGap && (
                  <div className="rounded-lg border border-blue-200 bg-white px-3 py-2 font-mono text-xs text-blue-900">
                    当前算例校验：平均间隔 w = {mgFinal.width.toFixed(2)}，实测 MaxGap = {mgFinal.bestGap.size} ≥ {mgFinal.width.toFixed(2)}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
                <div className="font-semibold text-red-950">
                  对称问题 MinGap 为何仍是 <MathFormula tex="\Omega(n\log n)" />？
                </div>
                <p>
                  最小间隔满足 <MathFormula tex="\text{MinGap} \le w" />——这与最大间隔的方向恰好相反。最接近的一对点完全可能同时落进同一个桶内，仅保存桶端点无法发现桶内部隐藏的更近点对。
                </p>
                <p>
                  从归约角度看，判定数组中是否存在重复元素（Element Uniqueness）等价于判断 <MathFormula tex="\text{MinGap} = 0" />。在代数决策树模型下，元素唯一性问题具有严格的 <MathFormula tex="\Omega(n\log n)" /> 下界，故 MinGap 无法靠分桶降到线性时间。
                </p>
              </div>
            </div>
          </div>

          {/* Proof 2: Radix Sort Induction + Base-n Constant Log-Density Integer Sort */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              证明二：基数排序数学归纳法与常对数密度 <MathFormula tex="[0, n^d)" /> 整数排序
            </h3>

            <div className="rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-2">
              <p>
                <strong>归纳假设</strong>：完成第 <MathFormula tex="i" /> 趟（处理完最低 <MathFormula tex="i" /> 位）后，全体词条已按最低 <MathFormula tex="i" /> 位严格有序。
              </p>
              <p>
                <strong>归纳递推</strong>：考查第 <MathFormula tex="i+1" /> 趟结束后的任意两个词条 <MathFormula tex="x, y" />。若二者在第 <MathFormula tex="i+1" /> 位取值不同，本趟桶排序已按该位将较小者排在前面；若二者在第 <MathFormula tex="i+1" /> 位取值相同，由于本趟分桶保持<strong>稳定性</strong>（例如计数排序的逆向扫描），它们的先后次序与进入本趟前完全一致——而由归纳假设，此前二者已按最低 <MathFormula tex="i" /> 位排好序。综上，全部元素现已按最低 <MathFormula tex="i+1" /> 位有序。
              </p>
            </div>

            {/* Interactive Base-n Integer Sorting Calculator */}
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/35 p-5 space-y-4">
              <div className="space-y-1">
                <div className="font-semibold text-blue-950 text-base">
                  交互换算：把 <MathFormula tex="[0, n^d)" /> 内的整数转为 <MathFormula tex="n" /> 进制做基数排序
                </div>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  若 <MathFormula tex="n" /> 个待排整数的取值范围满足常对数密度 <MathFormula tex="U = n^d" />（即 <MathFormula tex="\log_n U = d" /> 为常数），不必按十进制拆分，而是直接转换为 <MathFormula tex="n" /> 进制：每个整数仅有 <MathFormula tex="d" /> 个数位，每位取值都在 <MathFormula tex="[0, n)" /> 内。调用 <MathFormula tex="d" /> 趟基数排序（每趟 <MathFormula tex="n" /> 个桶），总耗时为 <MathFormula tex="O(d \cdot (n + n)) = O(d \cdot n) = O(n)" />。
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ink-secondary)]">元素规模 <MathFormula tex="n = 10^k" /></span>
                    <span className="font-mono font-semibold text-blue-900">
                      n = {baseNValue.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={6}
                    step={1}
                    value={baseNPower}
                    onChange={(e) => setBaseNPower(Number(e.target.value))}
                    className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--ink-secondary)]">常数指数 <MathFormula tex="d" />（<MathFormula tex="n" /> 进制位数）</span>
                    <span className="font-mono font-semibold text-blue-900">d = {densityD} 趟</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={5}
                    step={1}
                    value={densityD}
                    onChange={(e) => setDensityD(Number(e.target.value))}
                    className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="rounded-lg border border-blue-200 bg-white p-3">
                  <div className="text-xs text-[var(--ink-muted)]">可覆盖整数值域 <MathFormula tex="[0, n^d)" /></div>
                  <div className="mt-1 font-mono text-base font-bold text-blue-900">
                    <MathFormula tex={`[0,\\; 10^{${baseNPower * densityD}})`} />
                  </div>
                </div>
                <div className="rounded-lg border border-blue-200 bg-white p-3">
                  <div className="text-xs text-[var(--ink-muted)]"><MathFormula tex="n" /> 进制基数排序操作量</div>
                  <div className="mt-1 font-mono text-base font-bold text-blue-800">
                    {densityD} 趟 × 2n = {(2 * densityD * baseNValue).toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-blue-200 bg-white p-3">
                  <div className="text-xs text-[var(--ink-muted)]">对比比较排序 <MathFormula tex="n\log_2 n" /></div>
                  <div className="mt-1 font-mono text-base font-bold text-[var(--ink-secondary)]">
                    ≈ {Math.round(baseNValue * Math.log2(baseNValue)).toLocaleString()} 次比较
                  </div>
                </div>
              </div>

              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                工程实例：即使是 64 位无符号整数（值域 <MathFormula tex="2^{64}" />），只要待排规模达到 <MathFormula tex="n = 2^{16} = 65536" />，按每 16 位一段拆成 <MathFormula tex="d = 4" /> 个数位做 4 趟计数排序，即可在线性时间内排完。
              </p>
            </div>
          </div>

          {/* Summary comparison table */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              线性排序家族与比较排序速查对比
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                    <th className="py-2 pr-4 font-semibold">算法</th>
                    <th className="py-2 pr-4 font-semibold">时间复杂度</th>
                    <th className="py-2 pr-4 font-semibold">辅助空间</th>
                    <th className="py-2 pr-4 font-semibold">稳定性</th>
                    <th className="py-2 font-semibold">前提条件</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-blue-800">桶排序（独立链）</td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(n + M)" /></td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(n + M)" /></td>
                    <td className="py-2.5 pr-4 text-blue-700 font-medium">稳定</td>
                    <td className="py-2.5">关键码取自较小区间 <MathFormula tex="[0, M)" /></td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-blue-900">计数排序</td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(n + M)" /></td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(n + M)" /></td>
                    <td className="py-2.5 pr-4 text-blue-700 font-medium">稳定（逆向扫描）</td>
                    <td className="py-2.5">有限整数键 <MathFormula tex="[0, M)" />，无需链表节点</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-blue-700">LSD 基数排序</td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(d(n + R))" /></td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(n + R)" /></td>
                    <td className="py-2.5 pr-4 text-blue-700 font-medium">稳定</td>
                    <td className="py-2.5">关键码可拆为 <MathFormula tex="d" /> 个基数为 <MathFormula tex="R" /> 的数位</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-semibold text-slate-700">比较排序下界</td>
                    <td className="py-2.5 pr-4"><MathFormula tex="\Omega(n\log n)" /></td>
                    <td className="py-2.5 pr-4"><MathFormula tex="O(1)\text{–}O(n)" /></td>
                    <td className="py-2.5 pr-4">视实现而定</td>
                    <td className="py-2.5">仅需支持元素间全序比较，通用性最强</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    />
  );
}
