export interface KdPoint {
  id: string
  x: number
  y: number
}

export interface Rect2D {
  x1: number
  x2: number
  y1: number
  y2: number
}

export interface KdPreset {
  id: string
  label: string
  description: string
  points: KdPoint[]
  defaultQuery: Rect2D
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
]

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
]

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
]

export const KD_PRESETS: KdPreset[] = [
  {
    id: 'slide-20',
    label: '20 点综合示例（A–T）',
    description: '用同一个查询框查找这 20 个点。切换到包围盒，再看哪些分支可以提前跳过。',
    points: KD_SLIDE20_POINTS,
    defaultQuery: { x1: 11, x2: 76, y1: 15, y2: 68 },
  },
  {
    id: 'slide-7',
    label: '7 点构造示例（A–G）',
    description: '先按横坐标切分，下一层改用纵坐标。把这两层合起来看，再和四叉树的一次切分比较。',
    points: KD_SLIDE7_POINTS,
    defaultQuery: { x1: 20, x2: 80, y1: 25, y2: 75 },
  },
  {
    id: 'clustered-8',
    label: '偏斜聚集示例（对比四叉树）',
    description: '多数点挤在左下角。按中位数切分能分摊点数，按区域中心切分则可能把大部分点留在同一侧。',
    points: KD_CLUSTERED_POINTS,
    defaultQuery: { x1: 15, x2: 35, y1: 15, y2: 32 },
  },
]

// ============================================================
// kd-Tree Data Model
// ============================================================

export interface KdNode {
  id: number
  depth: number
  isLeaf: boolean
  /** Split direction for internal nodes: 'vertical' cuts x, 'horizontal' cuts y */
  splitDir: 'vertical' | 'horizontal' | null
  splitCoord: number | null
  points: KdPoint[]
  /** Full spatial partition region from alternating cuts */
  region: Rect2D
  /** Tight minimum bounding box of points inside this subtree */
  bbox: Rect2D
  leftId: number | null
  rightId: number | null
  parentId: number | null
  label: string
}

export interface KdTreeModel {
  nodes: KdNode[]
  rootId: number
  maxDepth: number
  leafOrder: number[]
}

function computeBBox(pts: KdPoint[]): Rect2D {
  let x1 = Infinity
  let x2 = -Infinity
  let y1 = Infinity
  let y2 = -Infinity
  for (const p of pts) {
    if (p.x < x1) x1 = p.x
    if (p.x > x2) x2 = p.x
    if (p.y < y1) y1 = p.y
    if (p.y > y2) y2 = p.y
  }
  return { x1, x2, y1, y2 }
}

export function buildKdTree(points: KdPoint[]): KdTreeModel {
  const nodes: KdNode[] = []
  const leafOrder: number[] = []

  function build(subset: KdPoint[], depth: number, region: Rect2D, parentId: number | null): number {
    const id = nodes.length
    const bbox = computeBBox(subset)
    const label = subset.length === 1 ? subset[0].id : subset.map((p) => p.id).join('')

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
      })
      leafOrder.push(id)
      return id
    }

    const splitDir: 'vertical' | 'horizontal' = depth % 2 === 0 ? 'vertical' : 'horizontal'
    const sorted = [...subset].sort((a, b) =>
      splitDir === 'vertical' ? (a.x !== b.x ? a.x - b.x : a.y - b.y) : a.y !== b.y ? a.y - b.y : a.x - b.x,
    )

    const mid = Math.floor(sorted.length / 2)
    const leftPts = sorted.slice(0, mid)
    const rightPts = sorted.slice(mid)

    const lastLeft = leftPts[leftPts.length - 1]
    const firstRight = rightPts[0]
    const splitCoord =
      splitDir === 'vertical'
        ? Number(((lastLeft.x + firstRight.x) / 2).toFixed(1))
        : Number(((lastLeft.y + firstRight.y) / 2).toFixed(1))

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
    }
    nodes.push(node)

    const leftRegion: Rect2D =
      splitDir === 'vertical' ? { ...region, x2: splitCoord } : { ...region, y2: splitCoord }
    const rightRegion: Rect2D =
      splitDir === 'vertical' ? { ...region, x1: splitCoord } : { ...region, y1: splitCoord }

    node.leftId = build(leftPts, depth + 1, leftRegion, id)
    node.rightId = build(rightPts, depth + 1, rightRegion, id)

    return id
  }

  const rootId = build(points, 0, { x1: 0, x2: 100, y1: 0, y2: 100 }, null)
  const maxDepth = nodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0)

  return { nodes, rootId, maxDepth, leafOrder }
}

// ============================================================
// Quadtree comparison model (07-D1 Slide 48)
// ============================================================

export interface QuadLine {
  x1: number
  y1: number
  x2: number
  y2: number
  depth: number
}

export interface QuadTreeSummary {
  lines: QuadLine[]
  maxDepth: number
  totalNodes: number
  emptyLeaves: number
}

export function buildQuadtreeComparison(points: KdPoint[], maxLimit = 6): QuadTreeSummary {
  const lines: QuadLine[] = []
  let maxDepth = 0
  let totalNodes = 0
  let emptyLeaves = 0

  function split(pts: KdPoint[], rect: Rect2D, depth: number) {
    totalNodes++
    if (depth > maxDepth) maxDepth = depth
    if (pts.length === 0) {
      emptyLeaves++
      return
    }
    if (pts.length <= 1 || depth >= maxLimit) return

    const mx = (rect.x1 + rect.x2) / 2
    const my = (rect.y1 + rect.y2) / 2
    lines.push({ x1: mx, y1: rect.y1, x2: mx, y2: rect.y2, depth })
    lines.push({ x1: rect.x1, y1: my, x2: rect.x2, y2: my, depth })

    const qSW = pts.filter((p) => p.x < mx && p.y < my)
    const qSE = pts.filter((p) => p.x >= mx && p.y < my)
    const qNW = pts.filter((p) => p.x < mx && p.y >= my)
    const qNE = pts.filter((p) => p.x >= mx && p.y >= my)

    split(qSW, { x1: rect.x1, x2: mx, y1: rect.y1, y2: my }, depth + 1)
    split(qSE, { x1: mx, x2: rect.x2, y1: rect.y1, y2: my }, depth + 1)
    split(qNW, { x1: rect.x1, x2: mx, y1: my, y2: rect.y2 }, depth + 1)
    split(qNE, { x1: mx, x2: rect.x2, y1: my, y2: rect.y2 }, depth + 1)
  }

  split(points, { x1: 0, x2: 100, y1: 0, y2: 100 }, 0)
  return { lines, maxDepth, totalNodes, emptyLeaves }
}

// ============================================================
// Construction Trace (07-D1)
// ============================================================

export interface KdBuildStep {
  stepNo: number
  activeNodeId: number | null
  createdNodeIds: number[]
  splitNodeIds: number[]
  caption: string
  codeLines: number[]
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
]

export function generateKdBuildTrace(model: KdTreeModel): KdBuildStep[] {
  const steps: KdBuildStep[] = []
  const createdNodeIds: number[] = []
  const splitNodeIds: number[] = []

  steps.push({
    stepNo: 0,
    activeNodeId: model.rootId,
    createdNodeIds: [],
    splitNodeIds: [],
    caption: `先把 ${model.nodes[model.rootId].points.length} 个点放在同一区域内。接下来按层看每次切分，先沿横坐标把点分到左右两边，再按纵坐标分出上下两组，两个方向交替进行。`,
    codeLines: [1],
  })

  // Traverse in BFS level order so learners watch each level refine the whole plane smoothly
  const queue: number[] = [model.rootId]
  while (queue.length > 0) {
    const id = queue.shift()!
    const nd = model.nodes[id]
    createdNodeIds.push(id)

    if (nd.isLeaf) {
      steps.push({
        stepNo: steps.length,
        activeNodeId: id,
        createdNodeIds: [...createdNodeIds],
        splitNodeIds: [...splitNodeIds],
        caption: `在深度 ${nd.depth} 的这个区域里，只剩下点 ${nd.points[0].id}（${nd.points[0].x}，${nd.points[0].y}）。已经不用再切分，把这个点记在叶子上就可以了。`,
        codeLines: [2],
      })
    } else {
      splitNodeIds.push(id)
      const axisName = nd.splitDir === 'vertical' ? '垂直（x 轴）' : '水平（y 轴）'
      const lc = model.nodes[nd.leftId!]
      const rc = model.nodes[nd.rightId!]
      steps.push({
        stepNo: steps.length,
        activeNodeId: id,
        createdNodeIds: [...createdNodeIds],
        splitNodeIds: [...splitNodeIds],
        caption: `深度 ${nd.depth}（${nd.points.length} 点）：沿${axisName}找到中位分割线 ${nd.splitDir === 'vertical' ? 'x' : 'y'} = ${nd.splitCoord}，均衡切分为两块（含 ${lc.points.length} 点与 ${rc.points.length} 点）。`,
        codeLines: [3, 4, 5, 6],
      })
      if (nd.leftId !== null) queue.push(nd.leftId)
      if (nd.rightId !== null) queue.push(nd.rightId)
    }
  }

  steps.push({
    stepNo: steps.length,
    activeNodeId: null,
    createdNodeIds: [...createdNodeIds],
    splitNodeIds: [...splitNodeIds],
    caption: `所有点都已经分到了各自的叶子上。最深的叶子离根 ${model.maxDepth} 条边，全树共有 ${model.nodes.length} 个节点。沿任意一条路径向下看，都能在平面图中找到逐渐缩小的对应区域。`,
    codeLines: [9],
  })

  return steps
}

// ============================================================
// Query Trace: Regular Region vs Tight Bounding Box (07-D2)
// ============================================================

export type KdQueryNodeStatus = 'unvisited' | 'recurse' | 'report-subtree' | 'prune' | 'leaf-hit' | 'leaf-miss'

export interface KdQueryStep {
  stepNo: number
  useBBox: boolean
  activeNodeId: number | null
  nodeStatus: Record<number, KdQueryNodeStatus>
  hitPoints: KdPoint[]
  visitedCount: number
  recurseCount: number
  reportSubtreeCount: number
  pruneCount: number
  leafCheckCount: number
  caption: string
  codeLines: number[]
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
]

function rectContains(inner: Rect2D, outer: Rect2D): boolean {
  return inner.x1 >= outer.x1 && inner.x2 <= outer.x2 && inner.y1 >= outer.y1 && inner.y2 <= outer.y2
}

function rectIntersects(a: Rect2D, b: Rect2D): boolean {
  return a.x1 <= b.x2 && a.x2 >= b.x1 && a.y1 <= b.y2 && a.y2 >= b.y1
}

function pointInRect(p: KdPoint, r: Rect2D): boolean {
  return p.x >= r.x1 && p.x <= r.x2 && p.y >= r.y1 && p.y <= r.y2
}

export function generateKdQueryTrace(model: KdTreeModel, query: Rect2D, useBBox: boolean): KdQueryStep[] {
  const steps: KdQueryStep[] = []
  const nodeStatus: Record<number, KdQueryNodeStatus> = {}
  for (const nd of model.nodes) nodeStatus[nd.id] = 'unvisited'

  const hitPoints: KdPoint[] = []
  let visitedCount = 0
  let recurseCount = 0
  let reportSubtreeCount = 0
  let pruneCount = 0
  let leafCheckCount = 0

  const boxName = useBBox ? '紧致包围盒' : '划分区域'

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
    })
  }

  pushStep(
    model.rootId,
    `这次要找横坐标在 ${query.x1} 到 ${query.x2}、纵坐标在 ${query.y1} 到 ${query.y2} 之间的点，边界也算在内。先看每组点的${boxName}。若它整个落在框内或框外，就能一次处理这一组点。`,
    [1, 10],
  )

  const checkNode = (nodeId: number) => {
    const nd = model.nodes[nodeId]
    visitedCount++

    if (nd.isLeaf) {
      leafCheckCount++
      const pt = nd.points[0]
      const hit = pointInRect(pt, query)
      nodeStatus[nodeId] = hit ? 'leaf-hit' : 'leaf-miss'
      if (hit) hitPoints.push(pt)
      pushStep(
        nodeId,
        hit
          ? `走到叶子，只剩下点 ${pt.id}（${pt.x}，${pt.y}）。它的两个坐标都在查询范围内，把它加入结果。`
          : `走到叶子，只剩下点 ${pt.id}（${pt.x}，${pt.y}）。它的${pt.x < query.x1 || pt.x > query.x2 ? '横' : '纵'}坐标超出了查询范围，所以这次跳过这个点。`,
        [2, 3],
      )
      return
    }

    const box = useBBox ? nd.bbox : nd.region
    if (rectContains(box, query)) {
      reportSubtreeCount++
      nodeStatus[nodeId] = 'report-subtree'
      for (const p of nd.points) hitPoints.push(p)
      pushStep(
        nodeId,
        `节点 ${nd.label} 的${boxName}整个落在查询框里。它下面的 ${nd.points.length} 个点都在这个范围内，可以一起加入结果，省去逐点判断。`,
        [11, 12],
      )
      return
    }

    if (!rectIntersects(box, query)) {
      pruneCount++
      nodeStatus[nodeId] = 'prune'
      pushStep(
        nodeId,
        `节点 ${nd.label} 的${boxName}和查询框完全错开。既然这组点都在这个范围里，下面的 ${nd.points.length} 个点就都不可能命中，整条分支可以到此为止。`,
        [15],
      )
      return
    }

    recurseCount++
    nodeStatus[nodeId] = 'recurse'
    pushStep(
      nodeId,
      `这是访问的第 ${visitedCount} 个节点。它的${boxName}与查询框有重叠，还有一部分在框外。只看这个范围无法确定哪些点命中，接下来分开检查两个孩子。`,
      [6, 7, 13, 14],
    )

    if (nd.leftId !== null) checkNode(nd.leftId)
    if (nd.rightId !== null) checkNode(nd.rightId)
  }

  checkNode(model.rootId)

  pushStep(
    null,
    `查询结束，共报告 ${hitPoints.length} 个点。实际访问了 ${visitedCount} 个节点，其中有 ${reportSubtreeCount} 处可以整批报告，${pruneCount} 处可以整棵跳过。把访问次数和结果数量放在一起，就能看出${boxName}省去了哪些逐点检查。`,
    [8],
  )

  return steps
}
