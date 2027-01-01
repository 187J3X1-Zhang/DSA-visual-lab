export interface KdPoint {
  id: string;
  x: number;
  y: number;
}

export interface Rect2D {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

export interface KdPreset {
  id: string;
  label: string;
  description: string;
  points: KdPoint[];
  defaultQuery: Rect2D;
}

/**
 * Exact 20-point dataset reproducing the 07-D2 slides (Slides 52 & 54):
 * Root splits into {H,B,A,F,G,D,C,J,E,I} and {Q,P,K,L,S,M,R,N,T,O},
 * matching every single subtree and Bounding Box pruning upgrade.
 */
export const KD_SLIDE20_POINTS: KdPoint[] = [
  { id: 'B', x: 4, y: 11 },
  { id: 'H', x: 8, y: 82 },
  { id: 'F', x: 16, y: 37 },
  { id: 'A', x: 17, y: 5 },
  { id: 'G', x: 23, y: 60 },
  { id: 'D', x: 30, y: 28 },
  { id: 'C', x: 35, y: 8 },
  { id: 'J', x: 39, y: 95 },
  { id: 'E', x: 43, y: 21 },
  { id: 'I', x: 44, y: 52 },
  { id: 'Q', x: 52, y: 86 },
  { id: 'P', x: 56, y: 74 },
  { id: 'K', x: 61, y: 24 },
  { id: 'L', x: 65, y: 45 },
  { id: 'S', x: 69, y: 95 },
  { id: 'M', x: 78, y: 8 },
  { id: 'R', x: 82, y: 80 },
  { id: 'N', x: 85, y: 16 },
  { id: 'T', x: 91, y: 90 },
  { id: 'O', x: 92, y: 56 },
];

/**
 * 7-point construction dataset matching 07-D1 Slide 47 & Quadtree Slide 48.
 */
export const KD_SLIDE7_POINTS: KdPoint[] = [
  { id: 'A', x: 16, y: 22 },
  { id: 'B', x: 24, y: 72 },
  { id: 'C', x: 38, y: 58 },
  { id: 'D', x: 58, y: 32 },
  { id: 'E', x: 70, y: 18 },
  { id: 'F', x: 78, y: 84 },
  { id: 'G', x: 88, y: 64 },
];

/**
 * Skewed clustered dataset to demonstrate why kd-Tree stays O(log n)
 * while Quadtree geometric mid-subdivision gets deep.
 */
export const KD_CLUSTERED_POINTS: KdPoint[] = [
  { id: 'A', x: 12, y: 14 },
  { id: 'B', x: 18, y: 20 },
  { id: 'C', x: 22, y: 16 },
  { id: 'D', x: 26, y: 24 },
  { id: 'E', x: 29, y: 19 },
  { id: 'F', x: 33, y: 28 },
  { id: 'G', x: 82, y: 78 },
  { id: 'H', x: 88, y: 84 },
];

export const KD_PRESETS: KdPreset[] = [
  {
    id: 'slide-20',
    label: '20 点综合示例（A–T）',
    description: '展示 20 点交替剖分与包围盒优化效果，可清晰对比 AB、DE、KL、MNO 等节点的剪枝变化。',
    points: KD_SLIDE20_POINTS,
    defaultQuery: { x1: 11, x2: 76, y1: 15, y2: 68 },
  },
  {
    id: 'slide-7',
    label: '7 点构造示例（A–G）',
    description: '节点简洁清晰，适合观察交替中位数剖分以及与四叉树的对比。',
    points: KD_SLIDE7_POINTS,
    defaultQuery: { x1: 20, x2: 80, y1: 25, y2: 75 },
  },
  {
    id: 'clustered-8',
    label: '偏斜聚集示例（对比四叉树）',
    description: '多数点聚集在左下角，展示 kd-树如何凭借中位数划分保持浅层平衡，而四叉树被迫连续细分。',
    points: KD_CLUSTERED_POINTS,
    defaultQuery: { x1: 15, x2: 35, y1: 15, y2: 32 },
  },
];

// ============================================================
// kd-Tree Data Model
// ============================================================

export interface KdNode {
  id: number;
  depth: number;
  isLeaf: boolean;
  /** Split direction for internal nodes: 'vertical' cuts x, 'horizontal' cuts y */
  splitDir: 'vertical' | 'horizontal' | null;
  splitCoord: number | null;
  points: KdPoint[];
  /** Full spatial partition region from alternating cuts */
  region: Rect2D;
  /** Tight minimum bounding box of points inside this subtree */
  bbox: Rect2D;
  leftId: number | null;
  rightId: number | null;
  parentId: number | null;
  label: string;
}

export interface KdTreeModel {
  nodes: KdNode[];
  rootId: number;
  maxDepth: number;
  leafOrder: number[];
}

function computeBBox(pts: KdPoint[]): Rect2D {
  let x1 = Infinity;
  let x2 = -Infinity;
  let y1 = Infinity;
  let y2 = -Infinity;
  for (const p of pts) {
    if (p.x < x1) x1 = p.x;
    if (p.x > x2) x2 = p.x;
    if (p.y < y1) y1 = p.y;
    if (p.y > y2) y2 = p.y;
  }
  return { x1, x2, y1, y2 };
}

export function buildKdTree(points: KdPoint[]): KdTreeModel {
  const nodes: KdNode[] = [];
  const leafOrder: number[] = [];

  function build(
    subset: KdPoint[],
    depth: number,
    region: Rect2D,
    parentId: number | null,
  ): number {
    const id = nodes.length;
    const bbox = computeBBox(subset);
    const label = subset.length === 1 ? subset[0].id : subset.map((p) => p.id).join('');

    if (subset.length <= 1) {
      nodes.push({
        id,
        depth,
        isLeaf: true,
        splitDir: null,
        splitCoord: null,
        points: [...subset],
        region,
        bbox,
        leftId: null,
        rightId: null,
        parentId,
        label,
      });
      leafOrder.push(id);
      return id;
    }

    const splitDir: 'vertical' | 'horizontal' = depth % 2 === 0 ? 'vertical' : 'horizontal';
    const sorted = [...subset].sort((a, b) =>
      splitDir === 'vertical'
        ? a.x !== b.x
          ? a.x - b.x
          : a.y - b.y
        : a.y !== b.y
          ? a.y - b.y
          : a.x - b.x,
    );

    const mid = Math.floor(sorted.length / 2);
    const leftPts = sorted.slice(0, mid);
    const rightPts = sorted.slice(mid);

    const lastLeft = leftPts[leftPts.length - 1];
    const firstRight = rightPts[0];
    const splitCoord =
      splitDir === 'vertical'
        ? Number(((lastLeft.x + firstRight.x) / 2).toFixed(1))
        : Number(((lastLeft.y + firstRight.y) / 2).toFixed(1));

    const node: KdNode = {
      id,
      depth,
      isLeaf: false,
      splitDir,
      splitCoord,
      points: sorted,
      region,
      bbox,
      leftId: null,
      rightId: null,
      parentId,
      label,
    };
    nodes.push(node);

    const leftRegion: Rect2D =
      splitDir === 'vertical'
        ? { ...region, x2: splitCoord }
        : { ...region, y2: splitCoord };
    const rightRegion: Rect2D =
      splitDir === 'vertical'
        ? { ...region, x1: splitCoord }
        : { ...region, y1: splitCoord };

    node.leftId = build(leftPts, depth + 1, leftRegion, id);
    node.rightId = build(rightPts, depth + 1, rightRegion, id);

    return id;
  }

  const rootId = build(points, 0, { x1: 0, x2: 100, y1: 0, y2: 100 }, null);
  const maxDepth = nodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0);

  return { nodes, rootId, maxDepth, leafOrder };
}

// ============================================================
// Quadtree comparison model (07-D1 Slide 48)
// ============================================================

export interface QuadLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
}

export interface QuadTreeSummary {
  lines: QuadLine[];
  maxDepth: number;
  totalNodes: number;
  emptyLeaves: number;
}

export function buildQuadtreeComparison(points: KdPoint[], maxLimit = 6): QuadTreeSummary {
  const lines: QuadLine[] = [];
  let maxDepth = 0;
  let totalNodes = 0;
  let emptyLeaves = 0;

  function split(pts: KdPoint[], rect: Rect2D, depth: number) {
    totalNodes++;
    if (depth > maxDepth) maxDepth = depth;
    if (pts.length === 0) {
      emptyLeaves++;
      return;
    }
    if (pts.length <= 1 || depth >= maxLimit) return;

    const mx = (rect.x1 + rect.x2) / 2;
    const my = (rect.y1 + rect.y2) / 2;
    lines.push({ x1: mx, y1: rect.y1, x2: mx, y2: rect.y2, depth });
    lines.push({ x1: rect.x1, y1: my, x2: rect.x2, y2: my, depth });

    const qSW = pts.filter((p) => p.x < mx && p.y < my);
    const qSE = pts.filter((p) => p.x >= mx && p.y < my);
    const qNW = pts.filter((p) => p.x < mx && p.y >= my);
    const qNE = pts.filter((p) => p.x >= mx && p.y >= my);

    split(qSW, { x1: rect.x1, x2: mx, y1: rect.y1, y2: my }, depth + 1);
    split(qSE, { x1: mx, x2: rect.x2, y1: rect.y1, y2: my }, depth + 1);
    split(qNW, { x1: rect.x1, x2: mx, y1: my, y2: rect.y2 }, depth + 1);
    split(qNE, { x1: mx, x2: rect.x2, y1: my, y2: rect.y2 }, depth + 1);
  }

  split(points, { x1: 0, x2: 100, y1: 0, y2: 100 }, 0);
  return { lines, maxDepth, totalNodes, emptyLeaves };
}

// ============================================================
// Construction Trace (07-D1)
// ============================================================

export interface KdBuildStep {
  stepNo: number;
  activeNodeId: number | null;
  createdNodeIds: number[];
  splitNodeIds: number[];
  caption: string;
  codeLines: number[];
}

export const KD_BUILD_CODE: string[] = [
  'KdNode* buildKdTree(PointSet P, int d) {',
  '  if (P.size() < 2) return createLeaf(P);   // 递归基：单点成叶',
  '  Dir dir = (d % 2 == 0) ? VERTICAL : HORIZONTAL;',
  '  double line = findMedian(P, dir);         // O(n) 寻找中位分割线',
  '  auto [L, R] = divide(P, dir, line);       // 左右 / 上下均衡对分',
  '  KdNode* v = createKdNode(dir, line);',
  '  v->lc = buildKdTree(L, d + 1);',
  '  v->rc = buildKdTree(R, d + 1);',
  '  return v;',
  '}',
];

export function generateKdBuildTrace(model: KdTreeModel): KdBuildStep[] {
  const steps: KdBuildStep[] = [];
  const createdNodeIds: number[] = [];
  const splitNodeIds: number[] = [];

  steps.push({
    stepNo: 0,
    activeNodeId: model.rootId,
    createdNodeIds: [],
    splitNodeIds: [],
    caption: `准备对 ${model.nodes[model.rootId].points.length} 个平面点构造 kd-树。根节点对应整个二维平面，随后按深度奇偶交替沿垂直（x）与水平（y）中位线递归剖分。`,
    codeLines: [1],
  });

  // Traverse in BFS level order so learners watch each level refine the whole plane smoothly
  const queue: number[] = [model.rootId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    const nd = model.nodes[id];
    createdNodeIds.push(id);

    if (nd.isLeaf) {
      steps.push({
        stepNo: steps.length,
        activeNodeId: id,
        createdNodeIds: [...createdNodeIds],
        splitNodeIds: [...splitNodeIds],
        caption: `深度 ${nd.depth} 的区域内仅剩单个点 ${nd.points[0].id}(${nd.points[0].x}, ${nd.points[0].y})，触发递归基直接生成叶节点。`,
        codeLines: [2],
      });
    } else {
      splitNodeIds.push(id);
      const axisName = nd.splitDir === 'vertical' ? '垂直（x 轴）' : '水平（y 轴）';
      const lc = model.nodes[nd.leftId!];
      const rc = model.nodes[nd.rightId!];
      steps.push({
        stepNo: steps.length,
        activeNodeId: id,
        createdNodeIds: [...createdNodeIds],
        splitNodeIds: [...splitNodeIds],
        caption: `深度 ${nd.depth}（${nd.points.length} 点）：沿${axisName}找到中位分割线 ${nd.splitDir === 'vertical' ? 'x' : 'y'} = ${nd.splitCoord}，均衡切分为两块（含 ${lc.points.length} 点与 ${rc.points.length} 点）。`,
        codeLines: [3, 4, 5, 6],
      });
      if (nd.leftId !== null) queue.push(nd.leftId);
      if (nd.rightId !== null) queue.push(nd.rightId);
    }
  }

  steps.push({
    stepNo: steps.length,
    activeNodeId: null,
    createdNodeIds: [...createdNodeIds],
    splitNodeIds: [...splitNodeIds],
    caption: `kd-树构造完毕。整棵树高度为 ${model.maxDepth}（严格 O(log n)），共 ${model.nodes.length} 个节点（空间 O(n)），同层各矩形区域无缝铺满整个平面。`,
    codeLines: [9],
  });

  return steps;
}

// ============================================================
// Query Trace: Regular Region vs Tight Bounding Box (07-D2)
// ============================================================

export type KdQueryNodeStatus =
  | 'unvisited'
  | 'recurse'
  | 'report-subtree'
  | 'prune'
  | 'leaf-hit'
  | 'leaf-miss';

export interface KdQueryStep {
  stepNo: number;
  useBBox: boolean;
  activeNodeId: number | null;
  nodeStatus: Record<number, KdQueryNodeStatus>;
  hitPoints: KdPoint[];
  visitedCount: number;
  recurseCount: number;
  reportSubtreeCount: number;
  pruneCount: number;
  leafCheckCount: number;
  caption: string;
  codeLines: number[];
}

export const KD_QUERY_CODE: string[] = [
  'void kdSearch(KdNode* v, Rect R, Vector<Point>& out) {',
  '  if (v->isLeaf) {',
  '    if (inRect(v->point, R)) out.push_back(v->point); // 递归基 #0：叶子单判',
  '    return;',
  '  }',
  '  kdCheck(v->lc, R, out);                 // 向左孩子试探',
  '  kdCheck(v->rc, R, out);                 // 向右孩子试探',
  '}',
  'void kdCheck(KdNode* v, Rect R, Vector<Point>& out) {',
  '  Rect box = USE_BBOX ? v->bbox : v->region;',
  '  if (containedIn(box, R))                // 递归基 #1：完全落入 R',
  '    kdOutputSubtree(v, out);              // 整棵子树打包报告',
  '  else if (intersects(box, R))            // 与 R 边界相交',
  '    kdSearch(v, R, out);                  // 向下深入递归',
  '  // else：递归基 #2（与 R 无交），整体排除剪枝',
  '}',
];

function rectContains(inner: Rect2D, outer: Rect2D): boolean {
  return (
    inner.x1 >= outer.x1 &&
    inner.x2 <= outer.x2 &&
    inner.y1 >= outer.y1 &&
    inner.y2 <= outer.y2
  );
}

function rectIntersects(a: Rect2D, b: Rect2D): boolean {
  return a.x1 <= b.x2 && a.x2 >= b.x1 && a.y1 <= b.y2 && a.y2 >= b.y1;
}

function pointInRect(p: KdPoint, r: Rect2D): boolean {
  return p.x >= r.x1 && p.x <= r.x2 && p.y >= r.y1 && p.y <= r.y2;
}

export function generateKdQueryTrace(
  model: KdTreeModel,
  query: Rect2D,
  useBBox: boolean,
): KdQueryStep[] {
  const steps: KdQueryStep[] = [];
  const nodeStatus: Record<number, KdQueryNodeStatus> = {};
  for (const nd of model.nodes) nodeStatus[nd.id] = 'unvisited';

  const hitPoints: KdPoint[] = [];
  let visitedCount = 0;
  let recurseCount = 0;
  let reportSubtreeCount = 0;
  let pruneCount = 0;
  let leafCheckCount = 0;

  const boxName = useBBox ? '紧致包围盒 BBox' : '剖分区域 Region';

  const pushStep = (activeNodeId: number | null, caption: string, codeLines: number[]) => {
    steps.push({
      stepNo: steps.length,
      useBBox,
      activeNodeId,
      nodeStatus: { ...nodeStatus },
      hitPoints: [...hitPoints],
      visitedCount,
      recurseCount,
      reportSubtreeCount,
      pruneCount,
      leafCheckCount,
      caption,
      codeLines,
    });
  };

  pushStep(
    model.rootId,
    `准备以【${boxName}】模式在 kd-树中查询矩形 [${query.x1}, ${query.x2}] × [${query.y1}, ${query.y2}]。遇到完全包含的子树将整批报告（递归基 #1），遇到无交子树直接剪枝（递归基 #2）。`,
    [1, 10],
  );

  const checkNode = (nodeId: number) => {
    const nd = model.nodes[nodeId];
    visitedCount++;

    if (nd.isLeaf) {
      leafCheckCount++;
      const pt = nd.points[0];
      const hit = pointInRect(pt, query);
      nodeStatus[nodeId] = hit ? 'leaf-hit' : 'leaf-miss';
      if (hit) hitPoints.push(pt);
      pushStep(
        nodeId,
        hit
          ? `递归基 #0（叶子单判）：叶节点 ${pt.id}(${pt.x}, ${pt.y}) 落在查询矩形内，加入输出结果。`
          : `递归基 #0（叶子单判）：叶节点 ${pt.id}(${pt.x}, ${pt.y}) 不在查询矩形内，舍弃。`,
        [2, 3],
      );
      return;
    }

    const box = useBBox ? nd.bbox : nd.region;
    if (rectContains(box, query)) {
      reportSubtreeCount++;
      nodeStatus[nodeId] = 'report-subtree';
      for (const p of nd.points) hitPoints.push(p);
      pushStep(
        nodeId,
        `递归基 #1（整体输出）：节点 ${nd.label} 的${boxName}完全落在查询矩形内，直接打包报告其下全部 ${nd.points.length} 个点（${nd.points.map((p) => p.id).join('、')}），无需再逐个判别。`,
        [11, 12],
      );
      return;
    }

    if (!rectIntersects(box, query)) {
      pruneCount++;
      nodeStatus[nodeId] = 'prune';
      pushStep(
        nodeId,
        `递归基 #2（整体排除）：节点 ${nd.label} 的${boxName}与查询矩形毫无交集，剪除整棵子树（共跳过 ${nd.points.length} 个点）。`,
        [15],
      );
      return;
    }

    recurseCount++;
    nodeStatus[nodeId] = 'recurse';
    pushStep(
      nodeId,
      `节点 ${nd.label} 的${boxName}与查询矩形边界相交（既未完全包含也未分离），继续向其左、右孩子深入试探。`,
      [6, 7, 13, 14],
    );

    if (nd.leftId !== null) checkNode(nd.leftId);
    if (nd.rightId !== null) checkNode(nd.rightId);
  };

  checkNode(model.rootId);

  pushStep(
    null,
    `查询完成（${boxName}模式）。共访问 ${visitedCount} 个树节点（向下递归 ${recurseCount}、整体输出 ${reportSubtreeCount}、整体剪枝 ${pruneCount}、叶子单判 ${leafCheckCount}），准确报告全部 ${hitPoints.length} 个命中点：${hitPoints.map((p) => p.id).join('、') || '无'}。`,
    [8],
  );

  return steps;
}
