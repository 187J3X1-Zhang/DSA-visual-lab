export interface IntervalItem {
  id: string
  l: number
  r: number
  color: string
}

export interface IntervalPreset {
  id: string
  label: string
  description: string
  intervals: IntervalItem[]
  defaultQx: number
  defaultSegId: string
}

export const INTERVAL_PRESETS: IntervalPreset[] = [
  {
    id: 'slide-9',
    label: '经典 9 区间示例（A–X）',
    description: '先看 9 个区间中有哪些穿过中位线。它们留在当前节点，其余区间再交给左右两侧。',
    intervals: [
      { id: 'A', l: 12, r: 42, color: 'var(--viz-a-solid)' },
      { id: 'B', l: 51, r: 88, color: 'var(--viz-a-solid)' },
      { id: 'C', l: 4, r: 18, color: 'var(--viz-a-solid)' },
      { id: 'D', l: 24, r: 72, color: 'var(--viz-a-solid)' },
      { id: 'E', l: 76, r: 81, color: 'var(--viz-a-solid)' },
      { id: 'F', l: 30, r: 38, color: 'var(--viz-a-solid)' },
      { id: 'G', l: 45, r: 57, color: 'var(--viz-a-solid)' },
      { id: 'H', l: 62, r: 84, color: 'var(--viz-a-solid)' },
      { id: 'X', l: 68, r: 94, color: 'var(--viz-a-solid)' },
    ],
    defaultQx: 65.5,
    defaultSegId: 'D',
  },
  {
    id: 'nested-7',
    label: '嵌套阶梯示例（7 区间）',
    description: '短区间一层层套在长区间里。对照两种存法，数一数同一个长区间会被记下多少次。',
    intervals: [
      { id: 'S1', l: 6, r: 94, color: 'var(--viz-a-solid)' },
      { id: 'S2', l: 14, r: 86, color: 'var(--viz-a-solid)' },
      { id: 'S3', l: 22, r: 78, color: 'var(--viz-a-solid)' },
      { id: 'S4', l: 30, r: 70, color: 'var(--viz-a-solid)' },
      { id: 'S5', l: 38, r: 62, color: 'var(--viz-a-solid)' },
      { id: 'S6', l: 44, r: 56, color: 'var(--viz-a-solid)' },
      { id: 'S7', l: 48, r: 52, color: 'var(--viz-a-solid)' },
    ],
    defaultQx: 34.5,
    defaultSegId: 'S1',
  },
  {
    id: 'clustered-8',
    label: '多簇分布示例（8 区间）',
    description: '区间分成左、中、右三组。移动查询点，看看哪几组区间可以直接排除。',
    intervals: [
      { id: 'A', l: 4, r: 24, color: 'var(--viz-a-solid)' },
      { id: 'B', l: 10, r: 30, color: 'var(--viz-a-solid)' },
      { id: 'C', l: 16, r: 22, color: 'var(--viz-a-solid)' },
      { id: 'D', l: 36, r: 66, color: 'var(--viz-a-solid)' },
      { id: 'E', l: 44, r: 58, color: 'var(--viz-a-solid)' },
      { id: 'F', l: 52, r: 76, color: 'var(--viz-a-solid)' },
      { id: 'G', l: 72, r: 92, color: 'var(--viz-a-solid)' },
      { id: 'H', l: 80, r: 96, color: 'var(--viz-a-solid)' },
    ],
    defaultQx: 55.5,
    defaultSegId: 'D',
  },
]

// ============================================================
// Part 1: Interval Tree (07-A)
// ============================================================

export interface IntervalTreeNode {
  id: string
  label: string
  xMid: number
  depth: number
  leftId: string | null
  rightId: string | null
  parentId: string | null
  side: 'root' | 'left' | 'right'
  /** Sorted by ascending left endpoint (outer-to-inner when scanning from left) */
  leftList: IntervalItem[]
  /** Sorted by descending right endpoint (outer-to-inner when scanning from right) */
  rightList: IntervalItem[]
}

export interface IntervalTreeModel {
  nodes: IntervalTreeNode[]
  rootId: string | null
  nodeMap: Record<string, IntervalTreeNode>
  maxDepth: number
  totalListEntries: number
}

export function buildIntervalTree(intervals: IntervalItem[]): IntervalTreeModel {
  const nodes: IntervalTreeNode[] = []
  const nodeMap: Record<string, IntervalTreeNode> = {}
  let counter = 0

  function build(
    subset: IntervalItem[],
    depth: number,
    parentId: string | null,
    side: 'root' | 'left' | 'right',
  ): string | null {
    if (subset.length === 0) return null

    // Collect all endpoints of subset and pick upper-median (index floor(m/2))
    const endpoints: number[] = []
    for (const s of subset) {
      endpoints.push(s.l, s.r)
    }
    endpoints.sort((a, b) => a - b)
    const xMid = endpoints[Math.floor(endpoints.length / 2)]

    const sLeft: IntervalItem[] = []
    const sMid: IntervalItem[] = []
    const sRight: IntervalItem[] = []

    for (const s of subset) {
      if (s.r < xMid) {
        sLeft.push(s)
      } else if (s.l > xMid) {
        sRight.push(s)
      } else {
        sMid.push(s)
      }
    }

    // Choose a friendly node label matching the interval that owns xMid if available
    const anchor = sMid.find((s) => s.r === xMid) ?? sMid.find((s) => s.l === xMid) ?? sMid[0]
    const id = `it-${counter++}`
    const leftList = [...sMid].sort((a, b) => (a.l !== b.l ? a.l - b.l : a.id.localeCompare(b.id)))
    const rightList = [...sMid].sort((a, b) => (a.r !== b.r ? b.r - a.r : a.id.localeCompare(b.id)))

    const node: IntervalTreeNode = {
      id,
      label: anchor ? anchor.id : `N${counter}`,
      xMid,
      depth,
      leftId: null,
      rightId: null,
      parentId,
      side,
      leftList,
      rightList,
    }
    nodes.push(node)
    nodeMap[id] = node

    node.leftId = build(sLeft, depth + 1, id, 'left')
    node.rightId = build(sRight, depth + 1, id, 'right')

    return id
  }

  const rootId = build(intervals, 0, null, 'root')
  const maxDepth = nodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0)
  const totalListEntries = nodes.reduce((acc, nd) => acc + nd.leftList.length + nd.rightList.length, 0)

  return { nodes, rootId, nodeMap, maxDepth, totalListEntries }
}

export type IntervalTreeNodeState = 'unvisited' | 'active' | 'visited' | 'pruned'

export interface IntervalQueryStep {
  stepNo: number
  phase: 'start' | 'compare' | 'scan-hit' | 'scan-miss' | 'exact-mid' | 'descend' | 'done'
  currentNodeId: string | null
  activeList: 'L' | 'R' | 'BOTH' | null
  activeEntryIndex: number | null
  activeIntervalId: string | null
  nodeStates: Record<string, IntervalTreeNodeState>
  hitIds: string[]
  /** Node IDs along the active search path from root */
  pathNodeIds: string[]
  scannedHits: number
  scannedMisses: number
  visitedNodes: number
  caption: string
  codeLines: number[]
}

export const INTERVAL_QUERY_CODE: string[] = [
  'void queryIntTree(Node* v, double qx, Vector<Interval>& out) {',
  '  if (!v) return;                        // 递归基：空子树',
  '  if (qx < v->xMid) {',
  '    for (auto& s : v->L) {               // L 按左端点升序排列',
  '      if (s.l <= qx) out.push_back(s);   // 命中并继续检查下一个',
  '      else break;                        // 首次失配，后续必然无交',
  '    }',
  '    queryIntTree(v->lc, qx, out);        // 右子树 rc 整体剪枝',
  '  } else if (v->xMid < qx) {',
  '    for (auto& s : v->R) {               // R 按右端点降序排列',
  '      if (qx <= s.r) out.push_back(s);   // 命中并继续检查下一个',
  '      else break;                        // 首次失配，立即停止',
  '    }',
  '    queryIntTree(v->rc, qx, out);        // 左子树 lc 整体剪枝',
  '  } else {',
  '    for (auto& s : v->L) out.push_back(s); // 恰好落在中位线上，全部命中',
  '  }',
  '}',
]

function markSubtreePruned(
  nodeMap: Record<string, IntervalTreeNode>,
  startId: string | null,
  states: Record<string, IntervalTreeNodeState>,
) {
  if (!startId) return
  states[startId] = 'pruned'
  const nd = nodeMap[startId]
  if (!nd) return
  markSubtreePruned(nodeMap, nd.leftId, states)
  markSubtreePruned(nodeMap, nd.rightId, states)
}

export function generateIntervalQueryTrace(model: IntervalTreeModel, qx: number): IntervalQueryStep[] {
  const steps: IntervalQueryStep[] = []
  const nodeStates: Record<string, IntervalTreeNodeState> = {}
  for (const nd of model.nodes) nodeStates[nd.id] = 'unvisited'

  const hitIds: string[] = []
  const pathNodeIds: string[] = []
  let scannedHits = 0
  let scannedMisses = 0
  let visitedNodes = 0

  const pushStep = (
    partial: Omit<
      IntervalQueryStep,
      'stepNo' | 'nodeStates' | 'hitIds' | 'pathNodeIds' | 'scannedHits' | 'scannedMisses' | 'visitedNodes'
    >,
  ) => {
    steps.push({
      ...partial,
      stepNo: steps.length,
      nodeStates: { ...nodeStates },
      hitIds: [...hitIds],
      pathNodeIds: [...pathNodeIds],
      scannedHits,
      scannedMisses,
      visitedNodes,
    })
  }

  pushStep({
    phase: 'start',
    currentNodeId: model.rootId,
    activeList: null,
    activeEntryIndex: null,
    activeIntervalId: null,
    caption: `把 ${qx} 看作数轴上的一个点，我们要列出所有覆盖它的区间。从根开始，每到一个节点，先检查横跨中位线的区间，再沿着查询点所在的那一侧继续找。`,
    codeLines: [1],
  })

  let curId = model.rootId
  while (curId) {
    const nd = model.nodeMap[curId]
    visitedNodes++
    pathNodeIds.push(curId)
    nodeStates[curId] = 'active'

    if (qx < nd.xMid) {
      pushStep({
        phase: 'compare',
        currentNodeId: curId,
        activeList: 'L',
        activeEntryIndex: null,
        activeIntervalId: null,
        caption: `${qx} 位于中位线 ${nd.xMid} 的左边。跨线区间的右端点都已越过查询点，只要从小到大检查左端点就够了。右子树里的区间全部在中位线右侧，可以跳过。`,
        codeLines: [3, 4],
      })

      for (let i = 0; i < nd.leftList.length; i++) {
        const s = nd.leftList[i]
        if (s.l <= qx) {
          hitIds.push(s.id)
          scannedHits++
          pushStep({
            phase: 'scan-hit',
            currentNodeId: curId,
            activeList: 'L',
            activeEntryIndex: i,
            activeIntervalId: s.id,
            caption: `左端点是 ${s.l}，不超过查询点 ${qx}。这个区间又一直延伸到中位线 ${nd.xMid}，所以 ${qx} 一定落在 ${s.id} 的范围 [${s.l}, ${s.r}] 内。`,
            codeLines: [4, 5],
          })
        } else {
          scannedMisses++
          pushStep({
            phase: 'scan-miss',
            currentNodeId: curId,
            activeList: 'L',
            activeEntryIndex: i,
            activeIntervalId: s.id,
            caption: `区间 ${s.id} 从 ${s.l} 开始，已经越过了 ${qx}。列表按左端点从小到大排列，后面的区间只会开始得一样晚或更晚，可以在这里停下。`,
            codeLines: [6],
          })
          break
        }
      }

      markSubtreePruned(model.nodeMap, nd.rightId, nodeStates)
      nodeStates[curId] = 'visited'
      const nextId = nd.leftId
      pushStep({
        phase: 'descend',
        currentNodeId: nextId,
        activeList: null,
        activeEntryIndex: null,
        activeIntervalId: null,
        caption: nextId
          ? `节点 ${nd.label} 里的区间已经检查完了。查询点 ${qx} 在中位线左侧，剩下的候选区间都在左子树里，接着看左孩子 ${model.nodeMap[nextId].label}。`
          : `查询点 ${qx} 在中位线左侧，而节点 ${nd.label} 没有左孩子。能覆盖这个点的区间都已经检查过了，可以结束查找。`,
        codeLines: nextId ? [8] : [2, 8],
      })
      curId = nextId
    } else if (qx > nd.xMid) {
      pushStep({
        phase: 'compare',
        currentNodeId: curId,
        activeList: 'R',
        activeEntryIndex: null,
        activeIntervalId: null,
        caption: `${qx} 位于中位线 ${nd.xMid} 的右边。这里的跨线区间都从查询点左边开始，只要从大到小检查右端点。左子树里的区间够不到查询点，可以整棵跳过。`,
        codeLines: [9, 10],
      })

      for (let i = 0; i < nd.rightList.length; i++) {
        const s = nd.rightList[i]
        if (qx <= s.r) {
          hitIds.push(s.id)
          scannedHits++
          pushStep({
            phase: 'scan-hit',
            currentNodeId: curId,
            activeList: 'R',
            activeEntryIndex: i,
            activeIntervalId: s.id,
            caption: `右端点 ${s.r} 仍在查询点 ${qx} 处或更靠右。区间 ${s.id} 又经过左边的中位线 ${nd.xMid}，所以它的范围 [${s.l}, ${s.r}] 一定覆盖 ${qx}。`,
            codeLines: [10, 11],
          })
        } else {
          scannedMisses++
          pushStep({
            phase: 'scan-miss',
            currentNodeId: curId,
            activeList: 'R',
            activeEntryIndex: i,
            activeIntervalId: s.id,
            caption: `区间 ${s.id} 到 ${s.r} 就结束了，够不到 ${qx}。列表按右端点从大到小排列，后面的右端点也都小于 ${qx}，这一列就检查完了。`,
            codeLines: [12],
          })
          break
        }
      }

      markSubtreePruned(model.nodeMap, nd.leftId, nodeStates)
      nodeStates[curId] = 'visited'
      const nextId = nd.rightId
      pushStep({
        phase: 'descend',
        currentNodeId: nextId,
        activeList: null,
        activeEntryIndex: null,
        activeIntervalId: null,
        caption: nextId
          ? `节点 ${nd.label} 里的区间已经检查完了。查询点 ${qx} 在中位线右侧，剩下的候选区间都在右子树里，接着看右孩子 ${model.nodeMap[nextId].label}。`
          : `查询点 ${qx} 在中位线右侧，而节点 ${nd.label} 没有右孩子。能覆盖这个点的区间都已经检查过了，可以结束查找。`,
        codeLines: nextId ? [14] : [2, 14],
      })
      curId = nextId
    } else {
      // Exact match qx === xMid
      for (const s of nd.leftList) {
        hitIds.push(s.id)
        scannedHits++
      }
      markSubtreePruned(model.nodeMap, nd.leftId, nodeStates)
      markSubtreePruned(model.nodeMap, nd.rightId, nodeStates)
      nodeStates[curId] = 'visited'
      pushStep({
        phase: 'exact-mid',
        currentNodeId: curId,
        activeList: 'BOTH',
        activeEntryIndex: null,
        activeIntervalId: null,
        caption: `查询点恰好落在节点 ${nd.label} 的中位线 ${nd.xMid} 上。跨越中位线的区间（${nd.leftList.map((x) => x.id).join('、')}）全部命中，且左、右子树中的区间严格位于两侧，无需继续递归。`,
        codeLines: [15, 16],
      })
      curId = null
    }
  }

  pushStep({
    phase: 'done',
    currentNodeId: null,
    activeList: null,
    activeEntryIndex: null,
    activeIntervalId: null,
    caption:
      hitIds.length > 0
        ? `查询结束。共访问 ${visitedNodes} 个树节点，扫描命中 ${scannedHits} 次、遇首个失配终止 ${scannedMisses} 次，最终报告 ${hitIds.length} 段命中区间：${hitIds.join('、')}。`
        : `查询结束。共访问 ${visitedNodes} 个树节点，没有任何区间包含查询点 ${qx}。`,
    codeLines: [18],
  })

  return steps
}

// ============================================================
// Part 2: Segment Tree (07-B)
// ============================================================

export interface ElementaryInterval {
  index: number
  l: number
  r: number
}

export interface SegTreeNode {
  id: number
  depth: number
  /** Inclusive-exclusive index range of elementary intervals [eiLo, eiHi) */
  eiLo: number
  eiHi: number
  /** Coordinate scope [l, r] = R(v) */
  l: number
  r: number
  leftId: number | null
  rightId: number | null
  parentId: number | null
  /** Interval IDs stored greedily in this node Int(v) */
  storedIds: string[]
}

export interface SegmentTreeModel {
  endpoints: number[]
  elementaryIntervals: ElementaryInterval[]
  nodes: SegTreeNode[]
  rootId: number
  maxDepth: number
  totalStoredEntries: number
  naiveLeafEntries: number
  /** Per-interval level breakdown for complexity lab */
  perIntervalStats: Record<
    string,
    {
      storedCount: number
      visitedCount: number
      naiveLeafCount: number
      levelCounts: { depth: number; stored: number; recursed: number }[]
    }
  >
}

export function buildSegmentTree(intervals: IntervalItem[]): SegmentTreeModel {
  const endpointSet = new Set<number>()
  for (const s of intervals) {
    endpointSet.add(s.l)
    endpointSet.add(s.r)
  }
  const endpoints = Array.from(endpointSet).sort((a, b) => a - b)
  const elementaryIntervals: ElementaryInterval[] = []
  for (let i = 0; i < endpoints.length - 1; i++) {
    elementaryIntervals.push({
      index: i,
      l: endpoints[i],
      r: endpoints[i + 1],
    })
  }

  const nodes: SegTreeNode[] = []
  const buildNode = (eiLo: number, eiHi: number, depth: number, parentId: number | null): number => {
    const id = nodes.length
    const node: SegTreeNode = {
      id,
      depth,
      eiLo,
      eiHi,
      l: elementaryIntervals[eiLo].l,
      r: elementaryIntervals[eiHi - 1].r,
      leftId: null,
      rightId: null,
      parentId,
      storedIds: [],
    }
    nodes.push(node)
    if (eiHi - eiLo > 1) {
      const mid = Math.floor((eiLo + eiHi) / 2)
      node.leftId = buildNode(eiLo, mid, depth + 1, id)
      node.rightId = buildNode(mid, eiHi, depth + 1, id)
    }
    return id
  }

  const rootId = buildNode(0, elementaryIntervals.length, 0, null)
  const maxDepth = nodes.reduce((acc, nd) => Math.max(acc, nd.depth), 0)

  const perIntervalStats: SegmentTreeModel['perIntervalStats'] = {}
  let naiveLeafEntries = 0

  for (const s of intervals) {
    const levelMap: { depth: number; stored: number; recursed: number }[] = Array.from(
      { length: maxDepth + 1 },
      (_, d) => ({ depth: d, stored: 0, recursed: 0 }),
    )
    let storedCount = 0
    let visitedCount = 0

    // Count naive EI leaves covered by s
    let naiveCount = 0
    for (const ei of elementaryIntervals) {
      if (s.l <= ei.l && ei.r <= s.r) naiveCount++
    }
    naiveLeafEntries += naiveCount

    const insertRec = (nodeId: number) => {
      const nd = nodes[nodeId]
      visitedCount++
      if (s.l <= nd.l && nd.r <= s.r) {
        nd.storedIds.push(s.id)
        storedCount++
        levelMap[nd.depth].stored++
      } else {
        levelMap[nd.depth].recursed++
        if (nd.leftId !== null) {
          const lc = nodes[nd.leftId]
          if (Math.max(lc.l, s.l) < Math.min(lc.r, s.r)) {
            insertRec(nd.leftId)
          }
        }
        if (nd.rightId !== null) {
          const rc = nodes[nd.rightId]
          if (Math.max(rc.l, s.l) < Math.min(rc.r, s.r)) {
            insertRec(nd.rightId)
          }
        }
      }
    }

    if (Math.max(nodes[rootId].l, s.l) < Math.min(nodes[rootId].r, s.r)) {
      insertRec(rootId)
    }

    perIntervalStats[s.id] = {
      storedCount,
      visitedCount,
      naiveLeafCount: naiveCount,
      levelCounts: levelMap,
    }
  }

  const totalStoredEntries = nodes.reduce((acc, nd) => acc + nd.storedIds.length, 0)

  return {
    endpoints,
    elementaryIntervals,
    nodes,
    rootId,
    maxDepth,
    totalStoredEntries,
    naiveLeafEntries,
    perIntervalStats,
  }
}

export type SegInsertNodeState = 'idle' | 'active' | 'stored' | 'recursed' | 'disjoint'

export interface SegInsertStep {
  stepNo: number
  interval: IntervalItem
  currentNodeId: number | null
  nodeStates: Record<number, SegInsertNodeState>
  storedNodeIds: number[]
  recursedNodeIds: number[]
  caption: string
  codeLines: number[]
}

export const SEG_INSERT_CODE: string[] = [
  'void insertSeg(SegNode* v, Interval s) {',
  '  if (s.l <= v->l && v->r <= s.r) {    // R(v) ⊆ s：整段被 s 覆盖',
  '    v->Int.push_back(s);               // 贪心存放在当前高层节点，不再深入',
  '    return;',
  '  }',
  '  if (overlaps(v->lc, s))              // 左孩子作用域与 s 有交',
  '    insertSeg(v->lc, s);',
  '  if (overlaps(v->rc, s))              // 右孩子作用域与 s 有交',
  '    insertSeg(v->rc, s);',
  '}',
]

export function generateSegInsertTrace(model: SegmentTreeModel, interval: IntervalItem): SegInsertStep[] {
  const steps: SegInsertStep[] = []
  const nodeStates: Record<number, SegInsertNodeState> = {}
  for (const nd of model.nodes) nodeStates[nd.id] = 'idle'

  const storedNodeIds: number[] = []
  const recursedNodeIds: number[] = []

  const pushStep = (currentNodeId: number | null, caption: string, codeLines: number[]) => {
    steps.push({
      stepNo: steps.length,
      interval,
      currentNodeId,
      nodeStates: { ...nodeStates },
      storedNodeIds: [...storedNodeIds],
      recursedNodeIds: [...recursedNodeIds],
      caption,
      codeLines,
    })
  }

  pushStep(
    model.rootId,
    `准备将区间 ${interval.id} [${interval.l}, ${interval.r}] 插入线段树。从根节点出发，若某节点的作用域完全落在区间内，就贪心地把复本存放在该高层节点，无需继续向下拆到叶子。`,
    [1],
  )

  const dfs = (nodeId: number) => {
    const nd = model.nodes[nodeId]
    nodeStates[nodeId] = 'active'
    pushStep(
      nodeId,
      `考察第 ${nd.depth} 层节点（作用域 [${nd.l}, ${nd.r}]），检查它是否被区间 ${interval.id} [${interval.l}, ${interval.r}] 完全覆盖。`,
      [2],
    )

    if (interval.l <= nd.l && nd.r <= interval.r) {
      nodeStates[nodeId] = 'stored'
      storedNodeIds.push(nodeId)
      pushStep(
        nodeId,
        `满足完全覆盖：[${nd.l}, ${nd.r}] ⊆ [${interval.l}, ${interval.r}]。将区间 ${interval.id} 直接存入该节点并终止此分支，等价于把下方所有叶子合并成 1 条记录。`,
        [2, 3, 4],
      )
      return
    }

    nodeStates[nodeId] = 'recursed'
    recursedNodeIds.push(nodeId)
    const lc = nd.leftId !== null ? model.nodes[nd.leftId] : null
    const rc = nd.rightId !== null ? model.nodes[nd.rightId] : null
    const hitLeft = lc !== null && Math.max(lc.l, interval.l) < Math.min(lc.r, interval.r)
    const hitRight = rc !== null && Math.max(rc.l, interval.l) < Math.min(rc.r, interval.r)

    if (lc && !hitLeft) nodeStates[lc.id] = 'disjoint'
    if (rc && !hitRight) nodeStates[rc.id] = 'disjoint'

    const descParts: string[] = []
    if (hitLeft && lc) descParts.push(`左孩子 [${lc.l}, ${lc.r}] 有交，需递归`)
    else if (lc) descParts.push(`左孩子 [${lc.l}, ${lc.r}] 无交，跳过`)
    if (hitRight && rc) descParts.push(`右孩子 [${rc.l}, ${rc.r}] 有交，需递归`)
    else if (rc) descParts.push(`右孩子 [${rc.l}, ${rc.r}] 无交，跳过`)

    pushStep(
      nodeId,
      `区间 ${interval.id} 仅部分覆盖 [${nd.l}, ${nd.r}]，需要向孩子拆解：${descParts.join('；')}。`,
      [6, 8],
    )

    if (hitLeft && lc) dfs(lc.id)
    if (hitRight && rc) dfs(rc.id)
  }

  dfs(model.rootId)

  const stats = model.perIntervalStats[interval.id]
  const naiveCnt = stats ? stats.naiveLeafCount : storedNodeIds.length
  pushStep(
    null,
    `区间 ${interval.id} 插入完成。它原本横跨 ${naiveCnt} 段初级区间，经贪心合并后只需存放在 ${storedNodeIds.length} 个高层节点中（累计展开递归 ${recursedNodeIds.length} 个跨界节点），且每一层访问节点数严格不超过 4 个。`,
    [10],
  )

  return steps
}

export type SegQueryNodeState = 'idle' | 'active' | 'visited' | 'pruned'

export interface SegQueryStep {
  stepNo: number
  qx: number
  currentNodeId: number | null
  nodeStates: Record<number, SegQueryNodeState>
  pathNodeIds: number[]
  newlyReportedIds: string[]
  hitIds: string[]
  caption: string
  codeLines: number[]
}

export const SEG_QUERY_CODE: string[] = [
  'void querySegTree(SegNode* v, double qx, Vector<Interval>& out) {',
  '  for (auto& s : v->Int) out.push_back(s); // 输出节点 v 预存的所有区间',
  '  if (!v->lc) return;                      // 已到达叶节点，结束查询',
  '  if (qx < v->lc->r)                       // 根据作用域选择唯一子分支',
  '    querySegTree(v->lc, qx, out);',
  '  else',
  '    querySegTree(v->rc, qx, out);',
  '}',
]

export function generateSegQueryTrace(model: SegmentTreeModel, qx: number): SegQueryStep[] {
  const steps: SegQueryStep[] = []
  const nodeStates: Record<number, SegQueryNodeState> = {}
  for (const nd of model.nodes) nodeStates[nd.id] = 'idle'

  const pathNodeIds: number[] = []
  const hitIds: string[] = []

  const pushStep = (
    currentNodeId: number | null,
    newlyReportedIds: string[],
    caption: string,
    codeLines: number[],
  ) => {
    steps.push({
      stepNo: steps.length,
      qx,
      currentNodeId,
      nodeStates: { ...nodeStates },
      pathNodeIds: [...pathNodeIds],
      newlyReportedIds,
      hitIds: [...hitIds],
      caption,
      codeLines,
    })
  }

  const root = model.nodes[model.rootId]
  pushStep(
    model.rootId,
    [],
    `准备在线段树中执行穿刺查询 qx = ${qx}。查询只需沿根到叶的一条路径下行，把沿途所有节点预存的区间收集起来即可。`,
    [1],
  )

  if (qx < root.l || qx > root.r) {
    nodeStates[root.id] = 'pruned'
    pushStep(
      null,
      [],
      `查询点 ${qx} 落在整棵线段树覆盖范围 [${root.l}, ${root.r}] 之外，无需深入，直接返回空集。`,
      [3],
    )
    return steps
  }

  let curId: number | null = model.rootId
  while (curId !== null) {
    const nd: SegTreeNode = model.nodes[curId]
    nodeStates[curId] = 'active'
    pathNodeIds.push(curId)

    const fresh = nd.storedIds.filter((id) => !hitIds.includes(id))
    hitIds.push(...fresh)

    pushStep(
      curId,
      fresh,
      fresh.length > 0
        ? `访问第 ${nd.depth} 层节点 [${nd.l}, ${nd.r}]：该节点存放了 ${fresh.length} 段区间（${fresh.join('、')}），由于查询点落在此作用域内，它们必然全部命中，直接报告。`
        : `访问第 ${nd.depth} 层节点 [${nd.l}, ${nd.r}]：该节点没有预存区间（Int 为空），花费常数时间后继续向下定位。`,
      [2],
    )

    nodeStates[curId] = 'visited'
    if (nd.leftId === null || nd.rightId === null) {
      pushStep(curId, [], `已到达包含 ${qx} 的叶节点初级区间 [${nd.l}, ${nd.r}]，单路径查询触发递归基返回。`, [3])
      break
    }

    const lc: SegTreeNode = model.nodes[nd.leftId]
    const rc: SegTreeNode = model.nodes[nd.rightId]
    if (qx < lc.r) {
      nodeStates[rc.id] = 'pruned'
      pushStep(
        lc.id,
        [],
        `由于 ${qx} 落在左孩子作用域 [${lc.l}, ${lc.r}] 内，右孩子 [${rc.l}, ${rc.r}] 无关，沿左分支向下。`,
        [4, 5],
      )
      curId = lc.id
    } else {
      nodeStates[lc.id] = 'pruned'
      pushStep(
        rc.id,
        [],
        `由于 ${qx} 落在右孩子作用域 [${rc.l}, ${rc.r}] 内，左孩子 [${lc.l}, ${lc.r}] 无关，沿右分支向下。`,
        [6, 7],
      )
      curId = rc.id
    }
  }

  pushStep(
    null,
    [],
    hitIds.length > 0
      ? `线段树查询结束。单条路径共访问 ${pathNodeIds.length} 个节点（树高 O(log n)），无重复地报告了全部 ${hitIds.length} 段命中区间：${hitIds.join('、')}。`
      : `线段树查询结束。单条路径共访问 ${pathNodeIds.length} 个节点，没有区间包含查询点 ${qx}。`,
    [8],
  )

  return steps
}
