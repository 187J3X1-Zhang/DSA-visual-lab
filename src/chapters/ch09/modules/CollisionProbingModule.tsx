import { useMemo, useState } from 'react';
import { Shuffle, AlertTriangle, CheckCircle2, Compass } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  PROBING_CODE,
  PROBING_PRESETS,
  PROBING_STRATEGY_META,
  analyzeModularClock,
  compareAllStrategies,
  generateProbingTrace,
  type ProbingStrategy,
} from '../algorithms/probingTrace';

const TABLE_SIZES = [7, 11, 12, 13, 17, 19];
const CLOCK_MODULI = [5, 7, 11, 12, 13, 17, 19, 23];

export function CollisionProbingModule() {
  const defaultPreset = PROBING_PRESETS[0];

  const [strategy, setStrategy] = useState<ProbingStrategy>(defaultPreset.recommendedStrategy);
  const [tableM, setTableM] = useState<number>(defaultPreset.M);
  const [keys, setKeys] = useState<number[]>(defaultPreset.keys);
  const [customInput, setCustomInput] = useState(defaultPreset.keys.join(', '));
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(820);

  // Number theory modular clock proof lab state
  const [clockM, setClockM] = useState<number>(11);
  const [clockPrefix, setClockPrefix] = useState<number>(5);

  const trace = useMemo(
    () => generateProbingTrace(keys, tableM, strategy),
    [keys, tableM, strategy],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const comparison = useMemo(() => compareAllStrategies(keys, tableM), [keys, tableM]);

  const clockHalf = Math.floor((clockM - 1) / 2);
  const safeClockPrefix = Math.min(clockPrefix, clockHalf);
  const clockInfo = useMemo(
    () => analyzeModularClock(clockM, safeClockPrefix),
    [clockM, safeClockPrefix],
  );

  const applyPreset = (presetId: string) => {
    const p = PROBING_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setIsPlaying(false);
    setTableM(p.M);
    setKeys(p.keys);
    setCustomInput(p.keys.join(', '));
    setStrategy(p.recommendedStrategy);
    setStepIndex(0);
  };

  const applyCustomKeys = () => {
    const parsed = customInput
      .split(/[\s,，]+/)
      .map((s) => Number(s.trim()))
      .filter((x) => Number.isInteger(x) && x >= 0 && x <= 999)
      .slice(0, 12);
    if (parsed.length < 1) return;
    setIsPlaying(false);
    setKeys(parsed);
    setCustomInput(parsed.join(', '));
    setStepIndex(0);
  };

  const handleRandomKeys = () => {
    const count = Math.min(8, Math.max(5, Math.floor(tableM * 0.65)));
    const arr = Array.from({ length: count }, () => Math.floor(Math.random() * 90) + 1);
    setIsPlaying(false);
    setKeys(arr);
    setCustomInput(arr.join(', '));
    setStepIndex(0);
  };

  const handleSelectClockM = (nextM: number) => {
    setClockM(nextM);
    setClockPrefix(Math.floor((nextM - 1) / 2));
  };

  // Bucket stage SVG geometry
  const colStep = 68; // 58px tile + 10px gap
  const svgWidth = Math.max(1, step.M) * colStep;
  const maxHeat = Math.max(1, ...step.visitHeat);

  // Enlarged Clock SVG geometry (560 x 560 viewBox)
  const clockCx = 280;
  const clockCy = 280;
  const clockR = 176;
  const labelR = 220;
  const nodeR = clockM >= 19 ? 19 : 21;

  const angleFor = (res: number) => -Math.PI / 2 + (2 * Math.PI * res) / clockM;
  const posOnCircle = (res: number, radius: number) => {
    const a = angleFor(res);
    return { x: clockCx + radius * Math.cos(a), y: clockCy + radius * Math.sin(a), a };
  };

  return (
    <AlgorithmPageShell
      sectionCode="09-C1 · C5 · C6"
      title="冲突排解：线性、平方、双向平方与 4k+3 定理"
      subtitle="Probe Chains · 聚集效应 · 二次剩余与费马两平方和定理"
      coreIdea="不同关键码落入同一桶时，开放散列（独立链法）在桶外挂接链表，而封闭散列则在桶数组内部按约定步长依次寻找备用桶。线性试探局部性最好但容易形成连续聚集块；平方试探通过递增间距跳离聚集区，却可能在合数表长下漏掉大量空桶；双向平方试探交替向正负两个方向以平方步长试探，当且仅当表长为 4k+3 型素数时，正反两条试探链零重叠，恰好遍历全部 M 个桶。"
      complexityMetrics={[
        {
          label: '线性试探覆盖性',
          formula: 'M \\text{ 个桶全覆盖}',
          note: '步长 +1 永不陷入提前循环，但存在一次与二次聚集',
          tone: 'warn',
        },
        {
          label: '平方试探无冲突前缀',
          formula: '\\lceil M/2 \\rceil',
          note: 'M 为素数且装填因子 ≤ 0.5 时必能找到空桶',
          tone: 'good',
        },
        {
          label: '双向平方全覆盖充要条件',
          formula: 'M = 4k + 3 \\text{ (素数)}',
          note: '费马两平方和定理保证正反前缀完全无碰撞',
          tone: 'good',
        },
        {
          label: '独立链法期望链长',
          formula: '\\lambda = N/M',
          note: '任意次冲突均可化解，但链表指针削弱缓存局部性',
          tone: 'neutral',
        },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Strategy Switcher + Table Size */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                ['linear', 'quadratic', 'bidirectional', 'double', 'chaining'] as ProbingStrategy[]
              ).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStrategy(s);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    strategy === s
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {PROBING_STRATEGY_META[s].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-sm">
              <span className="text-[var(--ink-secondary)]">表长 M：</span>
              {TABLE_SIZES.map((mVal) => (
                <button
                  key={mVal}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setTableM(mVal);
                    setStepIndex(0);
                  }}
                  className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                    tableM === mVal
                      ? 'border-[var(--algo-accent)] bg-blue-50 text-blue-900'
                      : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                  }`}
                >
                  {mVal}
                </button>
              ))}
            </div>
          </div>

          {/* Presets & Custom Input */}
          <div className="flex flex-wrap items-center gap-2">
            {PROBING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.hint}
                onClick={() => applyPreset(p.id)}
                className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleRandomKeys}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
            >
              <Shuffle className="h-3.5 w-3.5" />
              随机键流
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="text-[var(--ink-secondary)] shrink-0">自定义插入序列（1–12 个非负整数）：</span>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyCustomKeys()}
              className="flex-1 min-w-[200px] rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={applyCustomKeys}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              应用序列
            </button>
          </div>

          {/* 5-Strategy Live Race Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {comparison.map((c) => {
              const active = c.strategy === strategy;
              const trapped = c.failedCount > 0;
              return (
                <button
                  key={c.strategy}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setStrategy(c.strategy);
                    setStepIndex(0);
                  }}
                  className={`text-left rounded-xl border p-3 transition ${
                    active
                      ? 'border-[var(--algo-accent)] bg-blue-50/60 ring-1 ring-blue-400'
                      : trapped
                        ? 'border-red-200 bg-red-50/40 hover:border-red-300'
                        : 'border-[var(--border-soft)] bg-[#f8fbff] hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      {c.label}
                    </span>
                    {trapped && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800">
                        受阻 {c.failedCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 font-mono text-xs text-[var(--ink-secondary)] space-y-0.5">
                    <div>
                      总探测 <strong className="text-[var(--ink-primary)]">{c.totalProbes}</strong> 次（均 {c.avgProbes.toFixed(2)}）
                    </div>
                    <div>
                      最长链 {c.maxProbeLen} · 最大聚集 {c.maxClusterRun}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Key Stream Progress Pills + Heat explanation */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] px-4 py-2.5 text-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[var(--ink-muted)] mr-1">键流：</span>
              {keys.map((k, idx) => {
                const isCurrent = step.keyIndex === idx;
                const isPast = step.keyIndex > idx;
                return (
                  <span
                    key={`${k}-${idx}`}
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      isCurrent
                        ? 'border-red-500 bg-red-100 text-red-950 ring-1 ring-red-400'
                        : isPast
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : 'border-[var(--border-soft)] bg-white text-[var(--ink-muted)]'
                    }`}
                  >
                    {k}
                  </span>
                );
              })}
            </div>
            <div className="font-mono text-xs text-[var(--ink-secondary)] flex flex-wrap items-center gap-3">
              <span>
                表长 M = <strong className="text-[var(--ink-primary)]">{step.M}</strong>
              </span>
              {strategy === 'double' && (
                <span>
                  <MathFormula tex={`h_2(x) = ${step.secondPrime} - (x \\bmod ${step.secondPrime})`} />
                </span>
              )}
              <span>
                已安放 {step.insertedCount} / {keys.length}
              </span>
            </div>
          </div>

          {/* Main Visual Stage */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
            {strategy !== 'chaining' ? (
              <div className="overflow-x-auto pb-2">
                <div className="mx-auto flex flex-col items-center" style={{ width: Math.max(svgWidth, 360) }}>
                  {/* Enlarged SVG Probe Jump Arcs (height 92) */}
                  <div className="h-[92px] w-full">
                    {step.probePath.length > 0 && (
                      <svg
                        width={svgWidth}
                        height="92"
                        viewBox={`0 0 ${svgWidth} 92`}
                        className="overflow-visible"
                      >
                        <defs>
                          <marker id="probe-arc-blue" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                            <path d="M 0 1 L 6.5 3.5 L 0 6 z" fill="#1d4ed8" />
                          </marker>
                          <marker id="probe-arc-red" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
                            <path d="M 0 1 L 6.5 3.5 L 0 6 z" fill="#dc2626" />
                          </marker>
                        </defs>

                        {/* Home marker */}
                        {step.homeBucket !== null && (
                          <g>
                            <text
                              x={step.homeBucket * colStep + colStep / 2}
                              y={17}
                              textAnchor="middle"
                              fontSize="15"
                              fontWeight="700"
                              fill="#b91c1c"
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              起点 {step.homeBucket}
                            </text>
                            <line
                              x1={step.homeBucket * colStep + colStep / 2}
                              y1={23}
                              x2={step.homeBucket * colStep + colStep / 2}
                              y2={82}
                              stroke="#dc2626"
                              strokeWidth="2.2"
                              strokeDasharray="4 3"
                              markerEnd="url(#probe-arc-red)"
                            />
                          </g>
                        )}

                        {/* Jump arcs between consecutive probes */}
                        {step.probePath.slice(1).map((attempt, i) => {
                          const prev = step.probePath[i];
                          const x1 = prev.bucket * colStep + colStep / 2;
                          const x2 = attempt.bucket * colStep + colStep / 2;
                          const midX = (x1 + x2) / 2;
                          const span = Math.abs(x2 - x1);
                          const isLatest = i === step.probePath.length - 2;
                          const ctrlY = Math.max(12, 72 - span * 0.18 - (i % 3) * 10);
                          const strokeColor = attempt.revisited
                            ? '#dc2626'
                            : isLatest
                              ? '#1d4ed8'
                              : '#94a3b8';
                          const marker = attempt.revisited
                            ? 'url(#probe-arc-red)'
                            : isLatest
                              ? 'url(#probe-arc-blue)'
                              : undefined;
                          return (
                            <g key={`${prev.bucket}-${attempt.bucket}-${i}`}>
                              <path
                                d={`M ${x1} 84 Q ${midX} ${ctrlY} ${x2} 84`}
                                fill="none"
                                stroke={strokeColor}
                                strokeWidth={isLatest ? 2.8 : 1.7}
                                strokeDasharray={attempt.revisited ? '5 3' : undefined}
                                markerEnd={marker}
                                opacity={isLatest ? 1 : 0.65}
                              />
                              {isLatest && (
                                <text
                                  x={midX}
                                  y={Math.max(18, ctrlY + 14)}
                                  textAnchor="middle"
                                  fontSize="15"
                                  fontWeight="700"
                                  fill={attempt.revisited ? '#b91c1c' : '#1d4ed8'}
                                  fontFamily="Consolas, 'SimSun', monospace"
                                >
                                  {attempt.offsetLabel}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    )}
                  </div>

                  {/* Open-Addressing Bucket Tiles */}
                  <div className="flex items-start justify-center gap-2.5">
                    {step.table.map((val, idx) => {
                      const isActive = step.activeBucket === idx;
                      const isUnreachable = step.unreachableBuckets.includes(idx);
                      const isCycle = step.cycleBucket === idx;
                      const visitedInPath = step.probePath.some((p) => p.bucket === idx);
                      const heat = step.visitHeat[idx];
                      const heatRatio = Math.min(1, heat / Math.max(2, maxHeat));

                      let tileClasses = 'bg-white text-slate-400 border-slate-200';
                      if (val !== null) {
                        tileClasses = 'bg-blue-600 text-white border-blue-700 shadow-2xs';
                      }
                      if (isUnreachable) {
                        tileClasses =
                          'bg-red-50/70 text-red-600 border-2 border-dashed border-red-300';
                      }
                      const ring = isCycle
                        ? 'ring-3 ring-red-600 ring-offset-2 scale-[1.04]'
                        : isActive
                          ? 'ring-3 ring-red-500 ring-offset-2 scale-[1.04]'
                          : visitedInPath
                            ? 'ring-2 ring-blue-400/80 ring-offset-1'
                            : '';

                      return (
                        <div key={idx} className="flex flex-col items-center w-[58px] shrink-0">
                          <span className="mb-1 font-mono text-xs text-[var(--ink-muted)]">
                            [{idx}]
                          </span>
                          <div
                            className={`algo-tile flex flex-col h-[58px] w-[58px] items-center justify-center rounded-xl border select-none ${tileClasses} ${ring}`}
                          >
                            {val !== null ? (
                              <span className="font-mono text-lg font-bold">{val}</span>
                            ) : isUnreachable ? (
                              <span className="text-xs font-semibold">不可达</span>
                            ) : (
                              <span className="font-mono text-sm">·</span>
                            )}
                          </div>

                          {/* Visit Heat Bar */}
                          <div
                            className="mt-1.5 w-[58px] space-y-0.5"
                            title={`桶 [${idx}] 累计被试探 ${heat} 次`}
                          >
                            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  heat >= 4
                                    ? 'bg-red-600'
                                    : heat >= 2
                                      ? 'bg-red-400'
                                      : 'bg-blue-500'
                                }`}
                                style={{ width: `${heat === 0 ? 0 : Math.max(20, heatRatio * 100)}%` }}
                              />
                            </div>
                            <div className="text-center font-mono text-xs text-[var(--ink-muted)]">
                              热:{heat}
                            </div>
                          </div>

                          {/* Active Pointer Arrow */}
                          <div className="mt-1 min-h-[54px] flex flex-col items-center">
                            {isCycle ? (
                              <PointerArrow label="重复回落" tone="rose" />
                            ) : isActive ? (
                              <PointerArrow
                                label={step.status === 'placed' ? '落位' : '冲突'}
                                tone={step.status === 'placed' ? 'blue' : 'rose'}
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Separate Chaining Visual Stage */
              <div className="overflow-x-auto pb-2">
                <div className="flex items-start justify-center gap-2.5 min-w-max mx-auto">
                  {step.chains.map((chain, bIdx) => {
                    const isActive = step.activeBucket === bIdx;
                    return (
                      <div key={bIdx} className="flex flex-col items-center w-[62px] shrink-0">
                        <span className="mb-1 font-mono text-xs text-[var(--ink-muted)]">
                          [{bIdx}]
                        </span>
                        <div
                          className={`flex h-[50px] w-[60px] items-center justify-center rounded-xl border font-mono text-xs font-semibold ${
                            isActive
                              ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-red-500 ring-offset-1'
                              : chain.length > 0
                                ? 'border-blue-300 bg-blue-50/70 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-400'
                          }`}
                        >
                          {chain.length > 0 ? `链(${chain.length})` : '空'}
                        </div>

                        {/* Vertical linked nodes */}
                        {chain.length > 0 && (
                          <div className="flex flex-col items-center mt-1">
                            {chain.map((val, nIdx) => {
                              const isNewest =
                                isActive && nIdx === chain.length - 1 && val === step.currentKey;
                              return (
                                <div key={`${val}-${nIdx}`} className="flex flex-col items-center">
                                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                                    <line x1="7" y1="0" x2="7" y2="11" stroke="#64748b" strokeWidth="1.6" />
                                    <polyline points="4,8 7,12 10,8" fill="none" stroke="#64748b" strokeWidth="1.6" />
                                  </svg>
                                  <div
                                    className={`flex h-9 w-[52px] items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                                      isNewest
                                        ? 'bg-blue-600 text-white border-blue-700 ring-2 ring-red-400'
                                        : 'bg-white text-[var(--ink-primary)] border-blue-300'
                                    }`}
                                  >
                                    {val}
                                  </div>
                                </div>
                              );
                            })}
                            <span className="mt-1 font-mono text-xs text-slate-400">^</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Legend explaining heat counter */}
            {strategy !== 'chaining' && (
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-soft)] text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-blue-600" />
                  已占桶位
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-dashed border-red-400 bg-red-50" />
                  循环不可达死桶
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono font-semibold text-red-800">热:x</span>
                  该桶累计被试探次数（颜色越红越密集，直观暴露聚集热点）
                </span>
              </div>
            )}

            {/* Cycle-trap alert banner */}
            {step.status === 'cycle-trapped' && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm leading-7 text-red-950">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
                <span>
                  <strong>检测到不可达空桶陷阱：</strong>
                  当前试探规则在有限子集内进入循环，无法访问图中标为虚线的空桶。可以切换到「线性试探」、或将表长改为 <MathFormula tex="M = 4k+3" /> 型素数（如 11 或 19）再次运行观察差别。
                </span>
              </div>
            )}

            {/* Step Caption */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-blue-800">
                  当前策略：{PROBING_STRATEGY_META[strategy].label}
                  {step.probePath.length > 0 && (
                    <span className="ml-2 font-mono text-xs text-[var(--ink-secondary)]">
                      路径：{step.probePath.map((p) => `[${p.bucket}]`).join(' → ')}
                    </span>
                  )}
                </span>
                <span className="font-mono text-xs text-[var(--ink-muted)]">
                  累计探测 {step.totalProbes} 次 · 最大聚集 {step.maxClusterRun}
                </span>
              </div>
              <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
            </div>
          </div>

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
            title={`参考代码：${PROBING_STRATEGY_META[strategy].shortLabel}（C++）`}
            lines={PROBING_CODE[strategy]}
            activeLines={step.codeLines}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* 2 Key Conceptual Difficulties */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-red-900">
                核心难点 1：一次聚集 vs 二次聚集 vs 双散列
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                <strong>一次聚集（线性试探）：</strong>相邻的占满区间会粘连成越来越长的连续大块，连不同起始桶的键也会被吸进同一长块。<strong>二次聚集（平方试探）：</strong>递增步长打破了相邻粘连，但起始桶相同的同义词仍走完全相同的试探序列。<strong>双散列：</strong>步长由第二散列函数 <MathFormula tex="h_2(x)" /> 决定，让同起点键各自沿不同步幅散开，逼近理想均匀散列。
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-950">
                核心难点 2：为何双向平方要求 M = 4k + 3 型素数？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                双向平方同时走 <MathFormula tex="+k^2" /> 与 <MathFormula tex="-k^2" /> 两条链，两链相撞等价于存在 <MathFormula tex="1 \le a, b \le (M-1)/2" /> 使 <MathFormula tex="a^2 + b^2 \equiv 0 \pmod M" />。由<strong>费马两平方和定理</strong>，当 <MathFormula tex="M = 4k+3" /> 为素数时，<MathFormula tex="M \mid (a^2+b^2)" /> 必推出 <MathFormula tex="M^2 \mid (a^2+b^2)" />，而 <MathFormula tex="a^2+b^2 < M^2" />，故绝无非零碰撞解，正反两链零重叠覆盖全部 <MathFormula tex="M" /> 个桶！
              </p>
            </div>
          </div>

          <p className="leading-8">
            当两个不同的关键码经散列函数映射到同一个桶时，我们需要一套确定的规则来安排它们的去处。排解冲突的方案通常分为两大流派：<strong>开放散列（以独立链法为代表）</strong>允许每个桶向外挂载一条动态链表来存放所有同义词；<strong>封闭散列（开放定址）</strong>则坚持在原桶数组内部消化冲突，为每个起始桶规定一条依次检查的备用桶序列（试探链）。
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                  <th className="py-2 pr-4 font-semibold whitespace-nowrap">策略</th>
                  <th className="py-2 pr-4 font-semibold whitespace-nowrap">偏移公式</th>
                  <th className="py-2 pr-4 font-semibold whitespace-nowrap">聚集特征</th>
                  <th className="py-2 font-semibold whitespace-nowrap">关键注意事项</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-red-700 whitespace-nowrap">线性试探</td>
                  <td className="py-2.5 pr-4"><MathFormula tex="+1, +2, +3, \dots" /></td>
                  <td className="py-2.5 pr-4">一次聚集与二次聚集均较明显</td>
                  <td className="py-2.5">步长恒为 1，缓存命中率极高；只要存在空桶便必能终止</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-blue-800 whitespace-nowrap">平方试探</td>
                  <td className="py-2.5 pr-4"><MathFormula tex="+1^2, +2^2, +3^2, \dots" /></td>
                  <td className="py-2.5 pr-4">有效打破一次聚集，同起点键仍共享试探链（二次聚集）</td>
                  <td className="py-2.5">若 <MathFormula tex="M" /> 为素数，前 <MathFormula tex="\lceil M/2 \rceil" /> 项两两不同；合数表长可能提前陷入循环</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-blue-900 whitespace-nowrap">双向平方</td>
                  <td className="py-2.5 pr-4"><MathFormula tex="+1^2, -1^2, +2^2, -2^2, \dots" /></td>
                  <td className="py-2.5 pr-4">沿正负双向同步扩散</td>
                  <td className="py-2.5">仅当表长 <MathFormula tex="M = 4k+3" /> 为素数时能遍历全部 <MathFormula tex="M" /> 个桶</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-blue-700 whitespace-nowrap">双散列</td>
                  <td className="py-2.5 pr-4"><MathFormula tex="+k \cdot h_2(x)" /></td>
                  <td className="py-2.5 pr-4">同起点键因第二散列值不同而分道扬镳，接近均匀散列</td>
                  <td className="py-2.5">需保证 <MathFormula tex="\gcd(h_2(x), M) = 1" />（通常取 <MathFormula tex="M" /> 为素数且 <MathFormula tex="h_2(x) \in [1, M-1]" />）</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-semibold text-slate-800 whitespace-nowrap">独立链法</td>
                  <td className="py-2.5 pr-4">各桶维护独立链表</td>
                  <td className="py-2.5 pr-4">跨桶零聚集，删除直接移除节点</td>
                  <td className="py-2.5">动态分配节点开销较大，同义词在内存中未必邻近</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[var(--algo-accent)]" />
                <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                  数论时钟实验室：双向平方试探为何要求 <MathFormula tex="M = 4k + 3" />？
                </h3>
              </div>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                将桶下标 <MathFormula tex="0, 1, \dots, M-1" /> 顺时针排在模数时钟上，观察正向链 <MathFormula tex="+k^2 \bmod M" />（实心蓝）与反向链 <MathFormula tex="-k^2 \bmod M" />（浅蓝环）在 <MathFormula tex="k = 1, \dots, \lfloor(M-1)/2\rfloor" /> 时的落点分布。
              </p>
            </div>
          </div>

          {/* Modulus Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {CLOCK_MODULI.map((mVal) => {
                const isActive = clockM === mVal;
                const tag =
                  mVal === 12
                    ? '合数'
                    : mVal % 4 === 3
                      ? '4k+3'
                      : '4k+1';
                const tagColor =
                  mVal === 12
                    ? 'text-slate-600'
                    : mVal % 4 === 3
                      ? 'text-blue-700'
                      : 'text-red-700';
                return (
                  <button
                    key={mVal}
                    type="button"
                    onClick={() => handleSelectClockM(mVal)}
                    className={`rounded-xl border px-3 py-1.5 text-sm transition ${
                      isActive
                        ? 'border-[var(--algo-accent)] bg-blue-50 font-semibold text-blue-950 shadow-2xs'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                    }`}
                  >
                    <span className="font-mono">M = {mVal}</span>
                    <span className={`ml-1.5 text-xs font-medium ${tagColor}`}>{tag}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 text-sm">
              <span className="text-[var(--ink-secondary)]">
                步数前缀 <MathFormula tex={`k \\le ${safeClockPrefix}`} /> / {clockHalf}
              </span>
              <input
                type="range"
                min={0}
                max={clockHalf}
                step={1}
                value={safeClockPrefix}
                onChange={(e) => setClockPrefix(Number(e.target.value))}
                className="w-32 h-2 accent-[var(--algo-accent)] cursor-pointer"
              />
            </div>
          </div>

          {/* Clock Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full bg-slate-900" />
              起点 0
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full bg-blue-700" />
              仅正向 <MathFormula tex="+k^2 \bmod M" />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-blue-600 bg-blue-100" />
              仅反向 <MathFormula tex="-k^2 \bmod M" />
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full bg-red-600" />
              正反冲突重叠（<MathFormula tex="+u^2 \equiv -v^2" />）
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-dashed border-slate-400 bg-slate-100" />
              未触及死桶
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Enlarged Interactive Modular Clock SVG (560 x 560) */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <svg viewBox="0 0 560 560" className="w-full max-w-[520px] h-auto">
                {/* Base circle */}
                <circle
                  cx={clockCx}
                  cy={clockCy}
                  r={clockR}
                  fill="none"
                  stroke="#d4e0f0"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                />

                {/* Crimson collision chords when M = 4k+1 */}
                {clockInfo.modType === 'prime-4k1' &&
                  clockInfo.collisionResidues
                    .filter((res) => res < clockM / 2)
                    .map((res) => {
                      const partner = clockM - res;
                      if (!clockInfo.collisionResidues.includes(partner)) return null;
                      const p1 = posOnCircle(res, clockR - nodeR - 3);
                      const p2 = posOnCircle(partner, clockR - nodeR - 3);
                      return (
                        <line
                          key={`chord-${res}`}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#dc2626"
                          strokeWidth="2"
                          strokeDasharray="5 4"
                          opacity="0.65"
                        />
                      );
                    })}

                {/* Center status readout (spaced 28 / 24px apart) */}
                <text
                  x={clockCx}
                  y={clockCy - 28}
                  textAnchor="middle"
                  fontSize="19"
                  fontWeight="700"
                  fill="#0f172a"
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
                      ? '#1d4ed8'
                      : clockInfo.modType === 'prime-4k1'
                        ? '#b91c1c'
                        : '#334866'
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
                  fill="#475569"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  {clockInfo.deadResidues.length === 0
                    ? '零重叠 · 全部覆盖'
                    : `死桶 ${clockInfo.deadResidues.length} 个`}
                </text>

                {/* Residue nodes & outer radial labels */}
                {clockInfo.nodes.map((node) => {
                  const pt = posOnCircle(node.residue, clockR);
                  const lbl = posOnCircle(node.residue, labelR);
                  const cosA = Math.cos(lbl.a);
                  const textAnchor =
                    Math.abs(cosA) < 0.22 ? 'middle' : cosA > 0 ? 'start' : 'end';

                  let fill = '#f8fafc';
                  let stroke = '#94a3b8';
                  let textColor = '#64748b';
                  let dash: string | undefined = '3 2';
                  let sw = 2.2;

                  if (node.role === 'origin') {
                    fill = '#0f172a';
                    stroke = '#0f172a';
                    textColor = '#ffffff';
                    dash = undefined;
                  } else if (node.role === 'forward') {
                    fill = '#1d4ed8';
                    stroke = '#1e3a8a';
                    textColor = '#ffffff';
                    dash = undefined;
                  } else if (node.role === 'backward') {
                    fill = '#dbeafe';
                    stroke = '#2563eb';
                    textColor = '#1e3a8a';
                    dash = undefined;
                    sw = 2.8;
                  } else if (node.role === 'collision') {
                    fill = '#dc2626';
                    stroke = '#991b1b';
                    textColor = '#ffffff';
                    dash = undefined;
                  }

                  let outerLabel = '';
                  let outerColor = '#64748b';
                  if (node.role === 'origin' && node.forwardKs.length === 0) {
                    outerLabel = '0';
                    outerColor = '#0f172a';
                  } else if (node.role === 'forward') {
                    outerLabel = `+${node.forwardKs[0]}²`;
                    outerColor = '#1d4ed8';
                  } else if (node.role === 'backward') {
                    outerLabel = `−${node.backwardKs[0]}²`;
                    outerColor = '#2563eb';
                  } else if (node.role === 'collision') {
                    outerLabel = `+${node.forwardKs[0]}²/₋${node.backwardKs[0]}²`;
                    outerColor = '#b91c1c';
                  } else {
                    outerLabel = '空';
                    outerColor = '#94a3b8';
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
                  );
                })}
              </svg>
            </div>

            {/* Right: Mathematical Proof Panel tailored to current M */}
            <div className="lg:col-span-6 space-y-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              {clockInfo.modType === 'prime-4k3' && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-blue-900">
                    <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0" />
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
                      当 <MathFormula tex="M" /> 为奇素数时，正向链 <MathFormula tex="\{+k^2 \bmod M \mid 1 \le k \le \frac{M-1}{2}\}" /> 内部两两互异；同理反向链 <MathFormula tex="\{-k^2 \bmod M\}" /> 内部也两两互异。
                    </li>
                    <li>
                      假设正反两链存在碰撞：存在整数 <MathFormula tex="1 \le a, b \le \frac{M-1}{2}" /> 使{' '}
                      <MathFormula tex="a^2 \equiv -b^2 \pmod M" />，即 <MathFormula tex="M \mid (a^2 + b^2)" />。
                    </li>
                    <li>
                      由费马两平方和定理推论：一个正整数能写成两平方之和，当且仅当其素因子分解中所有形如 <MathFormula tex="4k+3" /> 的素因子均以<strong>偶数次幂</strong>出现。故 <MathFormula tex="M \mid (a^2+b^2)" /> 迫使 <MathFormula tex="M^2 \mid (a^2+b^2)" />。
                    </li>
                    <li>
                      然而数值上界满足{' '}
                      <MathFormula
                        tex={`0 < a^2 + b^2 \\le 2\\left(\\frac{M-1}{2}\\right)^2 = \\frac{(M-1)^2}{2} < M^2`}
                      />
                      （对 <MathFormula tex={`M = ${clockM}`} />，最大仅为{' '}
                      <MathFormula tex={`${2 * clockHalf * clockHalf} < ${clockM * clockM}`} />），不可能被 <MathFormula tex="M^2" /> 整除，产生矛盾。
                    </li>
                  </ol>
                  <p className="text-blue-950 font-medium">
                    因此起点 0、正向 <MathFormula tex={`${clockHalf}`} /> 项与反向 <MathFormula tex={`${clockHalf}`} /> 项互不相交，合并后正好走遍全部 <MathFormula tex={`1 + ${clockHalf} + ${clockHalf} = ${clockM}`} /> 个桶。
                  </p>
                </div>
              )}

              {clockInfo.modType === 'prime-4k1' && clockInfo.fourK1Proof && (
                <div className="rounded-xl border border-red-200 bg-red-50/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-red-900">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                    <span>
                      <MathFormula tex={`M = ${clockM} = 4 \\times ${(clockM - 1) / 4} + 1`} />
                      （素数）：正反两链捉对完全碰撞
                    </span>
                  </div>
                  <p>
                    由费马两平方和定理，每个 <MathFormula tex="4k+1" /> 型素数都可分解为两整数的平方和。对于 <MathFormula tex={`M = ${clockM}`} />：
                  </p>
                  <div className="rounded-lg border border-red-200 bg-white px-4 py-3 font-mono text-sm text-red-950 space-y-1">
                    <div>
                      <MathFormula
                        tex={`${clockM} = ${clockInfo.fourK1Proof.a}^2 + ${clockInfo.fourK1Proof.b}^2`}
                      />
                    </div>
                    <div>
                      逆元 <MathFormula tex={`${clockInfo.fourK1Proof.b}^{-1} \\equiv ${clockInfo.fourK1Proof.bInv} \\pmod{${clockM}}`} />，取{' '}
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
                    于是对每一个 <MathFormula tex="u \in \{1, \dots, (M-1)/2\}" />，令 <MathFormula tex="v \equiv \pm u r \pmod M" /> 都有 <MathFormula tex="u^2 + v^2 \equiv u^2(1 + r^2) \equiv 0 \pmod M" />，导致<strong>每一个非零正向落点都与某个反向落点重合</strong>，另有 {clockInfo.deadResidues.length} 个桶（{clockInfo.deadResidues.join('、')}）永远不可达：
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {clockInfo.fourK1Proof.pairs.map((p) => (
                      <span
                        key={p.u}
                        className="rounded-md border border-red-200 bg-white px-2.5 py-1 font-mono text-xs text-red-900"
                      >
                        +{p.u}² ≡ −{p.v}² ≡ {p.residue} (mod {clockM})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {clockInfo.modType === 'composite' && (
                <div className="rounded-xl border border-red-200 bg-red-50/45 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-red-950">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
                    <span>
                      <MathFormula tex={`M = ${clockM}`} />（合数）：二次剩余严重匮乏，大量死桶不可达
                    </span>
                  </div>
                  <p>
                    合数模下的平方剩余数量远少于 <MathFormula tex="M/2" />。对 <MathFormula tex="M = 12" />，无论 <MathFormula tex="k" /> 取何整数，<MathFormula tex="+k^2 \bmod 12" /> 永远只能落在 <MathFormula tex="\{0, 1, 4, 9\}" /> 四个位置；即便加上反向 <MathFormula tex="-k^2 \bmod 12 \in \{0, 3, 8, 11\}" />，总共也仅覆盖 {clockInfo.coveredCount} 个桶。
                  </p>
                  <p>
                    剩余的 <strong>{clockInfo.deadResidues.length} 个桶（{clockInfo.deadResidues.map((x) => `[${x}]`).join('、')}）</strong> 在双向平方试探下永远不会被访问到，因此实际工程中散列表长通常避免选取合数。
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      }
    />
  );
}
