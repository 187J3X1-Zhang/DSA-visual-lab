import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  BM_CODE,
  generateBmTrace,
  runBmComparisonSummary,
  runLambdaPhaseBenchmark,
  type BmVariant,
} from '../algorithms/bmTrace';

const BM_PRESETS: { id: string; label: string; text: string; pattern: string; hint: string }[] = [
  {
    id: 'catchhatch',
    label: '好后缀典例 · CATCHHATCH',
    text: 'XATCHCATCHHATCH',
    pattern: 'CATCHHATCH',
    hint: '好后缀 ATCH 驱动 gs[5] = 5 一步到位，而坏字符 C 位于 j 右侧导致 BC 只能移 1 格',
  },
  {
    id: 'lotus',
    label: '汉乐府 · 鱼戏莲叶北',
    text: '鱼戏莲叶东鱼戏莲叶西鱼戏莲叶北',
    pattern: '鱼戏莲叶北',
    hint: '大字母表下末字符一旦失配即可整段跨过 m = 5 格，呈现亚线性效率',
  },
  {
    id: 'worst-bc',
    label: 'BC 退化 · 000…0 / 10000',
    text: '0000000000000',
    pattern: '10000',
    hint: '直观暴露 BM-BC 在小字母表上的 O(nm) 最坏退化，对比 BM-BC+GS 的线性跨越',
  },
  {
    id: 'jingye',
    label: '经典中文算例 · 非曰静也善故静也',
    text: '圣人之静也非曰静也善故静也',
    pattern: '非曰静也善故静也',
    hint: '观察中文文本下 gs = [8, 8, 8, 8, 8, 4, 8, 1] 的查表跳跃',
  },
];

const ALPHABET_OPTIONS = [
  { s: 128, label: 'ASCII（s = 128）', domain: '英文与代码文本' },
  { s: 26, label: '英文字母（s = 26）', domain: '纯字母文本' },
  { s: 10, label: '十进制（s = 10）', domain: '数字序列' },
  { s: 4, label: 'DNA（s = 4）', domain: '基因碱基串' },
  { s: 2, label: '二进制（s = 2）', domain: '位图与比特流' },
];

const CELL_W = 48;
const CELL_GAP = 6;
const COL_STEP = CELL_W + CELL_GAP;

export function BoyerMooreModule() {
  const [variant, setVariant] = useState<BmVariant>('bm-bc-gs');
  const [textStr, setTextStr] = useState(BM_PRESETS[0].text);
  const [patternStr, setPatternStr] = useState(BM_PRESETS[0].pattern);
  const [textDraft, setTextDraft] = useState(BM_PRESETS[0].text);
  const [patternDraft, setPatternDraft] = useState(BM_PRESETS[0].pattern);
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(900);

  // Proof lab controls
  const [selectedAlphabet, setSelectedAlphabet] = useState<number>(26);
  const [benchPatternLen, setBenchPatternLen] = useState<number>(10);

  const trace = useMemo(
    () => generateBmTrace(textStr, patternStr, variant),
    [textStr, patternStr, variant],
  );
  const safeIdx = Math.min(stepIndex, Math.max(0, trace.length - 1));
  const step = trace[safeIdx];

  const summary = useMemo(
    () => runBmComparisonSummary(textStr, patternStr),
    [textStr, patternStr],
  );

  const lambdaBench = useMemo(
    () => runLambdaPhaseBenchmark(benchPatternLen),
    [benchPatternLen],
  );

  const selectedPoint = useMemo(
    () => lambdaBench.find((pt) => pt.alphabetSize === selectedAlphabet) ?? lambdaBench[1],
    [lambdaBench, selectedAlphabet],
  );

  const applyInput = (t: string, p: string) => {
    const cleanT = Array.from(t.trim()).slice(0, 20).join('');
    const cleanP = Array.from(p.trim()).slice(0, 12).join('');
    if (!cleanT || !cleanP || Array.from(cleanP).length > Array.from(cleanT).length) return;
    setIsPlaying(false);
    setTextStr(cleanT);
    setPatternStr(cleanP);
    setTextDraft(cleanT);
    setPatternDraft(cleanP);
    setStepIndex(0);
  };

  const textLen = step?.text.length ?? 1;
  const patLen = step?.pattern.length ?? 1;
  const maxAlignSpan = Math.max(
    textLen,
    (step?.align ?? 0) + patLen,
    (step?.prevAlign ?? 0) + patLen,
  );
  const tapePixelWidth = Math.max(360, maxAlignSpan * COL_STEP + 16);
  const jumpSvgWidth = tapePixelWidth + 170;

  const summaryMax = Math.max(1, summary.bf, summary.kmp, summary.bmBc, summary.bmBcGs);

  // Phase Diagram SVG Geometry (expanded to 780x360 with generous right label room)
  const phaseChart = useMemo(() => {
    const W = 780;
    const H = 360;
    const padL = 94;
    const padR = 130;
    const padT = 40;
    const padB = 56;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minVal = Math.max(0.04, 0.7 / benchPatternLen);
    const maxVal = Math.max(
      benchPatternLen * 1.15,
      ...lambdaBench.map((d) => Math.max(d.bfPerChar, d.bmBcPerChar) * 1.1),
    );
    const logMin = Math.log10(minVal);
    const logMax = Math.log10(maxVal);

    const toX = (lambda: number) => padL + Math.min(1, Math.max(0, lambda)) * plotW;
    const toY = (val: number) => {
      const clamped = Math.max(minVal, Math.min(maxVal, val));
      const ratio = (Math.log10(clamped) - logMin) / Math.max(0.1, logMax - logMin);
      return padT + (1 - ratio) * plotH;
    };

    const makePath = (getter: (pt: (typeof lambdaBench)[number]) => number) =>
      lambdaBench.map((pt) => `${toX(pt.lambda).toFixed(1)},${toY(getter(pt)).toFixed(1)}`).join(' ');

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      toX,
      toY,
      pathBF: makePath((p) => p.bfPerChar),
      pathKMP: makePath((p) => p.kmpPerChar),
      pathBC: makePath((p) => p.bmBcPerChar),
      pathBCGS: makePath((p) => p.bmBcGsPerChar),
      sublinearY: toY(1 / benchPatternLen),
      linearY: toY(1.0),
      quadY: toY(benchPatternLen * 0.85),
    };
  }, [lambdaBench, benchPatternLen]);

  return (
    <AlgorithmPageShell
      sectionCode="13-C1–C3 · D1–D3"
      title="Boyer-Moore：坏字符 bc、好后缀 gs 与 λ 相图"
      subtitle="以终为始自右向左扫描 · 结合坏字符教训与好后缀经验实现亚线性跨越"
      coreIdea="多数失配在很早就能暴露，既然如此，与其从左到右比对，不如把模式串倒过来从最右端开始检查。一旦在位置 j 失配，一方面利用失配字符本身（坏字符表 bc）把模式串大幅右移；另一方面利用刚刚匹配好的尾部子串（好后缀表 gs）寻找下一次合理对齐，两者取较大步长。在大字母表下可达 O(n/m) 的亚线性速度，在小字母表最坏情况下也能稳守 O(n + m)。"
      complexityMetrics={[
        { label: '最好时间复杂度', formula: 'O(n / m)', note: '大字母表下常在首轮即跨过整个模式串长度 m', tone: 'good' },
        { label: 'BM-BC+GS 最坏时间', formula: 'O(n + m)', note: '加入好后缀策略后消除所有二次退化风险', tone: 'good' },
        { label: '仅 BM-BC 最坏时间', formula: 'O(n \\cdot m)', note: '在二进制串 000…0 / 10000 下退化为蛮力级', tone: 'warn' },
        { label: '预处理时间与空间', formula: 'O(|\\Sigma| + m)', note: '画家算法构造 bc[]，双指针线性构造 ss[] 与 gs[]', tone: 'neutral' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Variant switcher & presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setVariant('bm-bc');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  variant === 'bm-bc'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                BM-BC（仅坏字符策略）
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setVariant('bm-bc-gs');
                  setStepIndex(0);
                }}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  variant === 'bm-bc-gs'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                BM-BC+GS（坏字符 + 好后缀协同）
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {BM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.hint}
                  onClick={() => applyInput(p.text, p.pattern)}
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
                onKeyDown={(e) => e.key === 'Enter' && applyInput(textDraft, patternDraft)}
                maxLength={20}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2">
              <span className="shrink-0 text-[var(--ink-secondary)] font-medium">模式串 P：</span>
              <input
                type="text"
                value={patternDraft}
                onChange={(e) => setPatternDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyInput(textDraft, patternDraft)}
                maxLength={12}
                className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => applyInput(textDraft, patternDraft)}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-4 py-1.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition"
            >
              应用输入
            </button>
          </div>

          {/* 4-Algorithm Comparison Strip on exact current (T, P) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-[var(--border-soft)] bg-[#f8fbff] p-3.5">
            {[
              { key: 'bf', label: 'BF 蛮力', count: summary.bf, color: 'bg-slate-400', active: false },
              { key: 'kmp', label: '改进 KMP', count: summary.kmp, color: 'bg-blue-400', active: false },
              {
                key: 'bc',
                label: 'BM-BC',
                count: summary.bmBc,
                color: 'bg-red-500',
                active: variant === 'bm-bc',
              },
              {
                key: 'bcgs',
                label: 'BM-BC+GS',
                count: summary.bmBcGs,
                color: 'bg-blue-700',
                active: variant === 'bm-bc-gs',
              },
            ].map((item) => (
              <div
                key={item.key}
                className={`rounded-lg border p-3 bg-white ${
                  item.active ? 'border-blue-500 shadow-xs' : 'border-[var(--border-soft)]'
                }`}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">{item.label}</span>
                  <span className="font-mono text-xs font-bold text-blue-800">{item.count} 次</span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className={`h-full ${item.color} transition-all duration-300`}
                    style={{ width: `${(item.count / summaryMax) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Main Interactive Right-to-Left Tape Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] px-4 sm:px-6 py-6 space-y-5">
              {/* Top status strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-blue-600" />
                    <span className="text-[var(--ink-secondary)]">已匹配好后缀（自右向左）</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-red-600" />
                    <span className="text-[var(--ink-secondary)]">当前坏字符 T[i]</span>
                  </span>
                </div>
                <div className="flex items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                  <span>
                    累计比对：<strong className="text-[var(--ink-primary)]">{step.comparisons}</strong> 次
                  </span>
                  <span>
                    已尝试窗口：<strong className="text-blue-800">{step.alignmentsTried}</strong> 处
                  </span>
                </div>
              </div>

              {/* Candidate Shift Decision Card on Mismatch */}
              {step.phase === 'mismatch-shift' && step.badChar !== undefined && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div
                    className={`rounded-xl border p-3.5 ${
                      step.winner === 'bc' || step.winner === 'tie'
                        ? 'border-red-400 bg-red-50/75'
                        : 'border-[var(--border-soft)] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-red-950">
                        坏字符位移候选 <MathFormula tex="\text{shift}_{\text{BC}}" />
                      </span>
                      <span className="rounded-md bg-white border border-red-300 px-2 py-0.5 font-mono text-xs font-bold text-red-900">
                        +{step.effectiveShiftBC} 格
                        {step.winner === 'bc' && '（采用）'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[var(--ink-secondary)] leading-7">
                      坏字符 <code className="font-mono font-bold">&apos;{step.badChar}&apos;</code> 对应{' '}
                      <MathFormula tex={`\\text{bc} = ${step.bcVal}`} />，差值{' '}
                      <MathFormula tex={`j - \\text{bc} = ${step.activePatIdx} - (${step.bcVal}) = ${step.rawShiftBC}`} />
                      {(step.rawShiftBC ?? 0) <= 0 ? '，小于等于 0 故至少右移 1 格。' : '。'}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      variant === 'bm-bc-gs' && (step.winner === 'gs' || step.winner === 'tie')
                        ? 'border-blue-500 bg-blue-50/75'
                        : 'border-[var(--border-soft)] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-blue-950">
                        好后缀位移候选 <MathFormula tex="\text{shift}_{\text{GS}}" />
                      </span>
                      <span className="rounded-md bg-white border border-blue-300 px-2 py-0.5 font-mono text-xs font-bold text-blue-900">
                        {variant === 'bm-bc-gs'
                          ? `+${step.shiftGS} 格${step.winner === 'gs' ? '（采用）' : ''}`
                          : `未启用（若启用为 +${step.shiftGS} 格）`}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[var(--ink-secondary)] leading-7">
                      失配下标 <MathFormula tex={`j = ${step.activePatIdx}`} />，已匹配后缀长度{' '}
                      {step.matchedSuffixCount}，查表得 <MathFormula tex={`\\text{gs}[${step.activePatIdx}] = ${step.shiftGS}`} />。
                    </p>
                  </div>
                </div>
              )}

              {/* Tape Canvas */}
              <div className="overflow-x-auto pb-2">
                <div className="mx-auto relative" style={{ width: jumpSvgWidth }}>
                  {/* Top PointerArrow for i */}
                  <div className="relative h-14">
                    {(() => {
                      const ptrI =
                        step.phase === 'mismatch-shift' || step.phase === 'match-char'
                          ? step.activeTextIdx ?? step.i
                          : step.i;
                      if (ptrI < 0 || ptrI >= textLen) return null;
                      return (
                        <div
                          className="absolute top-0 flex justify-center transition-all duration-200"
                          style={{ left: ptrI * COL_STEP, width: CELL_W }}
                        >
                          <PointerArrow
                            label={`i = ${ptrI}`}
                            direction="down"
                            tone={step.phase === 'mismatch-shift' ? 'rose' : 'blue'}
                          />
                        </div>
                      );
                    })()}
                  </div>

                  {/* Text Tape T */}
                  <div className="flex items-center">
                    {step.text.map((ch, idx) => {
                      const isBadChar =
                        step.phase === 'mismatch-shift' && step.activeTextIdx === idx;
                      const isJustMatched =
                        step.phase === 'match-char' && step.activeTextIdx === idx;
                      const isMatchedSuffix =
                        step.phase === 'found'
                          ? idx >= step.align && idx < step.align + patLen
                          : step.phase === 'mismatch-shift'
                            ? idx > (step.activeTextIdx ?? -1) && idx < step.prevAlign + patLen
                            : idx > step.i && idx < step.align + patLen;

                      let cellCls = 'bg-white text-[var(--ink-primary)] border-[var(--border-strong)]';
                      if (isBadChar) {
                        cellCls = 'bg-red-600 text-white border-red-700 ring-3 ring-red-300';
                      } else if (isJustMatched) {
                        cellCls = 'bg-blue-600 text-white border-blue-700 ring-3 ring-blue-300';
                      } else if (isMatchedSuffix) {
                        cellCls = 'bg-blue-100 text-blue-950 border-blue-500';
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

                  {/* Dual Candidate Shift Jump Arrows SVG (height 98, y=28 / 70, +170px right buffer + edge flip) */}
                  <div className="relative h-[98px]">
                    <svg
                      width={jumpSvgWidth}
                      height="98"
                      viewBox={`0 0 ${jumpSvgWidth} 98`}
                      className="overflow-visible"
                    >
                      <defs>
                        <marker id="bm-bc-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#dc2626" />
                        </marker>
                        <marker id="bm-gs-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#1d4ed8" />
                        </marker>
                        <marker id="bm-muted-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#94a3b8" />
                        </marker>
                      </defs>

                      {step.phase === 'mismatch-shift' && step.chosenShift !== undefined && (() => {
                        const xStart = step.prevAlign * COL_STEP + CELL_W / 2;
                        const bcShift = step.effectiveShiftBC ?? 1;
                        const gsShift = step.shiftGS ?? 1;
                        const xBc = (step.prevAlign + bcShift) * COL_STEP + CELL_W / 2;
                        const xGs = (step.prevAlign + gsShift) * COL_STEP + CELL_W / 2;
                        const bcWins = variant === 'bm-bc' || step.winner === 'bc' || step.winner === 'tie';
                        const gsWins = variant === 'bm-bc-gs' && (step.winner === 'gs' || step.winner === 'tie');

                        const bcEnd = Math.max(xStart + 18, xBc - 4);
                        const gsEnd = Math.max(xStart + 18, xGs - 4);
                        const bcFlipLeft = bcEnd > jumpSvgWidth - 175 && xStart > 160;
                        const gsFlipLeft = gsEnd > jumpSvgWidth - 175 && xStart > 160;

                        return (
                          <g>
                            {/* Vertical anchor at previous alignment start */}
                            <line
                              x1={xStart}
                              y1={6}
                              x2={xStart}
                              y2={92}
                              stroke="#cbd5e1"
                              strokeWidth="1.6"
                              strokeDasharray="3 3"
                            />

                            {/* Lane 1 (y=28): BC candidate arrow */}
                            <line
                              x1={xStart}
                              y1={28}
                              x2={bcEnd}
                              y2={28}
                              stroke={bcWins ? '#dc2626' : '#94a3b8'}
                              strokeWidth={bcWins ? 3 : 1.8}
                              strokeDasharray={bcWins ? undefined : '5 3'}
                              markerEnd={bcWins ? 'url(#bm-bc-arrow)' : 'url(#bm-muted-arrow)'}
                            />
                            <text
                              x={bcFlipLeft ? xStart - 10 : bcEnd + 12}
                              y={28}
                              textAnchor={bcFlipLeft ? 'end' : 'start'}
                              dominantBaseline="central"
                              fontSize="15"
                              fontWeight={bcWins ? '700' : '500'}
                              fill={bcWins ? '#b91c1c' : '#64748b'}
                            >
                              BC 右移 +{bcShift}
                              {bcWins && variant === 'bm-bc-gs' ? '（胜出）' : ''}
                            </text>

                            {/* Lane 2 (y=70): GS candidate arrow */}
                            <line
                              x1={xStart}
                              y1={70}
                              x2={gsEnd}
                              y2={70}
                              stroke={gsWins ? '#1d4ed8' : '#94a3b8'}
                              strokeWidth={gsWins ? 3 : 1.8}
                              strokeDasharray={gsWins ? undefined : '5 3'}
                              markerEnd={gsWins ? 'url(#bm-gs-arrow)' : 'url(#bm-muted-arrow)'}
                            />
                            <text
                              x={gsFlipLeft ? xStart - 10 : gsEnd + 12}
                              y={70}
                              textAnchor={gsFlipLeft ? 'end' : 'start'}
                              dominantBaseline="central"
                              fontSize="15"
                              fontWeight={gsWins ? '700' : '500'}
                              fill={gsWins ? '#1d4ed8' : '#64748b'}
                            >
                              GS 右移 +{gsShift}
                              {variant === 'bm-bc'
                                ? '（未启用）'
                                : gsWins
                                  ? '（胜出）'
                                  : ''}
                            </text>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>

                  {/* Aligned Pattern Tape P */}
                  <div
                    className="relative transition-all duration-250"
                    style={{ paddingLeft: Math.max(0, step.align) * COL_STEP }}
                  >
                    <div className="flex items-start">
                      {step.pattern.map((ch, pIdx) => {
                        const isMatchedSuffix =
                          step.phase === 'found'
                            ? true
                            : step.phase === 'mismatch-shift'
                              ? false
                              : pIdx > step.j;
                        const isJustMatched =
                          step.phase === 'match-char' && step.activePatIdx === pIdx;
                        const isNextCompare =
                          step.phase !== 'found' &&
                          step.phase !== 'not-found' &&
                          pIdx === step.j;

                        let pCls = 'bg-white text-[var(--ink-primary)] border-blue-300';
                        if (step.phase === 'found') {
                          pCls = 'bg-blue-600 text-white border-blue-700 shadow-xs';
                        } else if (isJustMatched) {
                          pCls = 'bg-blue-600 text-white border-blue-700 ring-3 ring-blue-300';
                        } else if (isMatchedSuffix) {
                          pCls = 'bg-blue-100 text-blue-950 border-blue-500';
                        } else if (isNextCompare) {
                          pCls = 'bg-red-50 text-red-950 border-red-500 ring-2 ring-red-300';
                        }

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
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom PointerArrow for j */}
                  <div className="relative h-14 mt-1">
                    {step.phase !== 'found' &&
                      step.phase !== 'not-found' &&
                      step.j >= 0 &&
                      step.j < patLen &&
                      step.align + step.j < maxAlignSpan && (
                        <div
                          className="absolute top-0 flex justify-center transition-all duration-200"
                          style={{ left: (step.align + step.j) * COL_STEP, width: CELL_W }}
                        >
                          <PointerArrow label={`← j = ${step.j}`} direction="up" tone="amber" />
                        </div>
                      )}
                  </div>
                </div>
              </div>

              {/* Precomputed Tables: bc[], ss[], gs[] */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4">
                {/* bc[] table */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      坏字符表 <code className="font-mono text-blue-800">bc[]</code>
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">其余字符均为 -1</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {step.bcEntries.map((entry) => {
                      const isActive =
                        step.phase === 'mismatch-shift' && step.badChar === entry.char;
                      return (
                        <div
                          key={entry.char}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm ${
                            isActive
                              ? 'border-red-500 bg-red-50 text-red-900 font-bold'
                              : 'border-[var(--border-soft)] bg-[#f8fbff] text-[var(--ink-primary)]'
                          }`}
                        >
                          <span>&apos;{entry.char}&apos;</span>
                          <ArrowRight className="h-3 w-3 text-[var(--ink-muted)]" />
                          <span className="font-bold text-blue-800">{entry.lastIndex}</span>
                        </div>
                      );
                    })}
                    {step.phase === 'mismatch-shift' && step.bcVal === -1 && step.badChar && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-50 px-2.5 py-1.5 font-mono text-sm font-bold text-red-900">
                        <span>&apos;{step.badChar}&apos;</span>
                        <ArrowRight className="h-3 w-3" />
                        <span>-1</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* ss[] and gs[] table */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2.5 overflow-x-auto">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      极长匹配后缀表 <code className="font-mono text-blue-800">ss[]</code> 与好后缀表{' '}
                      <code className="font-mono text-blue-800">gs[]</code>
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {variant === 'bm-bc' ? '当前仅展示供对照' : '失配时查 gs[j]'}
                    </span>
                  </div>
                  <table className="w-full text-center font-mono text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                        <th className="py-1.5 px-2 text-left font-sans text-xs whitespace-nowrap">下标 j</th>
                        {step.pattern.map((_, idx) => (
                          <th key={idx} className="py-1.5 px-1.5 font-semibold">
                            {idx}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)]">
                      <tr>
                        <td className="py-1.5 px-2 text-left font-sans text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                          P[j]
                        </td>
                        {step.pattern.map((ch, idx) => (
                          <td key={idx} className="py-1.5 px-1.5 font-bold text-[var(--ink-primary)]">
                            {ch}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-1.5 px-2 text-left font-sans text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                          ss[j]
                        </td>
                        {step.ss.map((val, idx) => (
                          <td key={idx} className="py-1.5 px-1.5 text-[var(--ink-secondary)]">
                            {val}
                          </td>
                        ))}
                      </tr>
                      <tr className={variant === 'bm-bc' ? 'opacity-65' : ''}>
                        <td className="py-1.5 px-2 text-left font-sans text-xs font-semibold text-blue-900 whitespace-nowrap">
                          gs[j]
                        </td>
                        {step.gs.map((val, idx) => {
                          const isQueried =
                            step.phase === 'mismatch-shift' && step.activePatIdx === idx;
                          return (
                            <td
                              key={idx}
                              className={`py-1.5 px-1.5 font-bold ${
                                isQueried
                                  ? 'bg-blue-100 text-blue-950 rounded'
                                  : 'text-blue-800'
                              }`}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Step caption */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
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
            title={
              variant === 'bm-bc'
                ? '参考代码：match_BM_BC（仅坏字符策略）'
                : '参考代码：match_BM（坏字符 + 好后缀完整版）'
            }
            lines={BM_CODE[variant]}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            在日常文本检索中，绝大多数对齐位置都会在比对第一个字符时就失配。Boyer-Moore 算法抓住了这一现象，提出「以终为始」的扫描方向：对每一个对齐位置，<strong>从模式串的最右端自后向前逐个比对</strong>。这样做的好处在于，一旦最右侧的字符失配且该文本字符根本没有出现在模式串里，就可以一次性把整个模式串整体向右推进 <MathFormula tex="m" /> 格，连中间的 <MathFormula tex="m - 1" /> 个文本字符都不必查看。
          </p>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              一、坏字符策略（BC）：为何只记录最右出现位置？
            </h3>
            <p className="leading-8">
              预处理阶段用“画家算法”从左到右扫一遍模式串，把每个字符在 <MathFormula tex="P" /> 中<strong>最靠右的出现下标</strong>记录在一维表 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">bc[]</code> 中（未出现者记为 <MathFormula tex="-1" />）。之所以不记录“每个位置 <MathFormula tex="j" /> 左侧最近的同名字符”，是为了把表空间从二维 <MathFormula tex="O(m \cdot |\Sigma|)" /> 压缩至一维 <MathFormula tex="O(|\Sigma|)" />。这一空间权衡带来的副作用是：当坏字符 <MathFormula tex="T[i]" /> 的最靠右位置恰巧落在 <MathFormula tex="j" /> 的右侧（<MathFormula tex="\text{bc}[T[i]] > j" />）时，位移差 <MathFormula tex="j - \text{bc}[T[i]]" /> 会变成负数或零（若照搬将导致模式串倒退）。因此在仅用 BC 时必须取 <MathFormula tex="\max(1,\, j - \text{bc}[T[i]])" /> 保底右移 1 格；在完整 BM 中则与好后缀位移取大值 <MathFormula tex="\max(j - \text{bc}[T[i]],\, \text{gs}[j])" />，由好后缀兜底接管。
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              二、极长匹配后缀表 ss[] 与好后缀策略（GS）的两类情形
            </h3>
            <p className="leading-8">
              为了在 <MathFormula tex="O(m)" /> 时间内构造好后缀位移表 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">gs[]</code>，先定义辅助数组 <MathFormula tex="\text{ss}[j]" />：它表示<strong>以 <MathFormula tex="P[j]" /> 结尾的子串与整个模式串 <MathFormula tex="P" /> 后缀的最长公共后缀长度</strong>（即满足 <MathFormula tex="P(j-s,\, j] = P(m-1-s,\, m-1]" /> 的最大 <MathFormula tex="s" />）。
              当失配发生在 <MathFormula tex="P[j]" /> 时，其右侧的 <MathFormula tex="U = P(j,\, m)" /> 是已经验证匹配的“好后缀”，<code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">gs[j]</code> 按优先级覆盖两类合法对齐：
            </p>
            <ul className="list-disc pl-6 space-y-2 text-[var(--ink-secondary)]">
              <li>
                <strong>情形 1（完整匹配好后缀 U 且前导字符相异）：</strong>在模式串内部找到某个位置 <MathFormula tex="k" />，使得以 <MathFormula tex="P[k]" /> 结尾的极长匹配后缀恰好等于好后缀长度（即 <MathFormula tex="\text{ss}[k] = m - 1 - j" /> 且前导字符 <MathFormula tex="P[k - \text{ss}[k]] \neq P[j]" />），直接把该子串右移 <MathFormula tex="m - 1 - k" /> 格对齐到 <MathFormula tex="U" />，同时避免同一字符再次失配。
              </li>
              <li>
                <strong>情形 2（退而求其次，用模式串真前缀对齐好后缀的后缀）：</strong>若 <MathFormula tex="P" /> 中不存在满足情形 1 的完整副本，则寻找最长的真前缀（满足 <MathFormula tex="\text{ss}[k] = k + 1" />）来匹配好后缀 <MathFormula tex="U" /> 的一段后缀，向右滑动 <MathFormula tex="m - 1 - k" /> 格；若连这样的前缀也没有，则可安全跨越整个模式串长度 <MathFormula tex="m" />。
              </li>
            </ul>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                交互实验：字符集规模与匹配概率 λ = 1/s 性能相图
              </h3>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                不同串匹配算法谁更快，核心取决于单次字符比对碰巧相等的概率 <MathFormula tex="\lambda = 1 / |\Sigma|" />。下方曲线由四种算法在长度为 900 的测试串上实测生成（纵轴为对数刻度的「平均每文本字符比对次数」），切换字母表规模 <MathFormula tex="s" /> 与模式串长度 <MathFormula tex="m" />，观察 BM-BC 如何从 <MathFormula tex="O(n/m)" /> 攀升至 <MathFormula tex="O(nm)" />，而 BM-BC+GS 全程稳居最优。
              </p>
            </div>
          </div>

          {/* Interactive Controls: Alphabet size s & Pattern length m */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[var(--ink-primary)]">
                选择字母表规模 <MathFormula tex="s = |\Sigma|" />（高亮对应垂直相区）
              </div>
              <div className="flex flex-wrap gap-2">
                {ALPHABET_OPTIONS.map((opt) => (
                  <button
                    key={opt.s}
                    type="button"
                    onClick={() => setSelectedAlphabet(opt.s)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      selectedAlphabet === opt.s
                        ? 'border-blue-600 bg-blue-700 text-white font-semibold'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                  <SlidersHorizontal className="h-4 w-4 text-[var(--algo-accent)]" />
                  模式串长度 <MathFormula tex={`m = ${benchPatternLen}`} />
                </span>
                <span className="font-mono text-xs text-blue-800">
                  理论亚线性下界 1/m = {(1 / benchPatternLen).toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={24}
                step={2}
                value={benchPatternLen}
                onChange={(e) => setBenchPatternLen(Number(e.target.value))}
                className="w-full h-2 accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>m = 4</span>
                <span>m = 12</span>
                <span>m = 24</span>
              </div>
            </div>
          </div>

          {/* Empirical Phase Diagram SVG (780x360, 15px labels, 25px label spacing) */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-sm">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 rounded bg-slate-500 inline-block" />
                  <span className="text-[var(--ink-secondary)]">BF 蛮力</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 rounded bg-blue-400 inline-block" />
                  <span className="text-[var(--ink-secondary)]">KMP（平直线性线）</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 rounded bg-red-600 inline-block" />
                  <span className="text-[var(--ink-secondary)]">BM-BC（右端急剧上扬）</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-5 rounded bg-blue-700 inline-block" />
                  <span className="font-semibold text-blue-900">BM-BC+GS（全谱最优）</span>
                </span>
              </div>
              <span className="font-mono text-xs text-[var(--ink-muted)]">
                横轴：单次匹配概率 λ ∈ (0, 1] · 纵轴：每字符比对次数（对数刻度）
              </span>
            </div>

            <svg
              width={phaseChart.W}
              height={phaseChart.H}
              viewBox={`0 0 ${phaseChart.W} ${phaseChart.H}`}
              className="mx-auto max-w-full"
            >
              {/* Shaded lambda regime bands */}
              {[
                { x1: 0, x2: 1 / 26, fill: '#2563eb', opacity: 0.18 },
                { x1: 1 / 26, x2: 1 / 10, fill: '#2563eb', opacity: 0.13 },
                { x1: 1 / 10, x2: 1 / 4, fill: '#2563eb', opacity: 0.09 },
                { x1: 1 / 4, x2: 0.5, fill: '#2563eb', opacity: 0.055 },
                { x1: 0.5, x2: 1.0, fill: '#dc2626', opacity: 0.045 },
              ].map((band, i) => (
                <rect
                  key={i}
                  x={phaseChart.toX(band.x1)}
                  y={phaseChart.padT}
                  width={phaseChart.toX(band.x2) - phaseChart.toX(band.x1)}
                  height={phaseChart.plotH}
                  fill={band.fill}
                  opacity={band.opacity}
                />
              ))}

              {/* Reference horizontal complexity tiers */}
              {[
                { y: phaseChart.quadY, label: 'O(n·m)', color: '#dc2626' },
                { y: phaseChart.linearY, label: 'O(n+m)', color: '#2563eb' },
                { y: phaseChart.sublinearY, label: 'O(n/m)', color: '#1d4ed8' },
              ].map((ref) => (
                <g key={ref.label}>
                  <line
                    x1={phaseChart.padL}
                    y1={ref.y}
                    x2={phaseChart.W - phaseChart.padR}
                    y2={ref.y}
                    stroke={ref.color}
                    strokeWidth="1.3"
                    strokeDasharray="5 4"
                    opacity={0.48}
                  />
                  <text
                    x={phaseChart.padL - 12}
                    y={ref.y + 5}
                    textAnchor="end"
                    fontSize="15"
                    fontWeight="700"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill={ref.color}
                  >
                    {ref.label}
                  </text>
                </g>
              ))}

              {/* Selected alphabet vertical highlight line */}
              {selectedPoint && (() => {
                const selX = phaseChart.toX(selectedPoint.lambda);
                const pillW = 128;
                const pillX = Math.min(phaseChart.W - phaseChart.padR - pillW, Math.max(phaseChart.padL, selX - pillW / 2));
                return (
                  <g>
                    <line
                      x1={selX}
                      y1={phaseChart.padT}
                      x2={selX}
                      y2={phaseChart.padT + phaseChart.plotH}
                      stroke="#1d4ed8"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                    />
                    <rect
                      x={pillX}
                      y={4}
                      width={pillW}
                      height={26}
                      rx={6}
                      fill="#1d4ed8"
                    />
                    <text
                      x={pillX + pillW / 2}
                      y={17}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="14"
                      fontWeight="700"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      当前 s = {selectedAlphabet}
                    </text>
                  </g>
                );
              })()}

              {/* Axes */}
              <line
                x1={phaseChart.padL}
                y1={phaseChart.padT}
                x2={phaseChart.padL}
                y2={phaseChart.padT + phaseChart.plotH}
                stroke="#334866"
                strokeWidth="1.6"
              />
              <line
                x1={phaseChart.padL}
                y1={phaseChart.padT + phaseChart.plotH}
                x2={phaseChart.W - phaseChart.padR}
                y2={phaseChart.padT + phaseChart.plotH}
                stroke="#334866"
                strokeWidth="1.6"
              />

              {/* X-axis ticks */}
              {[
                { v: 0, lbl: '0' },
                { v: 0.25, lbl: '0.25 (DNA)' },
                { v: 0.5, lbl: '0.5 (二进制)' },
                { v: 1.0, lbl: '1.0' },
              ].map((tick) => (
                <g key={tick.v}>
                  <line
                    x1={phaseChart.toX(tick.v)}
                    y1={phaseChart.padT + phaseChart.plotH}
                    x2={phaseChart.toX(tick.v)}
                    y2={phaseChart.padT + phaseChart.plotH + 6}
                    stroke="#334866"
                    strokeWidth="1.4"
                  />
                  <text
                    x={phaseChart.toX(tick.v)}
                    y={phaseChart.padT + phaseChart.plotH + 26}
                    textAnchor="middle"
                    fontSize="15"
                    fill="#334866"
                  >
                    {tick.lbl}
                  </text>
                </g>
              ))}

              {/* 4 Empirical Curves */}
              <polyline points={phaseChart.pathBF} fill="none" stroke="#64748b" strokeWidth="2.5" />
              <polyline points={phaseChart.pathKMP} fill="none" stroke="#60a5fa" strokeWidth="2.8" />
              <polyline points={phaseChart.pathBC} fill="none" stroke="#dc2626" strokeWidth="3" />
              <polyline points={phaseChart.pathBCGS} fill="none" stroke="#1d4ed8" strokeWidth="3.4" />

              {/* Data point markers */}
              {lambdaBench.map((pt, idx) => {
                const cx = phaseChart.toX(pt.lambda);
                const isSel = pt.alphabetSize === selectedAlphabet;
                return (
                  <g key={idx}>
                    <circle cx={cx} cy={phaseChart.toY(pt.bfPerChar)} r={isSel ? 5.5 : 3.2} fill="#64748b" />
                    <circle cx={cx} cy={phaseChart.toY(pt.kmpPerChar)} r={isSel ? 5.5 : 3.2} fill="#60a5fa" />
                    <circle cx={cx} cy={phaseChart.toY(pt.bmBcPerChar)} r={isSel ? 5.5 : 3.2} fill="#dc2626" />
                    <circle cx={cx} cy={phaseChart.toY(pt.bmBcGsPerChar)} r={isSel ? 6 : 3.8} fill="#1d4ed8" />
                  </g>
                );
              })}

              {/* Non-overlapping right-side curve labels with >= 25px vertical separation */}
              {(() => {
                const last = lambdaBench[lambdaBench.length - 1];
                if (!last) return null;
                const xLbl = phaseChart.W - phaseChart.padR + 12;
                const rawYs = [
                  { name: 'BF', y: phaseChart.toY(last.bfPerChar), color: '#475569' },
                  { name: 'BM-BC', y: phaseChart.toY(last.bmBcPerChar), color: '#b91c1c' },
                  { name: 'KMP', y: phaseChart.toY(last.kmpPerChar), color: '#2563eb' },
                  { name: 'BM-BC+GS', y: phaseChart.toY(last.bmBcGsPerChar), color: '#1d4ed8' },
                ].sort((a, b) => a.y - b.y);
                const minSep = 25;
                for (let i = 1; i < rawYs.length; i++) {
                  if (rawYs[i].y - rawYs[i - 1].y < minSep) {
                    rawYs[i].y = rawYs[i - 1].y + minSep;
                  }
                }
                const maxBottom = phaseChart.padT + phaseChart.plotH + 4;
                if (rawYs[rawYs.length - 1].y > maxBottom) {
                  const shiftUp = rawYs[rawYs.length - 1].y - maxBottom;
                  for (const item of rawYs) item.y -= shiftUp;
                }
                return rawYs.map((item) => (
                  <text
                    key={item.name}
                    x={xLbl}
                    y={item.y + 5}
                    fontSize="15"
                    fontWeight="700"
                    fill={item.color}
                  >
                    {item.name}
                  </text>
                ));
              })()}
            </svg>
          </div>

          {/* Selected Alphabet Live Readout Table */}
          {selectedPoint && (
            <div className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                      <th className="py-2 pr-4 font-semibold">当前参数</th>
                      <th className="py-2 pr-4 font-semibold">BF 蛮力</th>
                      <th className="py-2 pr-4 font-semibold">改进 KMP</th>
                      <th className="py-2 pr-4 font-semibold">BM-BC</th>
                      <th className="py-2 font-semibold text-blue-900">BM-BC+GS</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-2.5 pr-4 font-mono text-sm">
                        s = {selectedAlphabet}（λ = {selectedPoint.lambda.toFixed(3)}），m = {benchPatternLen}
                      </td>
                      <td className="py-2.5 pr-4 font-mono">{selectedPoint.bfPerChar.toFixed(2)} 次/字符</td>
                      <td className="py-2.5 pr-4 font-mono text-blue-600">
                        {selectedPoint.kmpPerChar.toFixed(2)} 次/字符
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-red-700">
                        {selectedPoint.bmBcPerChar.toFixed(2)} 次/字符
                      </td>
                      <td className="py-2.5 font-mono font-bold text-blue-800">
                        {selectedPoint.bmBcGsPerChar.toFixed(2)} 次/字符
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/45 px-4 py-3 text-sm sm:text-base leading-7 text-blue-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-1 text-blue-700" />
                <span>
                  {selectedAlphabet >= 10
                    ? `在较大字母表（s = ${selectedAlphabet}）下，单次比对碰巧相等的概率仅 ${(selectedPoint.lambda * 100).toFixed(1)}%，BM-BC 与 BM-BC+GS 的每字符平均比对数均显著低于 1（接近 1/m = ${(1 / benchPatternLen).toFixed(2)}），且模式串越长跳过越多。`
                    : `当字母表缩小到 s = ${selectedAlphabet}（λ = ${selectedPoint.lambda.toFixed(2)}）时，相同字符频繁出现，仅靠坏字符表已经很难跨出长步；继续向右端趋近 λ → 1 时，BM-BC 会越过 KMP 曲线向 O(nm) 恶化，而结合好后缀的 BM-BC+GS 始终保持在线性安全区下方。`}
                </span>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
