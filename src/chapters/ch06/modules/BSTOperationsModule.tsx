import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import { computeTreeLayout, trimSegment } from '../algorithms/treeLayout';
import {
  BST_CODE,
  buildBstFromKeys,
  catalanNumber,
  generateBstInsertTrace,
  generateBstRemoveTrace,
  generateBstSearchTrace,
  generateBstSequenceInsertTrace,
  getTreeHeight,
  type BstTreeSnapshot,
  type BstTraceResult,
} from '../algorithms/bstOpsTrace';
import { SvgBottomBadge, SvgPointerArrow } from '../components/TreeSvgPrimitives';

const SLIDE_TREE_KEYS = [36, 27, 58, 6, 53, 69, 46, 40, 64];

interface BstPreset {
  id: string;
  label: string;
  hint: string;
  build: () => BstTraceResult;
  defaultInput: string;
  codeMode: 'search' | 'insert' | 'remove';
}

const BST_PRESETS: BstPreset[] = [
  {
    id: 'slide-search',
    label: '标准查找示例 · 查找 40',
    hint: '在常规 BST 中演示自顶向下的减而治之查找，并观察中序候选区间同步收缩',
    build: () => generateBstSearchTrace(buildBstFromKeys(SLIDE_TREE_KEYS), 40),
    defaultInput: '55',
    codeMode: 'search',
  },
  {
    id: 'two-child-root',
    label: '双分支删根 · 李代桃僵 remove(36)',
    hint: '根节点 36 同时有左、右孩子，通过 eov(_x->rc) 找到直接后继 40 交换后再删除',
    build: () => generateBstRemoveTrace(buildBstFromKeys(SLIDE_TREE_KEYS), 36),
    defaultInput: '36',
    codeMode: 'remove',
  },
  {
    id: 'one-child',
    label: '单分支删除 · 子承父业 remove(69)',
    hint: '节点 69 只有左孩子 64，由 64 直接顶替 69 接入父节点 58 下方',
    build: () => generateBstRemoveTrace(buildBstFromKeys(SLIDE_TREE_KEYS), 69),
    defaultInput: '69',
    codeMode: 'remove',
  },
  {
    id: 'degenerate',
    label: '升序插入退化（链状树高 n − 1）',
    hint: '依次插入升序序列 12, 24, 36, 48, 60, 72，观察 BST 退化为单向链表',
    build: () => generateBstSequenceInsertTrace([12, 24, 36, 48, 60, 72]),
    defaultInput: '84',
    codeMode: 'insert',
  },
];

type GlobalPitfallVariant = 'valid-7' | 'invalid-3' | 'invalid-6';

interface PitfallNode {
  id: number;
  key: number;
  lc: number | null;
  rc: number | null;
  minBound: number | null;
  maxBound: number | null;
  localOk: boolean;
  globalOk: boolean;
}

function buildPitfallTree(variant: GlobalPitfallVariant): {
  rootId: number;
  nodes: Record<number, PitfallNode>;
  inorder: { id: number; key: number; bad: boolean }[];
  summary: string;
} {
  const base: Record<number, PitfallNode> = {
    1: { id: 1, key: 5, lc: 2, rc: 3, minBound: null, maxBound: null, localOk: true, globalOk: true },
    2: { id: 2, key: 2, lc: null, rc: null, minBound: null, maxBound: 5, localOk: true, globalOk: true },
    3: { id: 3, key: 11, lc: 4, rc: 5, minBound: 5, maxBound: null, localOk: true, globalOk: true },
    4: { id: 4, key: 8, lc: null, rc: null, minBound: 5, maxBound: 11, localOk: true, globalOk: true },
    5: { id: 5, key: 18, lc: null, rc: null, minBound: 11, maxBound: null, localOk: true, globalOk: true },
  };

  if (variant === 'valid-7') {
    base[4].lc = 6;
    base[6] = { id: 6, key: 7, lc: null, rc: null, minBound: 5, maxBound: 8, localOk: true, globalOk: true };
  } else if (variant === 'invalid-3') {
    base[4].lc = 6;
    base[6] = { id: 6, key: 3, lc: null, rc: null, minBound: 5, maxBound: 8, localOk: true, globalOk: false };
  } else {
    base[2].rc = 6;
    base[6] = { id: 6, key: 6, lc: null, rc: null, minBound: 2, maxBound: 5, localOk: true, globalOk: false };
  }

  const inorder: { id: number; key: number; bad: boolean }[] = [];
  function dfs(id: number | null) {
    if (id === null) return;
    const nd = base[id];
    dfs(nd.lc);
    inorder.push({ id: nd.id, key: nd.key, bad: !nd.globalOk });
    dfs(nd.rc);
  }
  dfs(1);

  for (let i = 1; i < inorder.length; i++) {
    if (inorder[i - 1].key > inorder[i].key) {
      inorder[i - 1].bad = true;
      inorder[i].bad = true;
    }
  }

  const summary =
    variant === 'valid-7'
      ? '节点 7 既满足局部条件 7 < 8，又落在祖先逐层传递下来的全局允许区间 (5, 8) 内；中序序列 2, 5, 7, 8, 11, 18 严格递增，是一棵合法的 BST。'
      : variant === 'invalid-3'
        ? '节点 3 虽然满足局部条件 3 < 8，但它位于根节点 5 的右子树中，祖先约束向下传递的合法区间为 (5, 8)，3 违背了全局下界 3 > 5。中序序列出现 5 后紧跟 3 的逆序。'
        : '节点 6 虽然满足局部条件 6 > 2，但它位于根节点 5 的左子树中，祖先约束向下传递的合法区间为 (2, 5)，6 违背了全局上界 6 < 5。中序序列出现 6 后紧跟 5 的逆序。';

  return { rootId: 1, nodes: base, inorder, summary };
}

interface MiniShapeSpec {
  id: string;
  label: string;
  height: number;
  perms: string[];
  nodes: { key: number; x: number; y: number }[];
  edges: [number, number][];
}

const N3_CATALAN_SHAPES: MiniShapeSpec[] = [
  {
    id: 'rr',
    label: '右斜链',
    height: 2,
    perms: ['1, 2, 3'],
    nodes: [
      { key: 1, x: 28, y: 24 },
      { key: 2, x: 62, y: 57 },
      { key: 3, x: 96, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'rl',
    label: '右左折链',
    height: 2,
    perms: ['1, 3, 2'],
    nodes: [
      { key: 1, x: 30, y: 24 },
      { key: 3, x: 92, y: 57 },
      { key: 2, x: 56, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'bal',
    label: '理想平衡',
    height: 1,
    perms: ['2, 1, 3', '2, 3, 1'],
    nodes: [
      { key: 2, x: 62, y: 28 },
      { key: 1, x: 28, y: 78 },
      { key: 3, x: 96, y: 78 },
    ],
    edges: [
      [0, 1],
      [0, 2],
    ],
  },
  {
    id: 'lr',
    label: '左右折链',
    height: 2,
    perms: ['3, 1, 2'],
    nodes: [
      { key: 3, x: 94, y: 24 },
      { key: 1, x: 32, y: 57 },
      { key: 2, x: 68, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'll',
    label: '左斜链',
    height: 2,
    perms: ['3, 2, 1'],
    nodes: [
      { key: 3, x: 96, y: 24 },
      { key: 2, x: 62, y: 57 },
      { key: 1, x: 28, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
];

export function BSTOperationsModule() {
  const [activePresetId, setActivePresetId] = useState<string>(BST_PRESETS[1].id);
  const [traceRes, setTraceRes] = useState<BstTraceResult>(() => BST_PRESETS[1].build());
  const [liveTree, setLiveTree] = useState<BstTreeSnapshot>(() => traceRes.finalTree);
  const [codeMode, setCodeMode] = useState<'search' | 'insert' | 'remove'>(BST_PRESETS[1].codeMode);
  const [keyInput, setKeyInput] = useState<string>('55');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(900);

  // Global Order Pitfall mode
  const [showGlobalCheck, setShowGlobalCheck] = useState<boolean>(false);
  const [pitfallVariant, setPitfallVariant] = useState<GlobalPitfallVariant>('invalid-3');

  // Proof Lab state
  const [labN, setLabN] = useState<number>(64);

  const steps = traceRes.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const applyPreset = (preset: BstPreset) => {
    setIsPlaying(false);
    setShowGlobalCheck(false);
    const next = preset.build();
    setActivePresetId(preset.id);
    setTraceRes(next);
    setLiveTree(next.finalTree);
    setCodeMode(preset.codeMode);
    setKeyInput(preset.defaultInput);
    setStepIndex(0);
  };

  const runLiveOperation = (op: 'search' | 'insert' | 'remove', explicitKey?: number) => {
    const val = explicitKey ?? Number(keyInput.trim());
    if (!Number.isFinite(val) || !Number.isInteger(val)) return;
    setIsPlaying(false);
    setShowGlobalCheck(false);
    setActivePresetId('custom');
    const base = liveTree;
    let next: BstTraceResult;
    if (op === 'search') {
      next = generateBstSearchTrace(base, val);
    } else if (op === 'insert') {
      if (base.size >= 16) return;
      next = generateBstInsertTrace(base, val);
    } else {
      next = generateBstRemoveTrace(base, val);
    }
    setTraceRes(next);
    setLiveTree(next.finalTree);
    setCodeMode(op);
    setStepIndex(0);
  };

  const layout = useMemo(() => {
    if (!step) return null;
    return computeTreeLayout(step.tree.rootId, step.tree.nodes, {
      ghost: step.ghost,
      padTop: 90,
      padX: 100,
      padBottom: 72,
      rowGap: 108,
    });
  }, [step]);

  const pitfallData = useMemo(() => buildPitfallTree(pitfallVariant), [pitfallVariant]);
  const pitfallLayout = useMemo(
    () =>
      computeTreeLayout(pitfallData.rootId, pitfallData.nodes, {
        padTop: 68,
        padX: 102,
        padBottom: 68,
        colGap: 94,
        rowGap: 110,
        nodeRadius: 26,
      }),
    [pitfallData],
  );

  // Compute pointer stacks per node so multiple pointers on the same node never overlap
  const pointersByNode = useMemo(() => {
    const map = new Map<number, { label: string; tone: 'teal' | 'blue' | 'amber' | 'rose' | 'emerald' }[]>();
    if (!step) return map;
    const add = (id: number | null, label: string, tone: 'teal' | 'blue' | 'amber' | 'rose' | 'emerald') => {
      if (id === null) return;
      const list = map.get(id) ?? [];
      list.push({ label, tone });
      map.set(id, list);
    };
    if (step.xId !== null && step.pId !== null && step.xId === step.pId) {
      add(step.xId, '_x = _p', 'amber');
    } else {
      add(step.xId, '_x', 'teal');
      add(step.pId, '_p', 'blue');
    }
    add(step.rId, '_r', 'emerald');
    add(step.sId, 's (后继)', 'rose');
    return map;
  }, [step]);

  // Proof Lab chart calculations for n in [2, 256]
  const chartData = useMemo(() => {
    const maxN = 256;
    const maxH = 60;
    const W = 660;
    const H = 295;
    const padL = 60;
    const padR = 26;
    const padT = 34;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const xOf = (n: number) => padL + ((n - 2) / (maxN - 2)) * plotW;
    const yOf = (h: number) => padT + plotH - (Math.min(h, maxH) / maxH) * plotH;

    const sampleNs: number[] = [];
    for (let n = 2; n <= maxN; n += 2) sampleNs.push(n);

    const pathOf = (fn: (n: number) => number, stopAtMax = false) => {
      const pts: string[] = [];
      for (const n of sampleNs) {
        const val = fn(n);
        if (stopAtMax && val > maxH + 2) break;
        pts.push(`${pts.length === 0 ? 'M' : 'L'} ${xOf(n).toFixed(1)} ${yOf(val).toFixed(1)}`);
      }
      return pts.join(' ');
    };

    const worstFn = (n: number) => n - 1;
    const catalanFn = (n: number) => Math.max(0, 2 * Math.sqrt(n) - 2);
    const randPermFn = (n: number) => Math.max(0, 2.07 * Math.log2(n) - 1.2);
    const idealFn = (n: number) => Math.floor(Math.log2(n));

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxH,
      xOf,
      yOf,
      worstPath: pathOf(worstFn, true),
      catalanPath: pathOf(catalanFn),
      randPermPath: pathOf(randPermFn),
      idealPath: pathOf(idealFn),
      probe: {
        x: xOf(labN),
        worst: worstFn(labN),
        catalan: catalanFn(labN),
        randPerm: randPermFn(labN),
        ideal: idealFn(labN),
      },
    };
  }, [labN]);

  const liveHeight = step ? getTreeHeight(step.tree) : -1;
  const idealLowerBound = step && step.tree.size > 0 ? Math.floor(Math.log2(step.tree.size)) : 0;
  const isHeightSkewed = step !== undefined && step.tree.size > 0 && liveHeight > 2 * idealLowerBound;

  return (
    <AlgorithmPageShell
      sectionCode="06-A1 · B1–B3 · C1"
      title="BST 查找、插入、删除与树高退化"
      subtitle="循关键码访问 · 减而治之 · 子承父业与李代桃僵 · 双随机统计口径"
      coreIdea="二叉搜索树要求每个节点大于左子树中所有节点、小于右子树中所有节点。凭借这一全局顺序性，中序遍历恰好得到有序序列，查找、插入与删除都可沿单一路径在 O(h) 时间内完成。然而普通 BST 并不约束树高，若按接近有序的序列插入，树高 h 会退化至 n − 1，因此理解退化成因是引入平衡树的前提。"
      complexityMetrics={[
        { label: '查找 / 插入 / 删除', formula: 'O(h)', note: '沿根到叶的单条路径逐层比较或更新高度', tone: 'neutral' },
        { label: '理想平衡树高下界', formula: '\\lfloor \\log_2 n \\rfloor', note: 'n 个节点能达到的最低树高', tone: 'good' },
        { label: '随机排列插入期望树高', formula: '\\Theta(\\log n)', note: '矮树对应的排列数多、权重更高', tone: 'good' },
        { label: '最坏有序插入树高', formula: 'n - 1', note: '退化为单向链表，丧失对数查找优势', tone: 'bad' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Top Bar: Presets + Global Check Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {BST_PRESETS.map((preset) => {
                const isActive = !showGlobalCheck && activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.hint}
                    onClick={() => applyPreset(preset)}
                    className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                      isActive
                        ? 'border-blue-500 bg-blue-50 text-blue-900 font-semibold'
                        : 'border-[var(--border-soft)] bg-white text-[var(--ink-secondary)] hover:border-blue-400 hover:text-blue-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setShowGlobalCheck((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                showGlobalCheck
                  ? 'border-red-400 bg-red-50 text-red-800 shadow-xs'
                  : 'border-[var(--border-soft)] bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:border-red-300 hover:text-red-800'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              {showGlobalCheck ? '返回 BST 操作台' : '全局顺序性检查（局部 vs 全局陷阱）'}
            </button>
          </div>

          {showGlobalCheck ? (
            /* Global Order Pitfall Panel */
            <div className="rounded-2xl border border-red-200/80 bg-[#f8fbff] p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                    全局顺序性检查：为何“局部有序”不等于“全局有序”？
                  </h3>
                  <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                    BST 的顺序性约束的是整棵左、右子树：自顶向下每向左转一次就收紧上界，每向右转一次就收紧下界，每个节点都必须落在祖先逐层传递的开区间 <code className="font-mono text-xs bg-white border border-[var(--border-soft)] px-1.5 py-0.5 rounded">(min, max)</code> 内，而不只是比直接父亲小或大。切换下方叶子取值，观察局部检查通过却违背全局约束的典型陷阱。
                  </p>
                </div>

                <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-white p-1">
                  {(
                    [
                      { id: 'invalid-3', label: '8 的左子置为 3（违背根 5）' },
                      { id: 'valid-7', label: '8 的左子置为 7（合法）' },
                      { id: 'invalid-6', label: '2 的右子置为 6（违背根 5）' },
                    ] as { id: GlobalPitfallVariant; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPitfallVariant(opt.id)}
                      className={`rounded-lg px-3 py-1.5 text-sm transition ${
                        pitfallVariant === opt.id
                          ? opt.id === 'valid-7'
                            ? 'bg-blue-50 text-blue-900 font-semibold'
                            : 'bg-red-50 text-red-800 font-semibold'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white py-3">
                <svg
                  width={pitfallLayout.width}
                  height={pitfallLayout.height}
                  viewBox={`0 0 ${pitfallLayout.width} ${pitfallLayout.height}`}
                  className="mx-auto block"
                >
                  {/* Edges */}
                  {pitfallLayout.edges.map((e) => {
                    const child = pitfallData.nodes[e.toId];
                    const seg = trimSegment(
                      e.x1,
                      e.y1,
                      e.x2,
                      e.y2,
                      pitfallLayout.nodeRadius,
                      pitfallLayout.nodeRadius,
                    );
                    return (
                      <line
                        key={`${e.fromId}-${e.toId}`}
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        stroke={!child.globalOk ? '#dc2626' : '#94a3b8'}
                        strokeWidth={!child.globalOk ? 2.8 : 2}
                        strokeDasharray={!child.globalOk ? '5 4' : undefined}
                      />
                    );
                  })}

                  {/* Nodes + (min, max) global range labels */}
                  {pitfallLayout.nodes.map((pos) => {
                    const nd = pitfallData.nodes[pos.id];
                    const minStr = nd.minBound === null ? '−∞' : String(nd.minBound);
                    const maxStr = nd.maxBound === null ? '+∞' : String(nd.maxBound);
                    const intervalStr = `(${minStr}, ${maxStr})`;
                    const pillW = Math.max(84, intervalStr.length * 9.5 + 18);
                    const isBad = !nd.globalOk;

                    return (
                      <g key={pos.id}>
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={pitfallLayout.nodeRadius}
                          fill={isBad ? '#fee2e2' : '#ffffff'}
                          stroke={isBad ? '#dc2626' : nd.id === 1 ? '#1d4ed8' : '#334866'}
                          strokeWidth={isBad ? 3 : nd.id === 1 ? 2.5 : 2}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + 6}
                          textAnchor="middle"
                          fontSize="17"
                          fontWeight="700"
                          fill={isBad ? '#991b1b' : '#0f172a'}
                        >
                          {nd.key}
                        </text>

                        {/* Global valid interval pill below node */}
                        <rect
                          x={pos.x - pillW / 2}
                          y={pos.y + pitfallLayout.nodeRadius + 8}
                          width={pillW}
                          height={25}
                          rx={6}
                          fill={isBad ? '#fef2f2' : '#eff6ff'}
                          stroke={isBad ? '#fca5a5' : '#bfdbfe'}
                          strokeWidth={1.3}
                        />
                        <text
                          x={pos.x}
                          y={pos.y + pitfallLayout.nodeRadius + 25.5}
                          textAnchor="middle"
                          fontSize="14"
                          fontWeight="600"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill={isBad ? '#b91c1c' : '#1e3a8a'}
                        >
                          {intervalStr}
                        </text>

                        {isBad && (
                          <SvgPointerArrow
                            x={pos.x}
                            y={pos.y}
                            radius={pitfallLayout.nodeRadius}
                            side={pos.side}
                            label="越界"
                            tone="rose"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Inorder strip verification */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[var(--ink-secondary)]">
                    中序遍历序列：
                  </span>
                  {pitfallData.inorder.map((item) => (
                    <span
                      key={item.id}
                      className={`inline-flex h-8 min-w-[36px] items-center justify-center rounded-lg border px-2 font-mono text-sm font-bold ${
                        item.bad
                          ? 'border-red-400 bg-red-50 text-red-800'
                          : 'border-[var(--border-soft)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {item.key}
                    </span>
                  ))}
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                    pitfallVariant === 'valid-7' ? 'text-blue-700' : 'text-red-700'
                  }`}
                >
                  {pitfallVariant === 'valid-7' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      单调递增，顺序性成立
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      出现逆序，非合法 BST
                    </>
                  )}
                </span>
              </div>

              <p className="text-base leading-8 text-[var(--ink-primary)] bg-white rounded-xl border border-[var(--border-soft)] px-4 py-3.5">
                {pitfallData.summary}
              </p>
            </div>
          ) : (
            /* Main BST Interactive Workbench */
            <>
              {/* Live Operation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)]/65 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-[var(--ink-secondary)]">
                    在当前树上执行（也可直接点击树中节点填入关键码）：
                  </span>
                  <input
                    type="number"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') runLiveOperation('search');
                    }}
                    className="w-24 rounded-lg border border-[var(--border-soft)] bg-white px-3 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)] focus:border-blue-500 focus:outline-none"
                    aria-label="输入关键码"
                  />
                  <button
                    type="button"
                    onClick={() => runLiveOperation('search')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-900 hover:bg-blue-100 transition"
                  >
                    <Search className="h-3.5 w-3.5" />
                    查找 search
                  </button>
                  <button
                    type="button"
                    onClick={() => runLiveOperation('insert')}
                    disabled={liveTree.size >= 16}
                    title={liveTree.size >= 16 ? '节点数已达 16 个展示上限，请先删除部分节点或重置预设' : '插入该关键码'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-400 bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-45 transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    插入 insert
                  </button>
                  <button
                    type="button"
                    onClick={() => runLiveOperation('remove')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-900 hover:bg-red-100 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    删除 remove
                  </button>
                </div>

                {step && (
                  <div className="flex flex-wrap items-center gap-3 font-mono text-sm text-[var(--ink-secondary)]">
                    <span>
                      规模 <strong className="text-[var(--ink-primary)]">{step.tree.size}</strong>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 ${
                        isHeightSkewed
                          ? 'border-red-300 bg-red-50 text-red-800 font-semibold'
                          : 'border-blue-200 bg-white text-[var(--ink-secondary)]'
                      }`}
                    >
                      <span>
                        树高 <strong className={isHeightSkewed ? 'text-red-700' : 'text-[var(--ink-primary)]'}>{liveHeight}</strong>
                      </span>
                      {step.tree.size > 0 && (
                        <span className="text-xs">
                          （理想下界 ⌊log₂ n⌋ = {idealLowerBound}
                          {isHeightSkewed ? ' · 显著退化' : ''}）
                        </span>
                      )}
                    </span>
                    <span>
                      比较 <strong className="text-[var(--ink-primary)]">{step.comparisons}</strong> 次
                    </span>
                  </div>
                )}
              </div>

              {/* SVG Binary Tree Stage */}
              {step && layout && (
                <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
                  {/* Legend */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-blue-700" />
                        <span className="text-[var(--ink-secondary)]">_x（当前 / 目标）</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full border-2 border-blue-600 bg-blue-100" />
                        <span className="text-[var(--ink-secondary)]">_p（父节点）</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-blue-500" />
                        <span className="text-[var(--ink-secondary)]">_r（接替孩子）</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-red-600" />
                        <span className="text-[var(--ink-secondary)]">s（直接后继）</span>
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      点击任意节点可将关键码填入输入框
                    </span>
                  </div>

                  {/* Tree SVG */}
                  <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-white py-2">
                    <svg
                      width={layout.width}
                      height={layout.height}
                      viewBox={`0 0 ${layout.width} ${layout.height}`}
                      className="mx-auto block"
                    >
                      <defs>
                        <marker id="bst-arrow-blue" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#2563eb" />
                        </marker>
                        <marker id="bst-arrow-red" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
                          <path d="M 0 1 L 7 4 L 0 7 z" fill="#dc2626" />
                        </marker>
                      </defs>

                      {/* Regular Tree Edges */}
                      {layout.edges.map((edge) => {
                        const seg = trimSegment(
                          edge.x1,
                          edge.y1,
                          edge.x2,
                          edge.y2,
                          layout.nodeRadius,
                          layout.nodeRadius,
                        );
                        const onPath =
                          step.visitedIds.includes(edge.fromId) &&
                          (step.visitedIds.includes(edge.toId) || edge.isGhost);
                        return (
                          <line
                            key={`${edge.fromId}-${edge.toId}`}
                            x1={seg.x1}
                            y1={seg.y1}
                            x2={seg.x2}
                            y2={seg.y2}
                            stroke={edge.isGhost ? '#1d4ed8' : onPath ? '#1d4ed8' : '#cbd5e1'}
                            strokeWidth={edge.isGhost ? 2.2 : onPath ? 3 : 2}
                            strokeDasharray={edge.isGhost ? '6 4' : undefined}
                          />
                        );
                      })}

                      {/* Curved Rewiring Arrow (e.g., _p -> _r in "子承父业") */}
                      {step.rewireArrow &&
                        layout.nodeMap[step.rewireArrow.fromId] &&
                        layout.nodeMap[step.rewireArrow.toId] &&
                        (() => {
                          const from = layout.nodeMap[step.rewireArrow.fromId];
                          const to = layout.nodeMap[step.rewireArrow.toId];
                          const seg = trimSegment(
                            from.x,
                            from.y,
                            to.x,
                            to.y,
                            layout.nodeRadius + 2,
                            layout.nodeRadius + 6,
                          );
                          const midX = (seg.x1 + seg.x2) / 2 + (to.x >= from.x ? 46 : -46);
                          const midY = (seg.y1 + seg.y2) / 2;
                          const labelX = 0.25 * seg.x1 + 0.5 * midX + 0.25 * seg.x2;
                          const labelY = 0.25 * seg.y1 + 0.5 * midY + 0.25 * seg.y2;
                          return (
                            <g className="pointer-events-none">
                              <path
                                d={`M ${seg.x1} ${seg.y1} Q ${midX} ${midY} ${seg.x2} ${seg.y2}`}
                                fill="none"
                                stroke="#2563eb"
                                strokeWidth={2.6}
                                strokeDasharray="6 3"
                                markerEnd="url(#bst-arrow-blue)"
                              />
                              <rect
                                x={labelX - 40}
                                y={labelY - 12}
                                width={80}
                                height={24}
                                rx={6}
                                fill="#eff6ff"
                                stroke="#93c5fd"
                                strokeWidth={1.3}
                              />
                              <text
                                x={labelX}
                                y={labelY + 5}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="700"
                                fontFamily="Consolas, 'SimSun', monospace"
                                fill="#1e3a8a"
                              >
                                {step.rewireArrow.label}
                              </text>
                            </g>
                          );
                        })()}

                      {/* Dashed Swap Arc during 2-child removal (trimmed cleanly to node borders) */}
                      {step.swappedPair &&
                        layout.nodeMap[step.swappedPair[0]] &&
                        layout.nodeMap[step.swappedPair[1]] &&
                        (() => {
                          const a = layout.nodeMap[step.swappedPair[0]];
                          const b = layout.nodeMap[step.swappedPair[1]];
                          const seg = trimSegment(
                            a.x,
                            a.y,
                            b.x,
                            b.y,
                            layout.nodeRadius + 4,
                            layout.nodeRadius + 7,
                          );
                          const dx = seg.x2 - seg.x1;
                          const dy = seg.y2 - seg.y1;
                          const dist = Math.hypot(dx, dy) || 1;
                          // Pick normal pointing outward-left so the arc curves away from intermediate subtree nodes
                          let nx = -dy / dist;
                          let ny = dx / dist;
                          if (nx > 0) {
                            nx = -nx;
                            ny = -ny;
                          }
                          const bend = Math.max(54, dist * 0.34);
                          const ctrlX = (seg.x1 + seg.x2) / 2 + nx * bend;
                          const ctrlY = (seg.y1 + seg.y2) / 2 + ny * bend;
                          const labelX = 0.25 * seg.x1 + 0.5 * ctrlX + 0.25 * seg.x2;
                          const labelY = 0.25 * seg.y1 + 0.5 * ctrlY + 0.25 * seg.y2;
                          return (
                            <g className="pointer-events-none">
                              <path
                                d={`M ${seg.x1} ${seg.y1} Q ${ctrlX} ${ctrlY} ${seg.x2} ${seg.y2}`}
                                fill="none"
                                stroke="#dc2626"
                                strokeWidth={2.6}
                                strokeDasharray="6 4"
                                markerEnd="url(#bst-arrow-red)"
                              />
                              <rect
                                x={labelX - 40}
                                y={labelY - 12}
                                width={80}
                                height={24}
                                rx={6}
                                fill="#fef2f2"
                                stroke="#fca5a5"
                                strokeWidth={1.3}
                              />
                              <text
                                x={labelX}
                                y={labelY + 5}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="700"
                                fontFamily="Consolas, 'SimSun', monospace"
                                fill="#991b1b"
                              >
                                交换键值
                              </text>
                            </g>
                          );
                        })()}

                      {/* Tree Nodes */}
                      {layout.nodes.map((pos) => {
                        if (pos.isGhost) {
                          const ptrs = pointersByNode.get(pos.id) ?? [];
                          return (
                            <g key={pos.id}>
                              <circle
                                cx={pos.x}
                                cy={pos.y}
                                r={layout.nodeRadius - 2}
                                fill="#eff6ff"
                                stroke="#1d4ed8"
                                strokeWidth={2}
                                strokeDasharray="5 4"
                              />
                              <text
                                x={pos.x}
                                y={pos.y + 5}
                                textAnchor="middle"
                                fontSize="14"
                                fontWeight="700"
                                fontFamily="Consolas, 'SimSun', monospace"
                                fill="#1d4ed8"
                              >
                                null
                              </text>
                              {ptrs.map((p, i) => (
                                <SvgPointerArrow
                                  key={p.label}
                                  x={pos.x}
                                  y={pos.y}
                                  radius={layout.nodeRadius - 2}
                                  side={pos.side}
                                  label={p.label}
                                  tone={p.tone}
                                  stackIndex={i}
                                />
                              ))}
                            </g>
                          );
                        }

                        const nd = step.tree.nodes[pos.id];
                        if (!nd) return null;
                        const isX = step.xId === nd.id;
                        const isP = step.pId === nd.id;
                        const isR = step.rId === nd.id;
                        const isS = step.sId === nd.id;
                        const isUpdating = step.updatingHeightId === nd.id;
                        const isVisited = step.visitedIds.includes(nd.id);
                        const ptrs = pointersByNode.get(nd.id) ?? [];

                        let fill = '#ffffff';
                        let stroke = '#334866';
                        let textFill = '#0f172a';
                        let strokeWidth = 2;

                        if (isS) {
                          fill = '#dc2626';
                          stroke = '#b91c1c';
                          textFill = '#ffffff';
                          strokeWidth = 2.8;
                        } else if (isX) {
                          fill = '#1d4ed8';
                          stroke = '#1e3a8a';
                          textFill = '#ffffff';
                          strokeWidth = 2.8;
                        } else if (isR) {
                          fill = '#2563eb';
                          stroke = '#1e40af';
                          textFill = '#ffffff';
                          strokeWidth = 2.6;
                        } else if (isUpdating) {
                          fill = '#fee2e2';
                          stroke = '#dc2626';
                          textFill = '#991b1b';
                          strokeWidth = 2.8;
                        } else if (isP) {
                          fill = '#dbeafe';
                          stroke = '#2563eb';
                          textFill = '#1e3a8a';
                          strokeWidth = 2.6;
                        } else if (isVisited) {
                          fill = '#eff6ff';
                          stroke = '#3b82f6';
                          textFill = '#1e3a8a';
                          strokeWidth = 2.2;
                        }

                        return (
                          <g
                            key={nd.id}
                            onClick={() => setKeyInput(String(nd.key))}
                            className="cursor-pointer"
                          >
                            <circle
                              cx={pos.x}
                              cy={pos.y}
                              r={layout.nodeRadius}
                              fill={fill}
                              stroke={stroke}
                              strokeWidth={strokeWidth}
                            />
                            <text
                              x={pos.x}
                              y={pos.y + 6}
                              textAnchor="middle"
                              fontSize="17"
                              fontWeight="700"
                              fill={textFill}
                            >
                              {nd.key}
                            </text>

                            <SvgBottomBadge
                              x={pos.x}
                              y={pos.y}
                              radius={layout.nodeRadius}
                              heightVal={nd.height}
                            />

                            {ptrs.map((p, i) => (
                              <SvgPointerArrow
                                key={p.label}
                                x={pos.x}
                                y={pos.y}
                                radius={layout.nodeRadius}
                                side={pos.side}
                                label={p.label}
                                tone={p.tone}
                                stackIndex={i}
                              />
                            ))}
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Synchronized Inorder Traversal Strip */}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white px-4 py-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        同步中序遍历序列（与有序向量二分查找一一对应）
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">
                        {step.activeInorderRange
                          ? `当前候选子区间 [${step.activeInorderRange[0]}, ${step.activeInorderRange[1]})`
                          : '全部关键码保持单调递增'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {step.inorder.length === 0 ? (
                        <span className="text-sm text-[var(--ink-muted)]">（空序列）</span>
                      ) : (
                        step.inorder.map((item, idx) => {
                          const inRange =
                            step.activeInorderRange === null ||
                            (idx >= step.activeInorderRange[0] && idx < step.activeInorderRange[1]);
                          const isX = step.xId === item.id;
                          const isS = step.sId === item.id;
                          return (
                            <div key={item.id} className="flex flex-col items-center">
                              <span
                                className={`inline-flex h-9 min-w-[38px] items-center justify-center rounded-lg border px-2 font-mono text-sm font-bold transition ${
                                  isS
                                    ? 'border-red-600 bg-red-600 text-white'
                                    : isX
                                      ? 'border-blue-700 bg-blue-600 text-white'
                                      : inRange
                                        ? 'border-blue-300 bg-blue-50/80 text-blue-950'
                                        : 'border-[var(--border-soft)] bg-[var(--surface-subtle)] text-[var(--ink-muted)] opacity-55'
                                }`}
                              >
                                {item.key}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Invariant + Step Caption */}
                  <div className="rounded-xl border border-[var(--border-soft)] bg-white p-4 space-y-2">
                    <div className="text-sm font-medium text-blue-800">{step.invariantText}</div>
                    <p className="text-base leading-8 text-[var(--ink-primary)]">{step.caption}</p>
                  </div>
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
                title={`参考代码：BST::${codeMode}（C++）`}
                lines={BST_CODE[codeMode]}
                activeLines={step?.codeLines ?? []}
                defaultOpen={false}
              />
            </>
          )}
        </div>
      }
      explanation={
        <div className="space-y-5 leading-8">
          <p className="leading-8">
            有序向量支持 <MathFormula tex="O(\log n)" /> 二分查找，但插入和删除需要成片搬移元素；无序列表支持 <MathFormula tex="O(1)" /> 动态修改，却只能顺序查找。二叉搜索树（BST）采用“循关键码访问”的方式，把有序序列折叠成一棵二叉树：对任意节点 <MathFormula tex="v" />，其左子树中所有节点都不大于 <MathFormula tex="v" />，右子树中所有节点都不小于 <MathFormula tex="v" />。这一性质等价于：<strong>整棵树的中序遍历序列必然单调非降</strong>。
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-200 bg-red-50/40 p-4 space-y-2">
              <div className="font-semibold text-red-900">
                易错点一：局部有序 ≠ 全局有序
              </div>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                仅满足“左孩子 &lt; 父亲 &lt; 右孩子”并不能保证整棵树是 BST。每经过一位祖先向左下沉，合法上界都会进一步收紧；每向右下沉，合法下界也会同步抬高。只有当每个节点都落在所有祖先共同限定的开区间 <MathFormula tex="(\min, \max)" /> 内时，全局顺序性才成立（可点击上方“全局顺序性检查”亲自验证）。
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-4 space-y-2">
              <div className="font-semibold text-blue-900">
                易错点二：双分支删除为何一定能化归为单分支？
              </div>
              <p className="text-sm sm:text-base leading-7 text-[var(--ink-secondary)]">
                当待删节点 <code className="font-mono text-xs bg-white px-1 py-0.5 rounded">_x</code> 同时拥有左右孩子时，算法沿右子树一路向左到底找到直接后继 <code className="font-mono text-xs bg-white px-1 py-0.5 rounded">s = eov(_x-&gt;rc)</code>。正因为 <code className="font-mono text-xs">s</code> 是右子树中最左侧的节点，<strong><code className="font-mono text-xs">s</code> 必然没有左孩子</strong>（至多只有一个右孩子），因此交换键值后将删除焦点移交给 <code className="font-mono text-xs">s</code>，即可无损化归为单分支（或叶节点）删除。
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
              三个核心接口如何共享记忆指针
            </h3>
            <p className="leading-8">
              在 BST 的实现中，算法借助三个内部记忆指针 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">_x</code>、<code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">_p</code> 与 <code className="font-mono text-sm bg-[var(--surface-subtle)] px-1.5 py-0.5 rounded">_r</code> 将查找、插入与删除衔接成统一流程：
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-soft)] text-[var(--ink-muted)]">
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">操作</th>
                  <th className="py-2.5 pr-4 font-semibold whitespace-nowrap">核心策略</th>
                  <th className="py-2.5 font-semibold">指针分工与时间开销</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-blue-800 whitespace-nowrap">search(e)</td>
                  <td className="py-3 pr-4">减而治之</td>
                  <td className="py-3">
                    从树根出发，每步将目标与当前节点比较一次，转向左子树或右子树。循环结束时，<code className="font-mono">_x</code> 指向命中节点（失败时为 <code className="font-mono">nullptr</code>），<code className="font-mono">_p</code> 紧随其后停在父亲位置，耗时 <MathFormula tex="O(h)" />。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-blue-700 whitespace-nowrap">insert(e)</td>
                  <td className="py-3 pr-4">叶端挂接</td>
                  <td className="py-3">
                    先调用 <code className="font-mono">search(e)</code>。若未命中，直接在空位创建新叶节点 <code className="font-mono">_x</code>，挂作 <code className="font-mono">_p</code> 的左或右孩子，再沿 <code className="font-mono">_p-&gt;updateHeightAbove()</code> 逐层更新祖先高度。
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-mono font-semibold text-red-700 whitespace-nowrap">remove(e)</td>
                  <td className="py-3 pr-4">子承父业 + 李代桃僵</td>
                  <td className="py-3">
                    若 <code className="font-mono">_x</code> 最多只有一个孩子，令该孩子 <code className="font-mono">_r</code> 直接接替 <code className="font-mono">_x</code>（叶节点视为 <code className="font-mono">_r = nullptr</code>）。若左右孩子均存在，则用 <code className="font-mono">eov(_x-&gt;rc)</code> 找到右子树最左侧的直接后继 <code className="font-mono">s</code>，交换两者关键码后把删除焦点转移给 <code className="font-mono">s</code>，因为 <code className="font-mono">s</code> 必然没有左孩子，问题随即退化为单分支情形。
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      }
      complexityLab={
        <div className="space-y-5">
          {/* Part 1: n=3 Permutation Multiplicity vs Uniform Topology */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                双随机统计口径对比：为什么同样是“随机”，平均树高却分别是 <MathFormula tex="\Theta(\log n)" /> 与 <MathFormula tex="\Theta(\sqrt{n})" />？
              </h3>
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                以 <MathFormula tex="n = 3" />（关键码 1, 2, 3）为例，满足 BST 顺序性的不同二叉树形态共有 Catalan 数 <MathFormula tex="S(3) = \frac{6!}{4!\,3!} = 5" /> 种，但 3 个元素的插入排列共有 <MathFormula tex="3! = 6" /> 种。观察下方 5 棵形态树对应的排列数量：
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {N3_CATALAN_SHAPES.map((shape) => {
                const isBalanced = shape.height === 1;
                return (
                  <div
                    key={shape.id}
                    className={`rounded-xl border p-3 flex flex-col items-center gap-2 ${
                      isBalanced
                        ? 'border-blue-400 bg-blue-50/50 shadow-xs'
                        : 'border-[var(--border-soft)] bg-[#f5f8fc]'
                    }`}
                  >
                    <svg width="124" height="114" viewBox="0 0 124 114" className="overflow-visible">
                      {shape.edges.map(([u, v]) => {
                        const a = shape.nodes[u];
                        const b = shape.nodes[v];
                        return (
                          <line
                            key={`${u}-${v}`}
                            x1={a.x}
                            y1={a.y}
                            x2={b.x}
                            y2={b.y}
                            stroke={isBalanced ? '#1d4ed8' : '#94a3b8'}
                            strokeWidth={2.2}
                          />
                        );
                      })}
                      {shape.nodes.map((nd) => (
                        <g key={nd.key}>
                          <circle
                            cx={nd.x}
                            cy={nd.y}
                            r={16}
                            fill={isBalanced ? '#1d4ed8' : '#ffffff'}
                            stroke={isBalanced ? '#1e3a8a' : '#334866'}
                            strokeWidth={2}
                          />
                          <text
                            x={nd.x}
                            y={nd.y + 5}
                            textAnchor="middle"
                            fontSize="14.5"
                            fontWeight="700"
                            fill={isBalanced ? '#ffffff' : '#0f172a'}
                          >
                            {nd.key}
                          </text>
                        </g>
                      ))}
                    </svg>

                    <div className="text-center space-y-1">
                      <div className="text-xs font-semibold text-[var(--ink-primary)]">
                        {shape.label}（h = {shape.height}）
                      </div>
                      <div className="flex flex-wrap justify-center gap-1">
                        {shape.perms.map((p) => (
                          <span
                            key={p}
                            className="rounded bg-white border border-[var(--border-soft)] px-1.5 py-0.5 font-mono text-xs text-[var(--ink-secondary)]"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                      <div className="pt-1 font-mono text-xs leading-5">
                        <div className={isBalanced ? 'text-blue-800 font-bold' : 'text-[var(--ink-secondary)]'}>
                          随机生成：{shape.perms.length}/6
                        </div>
                        <div className="text-red-700">随机组成：1/5</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm sm:text-base leading-7">
              <div className="rounded-xl border border-blue-200 bg-blue-50/35 p-4 space-y-2">
                <div className="font-semibold text-blue-900">
                  口径一：随机生成（<MathFormula tex="n!" /> 种插入排列等概率）
                </div>
                <p className="text-[var(--ink-secondary)] leading-7">
                  较平衡的树对应多种合法插入顺序（例如 <MathFormula tex="n=3" /> 时平衡形态由 <code className="font-mono">2,1,3</code> 和 <code className="font-mono">2,3,1</code> 共同生成，权重为 <MathFormula tex="2/6" />，是每条斜链 <MathFormula tex="1/6" /> 的两倍）。越矮的树在排列空间中占比越大，因此期望树高仅为 <MathFormula tex="\Theta(\log n)" />。
                </p>
              </div>

              <div className="rounded-xl border border-red-200 bg-red-50/35 p-4 space-y-2">
                <div className="font-semibold text-red-900">
                  口径二：随机组成（Catalan 拓扑等概率）
                </div>
                <p className="text-[var(--ink-secondary)] leading-7">
                  由 <MathFormula tex="n" /> 个互异关键码组成的合法 BST 共有 <MathFormula tex="S(n) = \frac{(2n)!}{(n+1)!\,n!}" /> 棵（<MathFormula tex="n=3" /> 时 <MathFormula tex="S(3)=5" />，<MathFormula tex="n=6" /> 时 <MathFormula tex="S(6)=132" />）。若令每种形态概率相等，则大量细长形态拉高了平均值，期望树高达 <MathFormula tex="\Theta(\sqrt{n})" />。
                </p>
              </div>
            </div>
          </div>

          {/* Part 2: Interactive 4-Curve Height Growth Chart */}
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <h3 className="inline-flex items-center gap-2 text-lg font-semibold text-[var(--ink-primary)]">
                  <TrendingUp className="h-5 w-5 text-[var(--algo-accent)]" />
                  四种树高增长趋势对比（拖动滑块查看规模 <MathFormula tex="n" /> 下的渐近阶曲线）
                </h3>
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  现实数据往往带有局部性、分段单调性或近似周期性，既不会完全满足理想随机排列，也随时可能滑向有序退化。这正是引入平衡搜索树（如 AVL 树）以主动维护平衡的根本原因。
                </p>
              </div>

              <span className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm font-semibold text-[var(--ink-primary)]">
                n = {labN}（{labN <= 12 ? `S(${labN}) = ${catalanNumber(labN).toLocaleString()}` : 'Catalan 数已超百万'}）
              </span>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min={3}
                max={256}
                step={1}
                value={labN}
                onChange={(e) => setLabN(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="调整节点规模 n"
              />
              <div className="flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                <span>n = 3</span>
                <span>n = 64</span>
                <span>n = 128</span>
                <span>n = 256</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-8 overflow-x-auto rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-3">
                <svg
                  width={chartData.W}
                  height={chartData.H}
                  viewBox={`0 0 ${chartData.W} ${chartData.H}`}
                  className="mx-auto block max-w-full h-auto"
                >
                  {/* Grid lines */}
                  {[0, 15, 30, 45, 60].map((tick) => {
                    const y = chartData.yOf(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={chartData.padL}
                          y1={y}
                          x2={chartData.W - chartData.padR}
                          y2={y}
                          stroke="#d4e0f0"
                          strokeWidth={1}
                        />
                        <text
                          x={chartData.padL - 10}
                          y={y + 5}
                          textAnchor="end"
                          fontSize="14"
                          fontFamily="Consolas, 'SimSun', monospace"
                          fill="#475569"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {[3, 64, 128, 192, 256].map((nTick) => {
                    const x = chartData.xOf(nTick);
                    return (
                      <text
                        key={nTick}
                        x={x}
                        y={chartData.H - 14}
                        textAnchor="middle"
                        fontSize="14"
                        fontFamily="Consolas, 'SimSun', monospace"
                        fill="#475569"
                      >
                        {nTick}
                      </text>
                    );
                  })}

                  {/* Axes */}
                  <line
                    x1={chartData.padL}
                    y1={chartData.padT}
                    x2={chartData.padL}
                    y2={chartData.H - chartData.padB}
                    stroke="#64748b"
                    strokeWidth={1.6}
                  />
                  <line
                    x1={chartData.padL}
                    y1={chartData.H - chartData.padB}
                    x2={chartData.W - chartData.padR}
                    y2={chartData.H - chartData.padB}
                    stroke="#64748b"
                    strokeWidth={1.6}
                  />

                  {/* Curves (Red & Blue palette) */}
                  <path d={chartData.worstPath} fill="none" stroke="#dc2626" strokeWidth={2.6} />
                  <path
                    d={chartData.catalanPath}
                    fill="none"
                    stroke="#b91c1c"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                  />
                  <path d={chartData.randPermPath} fill="none" stroke="#1d4ed8" strokeWidth={2.6} />
                  <path
                    d={chartData.idealPath}
                    fill="none"
                    stroke="#60a5fa"
                    strokeWidth={2.4}
                    strokeDasharray="4 3"
                  />

                  {/* Probe vertical line */}
                  <line
                    x1={chartData.probe.x}
                    y1={chartData.padT}
                    x2={chartData.probe.x}
                    y2={chartData.H - chartData.padB}
                    stroke="#334866"
                    strokeWidth={1.4}
                    strokeDasharray="4 4"
                  />

                  {/* Probe dots */}
                  {chartData.probe.worst <= chartData.maxH && (
                    <circle cx={chartData.probe.x} cy={chartData.yOf(chartData.probe.worst)} r={5} fill="#dc2626" />
                  )}
                  <circle cx={chartData.probe.x} cy={chartData.yOf(chartData.probe.catalan)} r={5} fill="#b91c1c" />
                  <circle cx={chartData.probe.x} cy={chartData.yOf(chartData.probe.randPerm)} r={5} fill="#1d4ed8" />
                  <circle cx={chartData.probe.x} cy={chartData.yOf(chartData.probe.ideal)} r={5} fill="#60a5fa" />

                  <text
                    x={chartData.padL + 10}
                    y={chartData.padT - 10}
                    fontSize="14"
                    fontFamily="Consolas, 'SimSun', monospace"
                    fill="#334866"
                  >
                    树高 h 渐近阶曲线（纵轴截断于 60 以便对比对数与根号阶）
                  </text>
                </svg>
              </div>

              {/* Numeric readout cards */}
              <div className="lg:col-span-4 space-y-2.5 text-sm">
                <div className="rounded-xl border border-red-300 bg-red-50/55 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-red-900">最坏有序插入 (n − 1)</span>
                  <span className="font-mono font-bold text-red-800">{chartData.probe.worst}</span>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50/30 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-red-800">随机组成 Θ(√n) 参考</span>
                  <span className="font-mono font-bold text-red-700">
                    ≈ {chartData.probe.catalan.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-xl border border-blue-300 bg-blue-50/55 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-blue-900">随机生成 Θ(log n) 参考</span>
                  <span className="font-mono font-bold text-blue-800">
                    ≈ {chartData.probe.randPerm.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/25 px-3.5 py-2.5 flex items-center justify-between">
                  <span className="font-medium text-blue-800">理想下界 ⌊log₂ n⌋</span>
                  <span className="font-mono font-bold text-blue-700">{chartData.probe.ideal}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    />
  );
}
