import { useMemo, useState } from 'react';
import { Shuffle, Trophy, GitFork, TrendingDown } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { PointerArrow } from '../../../components/common/PointerArrow';
import {
  DARY_CODE,
  TOURNAMENT_CODE,
  TOURNAMENT_PRESETS,
  daryChild,
  daryParent,
  generateDaryTrace,
  generateTournamentTrace,
  type DaryOperation,
  type TournamentTreeStep,
} from '../algorithms/tournamentDaryTrace';

type MainTab = 'tournament' | 'dary';
type TournamentView = 'both' | 'winner' | 'loser';

// ============================================================================
// Tournament Tree SVG Helpers (8 leaves, 7 internal nodes, optional crown)
// ============================================================================

const T_W = 640;
const T_H = 405;
const T_PAD_X = 28;

interface Point {
  x: number;
  y: number;
}

function getTournamentCoords(): Record<string, Point> {
  const usable = T_W - 2 * T_PAD_X;
  const coords: Record<string, Point> = {};
  const leafY = 356;
  const internalY = [118, 198, 278];

  for (let i = 0; i < 8; i++) {
    coords[`L${i}`] = {
      x: T_PAD_X + ((i + 0.5) / 8) * usable,
      y: leafY,
    };
  }
  for (let i = 6; i >= 0; i--) {
    const depth = Math.floor(Math.log2(i + 1));
    const leftId = 2 * i + 1 >= 7 ? `L${2 * i + 1 - 7}` : `I${2 * i + 1}`;
    const rightId = 2 * i + 2 >= 7 ? `L${2 * i + 2 - 7}` : `I${2 * i + 2}`;
    coords[`I${i}`] = {
      x: (coords[leftId].x + coords[rightId].x) / 2,
      y: internalY[depth],
    };
  }
  coords.C = { x: coords.I0.x, y: 38 };
  return coords;
}

const T_COORDS = getTournamentCoords();

function formatSlotVal(val: number | null): string {
  return val === null ? '$' : String(val);
}

interface TournamentSvgProps {
  kind: 'winner' | 'loser';
  step: TournamentTreeStep;
  compact?: boolean;
}

function TournamentTreeSvg({ kind, step, compact = false }: TournamentSvgProps) {
  const isLoser = kind === 'loser';
  const internalVals = isLoser ? step.loserInternal : step.winnerInternal;
  const pathIds = isLoser ? step.loserPath : step.winnerPath;
  const visitedSet = new Set(pathIds);
  const markerId = isLoser ? 't-arrow-loser' : 't-arrow-winner';

  const internalEdges: [string, string][] = [];
  for (let i = 0; i < 7; i++) {
    const leftId = 2 * i + 1 >= 7 ? `L${2 * i + 1 - 7}` : `I${2 * i + 1}`;
    const rightId = 2 * i + 2 >= 7 ? `L${2 * i + 2 - 7}` : `I${2 * i + 2}`;
    internalEdges.push([`I${i}`, leftId], [`I${i}`, rightId]);
  }

  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-sm font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
          {isLoser ? '败者树（Loser Tree）' : '胜者树（Winner Tree）'}
          <span
            className={`rounded px-1.5 py-0.5 text-xs font-bold ${
              isLoser
                ? 'bg-blue-100 text-blue-900 border border-blue-200'
                : 'bg-red-100 text-red-900 border border-red-200'
            }`}
          >
            {isLoser ? '内部存败' : '内部存胜'}
          </span>
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
            isLoser
              ? 'bg-blue-50 border border-blue-200 text-blue-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {isLoser
            ? `本轮访点 ${step.roundNodesLoser}（仅父链 h=3）`
            : `本轮访点 ${step.roundNodesWinner}（父+兄弟 2h=6）`}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${T_W} ${T_H}`}
          className={`w-full h-auto mx-auto block select-none ${
            compact ? 'min-w-[540px]' : 'min-w-[580px] max-w-[740px]'
          }`}
          role="img"
          aria-label={isLoser ? '败者树可视化' : '胜者树可视化'}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path
                d="M 1 1.5 L 9 5 L 1 8.5 z"
                fill={isLoser ? '#1d4ed8' : '#dc2626'}
              />
            </marker>
          </defs>

          {/* Static tree bracket edges */}
          {internalEdges.map(([pId, cId]) => {
            const p = T_COORDS[pId];
            const c = T_COORDS[cId];
            return (
              <path
                key={`${pId}-${cId}`}
                d={`M ${p.x} ${p.y} L ${c.x} ${p.y} L ${c.x} ${c.y}`}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
            );
          })}

          {/* Crown stem for loser tree — starts cleanly at C.y + 24 below hexagon vertex */}
          {isLoser && (
            <line
              x1={T_COORDS.C.x}
              y1={T_COORDS.C.y + 24}
              x2={T_COORDS.I0.x}
              y2={T_COORDS.I0.y - 24}
              stroke="#1d4ed8"
              strokeWidth={2.6}
              strokeDasharray="4 3"
            />
          )}

          {/* Replay path arrows */}
          {pathIds.length >= 2 &&
            pathIds.slice(0, -1).map((fromId, idx) => {
              const toId = pathIds[idx + 1];
              const p1 = T_COORDS[fromId];
              const p2 = T_COORDS[toId];
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;
              const sx = p1.x + ux * 26;
              const sy = p1.y + uy * 26;
              const ex = p2.x - ux * 28;
              const ey = p2.y - uy * 28;
              const bend = isLoser ? 10 : Math.abs(dy) < 5 ? 24 : 20;
              const nx = -uy;
              const ny = ux;
              const cx = (sx + ex) / 2 + nx * bend;
              const cy = (sy + ey) / 2 + ny * bend;

              return (
                <path
                  key={`rp-${idx}-${fromId}-${toId}`}
                  d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                  fill="none"
                  stroke={isLoser ? '#1d4ed8' : '#dc2626'}
                  strokeWidth={2.8}
                  strokeDasharray="5 3"
                  markerEnd={`url(#${markerId})`}
                />
              );
            })}

          {/* Loser tree champion crown */}
          {isLoser && (
            <g>
              <polygon
                points={`${T_COORDS.C.x},${T_COORDS.C.y - 24} ${T_COORDS.C.x + 24},${T_COORDS.C.y - 11} ${T_COORDS.C.x + 24},${T_COORDS.C.y + 11} ${T_COORDS.C.x},${T_COORDS.C.y + 24} ${T_COORDS.C.x - 24},${T_COORDS.C.y + 11} ${T_COORDS.C.x - 24},${T_COORDS.C.y - 11}`}
                fill={step.loserChampion === null ? '#f1f5f9' : '#dc2626'}
                stroke={step.loserChampion === null ? '#94a3b8' : '#b91c1c'}
                strokeWidth={2.4}
              />
              <text
                x={T_COORDS.C.x}
                y={T_COORDS.C.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={17}
                fontWeight={700}
                fill={step.loserChampion === null ? '#64748b' : '#ffffff'}
                fontFamily="Consolas, 'SimSun', monospace"
              >
                {formatSlotVal(step.loserChampion)}
              </text>
              <text
                x={T_COORDS.C.x + 36}
                y={T_COORDS.C.y}
                textAnchor="start"
                dominantBaseline="central"
                fontSize={14.5}
                fontWeight={700}
                fill="#991b1b"
              >
                当前总冠军（内部存败者）
              </text>
            </g>
          )}

          {/* Winner tree root header */}
          {!isLoser && (
            <text
              x={T_COORDS.I0.x}
              y={54}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={15}
              fontWeight={700}
              fill="#991b1b"
            >
              树根即冠军（内部节点均存胜者）
            </text>
          )}

          {/* Internal nodes I0..I6 with subtle 胜 / 败 role hint */}
          {internalVals.map((val, idx) => {
            const id = `I${idx}`;
            const pos = T_COORDS[id];
            const isActive = step.activeInternal === idx;
            const isVisited = visitedSet.has(id);
            const isWinnerRoot = !isLoser && idx === 0;
            const isNull = val === null;

            let fill = '#eff6ff';
            let stroke = '#2563eb';
            let textFill = '#1e3a8a';

            if (isWinnerRoot && !isNull) {
              fill = '#dc2626';
              stroke = '#b91c1c';
              textFill = '#ffffff';
            } else if (isActive) {
              fill = isLoser ? '#dbeafe' : '#fee2e2';
              stroke = isLoser ? '#1d4ed8' : '#dc2626';
              textFill = isLoser ? '#1e3a8a' : '#991b1b';
            } else if (isNull) {
              fill = '#f1f5f9';
              stroke = '#94a3b8';
              textFill = '#64748b';
            } else if (isVisited) {
              fill = isLoser ? '#eff6ff' : '#fef2f2';
              stroke = isLoser ? '#2563eb' : '#ef4444';
              textFill = '#0f172a';
            }

            const roleChar = isLoser ? '败' : '胜';
            const roleBg = isLoser ? '#eff6ff' : '#fef2f2';
            const roleBorder = isLoser ? '#93c5fd' : '#fca5a5';
            const roleText = isLoser ? '#1d4ed8' : '#b91c1c';

            return (
              <g key={id}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={24}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isActive ? 3.2 : 2.3}
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={17}
                  fontWeight={700}
                  fill={textFill}
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  {formatSlotVal(val)}
                </text>
                {/* Subtle 胜 / 败 corner badge */}
                <rect
                  x={pos.x + 15}
                  y={pos.y - 26}
                  width={18}
                  height={18}
                  rx={5}
                  fill={roleBg}
                  stroke={roleBorder}
                  strokeWidth={1.1}
                />
                <text
                  x={pos.x + 24}
                  y={pos.y - 17}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={11.5}
                  fontWeight={700}
                  fill={roleText}
                >
                  {roleChar}
                </text>
              </g>
            );
          })}

          {/* 8 Leaf nodes L0..L7 */}
          {step.leaves.map((val, idx) => {
            const id = `L${idx}`;
            const pos = T_COORDS[id];
            const isActiveLeaf = step.activeLeaf === idx;
            const isVisited = visitedSet.has(id);
            const isNull = val === null;

            let fill = '#2563eb';
            let stroke = '#1d4ed8';
            let textFill = '#ffffff';

            if (isNull) {
              fill = '#e2e8f0';
              stroke = '#94a3b8';
              textFill = '#64748b';
            } else if (isActiveLeaf) {
              fill = '#dc2626';
              stroke = '#b91c1c';
              textFill = '#ffffff';
            } else if (isVisited) {
              fill = '#fee2e2';
              stroke = '#dc2626';
              textFill = '#991b1b';
            }

            return (
              <g key={id}>
                <rect
                  x={pos.x - 24}
                  y={pos.y - 20}
                  width={48}
                  height={40}
                  rx={9}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isActiveLeaf ? 2.8 : 2}
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={17}
                  fontWeight={700}
                  fill={textFill}
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  {formatSlotVal(val)}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 34}
                  textAnchor="middle"
                  fontSize={14}
                  fontWeight={600}
                  fill="#475569"
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  L{idx}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// d-ary Tree Bottom-Up Subtree-Slot Layout (zero overlap for d = 2, 3, 4)
// ============================================================================

const DARY_W = 960;
const DARY_H = 435;

function computeDaryPositions(n: number, d: number): Point[] {
  const weights = new Array<number>(n).fill(0);
  const depths = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    depths[i] = depths[daryParent(i, d)] + 1;
  }
  const maxDepth = Math.max(1, ...depths);

  for (let i = n - 1; i >= 0; i--) {
    const firstC = daryChild(i, 1, d);
    if (firstC >= n) {
      weights[i] = 1;
    } else {
      const lastC = Math.min(n - 1, daryChild(i, d, d));
      let sum = 0;
      for (let c = firstC; c <= lastC; c++) sum += weights[c];
      weights[i] = sum;
    }
  }

  const totalWeight = Math.max(1, weights[0]);
  const usableW = DARY_W - 84;
  const xPos = new Array<number>(n).fill(0);

  const assignX = (node: number, leftSlot: number) => {
    const firstC = daryChild(node, 1, d);
    if (firstC >= n) {
      xPos[node] = 42 + ((leftSlot + 0.5) / totalWeight) * usableW;
      return;
    }
    const lastC = Math.min(n - 1, daryChild(node, d, d));
    let cursor = leftSlot;
    for (let c = firstC; c <= lastC; c++) {
      assignX(c, cursor);
      cursor += weights[c];
    }
    xPos[node] = (xPos[firstC] + xPos[lastC]) / 2;
  };
  assignX(0, 0);

  const topY = 56;
  const bottomY = DARY_H - 46;
  const stepY = maxDepth > 0 ? (bottomY - topY) / maxDepth : 0;

  return Array.from({ length: n }, (_, i) => ({
    x: xPos[i],
    y: topY + depths[i] * stepY,
  }));
}

function formatTickValue(v: number): string {
  if (v >= 1000) {
    const k = v / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(v);
}

export function TournamentDaryModule() {
  const [activeTab, setActiveTab] = useState<MainTab>('tournament');

  // Tournament state
  const [tInput, setTInput] = useState<number[]>(TOURNAMENT_PRESETS[0].values);
  const [tView, setTView] = useState<TournamentView>('both');
  const [tStepIndex, setTStepIndex] = useState(0);
  const [tPlaying, setTPlaying] = useState(false);
  const [tSpeed, setTSpeed] = useState(900);

  // d-ary Heap state
  const [fanoutD, setFanoutD] = useState<number>(3);
  const [daryOp, setDaryOp] = useState<DaryOperation>('siftUp');
  const [daryInspect, setDaryInspect] = useState<number | null>(null);
  const [dStepIndex, setDStepIndex] = useState(0);
  const [dPlaying, setDPlaying] = useState(false);
  const [dSpeed, setDSpeed] = useState(900);

  // Proof Lab state: PFS optimal d* curve
  const [pfsN, setPfsN] = useState<number>(80);
  const [pfsE, setPfsE] = useState<number>(480);
  const [pfsD, setPfsD] = useState<number>(8);

  const maxE = Math.floor((pfsN * (pfsN - 1)) / 2);
  const clampedE = Math.max(pfsN, Math.min(maxE, pfsE));
  const theoreticalDStar = Math.max(2, Math.round(clampedE / pfsN + 2));
  const maxPlotD = Math.max(20, Math.min(72, Math.ceil(theoreticalDStar * 2.4) + 4));
  const clampedD = Math.max(2, Math.min(maxPlotD, pfsD));

  // Traces
  const tTrace = useMemo(() => generateTournamentTrace(tInput), [tInput]);
  const tSafeIdx = Math.min(tStepIndex, Math.max(0, tTrace.length - 1));
  const tStep = tTrace[tSafeIdx];

  const daryResult = useMemo(() => generateDaryTrace(fanoutD, daryOp), [fanoutD, daryOp]);
  const dTrace = daryResult.steps;
  const dSafeIdx = Math.min(dStepIndex, Math.max(0, dTrace.length - 1));
  const dStep = dTrace[dSafeIdx];
  const dPositions = useMemo(
    () => (dStep ? computeDaryPositions(dStep.array.length, fanoutD) : []),
    [dStep, fanoutD],
  );

  const activeDaryFocus =
    daryInspect !== null && dStep && daryInspect < dStep.array.length
      ? daryInspect
      : dStep?.focusIndex ?? null;

  // PFS cost curve points for Proof Lab
  const pfsChart = useMemo(() => {
    const pts: { d: number; delMax: number; increase: number; total: number }[] = [];
    for (let dVal = 2; dVal <= maxPlotD; dVal++) {
      const logDn = Math.log(pfsN) / Math.log(dVal);
      const delMax = pfsN * dVal * logDn;
      const increase = clampedE * logDn;
      pts.push({ d: dVal, delMax, increase, total: delMax + increase });
    }
    const maxY = Math.max(...pts.map((p) => p.total), 1);
    const minTotalPt = pts.reduce((best, p) => (p.total < best.total ? p : best), pts[0]);
    const starPt = pts.find((p) => p.d === theoreticalDStar) ?? minTotalPt;
    const curPt = pts.find((p) => p.d === clampedD) ?? pts[0];
    const binPt = pts[0];
    return { pts, maxY, minTotalPt, starPt, curPt, binPt };
  }, [pfsN, clampedE, maxPlotD, theoreticalDStar, clampedD]);

  const handleUpdateLeafValue = (idx: number, raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(1, Math.min(99, parsed));
    setTPlaying(false);
    setTInput((prev) => prev.map((v, i) => (i === idx ? clamped : v)));
    setTStepIndex(0);
  };

  return (
    <AlgorithmPageShell
      sectionCode="12-C1–C2 · 12-D"
      title="胜者树、败者树与多叉堆（d-ary Heap）"
      subtitle="Winner / Loser Tree · 每层仅 1 次比较 · 多叉堆与图 PFS 自适应最优分叉度"
      coreIdea="完全二叉堆的下滤每层需要比较 2 次，若希望进一步压低比较常系数，可以用锦标赛树把淘汰赛结果存下来：胜者树每层重赛只需 1 次比较，败者树更把败者留在内部节点，使重赛一路直上而无需绕访兄弟节点。而在图的优先级搜索（PFS）中，上滤次数远多于下滤次数，把二叉堆拓展为 d 叉堆能够压低树高加速上滤，并可依据图密度选出最优分叉度 d* ≈ e/n + 2。"
      complexityMetrics={[
        { label: '胜者树重赛', formula: '1\\text{ cmp/层}', note: '每层交替访问父与兄弟共 2h 个节点，辅助空间 O(n)', tone: 'good' },
        { label: '败者树重赛', formula: '1\\text{ cmp/层}', note: '沿父链直上仅访 h 个节点，极适合多路归并外排', tone: 'good' },
        { label: 'd 叉堆上滤与下滤', formula: 'O(\\log_d n) / O(d\\log_d n)', note: '增大分叉度使“上山容易、下山难”', tone: 'neutral' },
        { label: '图 PFS 自适应最优', formula: 'O(e\\log_{e/n+2} n)', note: '稀疏图 O(n log n)，稠密图收敛至 O(n²)', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Top 2-Tab Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setDPlaying(false);
                  setActiveTab('tournament');
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === 'tournament'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Trophy className="h-4 w-4" />
                胜者树 vs 败者树
              </button>
              <button
                type="button"
                onClick={() => {
                  setTPlaying(false);
                  setActiveTab('dary');
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                  activeTab === 'dary'
                    ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <GitFork className="h-4 w-4" />
                多叉堆 d-ary Heap
              </button>
            </div>
          </div>

          {/* ============================================================== */}
          {/* Winner Tree vs Loser Tree                                      */}
          {/* ============================================================== */}
          {activeTab === 'tournament' && tStep && (
            <div className="space-y-5">
              {/* Presets & view toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">参赛序列：</span>
                  {TOURNAMENT_PRESETS.map((p) => {
                    const active = tInput.join(',') === p.values.join(',');
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setTPlaying(false);
                          setTInput(p.values);
                          setTStepIndex(0);
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setTPlaying(false);
                      const pool = Array.from({ length: 8 }, () => Math.floor(Math.random() * 28) + 1);
                      setTInput(pool);
                      setTStepIndex(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-soft)] bg-white px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-blue-400 transition"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机 8 元素
                  </button>
                </div>

                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  {(
                    [
                      { id: 'both', label: '双树同屏对比' },
                      { id: 'winner', label: '仅看胜者树' },
                      { id: 'loser', label: '仅看败者树' },
                    ] as { id: TournamentView; label: string }[]
                  ).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setTView(v.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                        tView === v.id
                          ? 'bg-blue-600 text-white'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable 8-element custom strip */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-2.5 text-xs">
                <span className="font-semibold text-[var(--ink-secondary)]">自定义 8 位选手初值：</span>
                {tInput.map((val, idx) => (
                  <label key={idx} className="inline-flex items-center gap-1 font-mono text-[var(--ink-muted)]">
                    <span>L{idx}</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={val}
                      onChange={(e) => handleUpdateLeafValue(idx, e.target.value)}
                      className="w-12 rounded-md border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-1.5 py-1 text-center font-mono text-sm font-semibold text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              {/* Visual stage */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-100 border border-blue-200 px-3 py-0.5 font-medium text-blue-900">
                      {tStep.phaseLabel}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      注：符号 <code className="font-mono font-bold">$</code> 表示已懒惰删除的负无穷哨兵
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs sm:text-sm text-[var(--ink-secondary)]">
                    <span>累计比较：<strong>{tStep.comparisons}</strong></span>
                    <span className="text-red-700">胜者树重赛访点：<strong>{tStep.winnerNodesVisited}</strong></span>
                    <span className="text-blue-800">败者树重赛访点：<strong>{tStep.loserNodesVisited}</strong></span>
                  </div>
                </div>

                {/* Trees */}
                <div
                  className={`grid gap-4 ${
                    tView === 'both' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {(tView === 'both' || tView === 'winner') && (
                    <TournamentTreeSvg kind="winner" step={tStep} compact={tView === 'both'} />
                  )}
                  {(tView === 'both' || tView === 'loser') && (
                    <TournamentTreeSvg kind="loser" step={tStep} compact={tView === 'both'} />
                  )}
                </div>

                {/* Extracted descending output strip */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[var(--ink-primary)]">
                    已出列冠军序列（降序）：
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: 8 }, (_, idx) => {
                      const val = tStep.output[idx];
                      return (
                        <span
                          key={idx}
                          className={`inline-flex h-10 min-w-[48px] items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                            val !== undefined
                              ? 'bg-blue-50 border-blue-500 text-blue-900'
                              : 'bg-[var(--surface-subtle)] border-dashed border-[var(--border-soft)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {val !== undefined ? val : '—'}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Constant-factor comparison vs Binary HeapSort */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3.5">
                    <div className="font-semibold text-[var(--ink-primary)]">完全二叉堆排序</div>
                    <div className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-7">
                      下滤每层 <strong>2 次比较</strong> + 1 次移动；胜在原地 <MathFormula tex="O(1)" /> 空间。
                    </div>
                  </div>
                  <div className="rounded-xl border border-red-200 bg-red-50/40 p-3.5">
                    <div className="font-semibold text-red-900">胜者树排序</div>
                    <div className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-7">
                      重赛每层仅 <strong>1 次比较</strong>，但须交替访问父节点与兄弟节点（<MathFormula tex="2h" /> 个节点）。
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5">
                    <div className="font-semibold text-blue-900">败者树排序</div>
                    <div className="mt-1 text-xs sm:text-sm text-[var(--ink-secondary)] leading-7">
                      重赛每层仅 <strong>1 次比较</strong>，且沿父链直上仅访问 <MathFormula tex="h" /> 个节点，减少一半访存。
                    </div>
                  </div>
                </div>

                {/* Step caption */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                  <div className="text-sm font-medium text-blue-800">{tStep.invariantText}</div>
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{tStep.caption}</p>
                </div>
              </div>

              <PlaybackBar
                stepIndex={tSafeIdx}
                totalSteps={tTrace.length}
                isPlaying={tPlaying}
                speedMs={tSpeed}
                onStepChange={setTStepIndex}
                onPlayingChange={setTPlaying}
                onReset={() => setTStepIndex(0)}
                onSpeedChange={setTSpeed}
              />

              <CodePanel
                title="参考代码：锦标赛排序与败者树重赛（C++）"
                lines={TOURNAMENT_CODE}
                activeLines={tStep.codeLines}
                defaultOpen={false}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* d-ary Heap                                                     */}
          {/* ============================================================== */}
          {activeTab === 'dary' && dStep && (
            <div className="space-y-5">
              {/* Fanout d and operation controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">分叉度 d：</span>
                  {[2, 3, 4].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setDPlaying(false);
                        setFanoutD(val);
                        setDaryInspect(null);
                        setDStepIndex(0);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-mono font-semibold transition ${
                        fanoutD === val
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-[var(--ink-secondary)] border-[var(--border-soft)] hover:border-blue-400'
                      }`}
                    >
                      d = {val}（树高 h = {daryResult.summaryByD[val].height}）
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-lg border border-[var(--border-soft)] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDPlaying(false);
                      setDaryOp('siftUp');
                      setDaryInspect(null);
                      setDStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                      daryOp === 'siftUp'
                        ? 'bg-blue-600 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    上滤 siftUp（上山容易）
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDPlaying(false);
                      setDaryOp('siftDown');
                      setDaryInspect(null);
                      setDStepIndex(0);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                      daryOp === 'siftDown'
                        ? 'bg-red-600 text-white'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    下滤 siftDown（下山难）
                  </button>
                </div>
              </div>

              {/* Cross-fanout summary banner */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                {[2, 3, 4].map((val) => {
                  const info = daryResult.summaryByD[val];
                  const active = fanoutD === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setDPlaying(false);
                        setFanoutD(val);
                        setDStepIndex(0);
                      }}
                      className={`text-left rounded-xl border p-3.5 transition ${
                        active
                          ? 'border-blue-400 bg-blue-50/60'
                          : 'border-[var(--border-soft)] bg-white hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--ink-primary)]">{val} 叉堆（n = 16）</span>
                        <span className="font-mono text-xs rounded bg-white border border-[var(--border-soft)] px-2 py-0.5 text-[var(--ink-secondary)]">
                          树高 h = {info.height}
                        </span>
                      </div>
                      <div className="mt-1.5 font-mono text-sm text-[var(--ink-secondary)]">
                        本次操作比较 <strong className="text-[var(--ink-primary)]">{info.comparisons}</strong> 次 · 移动 <strong className="text-[var(--ink-primary)]">{info.moves}</strong> 次
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* d-ary Tree + Contiguous Array Stage */}
              <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-100 border border-blue-200 px-3 py-0.5 font-medium text-blue-900">
                      {dStep.phaseLabel}
                    </span>
                    {dStep.backupValue !== null && (
                      <span className="rounded-full bg-red-100 border border-red-300 px-3 py-0.5 font-mono font-semibold text-red-950">
                        暂存 e = {dStep.backupValue}（空位在下标 {dStep.holeIndex}）
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 font-mono text-sm text-[var(--ink-secondary)]">
                    <span>累计比较：<strong>{dStep.comparisons}</strong></span>
                    <span>累计移动：<strong>{dStep.moves}</strong></span>
                  </div>
                </div>

                {/* d-ary Tree SVG */}
                <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white p-2">
                  <svg
                    viewBox={`0 0 ${DARY_W} ${DARY_H}`}
                    className="w-full min-w-[720px] h-auto max-w-[960px] mx-auto block select-none"
                    role="img"
                    aria-label={`${fanoutD} 叉堆树视图`}
                  >
                    <defs>
                      {(['amber', 'teal', 'rose'] as const).map((tone) => (
                        <marker
                          key={tone}
                          id={`dary-arrow-${tone}`}
                          viewBox="0 0 10 10"
                          refX="8"
                          refY="5"
                          markerWidth="7"
                          markerHeight="7"
                          orient="auto-start-reverse"
                        >
                          <path
                            d="M 1 1.5 L 9 5 L 1 8.5 z"
                            fill={tone === 'teal' ? '#1d4ed8' : '#dc2626'}
                          />
                        </marker>
                      ))}
                    </defs>

                    {/* Edges */}
                    {dStep.array.map((_, idx) => {
                      if (idx === 0) return null;
                      const p = daryParent(idx, fanoutD);
                      const from = dPositions[p];
                      const to = dPositions[idx];
                      if (!from || !to) return null;
                      const inHeap = idx < dStep.heapSize;
                      const highlightEdge =
                        activeDaryFocus !== null &&
                        inHeap &&
                        (p === activeDaryFocus || idx === activeDaryFocus);
                      return (
                        <line
                          key={`de-${p}-${idx}`}
                          x1={from.x}
                          y1={from.y}
                          x2={to.x}
                          y2={to.y}
                          stroke={!inHeap ? '#cbd5e1' : highlightEdge ? '#1d4ed8' : '#b8c8dc'}
                          strokeWidth={highlightEdge ? 2.8 : 2}
                          strokeDasharray={inHeap ? undefined : '4 4'}
                        />
                      );
                    })}

                    {/* Nodes */}
                    {dStep.array.map((val, idx) => {
                      const pos = dPositions[idx];
                      if (!pos) return null;
                      const inHeap = idx < dStep.heapSize;
                      const isHole = dStep.holeIndex === idx;
                      const isComparing = dStep.comparingIndices.includes(idx);
                      const isFocused = activeDaryFocus === idx;

                      let fill = '#eff6ff';
                      let stroke = '#2563eb';
                      let textFill = '#1e3a8a';

                      if (!inHeap) {
                        fill = '#1d4ed8';
                        stroke = '#1e3a8a';
                        textFill = '#ffffff';
                      } else if (isHole) {
                        fill = '#fef2f2';
                        stroke = '#dc2626';
                        textFill = '#991b1b';
                      } else if (isComparing) {
                        fill = '#fee2e2';
                        stroke = '#b91c1c';
                        textFill = '#991b1b';
                      }

                      // Upper-right white pill so child edges below never cross the index badge
                      const badgeX = pos.x + 25;
                      const badgeY = pos.y - 19;

                      return (
                        <g
                          key={`dn-${idx}`}
                          onClick={() => setDaryInspect(idx)}
                          className="cursor-pointer"
                        >
                          {isFocused && (
                            <circle
                              cx={pos.x}
                              cy={pos.y}
                              r={29}
                              fill="none"
                              stroke="#1d4ed8"
                              strokeWidth={2.2}
                              strokeDasharray="4 3"
                            />
                          )}
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={23}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isHole || isComparing ? 3 : 2.2}
                            strokeDasharray={isHole ? '5 3' : undefined}
                          />
                          <text
                            x={pos.x}
                            y={pos.y}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={17}
                            fontWeight={700}
                            fill={textFill}
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            {isHole ? '空' : val}
                          </text>
                          <rect
                            x={badgeX - 14}
                            y={badgeY - 10}
                            width={28}
                            height={20}
                            rx={5}
                            fill="#ffffff"
                            stroke={isFocused ? '#1d4ed8' : '#cbd5e1'}
                            strokeWidth={1.3}
                          />
                          <text
                            x={badgeX}
                            y={badgeY}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={14}
                            fontWeight={600}
                            fill={isFocused ? '#1d4ed8' : '#475569'}
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            {idx}
                          </text>
                        </g>
                      );
                    })}

                    {/* Directed movement arrow */}
                    {dStep.arrow &&
                      dPositions[dStep.arrow.from] &&
                      dPositions[dStep.arrow.to] && (() => {
                        const from = dPositions[dStep.arrow.from];
                        const to = dPositions[dStep.arrow.to];
                        const dx = to.x - from.x;
                        const dy = to.y - from.y;
                        const dist = Math.hypot(dx, dy) || 1;
                        const ux = dx / dist;
                        const uy = dy / dist;
                        const sx = from.x + ux * 27;
                        const sy = from.y + uy * 27;
                        const ex = to.x - ux * 29;
                        const ey = to.y - uy * 29;
                        const cx = (sx + ex) / 2 - uy * 28;
                        const cy = (sy + ey) / 2 + ux * 28;
                        const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
                        const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;
                        const color = dStep.arrow.tone === 'teal' ? '#1d4ed8' : '#dc2626';
                        const pillW = Math.max(88, dStep.arrow.label.length * 14 + 20);
                        return (
                          <g className="pointer-events-none">
                            <path
                              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
                              fill="none"
                              stroke={color}
                              strokeWidth={2.8}
                              strokeDasharray="6 3"
                              markerEnd={`url(#dary-arrow-${dStep.arrow.tone})`}
                            />
                            <rect
                              x={midX - pillW / 2}
                              y={midY - 13}
                              width={pillW}
                              height={26}
                              rx={7}
                              fill="#ffffff"
                              stroke={color}
                              strokeWidth={1.4}
                            />
                            <text
                              x={midX}
                              y={midY}
                              textAnchor="middle"
                              dominantBaseline="central"
                              fontSize={14.5}
                              fontWeight={700}
                              fill={color}
                            >
                              {dStep.arrow.label}
                            </text>
                          </g>
                        );
                      })()}
                  </svg>
                </div>

                {/* Formula bar for d-ary parent/child */}
                {activeDaryFocus !== null && (
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 font-mono font-semibold text-blue-900">
                        焦点 k = {activeDaryFocus}（d = {fanoutD}）
                      </span>
                      <span className="text-[var(--ink-secondary)]">
                        <MathFormula tex="\text{parent}(k)=\lfloor(k-1)/d\rfloor" />
                        <span className="ml-1.5 font-mono font-semibold text-[var(--ink-primary)]">
                          = {activeDaryFocus > 0 ? daryParent(activeDaryFocus, fanoutD) : '无（根）'}
                        </span>
                      </span>
                      <span className="text-[var(--ink-secondary)]">
                        <MathFormula tex="\text{child}(k, i)=k\cdot d + i\;(1\le i\le d)" />
                        <span className="ml-1.5 font-mono font-semibold text-[var(--ink-primary)]">
                          = {(() => {
                            const list: number[] = [];
                            for (let c = 1; c <= fanoutD; c++) {
                              const cid = daryChild(activeDaryFocus, c, fanoutD);
                              if (cid < dStep.heapSize) list.push(cid);
                            }
                            return list.length > 0 ? `[${list.join(', ')}]` : '无（叶节点）';
                          })()}
                        </span>
                      </span>
                    </div>
                    {daryInspect !== null && (
                      <button
                        type="button"
                        onClick={() => setDaryInspect(null)}
                        className="text-xs font-medium text-blue-700 hover:underline"
                      >
                        恢复跟随步骤
                      </button>
                    )}
                  </div>
                )}

                {/* Contiguous Vector Strip */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3.5 space-y-2">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    同步连续向量（<MathFormula tex="n = 16" />，紧凑存储无须指针）
                  </div>
                  <div className="overflow-x-auto pb-1">
                    <div className="inline-flex items-start gap-1">
                      {dStep.array.map((val, idx) => {
                        const inHeap = idx < dStep.heapSize;
                        const isHole = dStep.holeIndex === idx;
                        const isComparing = dStep.comparingIndices.includes(idx);
                        const isFocused = activeDaryFocus === idx;
                        let cls = 'bg-blue-50 border-blue-400 text-blue-950';
                        if (!inHeap) cls = 'bg-blue-600 border-blue-800 text-white';
                        else if (isHole) cls = 'bg-red-50 border-red-500 border-dashed text-red-900';
                        else if (isComparing) cls = 'bg-red-100 border-red-600 text-red-950';

                        return (
                          <div
                            key={`dc-${idx}`}
                            onClick={() => setDaryInspect(idx)}
                            className="flex flex-col items-center cursor-pointer"
                          >
                            <div
                              className={`algo-tile flex h-12 w-[50px] shrink-0 items-center justify-center rounded-lg border-2 font-mono text-base font-bold ${cls} ${
                                isFocused ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                              }`}
                            >
                              {isHole ? '空' : val}
                            </div>
                            <span className="mt-1 font-mono text-xs text-[var(--ink-muted)]">{idx}</span>
                            <div className="min-h-[38px] mt-0.5 flex items-start justify-center">
                              {isHole ? (
                                <PointerArrow label="hole" tone="amber" />
                              ) : isComparing && dStep.comparingIndices[0] === idx ? (
                                <PointerArrow label="cmp" tone="rose" />
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Step caption */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                  <div className="text-sm font-medium text-blue-800">{dStep.invariantText}</div>
                  <p className="text-base leading-8 text-[var(--ink-primary)]">{dStep.caption}</p>
                </div>
              </div>

              <PlaybackBar
                stepIndex={dSafeIdx}
                totalSteps={dTrace.length}
                isPlaying={dPlaying}
                speedMs={dSpeed}
                onStepChange={setDStepIndex}
                onPlayingChange={setDPlaying}
                onReset={() => setDStepIndex(0)}
                onSpeedChange={setDSpeed}
              />

              <CodePanel
                title="参考代码：d 叉堆坐标换算、上滤与下滤（C++）"
                lines={DARY_CODE}
                activeLines={dStep.codeLines}
                defaultOpen={false}
              />
            </div>
          )}
        </div>
      }
      explanation={
        <div className="space-y-4 leading-8">
          <p className="leading-8">
            在完全二叉堆中，上滤与下滤存在一个明显的不对称：上滤每上升一层只需把元素与唯一父节点比较 <strong>1 次</strong>，而下滤每下降一层必须先在左右两个孩子中选出较大者、再与待下滤元素比较，一共需要 <strong>2 次</strong>比较。堆排序全程依赖下滤，比较次数的常系数因此约为 <MathFormula tex="2 n \log_2 n" />。
          </p>
          <p className="leading-8">
            <strong>锦标赛树</strong>换了一个思路来消除这种冗余：把全部参赛选手放在完全二叉树的叶节点上，内部节点两两决出胜者并逐层晋级，树根就是冠军。每次摘除冠军后，只要把对应的叶节点改为负无穷哨兵（懒惰删除），再沿父链自底向上重赛，每一层只需将新晋级者与另一侧的既有胜者比较 <strong>1 次</strong>。不过，在<strong>胜者树</strong>里，冠军会在通往树根的路径上重复出现多次，重赛时每层都必须先去读取兄弟节点、再写回父节点，单轮要访问 <MathFormula tex="2h" /> 个节点。
          </p>
          <p className="leading-8">
            <strong>败者树</strong>用“对称的结构记录互补的信息”巧妙地解决了这个问题：每个内部节点改存本场对决的<strong>败者</strong>，同时在树顶单设一个位置存放未尝败绩的总冠军。其核心不变式在于：<strong>每个父节点里存放的败者，恰恰就是其兄弟子树当前的胜者</strong>（因为此前两棵子树的胜者在此交锋，胜者继续上行，败者留守原地）。因此当冠军出列并从对应叶位重赛时，新晋级者一路沿父链直上，在每一层无需绕访兄弟节点，只需直接与父节点中存着的既有败者比一次——输的留下、赢的继续上行。整轮仅访问 <MathFormula tex="h" /> 个节点且仍保持每层 1 次比较，在外部排序的多路归并中非常实用。
          </p>
          <p className="leading-8">
            另一方面，当我们在图的优先级搜索（如 Dijkstra 最短路径或 Prim 最小生成树）中使用优先级队列时，整趟算法会执行约 <MathFormula tex="n" /> 次 <code>delMax</code>（下滤）和至多 <MathFormula tex="e" /> 次优先级更新 <code>increase</code>（上滤）。如果把二叉堆拓展为每个节点有 <MathFormula tex="d" /> 个孩子的<strong>多叉堆（d-ary Heap）</strong>，树高压缩至 <MathFormula tex="\log_d n" />，呈现出显著的<strong>读写不对称性</strong>：上滤代价随树高降至 <MathFormula tex="O(\log_d n)" />（上山容易），下滤却因每层要在 <MathFormula tex="d" /> 个孩子中择优而变为 <MathFormula tex="O(d\log_d n)" />（下山难）。总代价 <MathFormula tex="(nd + e)\log_d n" /> 中，取 <MathFormula tex="d^* \approx e/n + 2" /> 恰好让 <MathFormula tex="nd" /> 与 <MathFormula tex="e" /> 量级平衡，其中常数项 <MathFormula tex="+2" /> 保证即便在极稀疏图（<MathFormula tex="e/n" /> 很小）上也能兜底维持 <MathFormula tex="d \ge 2" />，避免堆退化为单叉链表。
          </p>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-[var(--algo-accent)]" />
                  图 PFS 最优分叉度 <MathFormula tex="d^* \approx e/n + 2" /> 交互代价曲线
                </h3>
                <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                  调节图的顶点数 <MathFormula tex="n" />、边数 <MathFormula tex="e" /> 与多叉堆分叉度 <MathFormula tex="d" />，观察下滤代价与上滤代价如何此消彼长并在谷底达到平衡。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
                <button
                  type="button"
                  onClick={() => {
                    const nextE = Math.min(maxE, 2 * pfsN);
                    setPfsE(nextE);
                    setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)));
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] hover:border-blue-400 transition"
                >
                  稀疏图（e = 2n）
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextE = Math.min(maxE, 10 * pfsN);
                    setPfsE(nextE);
                    setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)));
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] hover:border-blue-400 transition"
                >
                  中等图（e = 10n）
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextE = Math.min(maxE, Math.floor((pfsN * pfsN) / 4));
                    setPfsE(nextE);
                    setPfsD(Math.max(2, Math.round(nextE / pfsN + 2)));
                  }}
                  className="rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] hover:border-blue-400 transition"
                >
                  稠密图（e = n²/4）
                </button>
              </div>
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4 text-sm">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">顶点数 n</span>
                  <span className="font-mono font-bold text-blue-800">{pfsN}</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={5}
                  value={pfsN}
                  onChange={(e) => setPfsN(Number(e.target.value))}
                  className="w-full h-2 accent-blue-600 cursor-pointer"
                  aria-label="顶点数 n"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    边数 e（密度 e/n = {(clampedE / pfsN).toFixed(1)}）
                  </span>
                  <span className="font-mono font-bold text-blue-800">{clampedE}</span>
                </div>
                <input
                  type="range"
                  min={pfsN}
                  max={maxE}
                  step={Math.max(1, Math.floor((maxE - pfsN) / 100))}
                  value={clampedE}
                  onChange={(e) => setPfsE(Number(e.target.value))}
                  className="w-full h-2 accent-blue-600 cursor-pointer"
                  aria-label="边数 e"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="font-semibold text-[var(--ink-primary)]">当前观察分叉度 d</span>
                  <span className="font-mono font-bold text-red-700">
                    d = {clampedD}（推荐 d* = {theoreticalDStar}）
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={maxPlotD}
                  value={clampedD}
                  onChange={(e) => setPfsD(Number(e.target.value))}
                  className="w-full h-2 accent-red-600 cursor-pointer"
                  aria-label="分叉度 d"
                />
              </div>
            </div>

            {/* Interactive SVG Curve */}
            <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-3">
              {(() => {
                const W = 780;
                const H = 355;
                const padL = 86;
                const padR = 28;
                const padT = 42;
                const padB = 54;
                const innerW = W - padL - padR;
                const innerH = H - padT - padB;
                const xOf = (dVal: number) =>
                  padL + ((dVal - 2) / Math.max(1, maxPlotD - 2)) * innerW;
                const yOf = (val: number) =>
                  padT + innerH - (val / pfsChart.maxY) * innerH;

                const polyTotal = pfsChart.pts
                  .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.total).toFixed(1)}`)
                  .join(' ');
                const polyDel = pfsChart.pts
                  .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.delMax).toFixed(1)}`)
                  .join(' ');
                const polyInc = pfsChart.pts
                  .map((p) => `${xOf(p.d).toFixed(1)},${yOf(p.increase).toFixed(1)}`)
                  .join(' ');

                const starX = xOf(pfsChart.starPt.d);
                const starY = yOf(pfsChart.starPt.total);
                const curX = xOf(pfsChart.curPt.d);
                const curY = yOf(pfsChart.curPt.total);

                const xTickCount = 6;
                const xTicks = Array.from({ length: xTickCount + 1 }, (_, i) =>
                  Math.round(2 + (i / xTickCount) * (maxPlotD - 2)),
                );

                const badgeX = Math.min(W - padR - 120, Math.max(padL + 4, starX - 60));

                return (
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full min-w-[600px] h-auto max-w-[780px] mx-auto block select-none"
                    role="img"
                    aria-label="图 PFS 代价随分叉度 d 变化曲线"
                  >
                    {/* Horizontal gridlines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                      const y = padT + innerH * (1 - frac);
                      const v = Math.round(pfsChart.maxY * frac);
                      return (
                        <g key={frac}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={W - padR}
                            y2={y}
                            stroke="#d4e0f0"
                            strokeWidth={1}
                          />
                          <text
                            x={padL - 10}
                            y={y}
                            textAnchor="end"
                            dominantBaseline="central"
                            fontSize={14}
                            fill="#475569"
                            fontFamily="Consolas, 'SimSun', monospace"
                          >
                            {formatTickValue(v)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Axes */}
                    <line x1={padL} y1={padT} x2={padL} y2={padT + innerH} stroke="#64748b" strokeWidth={1.6} />
                    <line x1={padL} y1={padT + innerH} x2={W - padR} y2={padT + innerH} stroke="#64748b" strokeWidth={1.6} />

                    {/* X ticks */}
                    {xTicks.map((tick, idx) => (
                      <g key={`${tick}-${idx}`}>
                        <line
                          x1={xOf(tick)}
                          y1={padT + innerH}
                          x2={xOf(tick)}
                          y2={padT + innerH + 6}
                          stroke="#64748b"
                          strokeWidth={1.5}
                        />
                        <text
                          x={xOf(tick)}
                          y={padT + innerH + 22}
                          textAnchor="middle"
                          fontSize={14}
                          fill="#334866"
                          fontFamily="Consolas, 'SimSun', monospace"
                        >
                          {tick}
                        </text>
                      </g>
                    ))}
                    <text
                      x={padL + innerW / 2}
                      y={H - 8}
                      textAnchor="middle"
                      fontSize={15}
                      fontWeight={600}
                      fill="#334866"
                    >
                      分叉度 d
                    </text>

                    {/* Curves */}
                    <polyline
                      points={polyDel}
                      fill="none"
                      stroke="#60a5fa"
                      strokeWidth={2.4}
                      strokeDasharray="6 4"
                    />
                    <polyline
                      points={polyInc}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth={2.4}
                      strokeDasharray="6 4"
                    />
                    <polyline
                      points={polyTotal}
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth={3.2}
                    />

                    {/* Theoretical optimal d* vertical marker */}
                    <line
                      x1={starX}
                      y1={padT}
                      x2={starX}
                      y2={padT + innerH}
                      stroke="#1d4ed8"
                      strokeWidth={1.8}
                      strokeDasharray="4 3"
                    />
                    <circle cx={starX} cy={starY} r={6.5} fill="#1d4ed8" stroke="#ffffff" strokeWidth={2} />
                    <rect
                      x={badgeX}
                      y={4}
                      width={120}
                      height={28}
                      rx={7}
                      fill="#eff6ff"
                      stroke="#1d4ed8"
                      strokeWidth={1.4}
                    />
                    <text
                      x={badgeX + 60}
                      y={18}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={14.5}
                      fontWeight={700}
                      fill="#1d4ed8"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      d* = {pfsChart.starPt.d}
                    </text>

                    {/* User selected d pin */}
                    <circle cx={curX} cy={curY} r={7.5} fill="#dc2626" stroke="#ffffff" strokeWidth={2.2} />
                  </svg>
                );
              })()}

              {/* Legend */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-6 rounded bg-blue-700" />
                  总代价 <MathFormula tex="T_{\text{PFS}}(d) = (nd + e)\log_d n" />
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-6 border-t-2 border-dashed border-blue-400" />
                  下滤 <MathFormula tex="n\cdot d\log_d n" />
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-6 border-t-2 border-dashed border-red-600" />
                  上滤 <MathFormula tex="e\log_d n" />
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-full bg-red-600" />
                  当前选定 d = {clampedD}
                </span>
              </div>
            </div>

            {/* Live numerical readout */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm sm:text-base">
              <div className="rounded-xl border border-red-200 bg-red-50/40 p-4">
                <div className="text-xs text-[var(--ink-muted)]">当前选择 d = {clampedD}</div>
                <div className="font-mono text-lg font-bold text-red-900 mt-1">
                  总代价 {Math.round(pfsChart.curPt.total)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-1 font-mono">
                  delMax {Math.round(pfsChart.curPt.delMax)} + increase {Math.round(pfsChart.curPt.increase)}
                </div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <div className="text-xs text-[var(--ink-muted)]">理论推荐 d* ≈ e/n + 2 = {theoreticalDStar}</div>
                <div className="font-mono text-lg font-bold text-blue-900 mt-1">
                  总代价 {Math.round(pfsChart.starPt.total)}
                </div>
                <div className="text-xs text-[var(--ink-secondary)] mt-1">
                  相对二叉堆（d=2，总代价 {Math.round(pfsChart.binPt.total)}）节省{' '}
                  <strong>
                    {Math.max(
                      0,
                      Math.round((1 - pfsChart.starPt.total / Math.max(1, pfsChart.binPt.total)) * 100),
                    )}
                    %
                  </strong>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-4">
                <div className="text-xs text-[var(--ink-muted)]">稀疏图与稠密图两极结论</div>
                <div className="text-sm text-[var(--ink-secondary)] leading-7 mt-1">
                  稀疏图（<MathFormula tex="e=\Theta(n)" />）取常数 <MathFormula tex="d^*" />，得 <MathFormula tex="O(n\log n)" />；稠密图（<MathFormula tex="e=\Theta(n^2)" />）取 <MathFormula tex="d^*\approx n" />，得 <MathFormula tex="O(n^2)=O(e)" />。
                </div>
              </div>
            </div>

            {/* Formal formula summary */}
            <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/60 p-4 text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-2">
              <p>
                在邻接表表示的图上运行 PFS（例如 Dijkstra 或 Prim），累计需要 <MathFormula tex="n" /> 次 <code>delMax</code> 与至多 <MathFormula tex="e" /> 次 <code>increase</code>，总体时间表达式为：
              </p>
              <MathFormula
                display
                tex="T_{\text{PFS}}(d) = n \cdot d \log_d n + e \cdot \log_d n = (n\cdot d + e)\log_d n"
              />
              <p>
                当取 <MathFormula tex="d^* \approx e/n + 2" /> 时，括号内两项恰好量级相当（<MathFormula tex="nd^* \approx e + 2n" />，其中 <MathFormula tex="+2" /> 确保稀疏图下仍有 <MathFormula tex="d \ge 2" />），整体复杂度自适应地收敛至 <MathFormula tex="O\!\left(e\log_{e/n+2} n\right)" />。尤其当图为稠密图（<MathFormula tex="e = \Theta(n^2)" />）时，<MathFormula tex="\log_{n} n = 1" />，成功消去了二叉堆多出的 <MathFormula tex="\log n" /> 因子。
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
