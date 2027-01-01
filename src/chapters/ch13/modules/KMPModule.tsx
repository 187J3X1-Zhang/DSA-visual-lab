import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Scale } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  BUILD_NEXT_CODE,
  KMP_MATCH_CODE,
  generateBuildNextTrace,
  generateKmpMatchTrace,
  runAllKmpComparisons,
  type KmpVariant,
} from '../algorithms/kmpTrace';

type StageMode = 'match' | 'build-next';
type ProofView = 'aggregate' | 'accounting';

const MATCH_PRESETS: { id: string; label: string; text: string; pattern: string; hint: string }[] = [
  {
    id: 'regress',
    label: '经典算例 · REGRESS',
    text: 'REGRESSREGRETS',
    pattern: 'REGRETS',
    hint: '在首段失配后保留前缀 RE，直接向右跨过 3 格',
  },
  {
    id: 'binary-counter',
    label: '改进反例 · 00001',
    text: '000100001',
    pattern: '00001',
    hint: '展示基础 KMP 在 T[3] 连续 4 次重复失配，以及改进版如何一步跳过',
  },
  {
    id: 'chinchilla',
    label: '经典算例 · CHINCHILLA',
    text: 'CHINCHIXCHINCHILLA',
    pattern: 'CHINCHILLA',
    hint: '观察较长自匹配前缀 CHI 如何免去重复比对',
  },
  {
    id: 'ababac',
    label: '重叠前缀 · ABABAC',
    text: 'ABABABABABAC',
    pattern: 'ABABAC',
    hint: '周期性模式串下的连续右移与蛮力算法回退对比',
  },
];

const NEXT_PRESETS: { id: string; label: string; pattern: string }[] = [
  { id: 'mamammia', label: '经典算例 · MAMAMMIA', pattern: 'MAMAMMIA' },
  { id: '00001', label: '反例 · 00001', pattern: '00001' },
  { id: 'chinchilla', label: '经典算例 · CHINCHILLA', pattern: 'CHINCHILLA' },
  { id: 'ababac', label: '周期 · ABABAC', pattern: 'ABABAC' },
];

const CELL_W = 48;
const CELL_GAP = 6;
const COL_STEP = CELL_W + CELL_GAP;

export function KMPModule() {
  const [stageMode, setStageMode] = useState<StageMode>('match');

  // Mode 1 state: string matching
  const [variant, setVariant] = useState<KmpVariant>('kmp');
  const [textStr, setTextStr] = useState(MATCH_PRESETS[0].text);
  const [patternStr, setPatternStr] = useState(MATCH_PRESETS[0].pattern);
  const [textDraft, setTextDraft] = useState(MATCH_PRESETS[0].text);
  const [patternDraft, setPatternDraft] = useState(MATCH_PRESETS[0].pattern);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Mode 2 state: buildNext workshop
  const [nextImproved, setNextImproved] = useState(true);
  const [nextPattern, setNextPattern] = useState(NEXT_PRESETS[0].pattern);
  const [nextDraft, setNextDraft] = useState(NEXT_PRESETS[0].pattern);
  const [nextStepIndex, setNextStepIndex] = useState(0);
  const [nextPlaying, setNextPlaying] = useState(false);
  const [nextSpeedMs, setNextSpeedMs] = useState(900);

  // Proof Lab state
  const [proofView, setProofView] = useState<ProofView>('aggregate');
  const [proofUseImproved, setProofUseImproved] = useState(false);
  const [accountingShifted, setAccountingShifted] = useState(true);

  // Traces
  const matchTrace = useMemo(
    () => generateKmpMatchTrace(textStr, patternStr, variant),
    [textStr, patternStr, variant],
  );
  const safeMatchIdx = Math.min(stepIndex, Math.max(0, matchTrace.length - 1));
  const matchStep = matchTrace[safeMatchIdx];

  const comparisonSummary = useMemo(
    () => runAllKmpComparisons(textStr, patternStr),
    [textStr, patternStr],
  );

  const nextTrace = useMemo(
    () => generateBuildNextTrace(nextPattern, nextImproved),
    [nextPattern, nextImproved],
  );
  const safeNextIdx = Math.min(nextStepIndex, Math.max(0, nextTrace.length - 1));
  const nextStep = nextTrace[safeNextIdx];

  // Proof lab trace (always KMP or improved KMP on current T, P)
  const proofVariant: KmpVariant =
    variant === 'kmp' || variant === 'kmp-improved'
      ? variant
      : proofUseImproved
        ? 'kmp-improved'
        : 'kmp';

  const proofTrace = useMemo(
    () => generateKmpMatchTrace(textStr, patternStr, proofVariant),
    [textStr, patternStr, proofVariant],
  );

  const proofActiveStepIdx =
    stageMode === 'match' && variant === proofVariant
      ? Math.min(safeMatchIdx, Math.max(0, proofTrace.length - 1))
      : Math.max(0, proofTrace.length - 1);
  const proofStep = proofTrace[proofActiveStepIdx];

  const applyMatchPreset = (t: string, p: string) => {
    const cleanT = Array.from(t.trim()).slice(0, 22).join('');
    const cleanP = Array.from(p.trim()).slice(0, 12).join('');
    if (!cleanT || !cleanP || Array.from(cleanP).length > Array.from(cleanT).length) return;
    setIsPlaying(false);
    setTextStr(cleanT);
    setPatternStr(cleanP);
    setTextDraft(cleanT);
    setPatternDraft(cleanP);
    setStepIndex(0);
  };

  const applyNextPattern = (p: string) => {
    const clean = Array.from(p.trim()).slice(0, 12).join('');
    if (Array.from(clean).length < 2) return;
    setNextPlaying(false);
    setNextPattern(clean);
    setNextDraft(clean);
    setNextStepIndex(0);
  };

  const maxSummaryComps = Math.max(1, ...comparisonSummary.map((s) => s.comparisons));

  // Layout geometry for Mode 1 tape
  const textLen = matchStep?.text.length ?? 1;
  const patLen = matchStep?.pattern.length ?? 1;
  const hasWildcardCol = variant !== 'bf';
  const leftPadCols = hasWildcardCol ? 1 : 0;
  const totalTapeCols = Math.max(textLen, (matchStep?.align ?? 0) + patLen) + leftPadCols;
  const tapePixelWidth = Math.max(320, totalTapeCols * COL_STEP);

  // Layout geometry for Mode 2 buildNext overlay
  const nextPatLen = nextStep?.pattern.length ?? 1;
  const nextShiftOffset = nextStep
    ? nextStep.phase === 'done'
      ? 0
      : Math.max(0, nextStep.j - nextStep.t)
    : 0;
  const nextTotalCols = nextPatLen + nextShiftOffset + 1;
  const nextStageWidth = Math.max(360, nextTotalCols * COL_STEP);

  // Proof Lab Aggregate chart geometry (enlarged to 720x285, 15px fonts)
  const aggChart = useMemo(() => {
    const n = Array.from(textStr).length;
    const bound = Math.max(2, 2 * n - 1);
    const W = 720;
    const H = 285;
    const padL = 64;
    const padR = 28;
    const padT = 32;
    const padB = 48;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const count = Math.max(1, proofTrace.length);
    const yMin = -1;
    const yMax = Math.max(bound + 1, ...proofTrace.map((s) => s.kAfter + 1));

    const toX = (idx: number) =>
      count <= 1 ? padL : padL + (idx / (count - 1)) * plotW;
    const toY = (val: number) =>
      padT + ((yMax - val) / Math.max(1, yMax - yMin)) * plotH;

    const lineI = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.i)}`).join(' ');
    const lineJ = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.j)}`).join(' ');
    const lineK = proofTrace.map((s, idx) => `${toX(idx)},${toY(s.kAfter)}`).join(' ');

    return { W, H, padL, padR, padT, padB, bound, yMin, yMax, toX, toY, lineI, lineJ, lineK };
  }, [proofTrace, textStr]);

  // Proof Lab Accounting geometry
  const accountingData = useMemo(() => {
    const finalStep = proofTrace[proofTrace.length - 1];
    const rows = (finalStep?.accountingRows ?? []).filter(
      (r) => r.matchedCols.length > 0 || r.failCol !== undefined || r.reusedLen > 0,
    );
    const n = Array.from(textStr).length;
    const matchCountByCol = new Array<number>(n).fill(0);
    const failCountRawByCol = new Array<number>(n).fill(0);
    const failCountShiftedByCol = new Array<number>(n).fill(0);

    for (const r of rows) {
      for (const col of r.matchedCols) {
        if (col >= 0 && col < n) matchCountByCol[col]++;
      }
      if (r.failCol !== undefined) {
        if (r.failCol >= 0 && r.failCol < n) failCountRawByCol[r.failCol]++;
        if (r.alignStart >= 0 && r.alignStart < n) failCountShiftedByCol[r.alignStart]++;
      }
    }

    return {
      rows,
      n,
      matchCountByCol,
      failCountRawByCol,
      failCountShiftedByCol,
      maxRawFailInOneCol: Math.max(0, ...failCountRawByCol),
      maxShiftedFailInOneCol: Math.max(0, ...failCountShiftedByCol),
    };
  }, [proofTrace, textStr]);

  return (
    <AlgorithmPageShell
      sectionCode="13-A · B1–B5"
      title="KMP 算法：next 表、改进 next 与 2i − j 证明"
      subtitle="Knuth-Morris-Pratt · 借自匹配消除主串回退，确保严格线性时间"
      coreIdea="蛮力匹配一旦遇到字符失配，就把主串指针退回起点重新比对，白白丢弃了刚刚确认过的匹配信息。KMP 算法预先挖掘模式串自身的对称结构并记入 next 表：每次失配时主串指针 i 原地不动，模式串借助已匹配前缀直接向右滑动；再结合改进版 next 表规避相同字符的重复失配，即可保证总比对次数严格不超过 2n。"
      complexityMetrics={[
        { label: '匹配时间复杂度', formula: 'O(n)', note: '主串指针永不回退，总循环次数至多 2n − 1', tone: 'good' },
        { label: '预处理 next 表', formula: 'O(m)', note: '自匹配递推本身就是模式串与自身的 KMP 匹配', tone: 'good' },
        { label: '总体时间复杂度', formula: 'O(n + m)', note: '最坏情况下也保持严格线性，不受字符集大小影响', tone: 'good' },
        { label: '额外辅助空间', formula: 'O(m)', note: '仅需存储长度为 m 的查询表 next[0, m)', tone: 'neutral' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Primary 2-Mode Stage Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-4">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setNextPlaying(false);
                  setStageMode('match');
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  stageMode === 'match'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                模式 1 · 串匹配对比（BF / KMP / 改进 KMP）
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStageMode('build-next');
                }}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  stageMode === 'build-next'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                模式 2 · next[] 与改进 next[] 构造工坊
              </button>
            </div>
          </div>

          {stageMode === 'match' ? (
            <div className="space-y-5">
              {/* Algorithm variant selector & presets */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                  {(
                    [
                      { id: 'bf', label: 'BF 蛮力回退' },
                      { id: 'kmp', label: 'KMP（基础 next）' },
                      { id: 'kmp-improved', label: '改进 KMP（避免二过）' },
                    ] as { id: KmpVariant; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setVariant(item.id);
                        setStepIndex(0);
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                        variant === item.id
                          ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {MATCH_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      title={p.hint}
                      onClick={() => applyMatchPreset(p.text, p.pattern)}
                      className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom T / P inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2.5 items-center text-sm">
                <label className="flex items-center gap-2">
                  <span className="shrink-0 text-[var(--ink-secondary)] font-medium">文本串 T：</span>
                  <input
                    type="text"
                    value={textDraft}
                    onChange={(e) => setTextDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applyMatchPreset(textDraft, patternDraft)}
                    maxLength={22}
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="flex items-center gap-2">
                  <span className="shrink-0 text-[var(--ink-secondary)] font-medium">模式串 P：</span>
                  <input
                    type="text"
                    value={patternDraft}
                    onChange={(e) => setPatternDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && applyMatchPreset(textDraft, patternDraft)}
                    maxLength={12}
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => applyMatchPreset(textDraft, patternDraft)}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-4 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
                >
                  应用输入
                </button>
              </div>

              {/* Live Side-by-Side Comparison Counter across all 3 variants */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-3.5">
                {comparisonSummary.map((item) => {
                  const isCurrent = item.variant === variant;
                  const title =
                    item.variant === 'bf'
                      ? 'BF 蛮力算法'
                      : item.variant === 'kmp'
                        ? 'KMP（基础表）'
                        : '改进 KMP';
                  const barColor =
                    item.variant === 'bf'
                      ? 'bg-red-500'
                      : item.variant === 'kmp'
                        ? 'bg-blue-500'
                        : 'bg-blue-700';
                  return (
                    <button
                      key={item.variant}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setVariant(item.variant);
                        setStepIndex(0);
                      }}
                      className={`text-left rounded-lg border p-3 transition ${
                        isCurrent
                          ? 'border-blue-500 bg-white shadow-xs'
                          : 'border-[var(--border-soft)] bg-white/70 hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-[var(--ink-primary)]">{title}</span>
                        <span className="font-mono text-xs font-semibold text-blue-800">
                          {item.comparisons} 次比对
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                        <div
                          className={`h-full ${barColor} transition-all duration-300`}
                          style={{ width: `${(item.comparisons / maxSummaryComps) * 100}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--ink-muted)] font-mono">
                        <span>循环 {item.iterations} 轮</span>
                        <span>{item.foundIndex >= 0 ? `命中 [${item.foundIndex}]` : '未命中'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Synchronized Text + Pattern Tape Stage */}
              {matchStep && (
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
                  {/* Legend & Live Step Counters */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3.5 w-3.5 rounded bg-blue-600" />
                        <span className="text-[var(--ink-secondary)]">已匹配字符</span>
                      </span>
                      {variant !== 'bf' && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-3.5 w-3.5 rounded bg-blue-100 border-2 border-dashed border-blue-500" />
                          <span className="text-[var(--ink-secondary)]">复用前缀（免重比）</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3.5 w-3.5 rounded bg-red-600" />
                        <span className="text-[var(--ink-secondary)]">当前失配位</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                      <span>
                        已比对：<strong className="text-[var(--ink-primary)]">{matchStep.comparisons}</strong> 次
                      </span>
                      {variant !== 'bf' && (
                        <span>
                          2i − j ={' '}
                          <strong className="text-blue-800">{matchStep.kAfter}</strong>
                          <span className="text-xs text-[var(--ink-muted)]">
                            {' '}
                            / 上界 {2 * matchStep.text.length - 1}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tape Canvas */}
                  <div className="overflow-x-auto pb-2">
                    <div
                      className="mx-auto relative"
                      style={{ width: tapePixelWidth }}
                    >
                      {/* Top PointerArrow for i */}
                      <div className="relative h-14">
                        {matchStep.i >= 0 && matchStep.i <= matchStep.text.length && (
                          <div
                            className="absolute top-0 flex justify-center transition-all duration-200"
                            style={{
                              left: (Math.min(matchStep.i, matchStep.text.length - 1) + leftPadCols) * COL_STEP,
                              width: CELL_W,
                            }}
                          >
                            <PointerArrow
                              label={`i = ${matchStep.i}`}
                              direction="down"
                              tone="blue"
                            />
                          </div>
                        )}
                      </div>

                      {/* Text Tape T */}
                      <div className="flex items-center">
                        {hasWildcardCol && (
                          <div
                            className="shrink-0 flex flex-col items-center justify-center text-xs font-mono text-[var(--ink-muted)]"
                            style={{ width: CELL_W, marginRight: CELL_GAP }}
                          >
                            <span className="text-xs font-semibold">文本 T</span>
                          </div>
                        )}
                        {matchStep.text.map((ch, idx) => {
                          const isMatchedInAlign =
                            matchStep.phase === 'found'
                              ? idx >= matchStep.align && idx < matchStep.align + patLen
                              : idx >= matchStep.align && idx < matchStep.i;
                          const isReused =
                            variant !== 'bf' &&
                            matchStep.reusedCount > 0 &&
                            idx >= matchStep.align &&
                            idx < matchStep.align + matchStep.reusedCount;
                          const isMismatchHere =
                            matchStep.phase === 'compare-mismatch' && matchStep.activeTextIdx === idx;
                          const isJustMatched =
                            matchStep.phase === 'compare-match' && matchStep.activeTextIdx === idx;

                          let cellCls = 'bg-white text-[var(--ink-primary)] border-[var(--border-strong)]';
                          if (isMismatchHere) {
                            cellCls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                          } else if (isJustMatched) {
                            cellCls = 'bg-blue-600 text-white border-blue-700 ring-3 ring-blue-300';
                          } else if (isReused) {
                            cellCls = 'bg-blue-100 text-blue-950 border-blue-500 border-dashed';
                          } else if (isMatchedInAlign) {
                            cellCls = 'bg-blue-200/80 text-blue-950 border-blue-600';
                          }

                          return (
                            <div
                              key={idx}
                              className="shrink-0 flex flex-col items-center"
                              style={{ width: CELL_W, marginRight: CELL_GAP }}
                            >
                              <div
                                className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold select-none ${cellCls}`}
                              >
                                {ch}
                              </div>
                              <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                                {idx}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Middle Shift Arrow SVG Strip (height 56, pill 118x26 clamped inside bounds) */}
                      <div className="relative h-14">
                        <svg
                          width={tapePixelWidth}
                          height="56"
                          viewBox={`0 0 ${tapePixelWidth} 56`}
                          className="overflow-visible"
                        >
                          <defs>
                            <marker
                              id="kmp-shift-arrow"
                              markerWidth="8"
                              markerHeight="8"
                              refX="6"
                              refY="4"
                              orient="auto"
                            >
                              <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d4ed8" />
                            </marker>
                            <marker
                              id="bf-shift-arrow"
                              markerWidth="8"
                              markerHeight="8"
                              refX="6"
                              refY="4"
                              orient="auto"
                            >
                              <path d="M 0 1 L 7 4 L 0 7 z" fill="#dc2626" />
                            </marker>
                          </defs>
                          {matchStep.phase === 'compare-mismatch' && matchStep.shiftDelta > 0 && (() => {
                            const x1 = (matchStep.prevAlign + leftPadCols) * COL_STEP + CELL_W / 2;
                            const x2 = (matchStep.align + leftPadCols) * COL_STEP + CELL_W / 2;
                            const midX = (x1 + x2) / 2;
                            const stroke = variant === 'bf' ? '#dc2626' : '#1d4ed8';
                            const marker =
                              variant === 'bf' ? 'url(#bf-shift-arrow)' : 'url(#kmp-shift-arrow)';
                            const pillW = 118;
                            const pillX = Math.max(4, Math.min(tapePixelWidth - 122, midX - pillW / 2));
                            return (
                              <g>
                                <line
                                  x1={x1}
                                  y1={40}
                                  x2={Math.max(x1 + 14, x2 - 4)}
                                  y2={40}
                                  stroke={stroke}
                                  strokeWidth="2.8"
                                  markerEnd={marker}
                                />
                                <rect
                                  x={pillX}
                                  y={4}
                                  width={pillW}
                                  height={26}
                                  rx={7}
                                  fill="#ffffff"
                                  stroke={stroke}
                                  strokeWidth="1.4"
                                />
                                <text
                                  x={pillX + pillW / 2}
                                  y={17}
                                  textAnchor="middle"
                                  dominantBaseline="central"
                                  fontSize="15"
                                  fontWeight="700"
                                  fill={stroke}
                                >
                                  右移 +{matchStep.shiftDelta} 格
                                </text>
                              </g>
                            );
                          })()}
                        </svg>
                      </div>

                      {/* Aligned Pattern Tape P */}
                      <div
                        className="relative transition-all duration-250"
                        style={{
                          paddingLeft: Math.max(0, matchStep.align + leftPadCols - (hasWildcardCol ? 1 : 0)) * COL_STEP,
                        }}
                      >
                        <div className="flex items-start">
                          {/* Wildcard P[-1] slot for KMP */}
                          {hasWildcardCol && (
                            <div
                              className="shrink-0 flex flex-col items-center"
                              style={{ width: CELL_W, marginRight: CELL_GAP }}
                            >
                              <div
                                className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 border-dashed font-mono text-lg font-bold select-none ${
                                  matchStep.j === -1
                                    ? 'bg-red-100 text-red-900 border-red-500 ring-3 ring-red-300'
                                    : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] border-[var(--border-soft)] opacity-75'
                                }`}
                                title="假想通配符 P[-1]"
                              >
                                *
                              </div>
                              <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">-1</span>
                              <span className="mt-1 text-xs font-mono text-[var(--ink-muted)]">
                                哨兵
                              </span>
                            </div>
                          )}

                          {matchStep.pattern.map((ch, pIdx) => {
                            const isReused =
                              variant !== 'bf' &&
                              matchStep.reusedCount > 0 &&
                              pIdx < matchStep.reusedCount;
                            const isMatchedPrefix =
                              matchStep.phase === 'found' ? true : pIdx < matchStep.j;
                            const isJustMatched =
                              matchStep.phase === 'compare-match' && matchStep.activePatIdx === pIdx;
                            const isCurrentJ = matchStep.j === pIdx && matchStep.phase !== 'found';

                            let pCls = 'bg-white text-[var(--ink-primary)] border-blue-300';
                            if (matchStep.phase === 'found') {
                              pCls = 'bg-blue-600 text-white border-blue-700 shadow-xs';
                            } else if (isJustMatched) {
                              pCls = 'bg-blue-600 text-white border-blue-700 ring-3 ring-blue-300';
                            } else if (isReused) {
                              pCls = 'bg-blue-100 text-blue-950 border-blue-500 border-dashed';
                            } else if (isMatchedPrefix) {
                              pCls = 'bg-blue-200/80 text-blue-950 border-blue-600';
                            } else if (isCurrentJ) {
                              pCls = 'bg-red-50 text-red-950 border-red-500 ring-2 ring-red-300';
                            }

                            const isLookedUpNext =
                              matchStep.phase === 'compare-mismatch' &&
                              matchStep.jBefore === pIdx;

                            return (
                              <div
                                key={pIdx}
                                className="shrink-0 flex flex-col items-center"
                                style={{ width: CELL_W, marginRight: CELL_GAP }}
                              >
                                <div
                                  className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold select-none ${pCls}`}
                                >
                                  {ch}
                                </div>
                                <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                                  {pIdx}
                                </span>
                                {variant !== 'bf' && (
                                  <div
                                    className={`mt-1 flex h-7 w-11 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                                      isLookedUpNext
                                        ? 'bg-red-100 text-red-900 border-red-500'
                                        : 'bg-white text-blue-900 border-[var(--border-soft)]'
                                    }`}
                                    title={`next[${pIdx}] = ${matchStep.nextTable[pIdx]}`}
                                  >
                                    {matchStep.nextTable[pIdx]}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Bottom PointerArrow for j */}
                      <div className="relative h-14 mt-1">
                        {matchStep.phase !== 'found' && matchStep.j >= -1 && matchStep.j < patLen && (
                          <div
                            className="absolute top-0 flex justify-center transition-all duration-200"
                            style={{
                              left: (matchStep.align + matchStep.j + leftPadCols) * COL_STEP,
                              width: CELL_W,
                            }}
                          >
                            <PointerArrow
                              label={`j = ${matchStep.j}`}
                              direction="up"
                              tone={matchStep.j < 0 ? 'rose' : 'amber'}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Step invariant & narrative caption */}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                    <div className="text-sm font-medium text-blue-800">
                      {matchStep.invariantText}
                    </div>
                    <p className="text-base leading-8 text-[var(--ink-primary)]">
                      {matchStep.caption}
                    </p>
                  </div>
                </div>
              )}

              <PlaybackBar
                stepIndex={safeMatchIdx}
                totalSteps={matchTrace.length}
                isPlaying={isPlaying}
                speedMs={speedMs}
                onStepChange={setStepIndex}
                onPlayingChange={setIsPlaying}
                onReset={() => setStepIndex(0)}
                onSpeedChange={setSpeedMs}
              />

              <CodePanel
                title={`参考代码：${
                  variant === 'bf'
                    ? 'match_BF（蛮力匹配）'
                    : variant === 'kmp'
                      ? 'match_KMP（基础 KMP）'
                      : 'match_KMP_improved（改进 KMP）'
                }`}
                lines={KMP_MATCH_CODE[variant]}
                activeLines={matchStep?.codeLines ?? []}
                defaultOpen={false}
              />
            </div>
          ) : (
            /* Mode 2: buildNext & improved buildNext workshop */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setNextPlaying(false);
                      setNextImproved(false);
                      setNextStepIndex(0);
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                      !nextImproved
                        ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    基础 buildNext
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNextPlaying(false);
                      setNextImproved(true);
                      setNextStepIndex(0);
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                      nextImproved
                        ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    改进 buildNext · 递增 vs 抄袭
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {NEXT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyNextPattern(p.pattern)}
                      className="rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 text-sm text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-sm">
                <span className="text-[var(--ink-secondary)] shrink-0">自定义模式串 P（2–12 字符）：</span>
                <input
                  type="text"
                  value={nextDraft}
                  onChange={(e) => setNextDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applyNextPattern(nextDraft)}
                  maxLength={12}
                  className="flex-1 min-w-[180px] rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => applyNextPattern(nextDraft)}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-4 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
                >
                  生成递推轨迹
                </button>
              </div>

              {nextStep && (
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
                  {/* Divergence highlight banner for improved buildNext */}
                  {nextImproved && (nextStep.phase === 'match-increment' || nextStep.phase === 'match-copy') && nextStep.lookaheadIndices && (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                        nextStep.phase === 'match-copy'
                          ? 'border-red-300 bg-red-50 text-red-950'
                          : 'border-blue-300 bg-blue-50 text-blue-950'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-medium">
                        <ArrowRight className="h-4 w-4 shrink-0" />
                        <span>
                          前瞻判定：P[{nextStep.lookaheadIndices[0]}] = &apos;
                          {nextStep.pattern[nextStep.lookaheadIndices[0]]}&apos;{' '}
                          {nextStep.phase === 'match-copy' ? '=' : '≠'} P[
                          {nextStep.lookaheadIndices[1]}] = &apos;
                          {nextStep.pattern[nextStep.lookaheadIndices[1]]}&apos;
                        </span>
                      </div>
                      <span className="rounded-md bg-white/90 border border-current/20 px-2.5 py-1 font-mono text-xs font-bold">
                        {nextStep.phase === 'match-copy'
                          ? `触发抄袭：next[${nextStep.writtenIndex}] = next[${nextStep.copiedFromIndex}] = ${nextStep.writtenValue}（基础版为 ${nextStep.basicNextRef[nextStep.writtenIndex ?? 0]}）`
                          : `正常递增：next[${nextStep.writtenIndex}] = ${nextStep.writtenValue}`}
                      </span>
                    </div>
                  )}

                  {/* Self-alignment visualization: P[j - t, j) over P[0, t) */}
                  <div className="overflow-x-auto pb-2">
                    <div className="mx-auto relative" style={{ width: nextStageWidth }}>
                      {/* Top Pointer j */}
                      <div className="relative h-14">
                        <div
                          className="absolute top-0 flex justify-center transition-all duration-200"
                          style={{
                            left: (nextStep.j + 1) * COL_STEP,
                            width: CELL_W,
                          }}
                        >
                          <PointerArrow label={`j = ${nextStep.j}`} direction="down" tone="blue" />
                        </div>
                      </div>

                      {/* Top Row: Stationary Pattern P (acting as text) */}
                      <div className="flex items-center">
                        <div
                          className="shrink-0 flex items-center justify-center font-mono text-xs font-semibold text-[var(--ink-muted)]"
                          style={{ width: CELL_W, marginRight: CELL_GAP }}
                        >
                          主串 P
                        </div>
                        {nextStep.pattern.map((ch, idx) => {
                          const inSuffix =
                            nextStep.t > 0 && idx >= nextStep.j - nextStep.t && idx < nextStep.j;
                          const isWritten = nextStep.writtenIndex === idx;
                          const isCompJ = nextStep.compareIndices?.[1] === idx;
                          const isLookJ = nextStep.lookaheadIndices?.[1] === idx;

                          let cls = 'bg-white text-[var(--ink-primary)] border-[var(--border-strong)]';
                          if (isWritten && nextStep.phase === 'match-copy') {
                            cls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                          } else if (isWritten) {
                            cls = 'bg-blue-600 text-white border-blue-700 ring-3 ring-blue-300';
                          } else if (nextStep.phase === 'fallback' && isCompJ) {
                            cls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                          } else if (isLookJ) {
                            cls = 'bg-red-100 text-red-950 border-red-500';
                          } else if (inSuffix) {
                            cls = 'bg-blue-100 text-blue-950 border-blue-500 border-dashed';
                          }

                          return (
                            <div
                              key={idx}
                              className="shrink-0 flex flex-col items-center"
                              style={{ width: CELL_W, marginRight: CELL_GAP }}
                            >
                              <div
                                className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold ${cls}`}
                              >
                                {ch}
                              </div>
                              <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                                {idx}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Spacer showing P[0, t) = P[j-t, j) overlay */}
                      <div className="h-6 flex items-center pl-14 text-xs font-mono text-blue-800">
                        {nextStep.t > 0 && nextStep.phase !== 'done' && (
                          <span>
                            当前已对齐真前缀 P[0..{nextStep.t - 1}] = 真后缀 P[
                            {nextStep.j - nextStep.t}..{nextStep.j - 1}]（长度 {nextStep.t}）
                          </span>
                        )}
                      </div>

                      {/* Bottom Row: Shifted copy of P aligned at offset (j - t) */}
                      <div
                        className="flex items-center transition-all duration-250"
                        style={{
                          paddingLeft: (nextShiftOffset + 1) * COL_STEP - COL_STEP,
                        }}
                      >
                        {/* Wildcard P[-1] */}
                        <div
                          className="shrink-0 flex flex-col items-center"
                          style={{ width: CELL_W, marginRight: CELL_GAP }}
                        >
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 border-dashed font-mono text-lg font-bold ${
                              nextStep.t === -1
                                ? 'bg-red-100 text-red-900 border-red-500 ring-2 ring-red-300'
                                : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] border-[var(--border-soft)] opacity-70'
                            }`}
                          >
                            *
                          </div>
                          <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">-1</span>
                        </div>

                        {nextStep.pattern.map((ch, idx) => {
                          const inPrefix = nextStep.t > 0 && idx < nextStep.t;
                          const isCompT = nextStep.compareIndices?.[0] === idx;
                          const isLookT = nextStep.lookaheadIndices?.[0] === idx;

                          let cls = 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]';
                          if (nextStep.phase === 'fallback' && isCompT) {
                            cls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                          } else if (isLookT && nextStep.phase === 'match-copy') {
                            cls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                          } else if (isLookT) {
                            cls = 'bg-blue-600 text-white border-blue-700 ring-2 ring-blue-300';
                          } else if (inPrefix) {
                            cls = 'bg-blue-100 text-blue-950 border-blue-500 border-dashed';
                          }

                          return (
                            <div
                              key={idx}
                              className="shrink-0 flex flex-col items-center"
                              style={{ width: CELL_W, marginRight: CELL_GAP }}
                            >
                              <div
                                className={`algo-tile flex h-12 w-12 items-center justify-center rounded-xl border-2 font-mono text-lg font-bold ${cls}`}
                              >
                                {ch}
                              </div>
                              <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">
                                {idx}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Bottom Pointer t */}
                      <div className="relative h-14 mt-1">
                        {nextStep.phase !== 'done' && (
                          <div
                            className="absolute top-0 flex justify-center transition-all duration-200"
                            style={{
                              left: (nextShiftOffset + nextStep.t + 1) * COL_STEP,
                              width: CELL_W,
                            }}
                          >
                            <PointerArrow
                              label={`t = ${nextStep.t}`}
                              direction="up"
                              tone={nextStep.t < 0 ? 'rose' : 'blue'}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Built next[] table + basic reference row */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-center font-mono text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                          <th className="py-2 px-3 text-left font-sans font-semibold whitespace-nowrap">
                            下标 j
                          </th>
                          {nextStep.pattern.map((_, idx) => (
                            <th key={idx} className="py-2 px-2 font-semibold">
                              {idx}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-soft)]">
                        <tr>
                          <td className="py-2 px-3 text-left font-sans text-[var(--ink-secondary)] whitespace-nowrap">
                            字符 P[j]
                          </td>
                          {nextStep.pattern.map((ch, idx) => (
                            <td key={idx} className="py-2 px-2 font-bold text-base text-[var(--ink-primary)]">
                              {ch}
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-white">
                          <td className="py-2.5 px-3 text-left font-sans font-semibold text-blue-900 whitespace-nowrap">
                            {nextImproved ? '改进 next[j]' : '基础 next[j]'}
                          </td>
                          {nextStep.next.map((val, idx) => {
                            const isWritten = nextStep.writtenIndex === idx;
                            const diverges =
                              nextImproved && val !== null && val !== nextStep.basicNextRef[idx];
                            return (
                              <td
                                key={idx}
                                className={`py-2.5 px-2 font-bold text-base ${
                                  isWritten
                                    ? nextStep.phase === 'match-copy'
                                      ? 'bg-red-100 text-red-900'
                                      : 'bg-blue-100 text-blue-900'
                                    : diverges
                                      ? 'bg-red-50/70 text-red-800'
                                      : 'text-blue-900'
                                }`}
                              >
                                {val === null ? '·' : val}
                              </td>
                            );
                          })}
                        </tr>
                        {nextImproved && (
                          <tr className="text-[var(--ink-muted)]">
                            <td className="py-2 px-3 text-left font-sans text-xs whitespace-nowrap">
                              对照 · 基础 next[j]
                            </td>
                            {nextStep.basicNextRef.map((val, idx) => (
                              <td key={idx} className="py-2 px-2 text-xs">
                                {val}
                              </td>
                            ))}
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Step caption */}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                    <div className="text-sm font-medium text-blue-800">{nextStep.invariantText}</div>
                    <p className="text-base leading-8 text-[var(--ink-primary)]">{nextStep.caption}</p>
                  </div>
                </div>
              )}

              <PlaybackBar
                stepIndex={safeNextIdx}
                totalSteps={nextTrace.length}
                isPlaying={nextPlaying}
                speedMs={nextSpeedMs}
                onStepChange={setNextStepIndex}
                onPlayingChange={setNextPlaying}
                onReset={() => setNextStepIndex(0)}
                onSpeedChange={setNextSpeedMs}
              />

              <CodePanel
                title={
                  nextImproved
                    ? '参考代码：buildNextImproved（递增 vs 抄袭）'
                    : '参考代码：buildNext（基础递推）'
                }
                lines={BUILD_NEXT_CODE[nextImproved ? 'improved' : 'basic']}
                activeLines={nextStep?.codeLines ?? []}
                defaultOpen={false}
              />
            </div>
          )}
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            当模式串在位置 <MathFormula tex="P[j] \neq T[i]" /> 失配时，说明此前紧邻的 <MathFormula tex="j" /> 个字符已经完全一致，即 <MathFormula tex="T[i-j,\, i) = P[0,\, j)" />。
            蛮力算法忽视了这份刚花代价换来的信息，把主串指针 <MathFormula tex="i" /> 倒退回 <MathFormula tex="i - j + 1" /> 重新逐个试探。
            KMP 算法的出发点非常朴素：既然已经知道主串刚刚读过的那段子串就是 <MathFormula tex="P[0,\, j)" />，我们不妨让 <MathFormula tex="i" /> 原地不动，直接找出模式串向右滑动后既能保留已匹配前缀、又不会漏掉任何合法匹配的最靠左位置。
          </p>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、假想通配符 P[-1] 与自匹配递推 buildNext
            </h3>
            <p className="leading-8">
              若滑动后让 <MathFormula tex="P[t]" /> 对齐到失配位 <MathFormula tex="T[i]" />，前提是真前缀 <MathFormula tex="P[0,\, t)" /> 等于真后缀 <MathFormula tex="P[j-t,\, j)" />，取其中最大长度记为 <MathFormula tex="\text{next}[j]" />。
              首项引入<strong>假想通配符哨兵</strong> <MathFormula tex="P[-1] = *" />（令 <MathFormula tex="\text{next}[0] = -1" />），它能与任何文本字符匹配——由此把“首字符失配后 <MathFormula tex="i" /> 右移一格、模式串从头比对”与“常规字符匹配成功、双指针同步前进”巧妙统一进同一条分支 <code>if (j &lt; 0 || T[i] == P[j]) &#123; i++; j++; &#125;</code>。
              构造查询表 <code>buildNext</code> 本质上就是<strong>模式串与自身的 KMP 自匹配</strong>：已知 <MathFormula tex="t = \text{next}[j]" /> 后，若 <MathFormula tex="P[j] = P[t]" /> 则立刻延伸出 <MathFormula tex="\text{next}[j+1] = t+1" />；若不等，则反复执行 <code>t = next[t]</code>，它按长度严格递减的顺序不重不漏地枚举出 <MathFormula tex="P[0,\, j)" /> 的所有合法真前后缀边界，直至找到可延伸的次长边界或退至通配符 <MathFormula tex="-1" />。
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、兼顾「经验与教训」的改进版 next 表及 ≤ 2n 均摊上界
            </h3>
            <p className="leading-8">
              基础版 <MathFormula tex="\text{next}" /> 表只利用了“已匹配成功”的<strong>经验</strong>，却忽略了当前失配带来的<strong>教训</strong>：既然已知 <MathFormula tex="T[i] \neq P[j]" />，如果查表换上来的替代字符 <MathFormula tex="P[\text{next}[j]]" /> 恰好等于 <MathFormula tex="P[j]" />，下一次比对必然重蹈覆辙（例如 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">000100001</code> 匹配 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">00001</code> 时在 <code>T[3]=&apos;1&apos;</code> 处连错 4 次）。改进构造法在写入时前瞻一步：若 <MathFormula tex="P[t+1] \neq P[j+1]" /> 则正常<strong>递增</strong>写入 <MathFormula tex="t + 1" />，否则直接<strong>抄袭</strong> <MathFormula tex="\text{next}[t+1]" />，一举跳过所有注定失败的同字符落点。
            </p>
            <p className="leading-8">
              虽然单看某一主串位置可能连续失配多次，但引入势能计数器 <MathFormula tex="k = 2i - j" /> 即可一眼看穿全局线性上界：每执行一轮循环，无论是匹配前进（<MathFormula tex="i, j" /> 同增 1，<MathFormula tex="\Delta k = +1" />）还是失配右移（<MathFormula tex="i" /> 不变、<MathFormula tex="j" /> 至少减 1，<MathFormula tex="\Delta k \ge +1" />），<MathFormula tex="k" /> 都严格递增至少 1，且初值为 0、终值不超过 <MathFormula tex="2n - 1" />，故总比对次数恒有上界 <MathFormula tex="\le 2n" />。
            </p>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                KMP 均摊上界 ≤ 2n 双视角证明实验室
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                单看某一个主串位置 <MathFormula tex="T[i]" />，它确实可能在原地连续遭遇多次失配。但从全局来看，KMP 的总迭代步数绝不会退化为 <MathFormula tex="O(nm)" />。下面用总计分析与记账法两种视角，结合当前输入串 <code className="font-mono text-sm">T = &quot;{textStr}&quot;</code>、<code className="font-mono text-sm">P = &quot;{patternStr}&quot;</code> 实时验证这一上界。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {variant === 'bf' && (
                <button
                  type="button"
                  onClick={() => setProofUseImproved((v) => !v)}
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition"
                >
                  当前验算：{proofUseImproved ? '改进 KMP' : '基础 KMP'}（点击切换）
                </button>
              )}
              <div className="inline-flex rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setProofView('aggregate')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    proofView === 'aggregate'
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <Scale className="h-4 w-4" />
                  视角 A · 势能计数器 2i − j
                </button>
                <button
                  type="button"
                  onClick={() => setProofView('accounting')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    proofView === 'accounting'
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <Layers className="h-4 w-4" />
                  视角 B · 记账法左移落桶
                </button>
              </div>
            </div>
          </div>

          {proofView === 'aggregate' ? (
            <div className="space-y-4">
              {/* Formula breakdown cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base leading-7">
                <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-3.5">
                  <div className="font-semibold text-blue-900">匹配 / 通配符分支</div>
                  <div className="mt-1 text-[var(--ink-secondary)]">
                    <MathFormula tex="i \leftarrow i+1,\; j \leftarrow j+1" />
                    <div className="font-semibold text-blue-800">
                      <MathFormula tex="\Delta k = 2(1) - 1 = +1" />
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/45 p-3.5">
                  <div className="font-semibold text-red-900">失配右移分支</div>
                  <div className="mt-1 text-[var(--ink-secondary)]">
                    <MathFormula tex="i \text{ 不变},\; j \leftarrow \text{next}[j] < j" />
                    <div className="font-semibold text-red-800">
                      <MathFormula tex="\Delta k = j - \text{next}[j] \ge +1" />
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-blue-300 bg-blue-50/70 p-3.5">
                  <div className="font-semibold text-blue-950">全程上下界</div>
                  <div className="mt-1 text-[var(--ink-secondary)]">
                    初值 <MathFormula tex="k_0 = 0" />，终值满足
                    <div className="font-semibold text-blue-900">
                      <MathFormula tex="k \le 2(n-1) - (-1) = 2n - 1" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Live SVG Chart of i, j, k = 2i - j */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-sm">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-blue-700" />
                      <span className="font-medium text-[var(--ink-primary)]">计数器 k = 2i − j（严格递增）</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-blue-400" />
                      <span className="text-[var(--ink-secondary)]">主串指针 i</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-slate-500" />
                      <span className="text-[var(--ink-secondary)]">模式指针 j</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-4 bg-red-600 inline-block" />
                      <span className="text-red-700">理论天花板 2n − 1 = {aggChart.bound}</span>
                    </span>
                  </div>
                  {proofStep && (
                    <span className="font-mono text-xs text-blue-800 font-semibold">
                      当前步 #{proofActiveStepIdx + 1}：i = {proofStep.i}，j = {proofStep.j}，k = {proofStep.kAfter}
                      {proofStep.deltaK > 0 ? `（Δk = +${proofStep.deltaK}）` : ''}
                    </span>
                  )}
                </div>

                <svg
                  width={aggChart.W}
                  height={aggChart.H}
                  viewBox={`0 0 ${aggChart.W} ${aggChart.H}`}
                  className="mx-auto max-w-full"
                >
                  {/* Grid & Y labels */}
                  {[0, Math.round(aggChart.bound / 2), aggChart.bound].map((val) => {
                    const y = aggChart.toY(val);
                    return (
                      <g key={val}>
                        <line
                          x1={aggChart.padL}
                          y1={y}
                          x2={aggChart.W - aggChart.padR}
                          y2={y}
                          stroke={val === aggChart.bound ? '#dc2626' : '#d4e0f0'}
                          strokeWidth={val === aggChart.bound ? 2 : 1.1}
                          strokeDasharray={val === aggChart.bound ? '6 4' : undefined}
                        />
                        <text
                          x={aggChart.padL - 10}
                          y={y + 5}
                          textAnchor="end"
                          fontSize="15"
                          fontWeight={val === aggChart.bound ? '700' : '500'}
                          fill={val === aggChart.bound ? '#b91c1c' : '#475569'}
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {/* X axis baseline */}
                  <line
                    x1={aggChart.padL}
                    y1={aggChart.H - aggChart.padB}
                    x2={aggChart.W - aggChart.padR}
                    y2={aggChart.H - aggChart.padB}
                    stroke="#64748b"
                    strokeWidth="1.4"
                  />

                  {/* Active step vertical guide */}
                  {proofStep && (
                    <line
                      x1={aggChart.toX(proofActiveStepIdx)}
                      y1={aggChart.padT}
                      x2={aggChart.toX(proofActiveStepIdx)}
                      y2={aggChart.H - aggChart.padB}
                      stroke="#1d4ed8"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                      opacity={0.6}
                    />
                  )}

                  {/* Polylines */}
                  <polyline
                    points={aggChart.lineI}
                    fill="none"
                    stroke="#60a5fa"
                    strokeWidth="2.4"
                  />
                  <polyline
                    points={aggChart.lineJ}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="2.2"
                    strokeDasharray="5 3"
                  />
                  <polyline
                    points={aggChart.lineK}
                    fill="none"
                    stroke="#1d4ed8"
                    strokeWidth="3.4"
                  />

                  {/* Interactive step dots on k curve */}
                  {proofTrace.map((s, idx) => {
                    const cx = aggChart.toX(idx);
                    const cy = aggChart.toY(s.kAfter);
                    const isCur = idx === proofActiveStepIdx;
                    return (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r={isCur ? 6.5 : 4}
                        fill={isCur ? '#dc2626' : '#ffffff'}
                        stroke={isCur ? '#b91c1c' : '#1d4ed8'}
                        strokeWidth={isCur ? 2.5 : 2}
                        className="cursor-pointer"
                        onClick={() => {
                          if (stageMode === 'match' && variant === proofVariant) {
                            setIsPlaying(false);
                            setStepIndex(idx);
                          }
                        }}
                      />
                    );
                  })}

                  {/* Axis captions */}
                  <text
                    x={(aggChart.padL + aggChart.W - aggChart.padR) / 2}
                    y={aggChart.H - 12}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="600"
                    fill="#334866"
                  >
                    迭代步骤（共 {proofTrace[proofTrace.length - 1]?.iterations ?? 0} 轮循环，满足{' '}
                    {proofTrace[proofTrace.length - 1]?.iterations ?? 0} ≤{' '}
                    {proofTrace[proofTrace.length - 1]?.kAfter ?? 0} ≤ {aggChart.bound}）
                  </text>
                </svg>
              </div>
            </div>
          ) : (
            /* View B: Accounting / Geometric Left-Shift Bucket Proof */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3">
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  成功的比对每推进一次就把 <MathFormula tex="i" /> 右移一格，每个文本位置至多承受 1 次成功比对。至于可能在同一列堆积的红色失配块，把每次失配水平<strong>左移并记账</strong>到当趟对齐起点 <MathFormula tex="T[i - j]" /> 上，就能直观看到任意两枚红块绝不会落进同一列。
                </p>
                <div className="inline-flex shrink-0 rounded-lg border border-[var(--border-soft)] bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setAccountingShifted(false)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      !accountingShifted
                        ? 'bg-red-600 text-white'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    原始失配位置 T[i]
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountingShifted(true)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      accountingShifted
                        ? 'bg-blue-700 text-white'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    左移记账至 T[i − j]
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 overflow-x-auto">
                {(() => {
                  const n = Math.max(1, accountingData.n);
                  const unit = 48;
                  const padL = 86;
                  const padR = 28;
                  const rowH = 44;
                  const topPad = 24;
                  const rows = accountingData.rows;
                  const totalRows = Math.max(1, rows.length);
                  const svgW = Math.max(620, padL + n * unit + padR);
                  const tapeY = topPad + totalRows * rowH + 16;
                  const svgH = tapeY + 100;

                  return (
                    <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="mx-auto">
                      <defs>
                        <marker
                          id="acct-left-arrow"
                          markerWidth="8"
                          markerHeight="8"
                          refX="6"
                          refY="4"
                          orient="auto"
                        >
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#b91c1c" />
                        </marker>
                      </defs>

                      {/* Vertical faint column guides */}
                      {Array.from({ length: n }, (_, col) => (
                        <line
                          key={col}
                          x1={padL + col * unit + unit / 2}
                          y1={topPad}
                          x2={padL + col * unit + unit / 2}
                          y2={tapeY}
                          stroke="#d4e0f0"
                          strokeWidth="1.2"
                        />
                      ))}

                      {/* Stacked alignment rows (oldest at bottom, newest at top) */}
                      {rows.map((row, rIdx) => {
                        const y = topPad + (totalRows - 1 - rIdx) * rowH;
                        const barH = 26;
                        const startX = padL + row.alignStart * unit;

                        return (
                          <g key={row.rowIndex}>
                            <text
                              x={padL - 12}
                              y={y + 18}
                              textAnchor="end"
                              fontSize="14.5"
                              fontWeight="600"
                              fill="#334866"
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              趟 {rIdx + 1}
                            </text>

                            {/* Reused light-blue prefix */}
                            {row.reusedLen > 0 && (
                              <rect
                                x={startX + 3}
                                y={y}
                                width={row.reusedLen * unit - 6}
                                height={barH}
                                rx={6}
                                fill="#dbeafe"
                                stroke="#3b82f6"
                                strokeWidth="1.5"
                                strokeDasharray="4 2"
                              />
                            )}

                            {/* Newly matched primary-blue cells */}
                            {row.matchedCols.map((col) => (
                              <rect
                                key={col}
                                x={padL + col * unit + 3}
                                y={y}
                                width={unit - 6}
                                height={barH}
                                rx={6}
                                fill="#2563eb"
                              />
                            ))}

                            {/* Mismatch block at failCol or shifted left to alignStart */}
                            {row.failCol !== undefined && (() => {
                              const rawX = padL + row.failCol * unit + 3;
                              const destX = padL + row.alignStart * unit + 3;
                              const shifted = accountingShifted && row.failCol > row.alignStart;

                              return (
                                <g>
                                  {shifted ? (
                                    <>
                                      {/* Ghost at original T[i] */}
                                      <rect
                                        x={rawX}
                                        y={y}
                                        width={unit - 6}
                                        height={barH}
                                        rx={6}
                                        fill="#fecaca"
                                        stroke="#f87171"
                                        strokeWidth="1.4"
                                        strokeDasharray="4 2"
                                      />
                                      {/* Horizontal left-shift arrow cleanly at y - 7 */}
                                      <line
                                        x1={rawX + (unit - 6) / 2}
                                        y1={y - 7}
                                        x2={destX + (unit - 6) / 2 + 6}
                                        y2={y - 7}
                                        stroke="#b91c1c"
                                        strokeWidth="2"
                                        strokeDasharray="4 2"
                                        markerEnd="url(#acct-left-arrow)"
                                      />
                                      {/* Shifted solid red block resting at alignStart */}
                                      <rect
                                        x={destX}
                                        y={y - 2}
                                        width={unit - 6}
                                        height={barH}
                                        rx={6}
                                        fill="#dc2626"
                                        stroke="#991b1b"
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
                                      fill="#dc2626"
                                    />
                                  )}
                                </g>
                              );
                            })()}
                          </g>
                        );
                      })}

                      {/* Bottom Text Tape T (height 36, font 16px) */}
                      <rect
                        x={padL}
                        y={tapeY}
                        width={n * unit}
                        height={36}
                        rx={8}
                        fill="#1d4ed8"
                      />
                      {Array.from(textStr).map((ch, col) => {
                        const cx = padL + col * unit + unit / 2;
                        const failCnt = accountingShifted
                          ? accountingData.failCountShiftedByCol[col]
                          : accountingData.failCountRawByCol[col];
                        const okCnt = accountingData.matchCountByCol[col];
                        return (
                          <g key={col}>
                            <text
                              x={cx}
                              y={tapeY + 23}
                              textAnchor="middle"
                              fontSize="16"
                              fontWeight="700"
                              fill="#ffffff"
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
                              fill={failCnt > 1 ? '#b91c1c' : '#334866'}
                              fontFamily="Consolas, 'SimSun', monospace"
                            >
                              {okCnt}+{failCnt}
                            </text>
                          </g>
                        );
                      })}
                      <text
                        x={padL - 12}
                        y={tapeY + 23}
                        textAnchor="end"
                        fontSize="14.5"
                        fontWeight="700"
                        fill="#1d4ed8"
                      >
                        文本 T
                      </text>
                      <text
                        x={padL - 12}
                        y={tapeY + 58}
                        textAnchor="end"
                        fontSize="14.5"
                        fontWeight="600"
                        fill="#334866"
                      >
                        成+败
                      </text>
                    </svg>
                  );
                })()}
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/50 px-4 py-3 text-sm sm:text-base leading-7 text-blue-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-blue-600" />
                <span>
                  {accountingShifted
                    ? `完成左移记账后，单列最多承受 ${accountingData.maxShiftedFailInOneCol} 次失配（始终 ≤ 1），加上每列至多 1 次成功比对，全部比对次数必然受限于 2n。这是因为每次失配后对齐起点 i − j 严格单调递增，每枚落桶的红块都有互不重复的专属列号。`
                    : `未左移前，同一主串位置 T[i] 最多承受了 ${accountingData.maxRawFailInOneCol} 次连续失配，难以直接按列封顶。切换到「左移记账至 T[i − j]」，即可把堆积在同一列的失配平摊到各自互异的对齐起点。`}
                </span>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
