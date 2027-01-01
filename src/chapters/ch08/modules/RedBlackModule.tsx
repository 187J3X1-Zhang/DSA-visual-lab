import { useMemo, useState } from 'react';
import { Eye, GitBranch, Plus, Trash2, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { AlgorithmPageShell } from '../../../components/common/AlgorithmPageShell';
import { PlaybackBar } from '../../../components/common/PlaybackBar';
import { CodePanel } from '../../../components/common/CodePanel';
import { MathFormula } from '../../../components/common/MathFormula';
import {
  RB_INSERT_CODE,
  RB_PRESETS,
  RB_REMOVE_CODE,
  generateRedBlackTrace,
  type B24SuperNodeSnap,
  type RBNodeSnap,
  type RBPreset,
  type RBRotationArrow,
  type RBTreeData,
} from '../algorithms/redBlackTrace';

type ViewMode = 'rbt' | 'b24' | 'split';
type ProofTab = 'fsm' | 'height';
type FsmCase = 'RR-1' | 'RR-2' | 'BB-1' | 'BB-2R' | 'BB-2B' | 'BB-3';

const FSM_DETAILS: Record<
  FsmCase,
  {
    title: string;
    condition: string;
    rotations: string;
    recolors: string;
    next: string;
    b24Meaning: string;
  }
> = {
  'RR-1': {
    title: 'RR-1（插入 · 黑叔父）',
    condition: '父 p 为红，叔父 u 为黑（含 nullptr）',
    rotations: '1～2 次（3+4 重构）',
    recolors: '2 次',
    next: '立即终止',
    b24Meaning: '同一 3 键超级节点内部居中键非黑，调整局部顺序并让居中键转黑即可',
  },
  'RR-2': {
    title: 'RR-2（插入 · 红叔父）',
    condition: '父 p 为红，叔父 u 为红',
    rotations: '0 次',
    recolors: '3 次',
    next: 'x 上移两层至 g，可能再次双红或抵达树根染黑',
    b24Meaning: '4 键超级节点发生上溢分裂：p 与 u 独立成两个黑节点，g 上交并转红',
  },
  'BB-1': {
    title: 'BB-1（删除 · 黑兄有红子）',
    condition: '兄弟 s 为黑，且 s 至少有一个红孩子 t',
    rotations: '1～2 次（3+4 重构）',
    recolors: '2～3 次',
    next: '立即终止',
    b24Meaning: '等价于 B-树向富裕兄弟借一个关键码，局部旋转即可恢复平衡',
  },
  'BB-2R': {
    title: 'BB-2R（删除 · 黑兄无红子，红父）',
    condition: '兄弟 s 为黑且无红孩子，父 p 为红',
    rotations: '0 次',
    recolors: '2 次',
    next: '立即终止',
    b24Meaning: '下溢节点与兄弟合并；父 p 为红说明其所在超级节点仍有黑键留守，不会级联下溢',
  },
  'BB-2B': {
    title: 'BB-2B（删除 · 黑兄无红子，黑父）',
    condition: '兄弟 s 为黑且无红孩子，父 p 为黑',
    rotations: '0 次',
    recolors: '1 次（s 转红）',
    next: '双黑缺陷上移一层至 p，继续循环直至根或遇到其他分支',
    b24Meaning: '合并后单键黑父 p 也变空下溢，将合并需求继续向上一层传递',
  },
  'BB-3': {
    title: 'BB-3（删除 · 红兄）',
    condition: '兄弟 s 为红（其两子必为黑，父 p 必为黑）',
    rotations: '1 次单旋',
    recolors: '2 次（s 黑、p 红）',
    next: '下一轮必定进入 BB-1 或 BB-2R 并在常数步内终止',
    b24Meaning: '同一 2 键超级节点内交换黑红角色，让双黑节点直面黑兄与红父',
  },
};

function renderRedBlackSvg(
  nodes: RBNodeSnap[],
  doubleBlackNull: { parentId: number; side: 'lc' | 'rc' } | null,
  rotationArrow: RBRotationArrow | null,
  compact: boolean,
) {
  if (nodes.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-[var(--ink-muted)]">
        当前红黑树为空
      </div>
    );
  }

  const r = compact ? 21 : 23;
  const colSpacing = compact ? 68 : 78;
  const rowSpacing = compact ? 92 : 102;
  const padX = 68;
  const padTop = 58;
  const padBottom = 64;

  let maxDepth = 0;
  for (const nd of nodes) {
    if (nd.depth > maxDepth) maxDepth = nd.depth;
  }

  const pos = new Map<number, { x: number; y: number }>();
  for (const nd of nodes) {
    pos.set(nd.id, {
      x: padX + nd.inOrderRank * colSpacing,
      y: padTop + nd.depth * rowSpacing,
    });
  }

  // Optional virtual position for double-black nullptr leaf
  let dbNullPos: { x: number; y: number; px: number; py: number } | null = null;
  if (doubleBlackNull) {
    const pNode = nodes.find((n) => n.id === doubleBlackNull.parentId);
    const pPos = pNode ? pos.get(pNode.id) : null;
    if (pNode && pPos) {
      const dx = doubleBlackNull.side === 'lc' ? -colSpacing * 0.68 : colSpacing * 0.68;
      const ny = pPos.y + rowSpacing;
      dbNullPos = { x: pPos.x + dx, y: ny, px: pPos.x, py: pPos.y };
      if (pNode.depth + 1 > maxDepth) maxDepth = pNode.depth + 1;
    }
  }

  const minX = Math.min(0, ...(dbNullPos ? [dbNullPos.x - 54] : []));
  const shiftX = minX < 0 ? -minX + 16 : 0;

  const rawMaxX = Math.max(
    padX * 2 + Math.max(0, nodes.length - 1) * colSpacing,
    dbNullPos ? dbNullPos.x + 68 : 0,
  );
  const width = Math.max(520, rawMaxX + shiftX);
  const height = Math.max(260, padTop + maxDepth * rowSpacing + padBottom);

  const arrowDef = rotationArrow
    ? (() => {
        const pFrom = pos.get(rotationArrow.fromId);
        const pTo = pos.get(rotationArrow.toId);
        if (!pFrom || !pTo) return null;
        const x1 = pFrom.x + shiftX;
        const y1 = pFrom.y;
        const x2 = pTo.x + shiftX;
        const y2 = pTo.y;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const bend = rotationArrow.direction === 'cw' ? -42 : 42;
        const cx = (x1 + x2) / 2 + nx * bend;
        const cy = (y1 + y2) / 2 + ny * bend;
        const ux = dx / len;
        const uy = dy / len;
        const sx = x1 + ux * (r + 4);
        const sy = y1 + uy * (r + 4);
        const ex = x2 - ux * (r + 7);
        const ey = y2 - uy * (r + 7);
        const labelW = Math.max(92, rotationArrow.label.length * 12 + 22);
        return {
          path: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
          lx: cx,
          ly: cy,
          labelW,
          label: rotationArrow.label,
        };
      })()
    : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      style={{ maxHeight: compact ? '380px' : '500px' }}
    >
      <defs>
        <marker
          id="rb-rot-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
        </marker>
      </defs>

      {/* Edges: Red child uses #f87171 dashed; Black child uses neutral slate */}
      {nodes.map((nd) => {
        const p1 = pos.get(nd.id);
        if (!p1) return null;
        return [nd.lcId, nd.rcId].map((cid, idx) => {
          if (cid === null) return null;
          const p2 = pos.get(cid);
          if (!p2) return null;
          const childNode = nodes.find((n) => n.id === cid);
          const isRedEdge = childNode?.color === 'R';
          return (
            <line
              key={`rb-e-${nd.id}-${cid}-${idx}`}
              x1={p1.x + shiftX}
              y1={p1.y}
              x2={p2.x + shiftX}
              y2={p2.y}
              stroke={isRedEdge ? '#f87171' : '#94a3b8'}
              strokeWidth={isRedEdge ? 2.8 : 2.2}
              strokeDasharray={isRedEdge ? '6 3' : undefined}
              strokeLinecap="round"
            />
          );
        });
      })}

      {/* Edge & virtual node for Double-Black nullptr: Double concentric charcoal-black border + pale slate-blue fill */}
      {dbNullPos && (
        <g>
          <line
            x1={dbNullPos.px + shiftX}
            y1={dbNullPos.py}
            x2={dbNullPos.x + shiftX}
            y2={dbNullPos.y}
            stroke="#334155"
            strokeWidth="2.4"
            strokeDasharray="5 3"
          />
          {/* Outer dashed charcoal-slate halo */}
          <circle
            cx={dbNullPos.x + shiftX}
            cy={dbNullPos.y}
            r={r + 3}
            fill="none"
            stroke="#334155"
            strokeWidth="2.6"
            strokeDasharray="5 3"
          />
          {/* Inner solid deep charcoal-black circle with pale slate-blue fill */}
          <circle
            cx={dbNullPos.x + shiftX}
            cy={dbNullPos.y}
            r={r - 2}
            fill="#f1f5f9"
            stroke="#0f172a"
            strokeWidth="3"
          />
          <text
            x={dbNullPos.x + shiftX}
            y={dbNullPos.y + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#0f172a"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            null
          </text>
          <g transform={`translate(${dbNullPos.x + shiftX}, ${dbNullPos.y + r + 18})`}>
            <rect x="-44" y="-12" width="88" height="24" rx="6" fill="#1e293b" />
            <text
              x="0"
              y="5"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              fill="#ffffff"
              fontFamily="Consolas, 'SimSun', monospace"
            >
              r (双黑空)
            </text>
          </g>
        </g>
      )}

      {/* Rotation arrow in Royal Blue so it never looks like a node color change */}
      {arrowDef && (
        <g>
          <path
            d={arrowDef.path}
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.8"
            strokeDasharray="6 3"
            markerEnd="url(#rb-rot-arrow)"
          />
          <rect
            x={arrowDef.lx - arrowDef.labelW / 2}
            y={arrowDef.ly - 13}
            width={arrowDef.labelW}
            height="26"
            rx="13"
            fill="#eff6ff"
            stroke="#2563eb"
            strokeWidth="1.5"
          />
          <text
            x={arrowDef.lx}
            y={arrowDef.ly + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="#1d4ed8"
            fontFamily="Consolas, 'SimSun', monospace"
          >
            {arrowDef.label}
          </text>
        </g>
      )}

      {/* RB Nodes */}
      {nodes.map((nd) => {
        const p = pos.get(nd.id);
        if (!p) return null;
        const x = p.x + shiftX;
        const y = p.y;
        const isRedNode = nd.color === 'R';
        const isDoubleRed = nd.isViolation && isRedNode;
        const isDoubleBlack = nd.isViolation && !isRedNode;

        const fill = isRedNode ? '#dc2626' : '#1e293b';
        const stroke = isRedNode ? '#991b1b' : '#0f172a';

        const pillLabel = isDoubleRed
          ? nd.roleLabel
            ? `${nd.roleLabel} · 双红违例`
            : '双红违例'
          : isDoubleBlack
            ? nd.roleLabel?.includes('双黑')
              ? nd.roleLabel
              : `${nd.roleLabel ?? 'r'} (双黑)`
            : nd.roleLabel;
        const pillW = pillLabel ? Math.max(40, pillLabel.length * 12 + 18) : 0;

        return (
          <g key={nd.id}>
            {/* Double-Red violation: outer dashed crimson halo */}
            {isDoubleRed && (
              <circle
                cx={x}
                cy={y}
                r={r + 6}
                fill="none"
                stroke="#dc2626"
                strokeWidth="2.8"
                strokeDasharray="5 3"
              />
            )}
            {/* Double-Black violation on real black node: concentric deep charcoal outer dashed halo */}
            {isDoubleBlack && (
              <circle
                cx={x}
                cy={y}
                r={r + 6}
                fill="none"
                stroke="#334155"
                strokeWidth="3"
                strokeDasharray="5 3"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={r}
              fill={fill}
              stroke={stroke}
              strokeWidth={isDoubleBlack ? 3.4 : 2.6}
            />
            <text
              x={x}
              y={y + 5.5}
              textAnchor="middle"
              fontSize={compact ? 16 : 17}
              fontWeight="700"
              fill="#ffffff"
              fontFamily="Consolas, 'SimSun', monospace"
            >
              {nd.key}
            </text>

            {/* Role / Violation pill cleanly above circle */}
            {pillLabel && (
              <g transform={`translate(${x}, ${y - r - 17})`}>
                {isDoubleRed ? (
                  <>
                    <rect
                      x={-pillW / 2}
                      y="-12"
                      width={pillW}
                      height="24"
                      rx="7"
                      fill="#ffffff"
                      stroke="#dc2626"
                      strokeWidth="1.8"
                    />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#b91c1c"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {pillLabel}
                    </text>
                  </>
                ) : isDoubleBlack ? (
                  <>
                    <rect
                      x={-pillW / 2}
                      y="-12"
                      width={pillW}
                      height="24"
                      rx="7"
                      fill="#1e293b"
                      stroke="#0f172a"
                      strokeWidth="1.4"
                    />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {pillLabel}
                    </text>
                  </>
                ) : (
                  <>
                    <rect
                      x={-pillW / 2}
                      y="-12"
                      width={pillW}
                      height="24"
                      rx="7"
                      fill="#1d4ed8"
                    />
                    <text
                      x="0"
                      y="5"
                      textAnchor="middle"
                      fontSize="14"
                      fontWeight="700"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {pillLabel}
                    </text>
                  </>
                )}
              </g>
            )}

            {/* Live black-height badge cleanly below circle */}
            <g transform={`translate(${x}, ${y + r + 18})`}>
              <rect
                x="-29"
                y="-12"
                width="58"
                height="24"
                rx="6"
                fill="#f8fbff"
                stroke="#cbd5e1"
                strokeWidth="1.2"
              />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fontSize="14"
                fill="#334866"
                fontFamily="Consolas, 'SimSun', monospace"
              >
                bh={nd.blackHeight}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}

function renderB24Svg(nodes: B24SuperNodeSnap[], rootId: string | null, compact: boolean) {
  if (!rootId || nodes.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-[var(--ink-muted)]">
        空树无对应的 (2,4) 超级节点
      </div>
    );
  }

  const nodeMap = new Map<string, B24SuperNodeSnap>();
  let maxDepth = 0;
  for (const nd of nodes) {
    nodeMap.set(nd.id, nd);
    if (nd.depth > maxDepth) maxDepth = nd.depth;
  }

  const pillW = 44;
  const pillGap = 7;
  const boxPadX = 14;
  const boxH = 48;
  const rowGap = compact ? 100 : 112;
  const siblingGap = 28;

  const boxWidth = (nd: B24SuperNodeSnap) => {
    const count = nd.entries.length;
    if (count === 0) return 96;
    return boxPadX * 2 + count * pillW + (count - 1) * pillGap;
  };

  const subW = new Map<string, number>();
  const measure = (id: string): number => {
    const nd = nodeMap.get(id);
    if (!nd) return 0;
    const ownW = boxWidth(nd);
    const nonNull = nd.childIds.filter((c): c is string => c !== null);
    if (nonNull.length === 0) {
      subW.set(id, ownW);
      return ownW;
    }
    let sum = 0;
    for (let i = 0; i < nonNull.length; i++) {
      sum += measure(nonNull[i]);
      if (i > 0) sum += siblingGap;
    }
    const tot = Math.max(ownW, sum);
    subW.set(id, tot);
    return tot;
  };

  const totalW = measure(rootId);
  const padX = 50;
  const padTop = 58;
  const padBottom = 46;

  const pos = new Map<string, { x: number; y: number; w: number; cx: number }>();
  const place = (id: string, leftX: number, depth: number) => {
    const nd = nodeMap.get(id);
    if (!nd) return;
    const w = boxWidth(nd);
    const sw = subW.get(id) ?? w;
    const x = leftX + (sw - w) / 2;
    const y = padTop + depth * rowGap;
    pos.set(id, { x, y, w, cx: x + w / 2 });

    const nonNull = nd.childIds.filter((c): c is string => c !== null);
    if (nonNull.length === 0) return;
    let sum = 0;
    for (let i = 0; i < nonNull.length; i++) {
      sum += subW.get(nonNull[i]) ?? 72;
      if (i > 0) sum += siblingGap;
    }
    let curX = leftX + (sw - sum) / 2;
    for (const cid of nonNull) {
      const cw = subW.get(cid) ?? 72;
      place(cid, curX, depth + 1);
      curX += cw + siblingGap;
    }
  };
  place(rootId, padX, 0);

  const width = Math.max(520, totalW + padX * 2);
  const height = Math.max(230, padTop + maxDepth * rowGap + boxH + padBottom);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block select-none"
      style={{ maxHeight: compact ? '320px' : '420px' }}
    >
      {/* Edges */}
      {nodes.map((nd) => {
        const lay = pos.get(nd.id);
        if (!lay) return null;
        const slots = Math.max(1, nd.childIds.length);
        return nd.childIds.map((cid, idx) => {
          if (!cid) return null;
          const cLay = pos.get(cid);
          if (!cLay) return null;
          const ax =
            slots === 1
              ? lay.cx
              : lay.x + boxPadX + (idx / Math.max(1, slots - 1)) * (lay.w - boxPadX * 2);
          return (
            <line
              key={`b24-e-${nd.id}-${cid}-${idx}`}
              x1={ax}
              y1={lay.y + boxH}
              x2={cLay.cx}
              y2={cLay.y}
              stroke="#94a3b8"
              strokeWidth="2.2"
            />
          );
        });
      })}

      {/* Supernodes */}
      {nodes.map((nd) => {
        const lay = pos.get(nd.id);
        if (!lay) return null;

        let border = '#475569';
        let bg = '#ffffff';
        let dash: string | undefined;
        let noteBg = '#1d4ed8';
        let noteBorder: string | undefined;
        let noteText = '#ffffff';

        if (nd.status === 'overflow') {
          border = '#dc2626';
          bg = '#fef2f2';
          noteBg = '#ffffff';
          noteBorder = '#dc2626';
          noteText = '#b91c1c';
        } else if (nd.status === 'reorder') {
          border = '#2563eb';
          bg = '#eff6ff';
          noteBg = '#1d4ed8';
        } else if (nd.status === 'underflow') {
          // Double-black / underflow in (2,4) view uses deep charcoal border + pale slate-blue fill
          border = '#0f172a';
          bg = '#f1f5f9';
          dash = '6 3';
          noteBg = '#1e293b';
        }

        const noteW = nd.note ? Math.max(96, nd.note.length * 13 + 22) : 0;

        return (
          <g key={nd.id}>
            {nd.note && (
              <g transform={`translate(${lay.cx}, ${lay.y - 19})`}>
                <rect
                  x={-noteW / 2}
                  y="-13"
                  width={noteW}
                  height="26"
                  rx="7"
                  fill={noteBg}
                  stroke={noteBorder}
                  strokeWidth={noteBorder ? 1.8 : 0}
                />
                <text
                  x="0"
                  y="5"
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="700"
                  fill={noteText}
                  fontFamily="Consolas, 'SimSun', monospace"
                >
                  {nd.note}
                </text>
              </g>
            )}

            {/* Outer concentric dashed frame for underflow supernodes */}
            {nd.status === 'underflow' && (
              <rect
                x={lay.x - 4}
                y={lay.y - 4}
                width={lay.w + 8}
                height={boxH + 8}
                rx="13"
                fill="none"
                stroke="#334155"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            )}

            <rect
              x={lay.x}
              y={lay.y}
              width={lay.w}
              height={boxH}
              rx="10"
              fill={bg}
              stroke={border}
              strokeWidth={nd.status === 'normal' ? 2.2 : 2.8}
              strokeDasharray={dash}
            />

            {nd.entries.length === 0 ? (
              <text
                x={lay.cx}
                y={lay.y + boxH / 2 + 5}
                textAnchor="middle"
                fontSize="14.5"
                fontWeight="700"
                fill="#0f172a"
                fontFamily="Consolas, 'SimSun', monospace"
              >
                缺黑空位
              </text>
            ) : (
              nd.entries.map((entry, eIdx) => {
                const px = lay.x + boxPadX + eIdx * (pillW + pillGap);
                const py = lay.y + 7;
                const isR = entry.color === 'R';
                return (
                  <g key={entry.id}>
                    <rect
                      x={px}
                      y={py}
                      width={pillW}
                      height={boxH - 14}
                      rx="7"
                      fill={isR ? '#dc2626' : '#1e293b'}
                      stroke={entry.isViolation ? (isR ? '#ffffff' : '#94a3b8') : 'none'}
                      strokeWidth={entry.isViolation ? 2.2 : 0}
                    />
                    <text
                      x={px + pillW / 2}
                      y={py + (boxH - 14) / 2 + 5.5}
                      textAnchor="middle"
                      fontSize="15.5"
                      fontWeight="700"
                      fill="#ffffff"
                      fontFamily="Consolas, 'SimSun', monospace"
                    >
                      {entry.key}
                    </text>
                  </g>
                );
              })
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function RedBlackModule() {
  const [activePresetId, setActivePresetId] = useState<string>(RB_PRESETS[0].id);
  const [baseTree, setBaseTree] = useState<RBTreeData>(RB_PRESETS[0].initialTree);
  const [activeOp, setActiveOp] = useState<{ type: 'insert' | 'remove'; key: number }>(
    RB_PRESETS[0].op,
  );
  const [inputKey, setInputKey] = useState('18');
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(950);

  // Proof lab states
  const [proofTab, setProofTab] = useState<ProofTab>('fsm');
  const [selectedFsm, setSelectedFsm] = useState<FsmCase>('BB-3');
  const [blackH, setBlackH] = useState(4);

  const traceResult = useMemo(
    () => generateRedBlackTrace(baseTree, activeOp),
    [baseTree, activeOp],
  );

  const steps = traceResult.steps;
  const safeIdx = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const step = steps[safeIdx];

  const handleSelectPreset = (preset: RBPreset) => {
    setIsPlaying(false);
    setActivePresetId(preset.id);
    setBaseTree(preset.initialTree);
    setActiveOp(preset.op);
    setStepIndex(0);
  };

  const handleLiveOp = (type: 'insert' | 'remove') => {
    const parsed = Number.parseInt(inputKey.trim(), 10);
    if (Number.isNaN(parsed)) return;
    setIsPlaying(false);
    setActivePresetId('custom');
    setBaseTree(traceResult.finalData);
    setActiveOp({ type, key: parsed });
    setStepIndex(0);
  };

  const minNodesForBH = Math.pow(2, blackH) - 1;
  const maxNodesPath = 2 * blackH;
  const maxEdgesHeight = 2 * blackH - 1;
  const logBound = 2 * Math.log2(minNodesForBH + 1);

  return (
    <AlgorithmPageShell
      sectionCode="08-C1 – C3"
      title="红黑树与 (2,4) 树等价性、双红与双黑修正"
      subtitle="Red-Black Tree · 提升红节点映射 4 阶 B-树 · RR-1/2 双红 · BB-1/2R/2B/3 双黑 · O(1) 旋转"
      coreIdea="把红黑树中每个红节点向上提升至与其黑父节点等高，整棵树立刻变形为一棵等价的 (2,4) B-树（4 阶 B-树）。借此视角，插入时的双红修正 RR-2 就是 B-树节点的上溢分裂，删除时的双黑修正 BB-1 与 BB-2 就是 B-树的向兄借键与节点合并；并且无论插入还是删除，全过程只需 O(1) 次拓扑旋转，其余上溯修复全部通过重染色完成。"
      complexityMetrics={[
        { label: '树高上界', formula: 'h < 2\\log_2(n+1)', note: '最长红黑交替路径不超过最短全黑路径的 2 倍', tone: 'good' },
        { label: '插入最大旋转数', formula: '\\le 2', note: '重染色 O(log n)，结构改动 O(1)', tone: 'good' },
        { label: '删除最大旋转数', formula: '\\le 3', note: 'BB-3（1 旋）+ BB-1（至多 2 旋）', tone: 'good' },
        { label: '持久化版本增量', formula: 'O(1)\\text{ 拓扑变化}', note: '相邻版本共享路径，优于 AVL 删除', tone: 'good' },
      ]}
      visualization={
        <div className="space-y-5">
          {/* Signature View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] p-1">
              {(
                [
                  { id: 'rbt', label: '红黑树视图' },
                  { id: 'b24', label: '提升红节点 → 等价 (2,4) B-树' },
                  { id: 'split', label: '上下同步对照视图' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                    viewMode === m.id
                      ? 'bg-white text-[var(--algo-accent)] shadow-xs font-semibold'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {m.id === 'b24' && <ArrowUpRight className="h-3.5 w-3.5" />}
                  {m.id === 'split' && <Eye className="h-3.5 w-3.5" />}
                  {m.label}
                </button>
              ))}
            </div>

            {step && (
              <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-3.5 py-1.5 font-mono text-sm">
                <span>
                  根黑高 <strong className="text-[var(--ink-primary)]">{step.treeBlackHeight}</strong>
                </span>
                <span className="text-[var(--border-strong)]">|</span>
                <span className="text-blue-800 font-semibold">旋转 {step.rotationsCount} 次</span>
                <span className="text-[var(--border-strong)]">|</span>
                <span className="text-red-700 font-semibold">重染色 {step.recolorsCount} 次</span>
              </div>
            )}
          </div>

          {/* All 6 Curated Case Presets */}
          <div className="space-y-2">
            <div className="text-sm text-[var(--ink-secondary)]">
              覆盖全部 6 种修正情形的典型算例（点击即刻观察每一种双红与双黑分支）：
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {RB_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                const isInsertCase = preset.caseCode.startsWith('RR');
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`text-left rounded-xl border px-3.5 py-2.5 transition ${
                      active
                        ? 'border-blue-600 bg-blue-50/70 shadow-2xs'
                        : 'border-[var(--border-soft)] bg-white hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                          isInsertCase
                            ? 'bg-red-100 text-red-800'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {preset.caseCode}
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        {preset.op.type}({preset.op.key})
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-[var(--ink-primary)]">
                      {preset.label.split(' · ')[1]}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--ink-muted)] leading-5">
                      {preset.shortDesc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live interactive bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-subtle)] px-4 py-3">
            <span className="text-sm font-medium text-[var(--ink-secondary)]">
              交互实验（基于当前终态树继续操作）：
            </span>
            <input
              type="number"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              className="w-20 rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 font-mono text-sm text-[var(--ink-primary)] focus:border-blue-600 focus:outline-none"
              aria-label="目标关键码"
            />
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

          {/* Visual Stage */}
          {step && (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    当前操作：{activeOp.type}({activeOp.key})
                  </span>
                  {step.caseTag && (
                    <span className="rounded-full bg-slate-900 px-3 py-0.5 font-mono text-xs font-bold text-white">
                      {step.caseTag}
                    </span>
                  )}
                </div>
                <span className="text-xs text-[var(--ink-muted)]">
                  红虚边连红孩子 · 蓝徽标为角色指针 · 节点下方 <code className="font-mono">bh</code> 为黑高度
                </span>
              </div>

              {(viewMode === 'rbt' || viewMode === 'split') && (
                <div className="rounded-xl border border-[var(--border-soft)] bg-white p-3 overflow-x-auto">
                  {viewMode === 'split' && (
                    <div className="text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                      视图 A · 红黑树本体
                    </div>
                  )}
                  {renderRedBlackSvg(
                    step.nodes,
                    step.doubleBlackNull,
                    step.rotationArrow,
                    viewMode === 'split',
                  )}
                </div>
              )}

              {(viewMode === 'b24' || viewMode === 'split') && (
                <div className="rounded-xl border border-blue-200/80 bg-white p-3 overflow-x-auto">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-blue-900">
                      {viewMode === 'split'
                        ? '视图 B · 提升红节点后的等价 (2,4) B-树超级节点'
                        : '提升红节点后的等价 (2,4) B-树（每个黑节点吸收其直系红孩子组成 [B]、[R B]、[B R] 或 [R B R]）'}
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      (2,4) 树高 = 红黑树根黑高 = {step.treeBlackHeight}
                    </span>
                  </div>
                  {renderB24Svg(step.b24Nodes, step.b24RootId, viewMode === 'split')}
                </div>
              )}

              {/* Semantic Legend */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border-soft)] text-xs text-[var(--ink-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-[#dc2626] border border-[#991b1b]" />
                  红节点
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-[#1e293b] border border-[#0f172a]" />
                  黑节点
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded-full bg-[#f1f5f9] border-2 border-[#0f172a] ring-1 ring-offset-1 ring-slate-600" />
                  双黑缺陷 / 虚拟双黑 null
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded bg-[#1d4ed8] px-1.5 py-0.5 font-mono text-white font-bold">
                    x/p/g/s
                  </span>
                  角色指针与旋转弧（蓝色，与红黑节点色彻底区隔）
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
            title={
              step?.codeSection === 'remove'
                ? '参考代码：RedBlack::solveDoubleBlack（C++）'
                : '参考代码：RedBlack::solveDoubleRed（C++）'
            }
            lines={step?.codeSection === 'remove' ? RB_REMOVE_CODE : RB_INSERT_CODE}
            activeLines={step?.codeLines ?? []}
            defaultOpen={false}
          />
        </div>
      }
      explanation={
        <div className="space-y-6 leading-8">
          {/* 3 Key Conceptual Difficulties */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-950">
                难点 1：(2,4) B-树视角如何统一 6 种情形？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                将每个红节点提升与黑父等高后，插入 <strong>RR-1</strong> 是 3 键超级节点内重排居中黑键，<strong>RR-2</strong> 是 4 键超级节点上溢分裂；删除 <strong>BB-1</strong> 是向富裕兄弟借键，<strong>BB-2R / BB-2B</strong> 是与兄弟合并，<strong>BB-3</strong> 则是在同一超级节点内交换黑红角色以便转化。
              </p>
            </div>
            <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-4 space-y-2">
              <div className="text-sm font-bold text-slate-900">
                难点 2：为何“双黑节点 r”常常是虚拟的 nullptr？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                删除单分支黑叶节点后，接替其位置的往往是外部空节点 <code className="font-mono">nullptr</code>。它本身已是黑色，加上被删节点留下的黑高度缺口 1，等价于这个虚拟空节点背负了一层“额外黑色”（记作双黑 <code className="font-mono">r</code>），必须通过兄弟 <code className="font-mono">s</code> 与父节点 <code className="font-mono">p</code> 消解。
              </p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/45 p-4 space-y-2">
              <div className="text-sm font-bold text-blue-950">
                难点 3：为何无论树多深，总旋转次数都是 O(1)？
              </div>
              <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                唯一可能沿树根向上循环 <MathFormula tex="O(\log n)" /> 轮的两个分支——插入的 <strong>RR-2</strong> 与删除的 <strong>BB-2B</strong>——都<strong>执行 0 次旋转</strong>，只改颜色位。一旦触发旋转（RR-1、BB-1 或 BB-3→BB-1/2R），修复便会在常数步内彻底终止。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                为什么把红节点提升至与黑父等高，所有规则就豁然开朗？
              </h3>
              <p className="leading-8">
                红黑树的四条定义（根黑、外部节点黑、红子必黑、黑高度一致）如果孤立背诵容易显得琐碎。但只要将每个红节点向上提升到与黑色父节点同一水平线，所有黑色节点与其直系红孩子恰好组成 4 阶 B-树的四类合法节点：<code className="font-mono text-sm">[B]</code>、<code className="font-mono text-sm">[R B]</code>、<code className="font-mono text-sm">[B R]</code> 与 <code className="font-mono text-sm">[R B R]</code>。
              </p>
              <p className="leading-8">
                在这个等价视图中，“所有外部节点黑深度一致”就是 B-树“所有外部节点等深”；每个 (2,4) 超级节点恰好包含唯一一个黑色关键码作为骨架，红节点则充当附着其左右的弹性缓冲键。
              </p>
            </div>
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                已有 AVL 树，为何持久化与并发场景仍偏爱红黑树？
              </h3>
              <p className="leading-8">
                AVL 树在插入时虽然只需要至多 <MathFormula tex="O(1)" /> 次旋转，但删除操作在最坏情况下可能引发一路向上传播到树根的 <MathFormula tex="\Omega(\log n)" /> 次旋转重构。
              </p>
              <p className="leading-8">
                在需要保存历史快照的<strong>持久化搜索树</strong>（通过共享未修改的子树节省空间）或需要加锁的<strong>并发数据库索引</strong>中，每次拓扑旋转都会破坏节点共享或扩大加锁范围。红黑树将插入旋转严格限制在 2 次以内、删除旋转严格限制在 3 次以内，其余向上传播全靠原地修改颜色位（不改动任何指针拓扑），因此在工程实现中具有显著优势。
              </p>
            </div>
          </div>
        </div>
      }
      complexityLab={
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 space-y-6">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-soft)] pb-3.5">
            {(
              [
                { id: 'fsm', label: '证明 1 · O(1) 旋转有限状态机与持久化对照', icon: GitBranch },
                { id: 'height', label: '证明 2 · h < 2 log₂(n+1) 高度上界实验室', icon: ShieldCheck },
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

          {proofTab === 'fsm' && (
            <div className="space-y-5">
              <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                观察下方插入与删除两张有限状态机：凡是包含<strong>循环自环（虚线蓝框）</strong>、可能执行 <MathFormula tex="O(\log n)" /> 次的状态——即插入的 <strong>RR-2</strong> 与删除的 <strong>BB-2B</strong>——其旋转次数都严格为 <strong>0</strong>；而实线蓝框（<strong>RR-1 / BB-1 / BB-2R</strong>）执行后立刻终止，<strong>BB-3</strong> 执行 1 次单旋后必定转入 <strong>BB-1 或 BB-2R</strong>。点击任意状态查看详细转移与 B-树对应含义。
              </p>

              {/* Two enlarged interactive SVG state machines side-by-side */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Insert FSM: viewBox 0 0 480 245 */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-2">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    插入双红状态机（总旋转 ≤ 2，重染色 O(log n)）
                  </div>
                  <svg viewBox="0 0 480 245" className="w-full h-auto block select-none">
                    <defs>
                      <marker id="fsm-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                      </marker>
                      <marker id="fsm-arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
                      </marker>
                      <marker id="fsm-arr-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
                        <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
                      </marker>
                    </defs>

                    {/* Start -> Check */}
                    <rect x="14" y="84" width="84" height="46" rx="10" fill="#ffffff" stroke="#64748b" strokeWidth="2" />
                    <text x="56" y="112" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#0f172a" fontFamily="Consolas, 'SimSun', monospace">
                      双红检测
                    </text>

                    {/* Arrows to RR-1 and RR-2 */}
                    <path d="M 98 96 L 160 52" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#fsm-arr)" />
                    <path d="M 98 118 L 160 162" fill="none" stroke="#475569" strokeWidth="2" markerEnd="url(#fsm-arr)" />

                    {/* RR-1 clickable (solid royal blue = terminating rotation state) */}
                    <g onClick={() => setSelectedFsm('RR-1')} className="cursor-pointer">
                      <rect
                        x="164"
                        y="22"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'RR-1' ? '#1d4ed8' : '#eff6ff'}
                        stroke="#1d4ed8"
                        strokeWidth="2.6"
                      />
                      <text x="238" y="45" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'RR-1' ? '#ffffff' : '#1e3a8a'} fontFamily="Consolas, 'SimSun', monospace">
                        RR-1 (黑叔)
                      </text>
                      <text x="238" y="66" textAnchor="middle" fontSize="14" fill={selectedFsm === 'RR-1' ? '#dbeafe' : '#1d4ed8'} fontFamily="Consolas, 'SimSun', monospace">
                        1~2 旋 · 2 染色
                      </text>
                    </g>

                    {/* RR-2 clickable (dashed blue border = looping 0-rotation state) */}
                    <g onClick={() => setSelectedFsm('RR-2')} className="cursor-pointer">
                      <rect
                        x="164"
                        y="134"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'RR-2' ? '#2563eb' : '#f8fbff'}
                        stroke="#2563eb"
                        strokeWidth="2.6"
                        strokeDasharray="7 4"
                      />
                      <text x="238" y="157" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'RR-2' ? '#ffffff' : '#1e40af'} fontFamily="Consolas, 'SimSun', monospace">
                        RR-2 (红叔)
                      </text>
                      <text x="238" y="178" textAnchor="middle" fontSize="14" fill={selectedFsm === 'RR-2' ? '#dbeafe' : '#2563eb'} fontFamily="Consolas, 'SimSun', monospace">
                        0 旋 · 3 染色
                      </text>
                    </g>

                    {/* RR-2 loop back */}
                    <path d="M 238 190 C 238 226, 56 226, 56 134" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeDasharray="6 4" markerEnd="url(#fsm-arr-blue)" />
                    <text x="148" y="236" textAnchor="middle" fontSize="14" fill="#1e40af" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace">
                      上溯两层（0 旋转循环）
                    </text>

                    {/* Done box */}
                    <rect x="372" y="84" width="92" height="46" rx="23" fill="#1e293b" />
                    <text x="418" y="112" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#ffffff" fontFamily="Consolas, 'SimSun', monospace">
                      完成终止
                    </text>

                    <path d="M 312 50 L 376 92" fill="none" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#fsm-arr-blue)" />
                    <path d="M 312 162 L 376 122" fill="none" stroke="#64748b" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#fsm-arr)" />
                    <text x="384" y="168" textAnchor="middle" fontSize="14" fill="#475569" fontFamily="Consolas, 'SimSun', monospace">
                      至根染黑
                    </text>
                  </svg>
                </div>

                {/* Remove FSM: viewBox 0 0 540 275 */}
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-2">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    删除双黑状态机（总旋转 ≤ 3，重染色 O(log n)）
                  </div>
                  <svg viewBox="0 0 540 275" className="w-full h-auto block select-none">
                    {/* BB-3 clickable: transitions into BB-1/2R */}
                    <g onClick={() => setSelectedFsm('BB-3')} className="cursor-pointer">
                      <rect
                        x="14"
                        y="20"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'BB-3' ? '#dc2626' : '#fef2f2'}
                        stroke="#dc2626"
                        strokeWidth="2.6"
                      />
                      <text x="88" y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'BB-3' ? '#ffffff' : '#991b1b'} fontFamily="Consolas, 'SimSun', monospace">
                        BB-3 (红兄)
                      </text>
                      <text x="88" y="64" textAnchor="middle" fontSize="14" fill={selectedFsm === 'BB-3' ? '#fee2e2' : '#b91c1c'} fontFamily="Consolas, 'SimSun', monospace">
                        1 旋 → BB-1/2R
                      </text>
                    </g>

                    {/* BB-2B clickable (dashed blue border = looping 0-rotation state) */}
                    <g onClick={() => setSelectedFsm('BB-2B')} className="cursor-pointer">
                      <rect
                        x="14"
                        y="162"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'BB-2B' ? '#2563eb' : '#f8fbff'}
                        stroke="#2563eb"
                        strokeWidth="2.6"
                        strokeDasharray="7 4"
                      />
                      <text x="88" y="185" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'BB-2B' ? '#ffffff' : '#1e40af'} fontFamily="Consolas, 'SimSun', monospace">
                        BB-2B (黑父)
                      </text>
                      <text x="88" y="206" textAnchor="middle" fontSize="14" fill={selectedFsm === 'BB-2B' ? '#dbeafe' : '#2563eb'} fontFamily="Consolas, 'SimSun', monospace">
                        0 旋 · 1 染色
                      </text>
                    </g>

                    {/* Self-loop on BB-2B */}
                    <path d="M 60 218 C 44 252, 132 252, 116 218" fill="none" stroke="#2563eb" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#fsm-arr-blue)" />
                    <text x="88" y="266" textAnchor="middle" fontSize="14" fill="#1e40af" fontWeight="700" fontFamily="Consolas, 'SimSun', monospace">
                      上溯一层（0 旋转）
                    </text>

                    {/* BB-1 clickable (solid royal blue = terminating rotation state) */}
                    <g onClick={() => setSelectedFsm('BB-1')} className="cursor-pointer">
                      <rect
                        x="222"
                        y="20"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'BB-1' ? '#1d4ed8' : '#eff6ff'}
                        stroke="#1d4ed8"
                        strokeWidth="2.6"
                      />
                      <text x="296" y="43" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'BB-1' ? '#ffffff' : '#1e3a8a'} fontFamily="Consolas, 'SimSun', monospace">
                        BB-1 (有红侄)
                      </text>
                      <text x="296" y="64" textAnchor="middle" fontSize="14" fill={selectedFsm === 'BB-1' ? '#dbeafe' : '#1d4ed8'} fontFamily="Consolas, 'SimSun', monospace">
                        1~2 旋 · 3 染色
                      </text>
                    </g>

                    {/* BB-2R clickable (solid deep blue = terminating recolor state) */}
                    <g onClick={() => setSelectedFsm('BB-2R')} className="cursor-pointer">
                      <rect
                        x="222"
                        y="108"
                        width="148"
                        height="56"
                        rx="12"
                        fill={selectedFsm === 'BB-2R' ? '#1e40af' : '#eff6ff'}
                        stroke="#1e40af"
                        strokeWidth="2.6"
                      />
                      <text x="296" y="131" textAnchor="middle" fontSize="15" fontWeight="700" fill={selectedFsm === 'BB-2R' ? '#ffffff' : '#1e3a8a'} fontFamily="Consolas, 'SimSun', monospace">
                        BB-2R (红父)
                      </text>
                      <text x="296" y="152" textAnchor="middle" fontSize="14" fill={selectedFsm === 'BB-2R' ? '#dbeafe' : '#1e40af'} fontFamily="Consolas, 'SimSun', monospace">
                        0 旋 · 2 染色
                      </text>
                    </g>

                    {/* Transitions from BB-3 ONLY to BB-1 or BB-2R */}
                    <path d="M 162 46 L 217 46" fill="none" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#fsm-arr-red)" />
                    <path d="M 162 62 L 219 122" fill="none" stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#fsm-arr-red)" />
                    <text x="190" y="36" textAnchor="middle" fontSize="13.5" fontWeight="700" fill="#b91c1c" fontFamily="Consolas, 'SimSun', monospace">
                      必转入
                    </text>

                    {/* Transitions from BB-2B upward can reach any */}
                    <path d="M 88 162 L 88 81" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#fsm-arr)" />
                    <path d="M 162 178 L 219 148" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#fsm-arr)" />

                    {/* Done box */}
                    <rect x="430" y="88" width="96" height="48" rx="24" fill="#1e293b" />
                    <text x="478" y="117" textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#ffffff" fontFamily="Consolas, 'SimSun', monospace">
                      完成终止
                    </text>

                    <path d="M 370 48 L 434 94" fill="none" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#fsm-arr-blue)" />
                    <path d="M 370 136 L 426 118" fill="none" stroke="#1e40af" strokeWidth="2.4" markerEnd="url(#fsm-arr-blue)" />
                    <path d="M 162 200 L 468 200 L 476 141" fill="none" stroke="#64748b" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#fsm-arr)" />
                    <text x="330" y="222" textAnchor="middle" fontSize="14" fill="#475569" fontFamily="Consolas, 'SimSun', monospace">
                      抵达树根终止
                    </text>
                  </svg>
                </div>
              </div>

              {/* Selected FSM Detail Card */}
              <div className="rounded-xl border border-blue-200/80 bg-blue-50/45 p-4 text-sm sm:text-base leading-8 space-y-1.5">
                <div className="font-semibold text-blue-900">{FSM_DETAILS[selectedFsm].title}</div>
                <div className="text-[var(--ink-secondary)]">
                  <strong>触发条件：</strong>{FSM_DETAILS[selectedFsm].condition}　｜　
                  <strong>旋转：</strong>{FSM_DETAILS[selectedFsm].rotations}　｜　
                  <strong>染色：</strong>{FSM_DETAILS[selectedFsm].recolors}
                </div>
                <div className="text-[var(--ink-secondary)]">
                  <strong>后续走向：</strong>{FSM_DETAILS[selectedFsm].next}
                </div>
                <div className="text-[var(--ink-secondary)]">
                  <strong>(2,4) B-树视角：</strong>{FSM_DETAILS[selectedFsm].b24Meaning}
                </div>
              </div>

              {/* Comparison table: RBT vs AVL vs Splay */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-soft)]">
                <table className="w-full text-left text-sm sm:text-base leading-7 border-collapse">
                  <thead className="bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">数据结构</th>
                      <th className="px-4 py-2.5 font-semibold">插入旋转次数</th>
                      <th className="px-4 py-2.5 font-semibold">删除旋转次数</th>
                      <th className="px-4 py-2.5 font-semibold">持久化版本拓扑增量</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)]">
                    <tr className="bg-blue-50/40 font-medium">
                      <td className="px-4 py-2.5 text-blue-900 font-semibold">红黑树（Red-Black）</td>
                      <td className="px-4 py-2.5 font-mono">O(1)（至多 2 次）</td>
                      <td className="px-4 py-2.5 font-mono">O(1)（至多 3 次）</td>
                      <td className="px-4 py-2.5 text-blue-900">O(1) 旋转，适合多版本持久化与细粒度加锁</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-[var(--ink-primary)]">AVL 树</td>
                      <td className="px-4 py-2.5 font-mono">O(1)（至多 2 次）</td>
                      <td className="px-4 py-2.5 font-mono text-red-700">Ω(log n)</td>
                      <td className="px-4 py-2.5 text-[var(--ink-secondary)]">删除可能沿路径连锁重构</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-[var(--ink-primary)]">伸展树（Splay）</td>
                      <td className="px-4 py-2.5 font-mono">均摊 O(log n)</td>
                      <td className="px-4 py-2.5 font-mono">均摊 O(log n)</td>
                      <td className="px-4 py-2.5 text-[var(--ink-secondary)]">连查找都会改写拓扑，不宜持久化</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {proofTab === 'height' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm sm:text-base leading-8 text-[var(--ink-secondary)]">
                  设红黑树的黑高度为 <MathFormula tex="b" />（即从树根到任一外部节点 <code className="font-mono text-sm">nullptr</code> 沿途恰含 <MathFormula tex="b" /> 个黑色内部节点）。拖动滑块调整 <MathFormula tex="b" />，对比同一棵树中最短的全黑路径与最长的黑红交替路径。
                </p>
                <span className="font-mono text-sm font-bold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                  黑高度 b = {blackH}
                </span>
              </div>

              <input
                type="range"
                min={2}
                max={6}
                step={1}
                value={blackH}
                onChange={(e) => setBlackH(Number(e.target.value))}
                className="w-full h-2 accent-[var(--algo-accent)] cursor-pointer"
                aria-label="黑高度 b"
              />

              {/* Visual side-by-side shortest vs longest paths */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    最短路径（全黑路径：恰含 b = {blackH} 个黑节点）
                  </div>
                  <div className="flex flex-wrap items-center gap-2 py-2">
                    {Array.from({ length: blackH }, (_, i) => (
                      <div key={i} className="inline-flex items-center gap-1.5">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-white font-mono text-xs font-bold">
                          B{i + 1}
                        </span>
                        <span className="text-slate-400 font-mono">→</span>
                      </div>
                    ))}
                    <span className="inline-flex h-8 px-2 items-center justify-center rounded border border-dashed border-slate-500 bg-slate-100 font-mono text-xs text-slate-700">
                      null
                    </span>
                  </div>
                  <p className="text-sm text-[var(--ink-secondary)] leading-7">
                    即使整棵树完全不含红节点，所有分支深度也至少为 <MathFormula tex="b" />，故内部节点总数至少构成一棵满黑骨架：<MathFormula tex={`n \\ge 2^{${blackH}} - 1 = ${minNodesForBH}`} />，因此 <MathFormula tex="b \le \log_2(n + 1)" />。
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border-soft)] bg-[#f5f8fc] p-4 space-y-3">
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">
                    最长路径（黑红交替：至多 2b = {maxNodesPath} 个内部节点）
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 py-2">
                    {Array.from({ length: blackH }, (_, i) => (
                      <div key={i} className="inline-flex items-center gap-1">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-white font-mono text-xs font-bold">
                          B
                        </span>
                        <span className="text-slate-400 font-mono text-xs">→</span>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white font-mono text-xs font-bold">
                          R
                        </span>
                        <span className="text-slate-400 font-mono text-xs">→</span>
                      </div>
                    ))}
                    <span className="inline-flex h-7 px-2 items-center justify-center rounded border border-dashed border-slate-500 bg-slate-100 font-mono text-xs text-slate-700">
                      null
                    </span>
                  </div>
                  <p className="text-sm text-[var(--ink-secondary)] leading-7">
                    因为树根必为黑色且任意两个红节点不能相邻，在 <MathFormula tex="b" /> 个黑节点之间及末尾至多插空放入 <MathFormula tex="b" /> 个红节点（若存在红节点，总节点数必然严格大于 <MathFormula tex="2^b - 1" />）。
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/45 p-5 text-sm sm:text-base leading-8 text-[var(--ink-secondary)] space-y-2">
                <div className="font-semibold text-blue-900">
                  严格高度上界推导（当前 b = {blackH}，最小节点数 n = {minNodesForBH}）
                </div>
                <MathFormula
                  display
                  tex="h \;\le\; 2b - 1 \;<\; 2b \;\le\; 2\log_2(n + 1)"
                />
                <p>
                  代入当前数值：最长路径边高 <MathFormula tex={`h_{\\max} = ${maxEdgesHeight}`} />，而对数上界 <MathFormula tex={`2\\log_2(${minNodesForBH} + 1) = ${logBound.toFixed(2)}`} />。即使按节点层数计算（含末尾红叶达 <MathFormula tex="2b" /> 层），只要树中至少有一个红节点就有 <MathFormula tex="n \ge 2^b" />，依然严格满足 <MathFormula tex="2b \le 2\log_2 n < 2\log_2(n + 1)" />。因此红黑树始终保持 <MathFormula tex="O(\log n)" /> 的对数高度。
                </p>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}
