import { useMemo, useState } from 'react';
import { Search, Plus, Trash2, Dice5, BarChart3, ArrowUpLeft, ShieldAlert } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  DEFAULT_SKIPLIST_DATA,
  SKIPLIST_INSERT_CODE,
  SKIPLIST_REMOVE_CODE,
  SKIPLIST_SEARCH_CODE,
  generateSkipListTrace,
  simulateSkipListTowers,
  type SkipListData,
  type SkipListPathSegment,
  type SkipListTowerSnap,
} from '../algorithms/skipListTrace';

type SkipOpSpec =
  | { type: 'search'; key: number }
  | { type: 'insert'; key: number; heightMode: 'coin' | 'manual'; manualHeight?: number; seed?: number }
  | { type: 'remove'; key: number };

interface SkipPreset {
  id: string;
  label: string;
  data: SkipListData;
  op: SkipOpSpec;
}

const SKIPLIST_PRESETS: SkipPreset[] = [
  {
    id: 'search-classic',
    label: '多层查找 search(10)',
    data: DEFAULT_SKIPLIST_DATA,
    op: { type: 'search', key: 10 },
  },
  {
    id: 'insert-grow',
    label: '建塔并扩充顶层 insert(11)（高 6）',
    data: DEFAULT_SKIPLIST_DATA,
    op: { type: 'insert', key: 11, heightMode: 'manual', manualHeight: 6 },
  },
  {
    id: 'remove-cleanup',
    label: '删最高塔并回收空顶层 remove(13)',
    data: DEFAULT_SKIPLIST_DATA,
    op: { type: 'remove', key: 13 },
  },
];

type ProofTab = 'space' | 'height' | 'backward';

const BRICK_W = 52;
const BRICK_H = 36;
const COL_STEP = 86;
const ROW_STEP = 56;

function renderSkipListSvg(
  towers: SkipListTowerSnap[],
  maxLevel: number,
  activeCol: number | null,
  activeLevel: number | null,
  peekCol: number | null,
  pathSegments: SkipListPathSegment[],
) {
  const padLeft = 76;
  const padRight = 44;
  const padTop = 44;
  const padBottom = 48;

  const width = Math.max(600, padLeft + Math.max(1, towers.length - 1) * COL_STEP + BRICK_W + padRight);
  const height = Math.max(240, padTop + Math.max(1, maxLevel) * ROW_STEP + padBottom);

  const colCenterX = (col: number) => padLeft + col * COL_STEP + BRICK_W / 2;
  const levelCenterY = (lv: number) => padTop + (maxLevel - 1 - lv) * ROW_STEP + BRICK_H / 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      style={{ maxHeight: '480px' }}
    >
      <defs>
        <marker id="sl-link-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94a3b8" />
        </marker>
        <marker id="sl-right-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
        </marker>
        <marker id="sl-down-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
        </marker>
        <marker id="sl-new-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
        </marker>
        <marker id="sl-unlink-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
        </marker>
      </defs>

      {/* Level guide bands & S_h rail labels */}
      {Array.from({ length: maxLevel }, (_, lv) => {
        const cy = levelCenterY(lv);
        return (
          <g key={`lv-${lv}`}>
            <line
              x1={padLeft - 10}
              y1={cy}
              x2={width - padRight + 10}
              y2={cy}
              stroke="#e2e8f0"
              strokeWidth="1.2"
            />
            <text
              x={padLeft - 20}
              y={cy + 5}
              textAnchor="end"
              fontSize="15"
              fontWeight="700"
              fill={activeLevel === lv ? '#1d4ed8' : '#64748b'}
              fontFamily="Consolas, 'SimSun', monospace"
            >
              S
              <tspan dy="3.5" fontSize="12">
                {lv}
              </tspan>
            </text>
          </g>
        );
      })}

      {/* Vertical tower spines */}
      {towers.map((t) => {
        if (t.height <= 1) return null;
        const cx = colCenterX(t.colIndex);
        const yTop = levelCenterY(t.height - 1);
        const yBot = levelCenterY(0);
        return (
          <line
            key={`spine-${t.colIndex}`}
            x1={cx}
            y1={yTop}
            x2={cx}
            y2={yBot}
            stroke={t.isSentinel ? '#cbd5e1' : '#94a3b8'}
            strokeWidth="2.8"
          />
        );
      })}

      {/* Base horizontal Brick links on each level */}
      {towers.map((t) =>
        t.succCols.map((succCol, lv) => {
          if (succCol === null) return null;
          const x1 = colCenterX(t.colIndex) + BRICK_W / 2 + 1;
          const x2 = colCenterX(succCol) - BRICK_W / 2 - 4;
          const cy = levelCenterY(lv);
          return (
            <line
              key={`base-${t.colIndex}-${lv}-${succCol}`}
              x1={x1}
              y1={cy}
              x2={x2}
              y2={cy}
              stroke="#cbd5e1"
              strokeWidth="1.8"
              markerEnd="url(#sl-link-arr)"
            />
          );
        }),
      )}

      {/* Active path segments (search right hops, drops, new links, unlink bypass) */}
      {pathSegments.map((seg, idx) => {
        if (seg.kind === 'right') {
          const x1 = colCenterX(seg.fromCol) + BRICK_W / 2 + 1;
          const x2 = colCenterX(seg.toCol) - BRICK_W / 2 - 5;
          const cy = levelCenterY(seg.fromLevel) - 5;
          return (
            <line
              key={`seg-${idx}`}
              x1={x1}
              y1={cy}
              x2={x2}
              y2={cy}
              stroke="#1d4ed8"
              strokeWidth="3"
              markerEnd="url(#sl-right-arr)"
            />
          );
        }
        if (seg.kind === 'down') {
          const cx = colCenterX(seg.fromCol);
          const y1 = levelCenterY(seg.fromLevel) + BRICK_H / 2 + 1;
          const y2 = levelCenterY(seg.toLevel) - BRICK_H / 2 - 5;
          return (
            <line
              key={`seg-${idx}`}
              x1={cx}
              y1={y1}
              x2={cx}
              y2={y2}
              stroke="#dc2626"
              strokeWidth="3"
              markerEnd="url(#sl-down-arr)"
            />
          );
        }
        if (seg.kind === 'link-new') {
          const x1 = colCenterX(seg.fromCol) + BRICK_W / 2 + 1;
          const x2 = colCenterX(seg.toCol) - BRICK_W / 2 - 5;
          const cy = levelCenterY(seg.fromLevel) - 5;
          return (
            <line
              key={`seg-${idx}`}
              x1={x1}
              y1={cy}
              x2={x2}
              y2={cy}
              stroke="#2563eb"
              strokeWidth="2.8"
              markerEnd="url(#sl-new-arr)"
            />
          );
        }
        // unlink bypass arc
        const x1 = colCenterX(seg.fromCol) + BRICK_W / 2;
        const x2 = colCenterX(seg.toCol) - BRICK_W / 2 - 4;
        const cy = levelCenterY(seg.fromLevel);
        const mx = (x1 + x2) / 2;
        return (
          <path
            key={`seg-${idx}`}
            d={`M ${x1} ${cy - 5} Q ${mx} ${cy - 26} ${x2} ${cy - 5}`}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.6"
            strokeDasharray="6 3"
            markerEnd="url(#sl-unlink-arr)"
          />
        );
      })}

      {/* Bricks */}
      {towers.map((t) => {
        const cx = colCenterX(t.colIndex);
        return Array.from({ length: t.height }, (_, lv) => {
          const cy = levelCenterY(lv);
          const x = cx - BRICK_W / 2;
          const y = cy - BRICK_H / 2;
          const isCurrent = activeCol === t.colIndex && activeLevel === lv;
          const isPeek =
            peekCol === t.colIndex &&
            activeLevel !== null &&
            (lv === activeLevel + 1 || (activeLevel === 0 && lv === 0));
          const isTopBrick = !t.isSentinel && lv === t.height - 1;

          let fill = t.isSentinel ? '#f1f5f9' : '#ffffff';
          let stroke = t.isSentinel ? '#94a3b8' : '#475569';
          let textColor = t.isSentinel ? '#475569' : '#0f172a';

          if (t.status === 'found') {
            fill = '#eff6ff';
            stroke = '#2563eb';
            textColor = '#1e3a8a';
          } else if (t.status === 'new-tower') {
            fill = '#eff6ff';
            stroke = '#2563eb';
            textColor = '#1e3a8a';
          } else if (t.status === 'removing') {
            fill = '#fef2f2';
            stroke = '#dc2626';
            textColor = '#b91c1c';
          }

          if (isCurrent) {
            fill = '#1d4ed8';
            stroke = '#1e3a8a';
            textColor = '#ffffff';
          } else if (isPeek) {
            fill = '#fef2f2';
            stroke = '#dc2626';
            textColor = '#b91c1c';
          }

          return (
            <g key={`b-${t.colIndex}-${lv}`}>
              <rect
                x={x}
                y={y}
                width={BRICK_W}
                height={BRICK_H}
                rx="8"
                fill={fill}
                stroke={stroke}
                strokeWidth={isCurrent ? 3 : isPeek ? 2.6 : 2}
              />
              {/* Bold, unmistakable tower-top cap bar */}
              {isTopBrick && (
                <line
                  x1={x + 6}
                  y1={y + 3}
                  x2={x + BRICK_W - 6}
                  y2={y + 3}
                  stroke={isCurrent ? '#bfdbfe' : '#1d4ed8'}
                  strokeWidth="3.8"
                  strokeLinecap="round"
                />
              )}
              <text
                x={cx}
                y={cy + 6}
                textAnchor="middle"
                fontSize="16"
                fontWeight="700"
                fill={textColor}
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {t.label}
              </text>

              {/* Small "> e" hint badge when peekCol blocks horizontal advance */}
              {isPeek && (
                <g transform={`translate(${cx}, ${y - 12})`}>
                  <rect
                    x="-22"
                    y="-10"
                    width="44"
                    height="20"
                    rx="6"
                    fill="#dc2626"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontSize="12.5"
                    fontWeight="700"
                    fill="#ffffff"
                    fontFamily="Consolas, 'SimSun', monospace"
                  >
                    {t.isSentinel ? '尾哨' : '> e'}
                  </text>
                </g>
              )}
            </g>
          );
        });
      })}

      {/* Bottom tower height labels */}
      {towers.map((t) => {
        const cx = colCenterX(t.colIndex);
        const yBot = levelCenterY(0) + BRICK_H / 2 + 24;
        return (
          <text
            key={`lbl-${t.colIndex}`}
            x={cx}
            y={yBot}
            textAnchor="middle"
            fontSize="14"
            fontWeight="600"
            fill="#475569"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            {t.isSentinel ? (t.key === '-inf' ? 'head' : 'tail') : `h=${t.height}`}
          </text>
        );
      })}
    </svg>
  );
}

export function SkipListModule() {
  const [activePresetId, setActivePresetId] = useState<string>(SKIPLIST_PRESETS[0].id);
  const [baseData, setBaseData] = useState<SkipListData>(SKIPLIST_PRESETS[0].data);
  const [activeOp, setActiveOp] = useState<SkipOpSpec>(SKIPLIST_PRESETS[0].op);
  const [inputKey, setInputKey] = useState('7');
  const [heightMode, setHeightMode] = useState<'coin' | 'manual'>('coin');
  const [manualHeight, setManualHeight] = useState(3);
  const [coinSeed, setCoinSeed] = useState(42);

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);

  // Proof Lab states
  const [proofTab, setProofTab] = useState<ProofTab>('space');
  const [probP, setProbP] = useState<0.25 | 0.5 | 0.67>(0.5);
  const [simSeed, setSimSeed] = useState(101);
  const [boundN, setBoundN] = useState(10000);
  const [boundC, setBoundC] = useState(3);
  const [backwardTargetIdx, setBackwardTargetIdx] = useState(5);

  const traceResult = useMemo(
    () => generateSkipListTrace(baseData, activeOp),
    [baseData, activeOp],
  );

  const steps = traceResult.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const handleSelectPreset = (preset: SkipPreset) => {
    setIsPlaying(false);
    setActivePresetId(preset.id);
    setBaseData(preset.data);
    setActiveOp(preset.op);
    setStepIndex(0);
  };

  const handleLiveOp = (type: 'search' | 'insert' | 'remove') => {
    const parsed = Number.parseInt(inputKey.trim(), 10);
    if (Number.isNaN(parsed)) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    setBaseData(traceResult.finalData);
    if (type === 'insert') {
      const nextSeed = coinSeed + 19;
      setCoinSeed(nextSeed);
      setActiveOp({
        type: 'insert',
        key: parsed,
        heightMode,
        manualHeight,
        seed: nextSeed,
      });
    } else {
      setActiveOp({ type, key: parsed });
    }
    setStepIndex(0);
  };

  // Monte Carlo simulation (500 towers)
  const simResult = useMemo(() => simulateSkipListTowers(500, probP, simSeed), [probP, simSeed]);

  // High-probability height bound calculations
  const heightBoundStats = useMemo(() => {
    const logBase = Math.log(boundN) / Math.log(1 / probP);
    const threshold = boundC * logBase;
    const singleProb = Math.pow(probP, threshold);
    const unionProb = boundN * singleProb;
    return { logBase, threshold, unionProb };
  }, [boundN, boundC, probP]);

  // Backward-climbing trace on DEFAULT_SKIPLIST_DATA
  const backwardDemo = useMemo(() => {
    const entries = DEFAULT_SKIPLIST_DATA.entries;
    const maxH = Math.max(...entries.map((e) => e.height));
    const clampedIdx = Math.max(0, Math.min(entries.length - 1, backwardTargetIdx));
    const towers = [
      { col: 0, label: '-∞', height: maxH, isSentinel: true },
      ...entries.map((e, i) => ({
        col: i + 1,
        label: String(e.key),
        height: e.height,
        isSentinel: false,
      })),
    ];

    const climbMoves: {
      fromCol: number;
      fromLv: number;
      toCol: number;
      toLv: number;
      kind: 'up' | 'left';
    }[] = [];

    let curCol = clampedIdx + 1;
    let curLv = 0;
    let leftSteps = 0;
    let upSteps = 0;

    while (curCol > 0 && curLv < maxH) {
      if (towers[curCol].height > curLv + 1) {
        climbMoves.push({
          fromCol: curCol,
          fromLv: curLv,
          toCol: curCol,
          toLv: curLv + 1,
          kind: 'up',
        });
        curLv += 1;
        upSteps += 1;
      } else {
        let prevCol = curCol - 1;
        while (prevCol > 0 && towers[prevCol].height <= curLv) {
          prevCol -= 1;
        }
        climbMoves.push({
          fromCol: curCol,
          fromLv: curLv,
          toCol: prevCol,
          toLv: curLv,
          kind: 'left',
        });
        curCol = prevCol;
        leftSteps += 1;
      }
    }

    return { towers, maxH, targetCol: clampedIdx + 1, targetKey: entries[clampedIdx].key, climbMoves, leftSteps, upSteps };
  }, [backwardTargetIdx]);

  const codeSource =
    step?.codeSection === 'insert'
      ? SKIPLIST_INSERT_CODE
      : step?.codeSection === 'remove'
        ? SKIPLIST_REMOVE_CODE
        : SKIPLIST_SEARCH_CODE;
  const codeTitle =
    step?.codeSection === 'insert'
      ? '参考代码：Skiplist::insert（Tower / Brick，C++）'
      : step?.codeSection === 'remove'
        ? '参考代码：Skiplist::remove（Tower / Brick，C++）'
        : '参考代码：Skiplist::search（Tower / Brick，C++）';

  return (
    <AlgorithmPageShell
      sectionCode="08-D1 – D3"
      title="跳转表：多层随机塔与概率复杂度分析"
      subtitle="SkipList · Tower / Brick 架构 · 几何分布空间 · 高概率树高与倒推爬楼分析"
      coreIdea="在有序链表之上叠加多层按概率 p 逐层抽稀的快捷通道，每座关键码“塔”的高度由抛硬币随机决定而无需像平衡树那样做旋转重构。查找时从左上角哨兵塔顶层出发，同层尽量向右跨越、遇大值或尾哨兵则垂直降落一层，从而以极简的链表指针操作获得期望 O(log n) 查找时间与期望 O(n) 线性空间。"
      complexityMetrics={[
        { label: '期望查找时间', formula: 'O(\\log n)', note: '每层期望横向步数 1/p，高概率层数 O(log n)', tone: 'good' },
        { label: '期望总空间', formula: '\\frac{n}{1-p} = O(n)', note: 'p = 1/2 时总砖块数期望仅为 2n', tone: 'good' },
        { label: '高概率树高界', formula: 'P(h \\ge 3\\log_{1/p} n) \\le \\frac{1}{n^2}', note: '规模越大越几乎必然为对数高度', tone: 'good' },
        { label: '最坏单次查找', formula: 'O(n)', note: '极小概率退化，无确定性旋转开销', tone: 'warn' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Curated presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-[var(--ink-secondary)]">典型算例：</span>
              {SKIPLIST_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      active
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {step && (
              <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm">
                <span className="text-blue-800 font-semibold">横向 {step.horizontalSteps} 步</span>
                <span className="text-[var(--border-strong)]">|</span>
                <span className="text-red-700 font-semibold">纵向 {step.verticalSteps} 步</span>
                <span className="text-[var(--border-strong)]">|</span>
                <span>总层高 {step.maxLevel}</span>
              </div>
            )}
          </div>

          {/* Interactive controls including coin-flip vs manual tower height */}
          <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[var(--ink-secondary)]">交互操作：</span>
                <input
                  type="number"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  className="w-20 rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-600 focus:outline-none"
                  aria-label="目标关键码"
                />
                <button
                  type="button"
                  onClick={() => handleLiveOp('search')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:brightness-110 transition"
                >
                  <Search className="h-3.5 w-3.5" />
                  查找 search
                </button>
                <button
                  type="button"
                  onClick={() => handleLiveOp('insert')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-900 hover:bg-blue-100 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  插入 insert
                </button>
                <button
                  type="button"
                  onClick={() => handleLiveOp('remove')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-900 hover:bg-red-100 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  删除 remove
                </button>
              </div>

              {/* Height mode for insert */}
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[var(--ink-secondary)]">插入塔高策略：</span>
                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setHeightMode('coin')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      heightMode === 'coin'
                        ? 'bg-blue-700 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    <Dice5 className="h-3.5 w-3.5" />
                    随机掷硬币
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeightMode('manual')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      heightMode === 'manual'
                        ? 'bg-blue-700 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    手动指定高度
                  </button>
                </div>

                {heightMode === 'manual' && (
                  <div className="inline-flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6].map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setManualHeight(h)}
                        className={`h-7 w-7 rounded-md border font-mono text-xs font-bold transition ${
                          manualHeight === h
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)]'
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Tower/Brick SVG Canvas */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前操作：{activeOp.type}({activeOp.key})
                  </span>
                  {step.caseTag && (
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-0.5 font-mono text-xs font-bold text-blue-800">
                      {step.caseTag}
                    </span>
                  )}
                </div>

                {step.coinFlips.length > 0 && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono bg-white border border-[var(--border-soft)] rounded-full px-3 py-1">
                    <span className="text-[var(--ink-muted)]">硬币序列：</span>
                    {step.coinFlips.map((c, idx) => (
                      <span
                        key={idx}
                        className={`px-1.5 py-0.5 rounded font-bold ${
                          c === 'H' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {c === 'H' ? '正' : '反'}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                {renderSkipListSvg(
                  step.towers,
                  step.maxLevel,
                  step.activeCol,
                  step.activeLevel,
                  step.peekCol,
                  step.pathSegments,
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-soft)] text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#1d4ed8]" />
                  当前砖块与横向右跳
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#dc2626]" />
                  纵向下落一步
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-red-600 bg-red-50" />
                  探查受阻邻塔（&gt; e 或尾哨兵 +∞）
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-5 rounded bg-[#1d4ed8]" />
                  砖顶蓝帽线标记各塔塔顶
                </span>
              </div>
            </div>
          )}

          {/* Step caption */}
          {step && (
            <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 text-base leading-8 text-[var(--ink-primary)]">
              {step.caption}
            </div>
          )}

          <PlaybackBar
            stepIndex={safeIdx}
            totalSteps={steps.length}
            isPlaying={isPlaying}
            speedMs={speedMs}
            onStepChange={setStepIndex}
            onPlayingChange={setIsPlaying}
            onReset={() => setStepIndex(0)}
            onSpeedChange={setSpeedMs}
          />

          <CodePanel
            title={codeTitle}
            lines={codeSource}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* 2 Key Conceptual Difficulties */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-950">
                核心难点 1：倒推爬楼为何能把查找化为独立掷硬币？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                正向从顶层往下走时，各层跨越长度看似彼此依赖。若把完整查找路径<strong>从底层终点倒着回溯</strong>：每次站在当前砖块上，只要脚下这座塔还会向上长高（概率 <MathFormula tex="p" />），就必然直接向上爬一层；只有碰见塔顶（概率 <MathFormula tex="1-p" />）才被迫向左退一步。每一层的左退步数因此化作相互独立的几何分布试验，期望恰为 <MathFormula tex="1/p" />！
              </p>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-red-900">
                核心难点 2：Tower / Brick 如何彻底省去上下指针？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                不同于四联表需要为每个节点维护上下左右四条链，<strong>Tower / Brick</strong> 将同一关键码的所有层级收拢进一座连续的数组（Vector），下标 <code className="font-mono">h</code> 即代表层号。纵向下落一步只需执行 <code className="font-mono">h--</code>，无需任何纵向指针解引用，既省空间又提升缓存命中率。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                “塔的列表 + 砖的向量”结构如何组织数据？
              </h3>
              <p className="leading-8">
                在 <strong>Tower / Brick</strong> 设计中，整张跳转表本身只是一条按关键码有序排列的底层链表，每个链表节点是一座 <strong>Tower</strong>，塔内用一个连续数组（Vector）自底向上存放若干块 <strong>Brick</strong>。
              </p>
              <p className="leading-8">
                每块砖只需保存同层前驱 <code className="font-mono text-sm">pred</code> 与后继 <code className="font-mono text-sm">succ</code> 两个引用；纵向下落只需将数组下标 <code className="font-mono text-sm">h</code> 减 1，彻底省去了额外的上下指针与重复存放关键码的开销。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                取消严格确定性分层、改用随机抛硬币有什么好处？
              </h3>
              <p className="leading-8">
                如果硬性规定第 <MathFormula tex="k" /> 层严格每隔 <MathFormula tex="2^k" /> 个元素抽取一个节点，那么哪怕只插入或删除一个元素，后续所有塔的高度都可能需要连锁重排，维护成本退化回 <MathFormula tex="O(n)" />。
              </p>
              <p className="leading-8">
                改用独立随机抛硬币后，每座新塔的高度仅由它自己的随机试验决定，与相邻塔完全解耦：插入只需顺着前驱和后继逐层连线，删除只需自顶而下逐砖摘除并顺手清理掉变空的顶层哨兵表，代码简洁直观且天然易于并发化。
              </p>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          {/* Sub-tabs + Global promotion probability p control */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-3.5">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'space', label: '证明 1 · 期望空间与 500 塔模拟', icon: BarChart3 },
                  { id: 'height', label: '证明 2 · 高概率树高界', icon: ShieldAlert },
                  { id: 'backward', label: '证明 3 · 相邻塔顶 / 倒推爬楼', icon: ArrowUpLeft },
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

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-[var(--ink-secondary)]">晋升概率 p：</span>
              {([0.25, 0.5, 0.67] as const).map((pv) => (
                <button
                  key={pv}
                  type="button"
                  onClick={() => setProbP(pv)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs font-bold transition ${
                    probP === pv
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                  }`}
                >
                  p = {pv}
                </button>
              ))}
            </div>
          </div>

          {/* PROOF LAB 1: Expected Space & 500-Tower Monte Carlo */}
          {proofTab === 'space' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  每座塔先拥有 1 层基础砖块，之后每抛一次正面（概率 <MathFormula tex="p" />）就长高 1 层，直到抛出反面（概率 <MathFormula tex="1-p" />）停止。单座塔高服从几何分布 <MathFormula tex="P(H = k) = (1-p)p^{k-1}" />，所有 <MathFormula tex="n" /> 座塔在第 <MathFormula tex="k" /> 层的期望砖块数为 <MathFormula tex="n p^k" />，求和得到总空间期望：
                </p>
                <button
                  type="button"
                  onClick={() => setSimSeed((s) => s + 37)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-blue-50 px-3.5 py-1.5 text-sm font-medium text-blue-900 hover:bg-blue-100 transition shrink-0"
                >
                  <Dice5 className="h-4 w-4" />
                  重新随机抽样 500 座塔
                </button>
              </div>

              <MathFormula
                display
                tex="\mathbb{E}[\text{总砖块数}] \;=\; \sum_{k=0}^{\infty} n p^k \;=\; \frac{n}{1 - p} \qquad \Bigl(\text{当 } p = \tfrac{1}{2} \text{ 时恰好为 } 2n\Bigr)"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">500 座塔实测总砖块数</div>
                  <div className="mt-1 font-mono text-xl font-bold text-blue-800">
                    {simResult.totalBricks} 块（均高 {simResult.avgHeight.toFixed(2)}）
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">理论期望 n / (1 − p)</div>
                  <div className="mt-1 font-mono text-xl font-bold text-[var(--ink-primary)]">
                    {simResult.expectedBricks.toFixed(1)} 块（均高 {(1 / (1 - probP)).toFixed(2)}）
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                  <div className="text-xs text-[var(--ink-muted)]">本次 500 塔最高塔高</div>
                  <div className="mt-1 font-mono text-xl font-bold text-red-700">
                    {simResult.maxHeight} 层
                  </div>
                </div>
              </div>

              {/* Histogram SVG comparing empirical vs theoretical (660 x 240) */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)] mb-2">
                  <span className="font-semibold">500 座随机塔高度分布：实测柱形（蓝色）vs 几何分布理论期望（红色折线）</span>
                  <span className="font-mono">p = {probP}</span>
                </div>
                <svg viewBox="0 0 660 240" className="w-full h-60 block select-none">
                  <line x1="50" y1="196" x2="640" y2="196" stroke="#cbd5e1" strokeWidth="1.8" />
                  <line x1="50" y1="22" x2="50" y2="196" stroke="#cbd5e1" strokeWidth="1.8" />
                  {(() => {
                    const maxVal = Math.max(
                      1,
                      ...simResult.histogram.map((d) => Math.max(d.count, d.expected)),
                    );
                    const stepW = (640 - 62) / simResult.histogram.length;
                    const barW = Math.min(40, stepW * 0.62);
                    const linePts = simResult.histogram
                      .map((d, idx) => {
                        const cx = 62 + idx * stepW + stepW / 2;
                        const cy = 196 - (d.expected / maxVal) * 154;
                        return `${idx === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
                      })
                      .join(' ');

                    return (
                      <>
                        {simResult.histogram.map((d, idx) => {
                          const cx = 62 + idx * stepW + stepW / 2;
                          const bh = (d.count / maxVal) * 154;
                          return (
                            <g key={d.level}>
                              <rect
                                x={cx - barW / 2}
                                y={196 - bh}
                                width={barW}
                                height={bh}
                                rx="4"
                                fill="#2563eb"
                                opacity="0.82"
                              />
                              <text
                                x={cx}
                                y={190 - bh}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="600"
                                fill="#1d4ed8"
                                fontFamily="Consolas, 'SimSun', monospace"
                              >
                                {d.count}
                              </text>
                              <text
                                x={cx}
                                y="220"
                                textAnchor="middle"
                                fontSize="14"
                                fill="#334866"
                                fontFamily="Consolas, 'SimSun', monospace"
                              >
                                h={d.level}
                              </text>
                            </g>
                          );
                        })}
                        <path d={linePts} fill="none" stroke="#dc2626" strokeWidth="2.8" />
                        {simResult.histogram.map((d, idx) => {
                          const cx = 62 + idx * stepW + stepW / 2;
                          const cy = 196 - (d.expected / maxVal) * 154;
                          return <circle key={`pt-${d.level}`} cx={cx} cy={cy} r="4.8" fill="#dc2626" />;
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>
            </div>
          )}

          {/* PROOF LAB 2: High-Probability Height Bound */}
          {proofTab === 'height' && (
            <div className="space-y-5 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <p>
                单座塔高度达到或超过 <MathFormula tex="k" /> 的概率为 <MathFormula tex="p^{k-1}" />（向上攀升至少 <MathFormula tex="k-1" /> 次）。取阈值 <MathFormula tex="k = c\log_{1/p} n" />，由并集界（Union Bound），全表 <MathFormula tex="n" /> 座塔中至少有一座超过该高度的概率满足：
              </p>
              <MathFormula
                display
                tex="P\bigl(h > c\log_{1/p} n\bigr) \;\le\; n \cdot p^{c\log_{1/p} n} \;=\; n \cdot n^{-c} \;=\; \frac{1}{n^{c-1}}"
              />
              <p>
                当取 <MathFormula tex="c = 3" /> 时，就有经典的高概率结论 <MathFormula tex="P(h \ge 3\log_{1/p} n) \le 1/n^2" />。调整下方规模 <MathFormula tex="n" /> 与倍数 <MathFormula tex="c" />，观察超界概率如何迅速趋近于零：
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-2.5">
                  <div className="font-semibold text-[var(--ink-primary)] text-sm">数据规模 n</div>
                  <div className="flex flex-wrap gap-2">
                    {[100, 1000, 10000, 1000000].map((nv) => (
                      <button
                        key={nv}
                        type="button"
                        onClick={() => setBoundN(nv)}
                        className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                          boundN === nv
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                        }`}
                      >
                        {nv.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-2.5">
                  <div className="font-semibold text-[var(--ink-primary)] text-sm">对数倍数 c</div>
                  <div className="flex flex-wrap gap-2">
                    {[2, 3, 4].map((cv) => (
                      <button
                        key={cv}
                        type="button"
                        onClick={() => setBoundC(cv)}
                        className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                          boundC === cv
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)]'
                        }`}
                      >
                        c = {cv}（上界 1/n<sup>{cv - 1}</sup>）
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/45 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-blue-900">
                    基准对数 <MathFormula tex="\log_{1/p} n" />
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-blue-950">
                    {heightBoundStats.logBase.toFixed(2)} 层
                  </div>
                </div>
                <div>
                  <div className="text-xs text-blue-900">
                    高度阈值 <MathFormula tex="c\log_{1/p} n" />
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-blue-950">
                    {heightBoundStats.threshold.toFixed(1)} 层
                  </div>
                </div>
                <div>
                  <div className="text-xs text-blue-900">超过该高度的概率上界</div>
                  <div className="mt-1 font-mono text-lg font-bold text-red-700">
                    ≤ {heightBoundStats.unionProb.toExponential(2)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PROOF LAB 3: Adjacent Tower Tops / Backward Climbing */}
          {proofTab === 'backward' && (
            <div className="space-y-5 text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
              <p>
                为何每一层的横向跳转步数在期望意义下仅为常数？不妨把查找路径<strong>倒过来看</strong>（倒推爬楼）：从底层命中位置出发一路退回左上角哨兵顶层。在当前位置，如果脚下这座塔还会向上延伸（非塔顶，发生概率为 <MathFormula tex="p" />），则倒推路径立即<strong>向上爬一层</strong>；只有当当前砖块恰好是<strong>塔顶</strong>（发生概率为 <MathFormula tex="1-p" />），才不得不在同层<strong>向左退一步</strong>。
              </p>
              <p>
                换言之，同一层中连续横向跨过的节点必然是紧邻的塔顶，直到遇见下一个继续长高的非塔顶节点为止。每层访问节点数 <MathFormula tex="Y" /> 服从几何分布 <MathFormula tex="P(Y = k) = (1-p)^{k-1} p" />，期望值：
              </p>
              <MathFormula
                display
                tex="\mathbb{E}[Y] = \frac{1}{p} \quad\Longrightarrow\quad \mathbb{E}[\text{总查找步数}] = O\Bigl(\frac{1}{p}\log_{1/p} n\Bigr) = O(\log n)"
              />

              {/* Interactive target selector */}
              <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    点击任意底层关键码，演示从该点“倒推爬楼”回到顶层的路径：
                  </span>
                  <span className="font-mono text-xs text-blue-800 bg-white border border-blue-200 px-3 py-1 rounded-full">
                    本路径：向上 {backwardDemo.upSteps} 步 · 向左（跨塔顶） {backwardDemo.leftSteps} 步 ｜ 理论每层期望 1/p = {(1 / probP).toFixed(2)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_SKIPLIST_DATA.entries.map((entry, idx) => (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => setBackwardTargetIdx(idx)}
                      className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition ${
                        backwardTargetIdx === idx
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                      }`}
                    >
                      key = {entry.key} (h={entry.height})
                    </button>
                  ))}
                </div>

                {/* Enlarged Backward-Climbing SVG */}
                <div className="overflow-x-auto">
                  {(() => {
                    const colW = 76;
                    const rowH = 48;
                    const bw = 44;
                    const bh = 30;
                    const padL = 60;
                    const padT = 26;
                    const svgW = padL + backwardDemo.towers.length * colW + 28;
                    const svgH = padT + backwardDemo.maxH * rowH + 34;
                    const cxOf = (c: number) => padL + c * colW + bw / 2;
                    const cyOf = (lv: number) => padT + (backwardDemo.maxH - 1 - lv) * rowH + bh / 2;

                    return (
                      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto block select-none" style={{ maxHeight: '340px' }}>
                        <defs>
                          <marker id="bw-up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
                          </marker>
                          <marker id="bw-left" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                          </marker>
                        </defs>

                        {Array.from({ length: backwardDemo.maxH }, (_, lv) => (
                          <text
                            key={`blv-${lv}`}
                            x={padL - 14}
                            y={cyOf(lv) + 5}
                            textAnchor="end"
                            fontSize="14.5"
                            fontWeight="600"
                            fill="#475569"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            S
                            <tspan dy="3" fontSize="11.5">
                              {lv}
                            </tspan>
                          </text>
                        ))}

                        {/* Bricks */}
                        {backwardDemo.towers.map((t) =>
                          Array.from({ length: t.height }, (_, lv) => {
                            const cx = cxOf(t.col);
                            const cy = cyOf(lv);
                            const isStart = t.col === backwardDemo.targetCol && lv === 0;
                            const isTop = !t.isSentinel && lv === t.height - 1;
                            return (
                              <g key={`mt-${t.col}-${lv}`}>
                                <rect
                                  x={cx - bw / 2}
                                  y={cy - bh / 2}
                                  width={bw}
                                  height={bh}
                                  rx="7"
                                  fill={isStart ? '#1d4ed8' : t.isSentinel ? '#f1f5f9' : '#ffffff'}
                                  stroke={isStart ? '#1e3a8a' : isTop ? '#dc2626' : '#cbd5e1'}
                                  strokeWidth={isStart ? 2.6 : isTop ? 2.2 : 1.6}
                                />
                                <text
                                  x={cx}
                                  y={cy + 5}
                                  textAnchor="middle"
                                  fontSize="14.5"
                                  fontWeight="700"
                                  fill={isStart ? '#ffffff' : '#1e293b'}
                                  fontFamily="Consolas, 'SimSun', monospace"
                                >
                                  {t.label}
                                </text>
                              </g>
                            );
                          }),
                        )}

                        {/* Backward-climbing arrows */}
                        {backwardDemo.climbMoves.map((mv, idx) => {
                          if (mv.kind === 'up') {
                            const cx = cxOf(mv.fromCol);
                            return (
                              <line
                                key={`cm-${idx}`}
                                x1={cx}
                                y1={cyOf(mv.fromLv) - bh / 2 - 1}
                                x2={cx}
                                y2={cyOf(mv.toLv) + bh / 2 + 5}
                                stroke="#1d4ed8"
                                strokeWidth="2.8"
                                markerEnd="url(#bw-up)"
                              />
                            );
                          }
                          const cy = cyOf(mv.fromLv);
                          return (
                            <line
                              key={`cm-${idx}`}
                              x1={cxOf(mv.fromCol) - bw / 2 - 1}
                              y1={cy}
                              x2={cxOf(mv.toCol) + bw / 2 + 5}
                              y2={cy}
                              stroke="#dc2626"
                              strokeWidth="2.8"
                              markerEnd="url(#bw-left)"
                            />
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>

                <div className="text-xs text-[var(--ink-muted)] flex flex-wrap gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
                    蓝色向上箭头：当前塔未到顶，以概率 p 直接爬升一层
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                    红色向左箭头：碰见塔顶（红框），以概率 1 − p 同层左退一步
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
