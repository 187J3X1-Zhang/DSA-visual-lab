export interface Point2D {
  id: string;
  x: number;
  y: number;
}

export interface RangeDatasetPreset {
  id: string;
  label: string;
  description: string;
  points: Point2D[];
  defaultRect: { x1: number; x2: number; y1: number; y2: number };
}

export const RANGE_1D_KEYS = [5, 8, 12, 16, 22, 26, 33, 39, 45, 52, 61, 66, 70, 74, 78];

export const RANGE_2D_PRESETS: RangeDatasetPreset[] = [
  {
    id: 'balanced-16',
    label: '常规 15 点二维分布（附 −∞ 哨兵）',
    description: '横纵坐标均匀错开，适合观察 x-树双藤蔓与关联 y-向量如何协作过滤二维矩形。',
    points: [
      { id: 'A', x: 5, y: 68 },
      { id: 'B', x: 8, y: 24 },
      { id: 'C', x: 12, y: 84 },
      { id: 'D', x: 16, y: 42 },
      { id: 'E', x: 22, y: 58 },
      { id: 'F', x: 26, y: 15 },
      { id: 'G', x: 33, y: 74 },
      { id: 'H', x: 39, y: 36 },
      { id: 'I', x: 45, y: 62 },
      { id: 'J', x: 52, y: 20 },
      { id: 'K', x: 61, y: 88 },
      { id: 'L', x: 66, y: 48 },
      { id: 'M', x: 70, y: 30 },
      { id: 'N', x: 74, y: 66 },
      { id: 'O', x: 78, y: 10 },
    ],
    defaultRect: { x1: 17, x2: 71, y1: 28, y2: 72 },
  },
  {
    id: 'trap-naive',
    label: '朴素两阶段陷阱（x 全中、y 几乎全漏）',
    description: '绝大多数点都落在 x 范围内，但 y 范围极窄，直观看清为何不能先展开输出全部 x 命中点。',
    points: [
      { id: 'A', x: 10, y: 92 },
      { id: 'B', x: 15, y: 12 },
      { id: 'C', x: 20, y: 88 },
      { id: 'D', x: 25, y: 16 },
      { id: 'E', x: 30, y: 82 },
      { id: 'F', x: 35, y: 18 },
      { id: 'G', x: 40, y: 78 },
      { id: 'H', x: 45, y: 52 },
      { id: 'I', x: 50, y: 85 },
      { id: 'J', x: 55, y: 14 },
      { id: 'K', x: 60, y: 90 },
      { id: 'L', x: 65, y: 22 },
      { id: 'M', x: 70, y: 48 },
      { id: 'N', x: 75, y: 80 },
      { id: 'O', x: 80, y: 10 },
    ],
    defaultRect: { x1: 12, x2: 78, y1: 42, y2: 58 },
  },
];

// ============================================================
// Static Leaf-Oriented BBST + Fractional Cascading Structure
// ============================================================

export interface YVecEntry {
  point: Point2D;
  /** Index in left child's yVec of the largest entry with y <= this.y, or -1 (sentinel) */
  leftPtr: number;
  /** Index in right child's yVec of the largest entry with y <= this.y, or -1 (sentinel) */
  rightPtr: number;
}

export interface RangeTreeNode {
  id: number;
  depth: number;
  isLeaf: boolean;
  isSentinel: boolean;
  /** Internal node key = min(rTree); leaf key = point.x (or -Infinity for sentinel) */
  key: number;
  /** Leaf point if isLeaf && !isSentinel */
  point: Point2D | null;
  leftId: number | null;
  rightId: number | null;
  parentId: number | null;
  /** Range of leaf indices [leafLo, leafHi) covered by this subtree */
  leafLo: number;
  leafHi: number;
  /** Associated y-sorted vector (excluding -Infinity sentinel), with fractional cascading shortcuts */
  yVec: YVecEntry[];
}

export interface RangeTreeModel {
  nodes: RangeTreeNode[];
  rootId: number;
  leafIds: number[];
  maxDepth: number;
  /** Exact total number of yVec entries across all nodes */
  totalYEntries: number;
}

/**
 * Builds a complete static leaf-oriented BBST with a -Infinity sentinel leaf at index 0.
 * Internal node key = min(rTree), matching 07-C2 Slide 1.
 * Simultaneously builds bottom-up merged yVec with fractional cascading shortcut pointers (07-C4 Slide 4).
 */
export function buildRangeTree(pointsInput: Point2D[]): RangeTreeModel {
  const sortedByX = [...pointsInput].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  // Leaves: index 0 is -Infinity sentinel, followed by sorted points
  const leafItems: (Point2D | null)[] = [null, ...sortedByX];
  const nodes: RangeTreeNode[] = [];
  const leafIds: number[] = [];

  function build(lo: number, hi: number, depth: number, parentId: number | null): number {
    const id = nodes.length;
    const node: RangeTreeNode = {
      id,
      depth,
      isLeaf: hi - lo === 1,
      isSentinel: false,
      key: -Infinity,
      point: null,
      leftId: null,
      rightId: null,
      parentId,
      leafLo: lo,
      leafHi: hi,
      yVec: [],
    };
    nodes.push(node);

    if (hi - lo === 1) {
      const pt = leafItems[lo];
      node.isSentinel = pt === null;
      node.point = pt;
      node.key = pt === null ? -Infinity : pt.x;
      node.yVec = pt === null ? [] : [{ point: pt, leftPtr: -1, rightPtr: -1 }];
      leafIds.push(id);
      return id;
    }

    const mid = Math.floor((lo + hi) / 2);
    const lcId = build(lo, mid, depth + 1, id);
    const rcId = build(mid, hi, depth + 1, id);
    node.leftId = lcId;
    node.rightId = rcId;

    // Internal key = smallest leaf in right subtree = leafItems[mid]
    const minRightPt = leafItems[mid];
    node.key = minRightPt ? minRightPt.x : -Infinity;

    // Bottom-up 2-way merge of L.yVec and R.yVec with fractional cascading shortcut pointers
    // Convention from 07-C4 Slide 3-4: shortcut points to largest entry <= current y (or -1 sentinel)
    const lVec = nodes[lcId].yVec;
    const rVec = nodes[rcId].yVec;
    const merged: YVecEntry[] = [];
    let i = 0;
    let j = 0;
    let lastL = -1;
    let lastR = -1;

    while (i < lVec.length || j < rVec.length) {
      const takeLeft =
        j >= rVec.length ||
        (i < lVec.length &&
          (lVec[i].point.y < rVec[j].point.y ||
            (lVec[i].point.y === rVec[j].point.y && lVec[i].point.x <= rVec[j].point.x)));
      if (takeLeft) {
        const pt = lVec[i].point;
        lastL = i;
        // If R also has an equal y right at j, advance/include semantics: keep strict tie order by (y, x)
        merged.push({ point: pt, leftPtr: lastL, rightPtr: lastR });
        i++;
      } else {
        const pt = rVec[j].point;
        lastR = j;
        merged.push({ point: pt, leftPtr: lastL, rightPtr: lastR });
        j++;
      }
    }
    node.yVec = merged;

    return id;
  }

  const rootId = build(0, leafItems.length, 0, null);
  const maxDepth = nodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0);
  const totalYEntries = nodes.reduce((acc, nd) => acc + nd.yVec.length, 0);

  return { nodes, rootId, leafIds, maxDepth, totalYEntries };
}

/**
 * Standard search(y): returns index of largest entry in yVec with entry.point.y <= y, or -1 if none.
 * Also counts binary search comparisons.
 */
export function binarySearchYVec(
  yVec: YVecEntry[],
  y: number,
): { index: number; comparisons: number } {
  let lo = 0;
  let hi = yVec.length;
  let comparisons = 0;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    comparisons++;
    if (yVec[mid].point.y <= y) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return { index: lo - 1, comparisons };
}

// ============================================================
// Stage 1: 1D Leaf-Oriented BBST Twin-Vine Trace (07-C2)
// ============================================================

export type CakeClass = 'unvisited' | 'recurse' | 'accepted' | 'rejected';

export interface Vine1DStep {
  stepNo: number;
  phase: 'start' | 'search-x1' | 'search-x2' | 'lca' | 'collect-left' | 'collect-right' | 'done';
  activeNodeId: number | null;
  lcaId: number | null;
  leftPath: number[];
  rightPath: number[];
  acceptedIds: number[];
  nodeClass: Record<number, CakeClass>;
  caption: string;
  codeLines: number[];
}

export const VINE_1D_CODE: string[] = [
  'void xQuery(Node* root, int x1, int x2, Vector<Node*>& canon) {',
  '  Path p1 = search(root, x1);          // 返回不超过 x1 的最大叶节点',
  '  Path p2 = search(root, x2);          // 返回不超过 x2 的最大叶节点',
  '  Node* lca = findLCA(p1, p2);         // 找到两条路径的分叉点 LCA',
  '  if (lca->isLeaf) return;             // 落在同一叶节点，区间内无点',
  '  for (Node* v : leftVine(lca->lc, p1))',
  '    if (v went left) canon.push_back(v->rc);   // 左藤蔓右侧子树全接受',
  '  for (Node* v : rightVine(lca->rc, p2))',
  '    if (v went right) canon.push_back(v->lc);  // 右藤蔓左侧子树全接受',
  '  canon.push_back(p2.leaf);            // 右藤蔓末端叶子属于 (x1, x2]',
  '}',
];

function markSubtreeClass(
  nodes: RangeTreeNode[],
  nodeId: number | null,
  cls: CakeClass,
  map: Record<number, CakeClass>,
) {
  if (nodeId === null) return;
  map[nodeId] = cls;
  const nd = nodes[nodeId];
  markSubtreeClass(nodes, nd.leftId, cls, map);
  markSubtreeClass(nodes, nd.rightId, cls, map);
}

export function computeSearchPath(model: RangeTreeModel, x: number): number[] {
  const path: number[] = [];
  let cur: number | null = model.rootId;
  while (cur !== null) {
    path.push(cur);
    const nd: RangeTreeNode = model.nodes[cur];
    if (nd.isLeaf) break;
    cur = x < nd.key ? nd.leftId : nd.rightId;
  }
  return path;
}

export function generateVine1DTrace(
  model: RangeTreeModel,
  x1: number,
  x2: number,
): Vine1DStep[] {
  const steps: Vine1DStep[] = [];
  const nodeClass: Record<number, CakeClass> = {};
  for (const nd of model.nodes) nodeClass[nd.id] = 'unvisited';

  const leftPath: number[] = [];
  const rightPath: number[] = [];
  const acceptedIds: number[] = [];
  let lcaId: number | null = null;

  const pushStep = (
    phase: Vine1DStep['phase'],
    activeNodeId: number | null,
    caption: string,
    codeLines: number[],
  ) => {
    steps.push({
      stepNo: steps.length,
      phase,
      activeNodeId,
      lcaId,
      leftPath: [...leftPath],
      rightPath: [...rightPath],
      acceptedIds: [...acceptedIds],
      nodeClass: { ...nodeClass },
      caption,
      codeLines,
    });
  };

  pushStep(
    'start',
    model.rootId,
    `准备在静态叶向 BBST 中定位半开区间 (${x1}, ${x2}] 对应的全部规范子树。所有数据点存放在叶层，内部节点的键值等于其右子树的最小叶值。`,
    [1],
  );

  const p1 = computeSearchPath(model, x1);
  const p2 = computeSearchPath(model, x2);

  // Animate search(x1)
  for (let i = 0; i < p1.length; i++) {
    const id = p1[i];
    const nd = model.nodes[id];
    leftPath.push(id);
    nodeClass[id] = 'recurse';
    const nextId = p1[i + 1];
    const dir = nextId !== undefined ? (nextId === nd.leftId ? '左' : '右') : null;
    pushStep(
      'search-x1',
      id,
      nd.isLeaf
        ? `search(${x1}) 抵达叶节点 ${nd.isSentinel ? '−∞（哨兵）' : nd.key}，它是树中不超过 ${x1} 的最大元素。`
        : `执行 search(${x1})：比较 ${x1} 与内部节点键值 ${nd.key}，因 ${x1} ${dir === '左' ? '<' : '≥'} ${nd.key}，向${dir}子树前进。`,
      [2],
    );
  }

  // Animate search(x2)
  for (let i = 0; i < p2.length; i++) {
    const id = p2[i];
    const nd = model.nodes[id];
    rightPath.push(id);
    nodeClass[id] = 'recurse';
    const nextId = p2[i + 1];
    const dir = nextId !== undefined ? (nextId === nd.leftId ? '左' : '右') : null;
    pushStep(
      'search-x2',
      id,
      nd.isLeaf
        ? `search(${x2}) 抵达叶节点 ${nd.isSentinel ? '−∞（哨兵）' : nd.key}，它是树中不超过 ${x2} 的最大元素。`
        : `执行 search(${x2})：比较 ${x2} 与内部节点键值 ${nd.key}，因 ${x2} ${dir === '左' ? '<' : '≥'} ${nd.key}，向${dir}子树前进。`,
      [3],
    );
  }

  // Find LCA
  let lcaIdx = 0;
  while (lcaIdx + 1 < p1.length && lcaIdx + 1 < p2.length && p1[lcaIdx + 1] === p2[lcaIdx + 1]) {
    // Reject the unvisited sibling off the shared prefix above LCA
    const curNd = model.nodes[p1[lcaIdx]];
    const nextShared = p1[lcaIdx + 1];
    const skipped = curNd.leftId === nextShared ? curNd.rightId : curNd.leftId;
    markSubtreeClass(model.nodes, skipped, 'rejected', nodeClass);
    lcaIdx++;
  }
  lcaId = p1[lcaIdx];
  const lcaNode = model.nodes[lcaId];

  if (lcaNode.isLeaf) {
    nodeClass[lcaId] = 'rejected';
    pushStep(
      'done',
      lcaId,
      `两条查找路径始终重合，最终停在同一叶节点 ${lcaNode.isSentinel ? '−∞' : lcaNode.key}。说明区间 (${x1}, ${x2}] 内没有任何数据点，返回 0 棵规范子树。`,
      [4, 5],
    );
    return steps;
  }

  pushStep(
    'lca',
    lcaId,
    `两条路径在最低共同祖先 LCA（键值 ${lcaNode.key}）处分道扬镳：左侧形成下探左边界的左藤蔓，右侧形成下探右边界的右藤蔓。`,
    [4],
  );

  // Left vine below LCA: p1[lcaIdx + 1 .. p1.length - 1]
  for (let i = lcaIdx + 1; i < p1.length - 1; i++) {
    const vId = p1[i];
    const nextId = p1[i + 1];
    const v = model.nodes[vId];
    if (nextId === v.leftId && v.rightId !== null) {
      acceptedIds.push(v.rightId);
      markSubtreeClass(model.nodes, v.rightId, 'accepted', nodeClass);
      const rc = model.nodes[v.rightId];
      const count = rc.yVec.length;
      pushStep(
        'collect-left',
        v.rightId,
        `沿左藤蔓经过节点 ${v.key} 并向左拐：挂在它右侧的子树（含 ${count} 个点）完全落于 (${x1}, ${lcaNode.key}) 内，直接锁定为规范子树（accepted），此时不展开输出叶子。`,
        [6, 7],
      );
    } else if (v.leftId !== null) {
      markSubtreeClass(model.nodes, v.leftId, 'rejected', nodeClass);
      pushStep(
        'collect-left',
        vId,
        `沿左藤蔓经过节点 ${v.key} 并向右拐：其左子树全部不超过 ${x1}，整体排除（rejected）。`,
        [6],
      );
    }
  }
  // Terminal leaf of search(x1) has key <= x1, so rejected
  const leaf1Id = p1[p1.length - 1];
  nodeClass[leaf1Id] = 'rejected';

  // Right vine below LCA: p2[lcaIdx + 1 .. p2.length - 1]
  for (let i = lcaIdx + 1; i < p2.length - 1; i++) {
    const vId = p2[i];
    const nextId = p2[i + 1];
    const v = model.nodes[vId];
    if (nextId === v.rightId && v.leftId !== null) {
      acceptedIds.push(v.leftId);
      markSubtreeClass(model.nodes, v.leftId, 'accepted', nodeClass);
      const lc = model.nodes[v.leftId];
      const count = lc.yVec.length;
      pushStep(
        'collect-right',
        v.leftId,
        `沿右藤蔓经过节点 ${v.key} 并向右拐：挂在它左侧的子树（含 ${count} 个点）完全落于 [${lcaNode.key}, ${x2}] 内，直接锁定为规范子树（accepted）。`,
        [8, 9],
      );
    } else if (v.rightId !== null) {
      markSubtreeClass(model.nodes, v.rightId, 'rejected', nodeClass);
      pushStep(
        'collect-right',
        vId,
        `沿右藤蔓经过节点 ${v.key} 并向左拐：其右子树全部大于 ${x2}，整体排除（rejected）。`,
        [8],
      );
    }
  }

  // Terminal leaf of search(x2): lies in LCA.rTree so key >= LCA.key > x1 and key <= x2 -> ACCEPTED
  const leaf2Id = p2[p2.length - 1];
  const leaf2 = model.nodes[leaf2Id];
  if (!leaf2.isSentinel && leaf2.key > x1 && leaf2.key <= x2) {
    acceptedIds.push(leaf2Id);
    nodeClass[leaf2Id] = 'accepted';
    pushStep(
      'collect-right',
      leaf2Id,
      `右藤蔓末端的叶节点 ${leaf2.key} 满足 ${x1} < ${leaf2.key} ≤ ${x2}，将其作为最后一棵单点规范子树纳入结果。`,
      [10],
    );
  }

  const totalPoints = acceptedIds.reduce((acc, id) => acc + model.nodes[id].yVec.length, 0);
  pushStep(
    'done',
    null,
    `一维双藤蔓锁定完成。无需逐个展开叶子，仅耗时 O(log n) 便用 ${acceptedIds.length} 棵互不相交的规范子树精准打包了区间 (${x1}, ${x2}] 内的全部 ${totalPoints} 个点。`,
    [11],
  );

  return steps;
}

// ============================================================
// Stage 2: 2D Multi-Level Search Tree (MLST, 07-C3)
// ============================================================

export interface MlstStep {
  stepNo: number;
  phase: 'x-lock' | 'select-subtree' | 'y-search' | 'done';
  lcaId: number | null;
  leftPath: number[];
  rightPath: number[];
  canonicalIds: number[];
  activeSubtreeId: number | null;
  completedSubtreeIds: number[];
  activeYIndex: number | null;
  hitPoints: Point2D[];
  totalBinaryComps: number;
  /** How many points satisfy x1 < x <= x2 (for contrasting with naive 2-phase) */
  xMatchCount: number;
  caption: string;
  codeLines: number[];
}

export const MLST_CODE: string[] = [
  'void queryMLST(RangeNode* root, Rect R, Vector<Point>& out) {',
  '  // 阶段 1：在 x-树中锁定 O(log n) 棵规范子树（绝不展开输出叶子）',
  '  Vector<RangeNode*> canon = xQuerySubtrees(root, R.x1, R.x2);',
  '  // 阶段 2：逐一在各规范子树关联的 y-树（有序向量）中做二分查询',
  '  for (RangeNode* V : canon) {',
  '    int idx = V->yVec.search(R.y2);      // 单次二分 O(log |V|)',
  '    while (idx >= 0 && V->yVec[idx].y > R.y1)',
  '      out.push_back(V->yVec[idx--]);     // 顺次报告命中点',
  '  }',
  '}',
];

export function extractCanonicalInfo(
  model: RangeTreeModel,
  x1: number,
  x2: number,
): {
  lcaId: number;
  lcaIdx: number;
  p1: number[];
  p2: number[];
  canonicalIds: number[];
} {
  const p1 = computeSearchPath(model, x1);
  const p2 = computeSearchPath(model, x2);
  let lcaIdx = 0;
  while (lcaIdx + 1 < p1.length && lcaIdx + 1 < p2.length && p1[lcaIdx + 1] === p2[lcaIdx + 1]) {
    lcaIdx++;
  }
  const lcaId = p1[lcaIdx];
  const canonicalIds: number[] = [];

  if (!model.nodes[lcaId].isLeaf) {
    // Left vine canonical right subtrees (ordered left-to-right or top-down)
    for (let i = p1.length - 2; i > lcaIdx; i--) {
      const v = model.nodes[p1[i]];
      if (p1[i + 1] === v.leftId && v.rightId !== null) {
        canonicalIds.push(v.rightId);
      }
    }
    // Right vine canonical left subtrees
    for (let i = lcaIdx + 1; i < p2.length - 1; i++) {
      const v = model.nodes[p2[i]];
      if (p2[i + 1] === v.rightId && v.leftId !== null) {
        canonicalIds.push(v.leftId);
      }
    }
    const leaf2 = model.nodes[p2[p2.length - 1]];
    if (!leaf2.isSentinel && leaf2.key > x1 && leaf2.key <= x2) {
      canonicalIds.push(leaf2.id);
    }
  }

  return { lcaId, lcaIdx, p1, p2, canonicalIds };
}

export function generateMlstTrace(
  model: RangeTreeModel,
  rect: { x1: number; x2: number; y1: number; y2: number },
): MlstStep[] {
  const { lcaId, p1, p2, canonicalIds } = extractCanonicalInfo(model, rect.x1, rect.x2);
  const xMatchCount = canonicalIds.reduce((acc, id) => acc + model.nodes[id].yVec.length, 0);

  const steps: MlstStep[] = [];
  const completedSubtreeIds: number[] = [];
  const hitPoints: Point2D[] = [];
  let totalBinaryComps = 0;

  const pushStep = (
    phase: MlstStep['phase'],
    activeSubtreeId: number | null,
    activeYIndex: number | null,
    caption: string,
    codeLines: number[],
  ) => {
    steps.push({
      stepNo: steps.length,
      phase,
      lcaId,
      leftPath: p1,
      rightPath: p2,
      canonicalIds,
      activeSubtreeId,
      completedSubtreeIds: [...completedSubtreeIds],
      activeYIndex,
      hitPoints: [...hitPoints],
      totalBinaryComps,
      xMatchCount,
      caption,
      codeLines,
    });
  };

  pushStep(
    'x-lock',
    null,
    null,
    `阶段一：在 x-树中通过双藤蔓锁定区间 (${rect.x1}, ${rect.x2}] 的 ${canonicalIds.length} 棵规范子树（共涵盖 ${xMatchCount} 个点）。关键在于此时绝不逐个展开这些点，而是直接转入它们各自关联的 y-向量。`,
    [2, 3],
  );

  for (const subId of canonicalIds) {
    const nd = model.nodes[subId];
    const ptsLabel = nd.yVec.map((e) => e.point.id).join('、');
    pushStep(
      'select-subtree',
      subId,
      null,
      `切入规范子树（涵盖 ${nd.yVec.length} 个点：${ptsLabel}），准备对其独立的关联有序向量 yVec 执行一次二分查找 search(${rect.y2})。`,
      [5],
    );

    const { index, comparisons } = binarySearchYVec(nd.yVec, rect.y2);
    totalBinaryComps += comparisons;

    const localHits: Point2D[] = [];
    let k = index;
    while (k >= 0 && nd.yVec[k].point.y > rect.y1) {
      localHits.push(nd.yVec[k].point);
      k--;
    }
    hitPoints.push(...localHits);
    completedSubtreeIds.push(subId);

    pushStep(
      'y-search',
      subId,
      index,
      localHits.length > 0
        ? `在当前 yVec 中二分查找耗时 ${comparisons} 次比较，定位到上界位置 ${index}，向下顺次扫描输出 ${localHits.length} 个落入 (${rect.y1}, ${rect.y2}] 的点：${localHits.map((p) => `${p.id}(${p.x},${p.y})`).join('、')}。`
        : `在当前 yVec 中二分查找耗时 ${comparisons} 次比较（定位索引 ${index}），区间 (${rect.y1}, ${rect.y2}] 内没有命中点，立即跳至下一棵规范子树。`,
      [6, 7, 8],
    );
  }

  pushStep(
    'done',
    null,
    null,
    `MLST 二维查询完成。共在 ${canonicalIds.length} 棵规范子树中各自执行了一次独立二分（累计二分比较 ${totalBinaryComps} 次），报告全部 ${hitPoints.length} 个命中点。总时间复杂度为 O(r + log² n)。`,
    [10],
  );

  return steps;
}

// ============================================================
// Stage 3: Fractional Cascading Range Tree (07-C4)
// ============================================================

export interface CascadeStep {
  stepNo: number;
  phase: 'lca-bsearch' | 'cascade-step' | 'report-canon' | 'done';
  lcaId: number;
  /** Currently displayed parent V -> (L, R) shortcut panel */
  parentNodeId: number;
  /** Active index in V.yVec (search(y2) result, or -1 for sentinel) */
  parentYIdx: number;
  leftYIdx: number;
  rightYIdx: number;
  /** Which child(ren) are actively followed in this step */
  highlightDir: 'none' | 'left' | 'right' | 'both';
  /** If reporting a canonical child, which side ('left' | 'right') or 'self' */
  reportingNodeId: number | null;
  activeTreeNodeId: number | null;
  leftPath: number[];
  rightPath: number[];
  canonicalIds: number[];
  completedCanonIds: number[];
  hitPoints: Point2D[];
  binaryComps: number;
  shortcutHops: number;
  /** Baseline MLST binary search comparisons on the same query */
  mlstBaselineComps: number;
  caption: string;
  codeLines: number[];
}

export const CASCADE_CODE: string[] = [
  'void queryRangeTree(Node* root, Rect R, Vector<Point>& out) {',
  '  Node* lca = findLCA(search(R.x1), search(R.x2));',
  '  if (lca->isLeaf) return;',
  '  // 全程唯一一次二分查找：在 LCA.yVec 中定位 search(R.y2)',
  '  int idx = lca->yVec.search(R.y2);      // O(log n)',
  '  // 顺着左、右藤蔓，利用预存捷径指针在 O(1) 内传递定位结果',
  '  cascadeLeft(lca->lc,  followLeft(lca, idx),  R, out);',
  '  cascadeRight(lca->rc, followRight(lca, idx), R, out);',
  '}',
  '// 遇到规范子树 C 时，直接从捷径落点 idxC 向下扫描输出：O(1 + rC)',
];

function followLeftPtr(nd: RangeTreeNode, idx: number): number {
  if (idx < 0 || idx >= nd.yVec.length) return -1;
  return nd.yVec[idx].leftPtr;
}

function followRightPtr(nd: RangeTreeNode, idx: number): number {
  if (idx < 0 || idx >= nd.yVec.length) return -1;
  return nd.yVec[idx].rightPtr;
}

export function generateCascadeTrace(
  model: RangeTreeModel,
  rect: { x1: number; x2: number; y1: number; y2: number },
): CascadeStep[] {
  const { lcaId, lcaIdx, p1, p2, canonicalIds } = extractCanonicalInfo(model, rect.x1, rect.x2);

  // Compute MLST baseline comparisons for direct contrast
  let mlstBaselineComps = 0;
  for (const cid of canonicalIds) {
    mlstBaselineComps += binarySearchYVec(model.nodes[cid].yVec, rect.y2).comparisons;
  }

  const steps: CascadeStep[] = [];
  const completedCanonIds: number[] = [];
  const hitPoints: Point2D[] = [];
  let binaryComps = 0;
  let shortcutHops = 0;

  const lcaNode = model.nodes[lcaId];
  const fallbackParent = lcaNode.isLeaf ? (lcaNode.parentId ?? model.rootId) : lcaId;

  if (lcaNode.isLeaf) {
    steps.push({
      stepNo: 0,
      phase: 'done',
      lcaId,
      parentNodeId: fallbackParent,
      parentYIdx: -1,
      leftYIdx: -1,
      rightYIdx: -1,
      highlightDir: 'none',
      reportingNodeId: null,
      activeTreeNodeId: lcaId,
      leftPath: p1,
      rightPath: p2,
      canonicalIds,
      completedCanonIds: [],
      hitPoints: [],
      binaryComps: 0,
      shortcutHops: 0,
      mlstBaselineComps: 0,
      caption: `区间 (${rect.x1}, ${rect.x2}] 内没有任何数据点，LCA 直接落在叶节点 ${lcaNode.isSentinel ? '−∞' : lcaNode.key}，无需进入分散级联阶段。`,
      codeLines: [2, 3],
    });
    return steps;
  }

  // Step 0: The ONE AND ONLY binary search at LCA
  const lcaSearch = binarySearchYVec(lcaNode.yVec, rect.y2);
  binaryComps = lcaSearch.comparisons;
  const lcaYIdx = lcaSearch.index;
  const lcaLeftIdx = followLeftPtr(lcaNode, lcaYIdx);
  const lcaRightIdx = followRightPtr(lcaNode, lcaYIdx);

  steps.push({
    stepNo: steps.length,
    phase: 'lca-bsearch',
    lcaId,
    parentNodeId: lcaId,
    parentYIdx: lcaYIdx,
    leftYIdx: lcaLeftIdx,
    rightYIdx: lcaRightIdx,
    highlightDir: 'both',
    reportingNodeId: null,
    activeTreeNodeId: lcaId,
    leftPath: p1,
    rightPath: p2,
    canonicalIds,
    completedCanonIds: [],
    hitPoints: [],
    binaryComps,
    shortcutHops,
    mlstBaselineComps,
    caption:
      lcaYIdx >= 0
        ? `在 LCA（键值 ${lcaNode.key}）的有序向量 yVec 中执行全程唯一的一次二分查找 search(${rect.y2})（耗时 ${binaryComps} 次比较），落点为 ${lcaNode.yVec[lcaYIdx].point.id}(y=${lcaNode.yVec[lcaYIdx].point.y})。此后只需顺着捷径指针 O(1) 级联下行，不再做任何二分查找。`
        : `在 LCA（键值 ${lcaNode.key}）的有序向量 yVec 中执行全程唯一的一次二分查找 search(${rect.y2})（耗时 ${binaryComps} 次比较），所有点的 y 均大于 ${rect.y2}，落于哨兵 ⊥。`,
    codeLines: [4, 5],
  });

  // Helper to report points from canonical node starting at landed index
  const reportFromCanon = (
    parentId: number,
    pIdx: number,
    canonId: number,
    side: 'left' | 'right',
    canonYIdx: number,
  ) => {
    const canonNd = model.nodes[canonId];
    const localHits: Point2D[] = [];
    let k = canonYIdx;
    while (k >= 0 && canonNd.yVec[k].point.y > rect.y1) {
      localHits.push(canonNd.yVec[k].point);
      k--;
    }
    hitPoints.push(...localHits);
    completedCanonIds.push(canonId);
    const parentNd = model.nodes[parentId];
    steps.push({
      stepNo: steps.length,
      phase: 'report-canon',
      lcaId,
      parentNodeId: parentId,
      parentYIdx: pIdx,
      leftYIdx: followLeftPtr(parentNd, pIdx),
      rightYIdx: followRightPtr(parentNd, pIdx),
      highlightDir: side,
      reportingNodeId: canonId,
      activeTreeNodeId: canonId,
      leftPath: p1,
      rightPath: p2,
      canonicalIds,
      completedCanonIds: [...completedCanonIds],
      hitPoints: [...hitPoints],
      binaryComps,
      shortcutHops,
      mlstBaselineComps,
      caption:
        localHits.length > 0
          ? `通过捷径 O(1) 抵达规范子树（含 ${canonNd.yVec.length} 点）的 y 定位索引 ${canonYIdx}，免去二分直接向下顺扫，输出 ${localHits.length} 个命中点：${localHits.map((p) => `${p.id}(${p.x},${p.y})`).join('、')}。`
          : `通过捷径 O(1) 抵达规范子树（含 ${canonNd.yVec.length} 点）的 y 定位索引 ${canonYIdx}，向下检查首项即不大于 ${rect.y1}，免去二分直接结束本子树。`,
      codeLines: [10],
    });
  };

  // Cascade down LEFT vine: starting at p1[lcaIdx + 1] with lcaLeftIdx
  shortcutHops++;
  let curYIdx = lcaLeftIdx;
  for (let i = lcaIdx + 1; i < p1.length - 1; i++) {
    const vId = p1[i];
    const nextId = p1[i + 1];
    const v = model.nodes[vId];
    const lNextIdx = followLeftPtr(v, curYIdx);
    const rNextIdx = followRightPtr(v, curYIdx);

    if (nextId === v.leftId && v.rightId !== null) {
      shortcutHops += 2;
      steps.push({
        stepNo: steps.length,
        phase: 'cascade-step',
        lcaId,
        parentNodeId: vId,
        parentYIdx: curYIdx,
        leftYIdx: lNextIdx,
        rightYIdx: rNextIdx,
        highlightDir: 'both',
        reportingNodeId: null,
        activeTreeNodeId: vId,
        leftPath: p1,
        rightPath: p2,
        canonicalIds,
        completedCanonIds: [...completedCanonIds],
        hitPoints: [...hitPoints],
        binaryComps,
        shortcutHops,
        mlstBaselineComps,
        caption: `左藤蔓下行至节点 ${v.key}（当前位置索引 ${curYIdx}）：一步 O(1) 沿右捷径指向规范右子树（索引 ${rNextIdx}），同时沿左捷径继续沿藤蔓进入左孩子（索引 ${lNextIdx}）。`,
        codeLines: [7],
      });
      reportFromCanon(vId, curYIdx, v.rightId, 'right', rNextIdx);
      curYIdx = lNextIdx;
    } else {
      shortcutHops += 1;
      steps.push({
        stepNo: steps.length,
        phase: 'cascade-step',
        lcaId,
        parentNodeId: vId,
        parentYIdx: curYIdx,
        leftYIdx: lNextIdx,
        rightYIdx: rNextIdx,
        highlightDir: 'right',
        reportingNodeId: null,
        activeTreeNodeId: vId,
        leftPath: p1,
        rightPath: p2,
        canonicalIds,
        completedCanonIds: [...completedCanonIds],
        hitPoints: [...hitPoints],
        binaryComps,
        shortcutHops,
        mlstBaselineComps,
        caption: `左藤蔓在节点 ${v.key} 向右拐：左子树已被排除，只需沿右捷径 O(1) 跳入右孩子（索引 ${rNextIdx}）。`,
        codeLines: [7],
      });
      curYIdx = rNextIdx;
    }
  }

  // Cascade down RIGHT vine: starting at p2[lcaIdx + 1] with lcaRightIdx
  shortcutHops++;
  curYIdx = lcaRightIdx;
  for (let i = lcaIdx + 1; i < p2.length - 1; i++) {
    const vId = p2[i];
    const nextId = p2[i + 1];
    const v = model.nodes[vId];
    const lNextIdx = followLeftPtr(v, curYIdx);
    const rNextIdx = followRightPtr(v, curYIdx);

    if (nextId === v.rightId && v.leftId !== null) {
      shortcutHops += 2;
      steps.push({
        stepNo: steps.length,
        phase: 'cascade-step',
        lcaId,
        parentNodeId: vId,
        parentYIdx: curYIdx,
        leftYIdx: lNextIdx,
        rightYIdx: rNextIdx,
        highlightDir: 'both',
        reportingNodeId: null,
        activeTreeNodeId: vId,
        leftPath: p1,
        rightPath: p2,
        canonicalIds,
        completedCanonIds: [...completedCanonIds],
        hitPoints: [...hitPoints],
        binaryComps,
        shortcutHops,
        mlstBaselineComps,
        caption: `右藤蔓下行至节点 ${v.key}（当前位置索引 ${curYIdx}）：一步 O(1) 沿左捷径指向规范左子树（索引 ${lNextIdx}），同时沿右捷径继续沿藤蔓进入右孩子（索引 ${rNextIdx}）。`,
        codeLines: [8],
      });
      reportFromCanon(vId, curYIdx, v.leftId, 'left', lNextIdx);
      curYIdx = rNextIdx;
    } else {
      shortcutHops += 1;
      steps.push({
        stepNo: steps.length,
        phase: 'cascade-step',
        lcaId,
        parentNodeId: vId,
        parentYIdx: curYIdx,
        leftYIdx: lNextIdx,
        rightYIdx: rNextIdx,
        highlightDir: 'left',
        reportingNodeId: null,
        activeTreeNodeId: vId,
        leftPath: p1,
        rightPath: p2,
        canonicalIds,
        completedCanonIds: [...completedCanonIds],
        hitPoints: [...hitPoints],
        binaryComps,
        shortcutHops,
        mlstBaselineComps,
        caption: `右藤蔓在节点 ${v.key} 向左拐：右子树已被排除，只需沿左捷径 O(1) 跳入左孩子（索引 ${lNextIdx}）。`,
        codeLines: [8],
      });
      curYIdx = lNextIdx;
    }
  }

  // Handle terminal leaf of right vine
  const leaf2Id = p2[p2.length - 1];
  const leaf2 = model.nodes[leaf2Id];
  if (!leaf2.isSentinel && leaf2.key > rect.x1 && leaf2.key <= rect.x2) {
    const parentId = leaf2.parentId ?? lcaId;
    const parentNd = model.nodes[parentId];
    const side: 'left' | 'right' = parentNd.leftId === leaf2Id ? 'left' : 'right';
    const localHits: Point2D[] = [];
    if (curYIdx >= 0 && leaf2.yVec[curYIdx].point.y > rect.y1) {
      localHits.push(leaf2.yVec[curYIdx].point);
    }
    hitPoints.push(...localHits);
    completedCanonIds.push(leaf2Id);
    steps.push({
      stepNo: steps.length,
      phase: 'report-canon',
      lcaId,
      parentNodeId: parentId,
      parentYIdx: binarySearchYVec(parentNd.yVec, rect.y2).index,
      leftYIdx: followLeftPtr(parentNd, binarySearchYVec(parentNd.yVec, rect.y2).index),
      rightYIdx: followRightPtr(parentNd, binarySearchYVec(parentNd.yVec, rect.y2).index),
      highlightDir: side,
      reportingNodeId: leaf2Id,
      activeTreeNodeId: leaf2Id,
      leftPath: p1,
      rightPath: p2,
      canonicalIds,
      completedCanonIds: [...completedCanonIds],
      hitPoints: [...hitPoints],
      binaryComps,
      shortcutHops,
      mlstBaselineComps,
      caption:
        localHits.length > 0
          ? `右藤蔓末端单点叶子 ${leaf2.point!.id}(${leaf2.point!.x},${leaf2.point!.y}) 满足 y ∈ (${rect.y1}, ${rect.y2}]，纳入最终结果。`
          : `右藤蔓末端单点叶子 ${leaf2.point!.id}(${leaf2.point!.x},${leaf2.point!.y}) 不在 y 范围内，跳过。`,
      codeLines: [10],
    });
  }

  steps.push({
    stepNo: steps.length,
    phase: 'done',
    lcaId,
    parentNodeId: lcaId,
    parentYIdx: lcaYIdx,
    leftYIdx: lcaLeftIdx,
    rightYIdx: lcaRightIdx,
    highlightDir: 'both',
    reportingNodeId: null,
    activeTreeNodeId: null,
    leftPath: p1,
    rightPath: p2,
    canonicalIds,
    completedCanonIds: [...completedCanonIds],
    hitPoints: [...hitPoints],
    binaryComps,
    shortcutHops,
    mlstBaselineComps,
    caption: `分散级联查询完成。全程仅在 LCA 执行了 1 次二分查找（${binaryComps} 次比较，对照普通 MLST 的 ${mlstBaselineComps} 次比较），其余 ${shortcutHops} 次均通过 O(1) 捷径指针完成，共报告 ${hitPoints.length} 个命中点，成功将时间降至 O(r + log n)。`,
    codeLines: [9],
  });

  return steps;
}
