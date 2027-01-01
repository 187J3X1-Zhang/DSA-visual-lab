import {
  buildFibAvlNumeric,
  generateAvlRemoveTrace,
  getAvlTreeHeight,
  type AvlStep,
  type AvlTreeSnapshot,
} from './avlRebalanceTrace';

export const PHI = (1 + Math.sqrt(5)) / 2;
export const LOG_PHI_2 = Math.log(2) / Math.log(PHI); // ≈ 1.4404200904125564

export interface FibRowMetric {
  h: number;
  minNodes: number; // S(h)
  fibShift: number; // fib(h + 3) = S(h) + 1
  idealHeight: number; // floor(log2(S(h)))
  upperBound: number; // 1.4404 * log2(S(h))
}

/**
 * Computes exact S(h) = fib(h + 3) - 1 table for h = 0 .. maxH.
 * Minimal AVL node counts S(h) = fib(h + 3) - 1: 1, 2, 4, 7, 12, 20, 33, 54, 88, 143, 232, 376, 609, 986, 1596 ...
 */
export function buildFibMetricsTable(maxH = 14): FibRowMetric[] {
  const rows: FibRowMetric[] = [];
  let sPrev2 = 1; // S(0)
  let sPrev1 = 2; // S(1)

  for (let h = 0; h <= maxH; h++) {
    const s = h === 0 ? 1 : h === 1 ? 2 : 1 + sPrev1 + sPrev2;
    if (h >= 2) {
      sPrev2 = sPrev1;
      sPrev1 = s;
    }
    rows.push({
      h,
      minNodes: s,
      fibShift: s + 1,
      idealHeight: Math.floor(Math.log2(s)),
      upperBound: s <= 1 ? 0 : LOG_PHI_2 * Math.log2(s),
    });
  }
  return rows;
}

export const FIB_TABLE_14: FibRowMetric[] = buildFibMetricsTable(14);

/**
 * Returns the maximum possible AVL tree height for n nodes:
 * max h such that S(h) <= n.
 */
export function maxAvlHeightForNodes(n: number): number {
  if (n <= 0) return -1;
  if (n === 1) return 0;
  let h = 0;
  let sPrev2 = 1; // S(0)
  let sPrev1 = 2; // S(1)
  if (n >= 2) h = 1;
  while (true) {
    const nextS = 1 + sPrev1 + sPrev2;
    if (nextS > n) break;
    h++;
    sPrev2 = sPrev1;
    sPrev1 = nextS;
  }
  return h;
}

export type FibRegionRole = 'root' | 'left-sub' | 'right-sub';

export interface FibTreeBundle {
  h: number;
  tree: AvlTreeSnapshot;
  roles: Record<number, FibRegionRole>;
  leftSubCount: number;
  rightSubCount: number;
}

/**
 * Builds fibAVL(h) (h in 0..5) with letter labels A..T and tags every node
 * by its recursive decomposition: root, fibAVL(h-1) left subtree, fibAVL(h-2) right subtree.
 */
export function buildFibAvlBundle(h: number): FibTreeBundle {
  const clamped = Math.max(0, Math.min(5, h));
  const tree = buildFibAvlNumeric(clamped, true);
  const roles: Record<number, FibRegionRole> = {};
  let leftSubCount = 0;
  let rightSubCount = 0;

  function mark(id: number | null, role: FibRegionRole) {
    if (id === null) return;
    roles[id] = role;
    if (role === 'left-sub') leftSubCount++;
    if (role === 'right-sub') rightSubCount++;
    const nd = tree.nodes[id];
    if (!nd) return;
    mark(nd.lc, role);
    mark(nd.rc, role);
  }

  if (tree.rootId !== null) {
    roles[tree.rootId] = 'root';
    const root = tree.nodes[tree.rootId];
    mark(root.lc, 'left-sub');
    mark(root.rc, 'right-sub');
  }

  return {
    h: clamped,
    tree,
    roles,
    leftSubCount,
    rightSubCount,
  };
}

export interface FibDeleteProbeResult {
  targetId: number;
  targetKey: number;
  targetLabel: string;
  beforeHeight: number;
  afterHeight: number;
  rotationCount: number;
  finalSize: number;
  steps: AvlStep[];
}

/**
 * Deletes the chosen node from fibAVL(h) using real AVL::remove,
 * demonstrating that deleting any node strictly lowers the tree height from h to h - 1.
 */
export function runFibDeleteProbe(h: number, targetId: number): FibDeleteProbeResult | null {
  const bundle = buildFibAvlBundle(h);
  const target = bundle.tree.nodes[targetId];
  if (!target) return null;
  const beforeHeight = getAvlTreeHeight(bundle.tree);
  const res = generateAvlRemoveTrace(bundle.tree, target.key);
  const afterHeight = getAvlTreeHeight(res.finalTree);
  return {
    targetId,
    targetKey: target.key,
    targetLabel: target.label ?? String(target.key),
    beforeHeight,
    afterHeight,
    rotationCount: res.rotationCount,
    finalSize: res.finalTree.size,
    steps: res.steps,
  };
}

export interface FibAllNodeCheckItem {
  id: number;
  key: number;
  label: string;
  beforeHeight: number;
  afterHeight: number;
  rotationCount: number;
  droppedByOne: boolean;
}

/**
 * Exhaustively tests deleting every single node in fibAVL(h) to prove minimality experimentally.
 */
export function verifyAllFibDeletions(h: number): FibAllNodeCheckItem[] {
  const bundle = buildFibAvlBundle(h);
  const beforeHeight = getAvlTreeHeight(bundle.tree);
  const items: FibAllNodeCheckItem[] = [];

  // Order nodes by inorder key
  const ordered = Object.values(bundle.tree.nodes).sort((a, b) => a.key - b.key);
  for (const nd of ordered) {
    const res = generateAvlRemoveTrace(bundle.tree, nd.key);
    const afterHeight = getAvlTreeHeight(res.finalTree);
    items.push({
      id: nd.id,
      key: nd.key,
      label: nd.label ?? String(nd.key),
      beforeHeight,
      afterHeight,
      rotationCount: res.rotationCount,
      droppedByOne: afterHeight === beforeHeight - 1,
    });
  }
  return items;
}

/**
 * Simulates worst-case deletion rotation count on fibAVL(h) for h = 1..maxH
 * by finding the node whose removal triggers the maximum number of AVL rotations.
 */
export function worstCaseFibRemoveRotations(h: number): {
  h: number;
  size: number;
  maxRotations: number;
  worstKey: number;
} {
  const tree = buildFibAvlNumeric(h, false);
  // Deleting the rightmost leaf of fibAVL(h) triggers cascading rotations along the shortest right spine
  let maxRot = 0;
  let worstKey = tree.rootId !== null ? tree.nodes[tree.rootId].key : 1;

  // For small h <= 7 test all leaves; for larger h test the rightmost leaf (known worst-case spine)
  if (h <= 7) {
    for (const nd of Object.values(tree.nodes)) {
      if (nd.lc === null && nd.rc === null) {
        const res = generateAvlRemoveTrace(tree, nd.key);
        if (res.rotationCount > maxRot) {
          maxRot = res.rotationCount;
          worstKey = nd.key;
        }
      }
    }
  } else {
    // Walk down the shorter right spine to the rightmost leaf
    let cur = tree.rootId;
    while (cur !== null) {
      const nd = tree.nodes[cur];
      if (nd.rc !== null) cur = nd.rc;
      else if (nd.lc !== null) cur = nd.lc;
      else break;
    }
    if (cur !== null) {
      const k = tree.nodes[cur].key;
      const res = generateAvlRemoveTrace(tree, k);
      maxRot = res.rotationCount;
      worstKey = k;
    }
  }

  return {
    h,
    size: tree.size,
    maxRotations: maxRot,
    worstKey,
  };
}
