export type QuickSortStackMode = 'sedgewick' | 'naive';
export type QuickSortPivotStrategy = 'first' | 'median3' | 'random' | 'worst';

export interface TreeIntervalNode {
  id: number;
  lo: number;
  hi: number;
  depth: number;
  pivotRank?: number;
  pivotValue?: number;
  side: 'root' | 'L' | 'G';
  status: 'queued' | 'active' | 'done';
}

export interface StackFrame {
  id: number;
  lo: number;
  hi: number;
  side: 'root' | 'L' | 'G';
  depth: number;
}

export interface QuickSortStep {
  array: number[];
  fixedMask: boolean[]; // elements already finalized as pivots or singletons
  activeInterval: [number, number] | null;
  lastPivotRank: number | null;
  stack: StackFrame[]; // bottom to top
  treeNodes: TreeIntervalNode[];
  peakStackSize: number;
  maxDepth: number;
  totalComparisons: number;
  totalMoves: number;
  codeLines: number[];
  caption: string;
}

export const QUICKSORT_ITERATIVE_CODE = [
  'void Vector<T>::quickSort(Rank lo, Rank hi) { // Sedgewick 迭代贪心',
  '  Stack<Rank> Task; Put(Task, lo, hi); // 初始整体入栈',
  '  while (!Task.empty()) {',
  '    Get(Task, lo, hi); // 弹出栈顶子任务',
  '    Rank mi = partition(lo, hi); // 构造轴点 [mi]',
  '    if (mi - lo < hi - mi) { // 较大区间先入栈，较小区间先出栈',
  '      Put(Task, mi + 1, hi); Put(Task, lo, mi);',
  '    } else {',
  '      Put(Task, lo, mi);     Put(Task, mi + 1, hi);',
  '    }',
  '  } // 辅助栈深度严格不超过 O(log n)',
  '}',
];

export const QUICKSORT_NAIVE_CODE = [
  'void Vector<T>::quickSort_naive(Rank lo, Rank hi) { // 朴素先左后右',
  '  Stack<Rank> Task; Put(Task, lo, hi);',
  '  while (!Task.empty()) {',
  '    Get(Task, lo, hi);',
  '    Rank mi = partition(lo, hi);',
  '    Put(Task, mi + 1, hi); // 总是先压右侧、再压左侧（等效递归）',
  '    Put(Task, lo, mi);     // 若每次划分极偏，栈深将退化至 O(n)',
  '  }',
  '}',
];

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function choosePivotIdx(
  arr: number[],
  lo: number,
  hi: number,
  strategy: QuickSortPivotStrategy,
  rng: () => number,
): number {
  if (strategy === 'first') return lo;
  if (strategy === 'random') {
    return lo + Math.floor(rng() * (hi - lo));
  }
  if (strategy === 'worst') {
    // Pick the maximum element (so left L has size n-1, right G has size 0;
    // in naive push-right-then-left, or pick min/max alternating to stress stack!)
    // Actually: to stress naive "push right, then push left (process left first)",
    // picking the MINIMUM gives left=0, right=n-1 (tail recursion). Picking the 2nd largest or
    // picking the MAXIMUM gives left=n-1, right=0.
    // Even more revealing for naive stack growth: pick index with 2nd smallest element so BOTH children are non-empty,
    // wait: if left has size n-2 and right has size 1, right isn't pushed (size < 2).
    // To make naive stack explode to O(n), left must have size >= 2 and right must have size >= 2,
    // specifically left has size n-3 and right has size 2 (Wait: naive pushes RIGHT first, then LEFT!
    // So if LEFT is huge (n-3) and RIGHT is tiny (2), naive keeps pushing tiny RIGHT tasks onto the stack
    // while descending into huge LEFT, so stack grows to n/3 = Theta(n)!!
    // Meanwhile Sedgewick pushes huge LEFT first and pops tiny RIGHT immediately, keeping stack <= 2!!)
    const indices = [];
    for (let i = lo; i < hi; i++) indices.push(i);
    indices.sort((a, b) => arr[a] - arr[b]);
    if (indices.length >= 5) {
      // Pick 3rd largest -> |G| = 2, |L| = len - 3 -> naive stack explodes to Theta(n), Sedgewick stays <= 2!
      return indices[indices.length - 3];
    }
    return indices[indices.length - 1];
  }
  // median3: lo, floor((lo+hi)/2), hi-1
  const a = lo;
  const b = Math.floor((lo + hi) / 2);
  const c = hi - 1;
  const va = arr[a];
  const vb = arr[b];
  const vc = arr[c];
  if ((va <= vb && vb <= vc) || (vc <= vb && vb <= va)) return b;
  if ((vb <= va && va <= vc) || (vc <= va && va <= vb)) return a;
  return c;
}

function partitionDUP(
  arr: number[],
  lo: number,
  hi: number,
  pivotIdx: number,
): { mi: number; comparisons: number; moves: number } {
  let comparisons = 0;
  let moves = 0;
  if (pivotIdx !== lo) {
    const tmp = arr[lo];
    arr[lo] = arr[pivotIdx];
    arr[pivotIdx] = tmp;
    moves += 2;
  }
  const pivot = arr[lo];
  moves++;
  let l = lo;
  let r = hi;
  let G = true;
  while (l < r) {
    if (G) {
      r--;
      if (l === r) break;
      comparisons++;
      if (pivot >= arr[r]) {
        arr[l] = arr[r];
        moves++;
        G = false;
      }
    } else {
      l++;
      if (l === r) break;
      comparisons++;
      if (arr[l] >= pivot) {
        arr[r] = arr[l];
        moves++;
        G = true;
      }
    }
  }
  arr[l] = pivot;
  moves++;
  return { mi: l, comparisons, moves };
}

export function generateQuickSortTrace(
  initial: number[],
  mode: QuickSortStackMode,
  pivotStrategy: QuickSortPivotStrategy,
  seed = 42,
): QuickSortStep[] {
  const n = initial.length;
  if (n === 0) return [];
  const arr = [...initial];
  const fixedMask = new Array<boolean>(n).fill(false);
  const steps: QuickSortStep[] = [];
  const rng = seededRand(seed);

  let nextId = 1;
  const rootNode: TreeIntervalNode = {
    id: nextId++,
    lo: 0,
    hi: n,
    depth: 0,
    side: 'root',
    status: 'queued',
  };
  const treeNodes: TreeIntervalNode[] = [rootNode];
  const stack: StackFrame[] = [];
  if (n > 1) {
    stack.push({ id: rootNode.id, lo: 0, hi: n, side: 'root', depth: 0 });
  } else {
    fixedMask[0] = true;
    rootNode.status = 'done';
  }

  let peakStackSize = stack.length;
  let maxDepth = 0;
  let totalComparisons = 0;
  let totalMoves = 0;

  const cloneNodes = () => treeNodes.map((nd) => ({ ...nd }));
  const cloneStack = () => stack.map((f) => ({ ...f }));

  steps.push({
    array: [...arr],
    fixedMask: [...fixedMask],
    activeInterval: null,
    lastPivotRank: null,
    stack: cloneStack(),
    treeNodes: cloneNodes(),
    peakStackSize,
    maxDepth,
    totalComparisons,
    totalMoves,
    codeLines: [1, 2],
    caption: `初始状态：把整个待排序区间 [0, ${n}) 放入任务栈。当前采用${
      mode === 'sedgewick' ? '“大区间先入栈、小区间先处理”的 Sedgewick 贪心策略' : '“固定先压右区间、先处理左区间”的朴素策略'
    }。`,
  });

  while (stack.length > 0) {
    const task = stack.pop()!;
    const node = treeNodes.find((nd) => nd.id === task.id)!;
    node.status = 'active';
    maxDepth = Math.max(maxDepth, task.depth);

    const pivotIdx = choosePivotIdx(arr, task.lo, task.hi, pivotStrategy, rng);
    const { mi, comparisons, moves } = partitionDUP(arr, task.lo, task.hi, pivotIdx);
    totalComparisons += comparisons;
    totalMoves += moves;

    fixedMask[mi] = true;
    node.pivotRank = mi;
    node.pivotValue = arr[mi];
    node.status = 'done';

    const leftLen = mi - task.lo;
    const rightLen = task.hi - (mi + 1);
    if (leftLen === 1) fixedMask[task.lo] = true;
    if (rightLen === 1) fixedMask[mi + 1] = true;

    const leftNode: TreeIntervalNode | null =
      leftLen > 1
        ? {
            id: nextId++,
            lo: task.lo,
            hi: mi,
            depth: task.depth + 1,
            side: 'L',
            status: 'queued',
          }
        : null;
    const rightNode: TreeIntervalNode | null =
      rightLen > 1
        ? {
            id: nextId++,
            lo: mi + 1,
            hi: task.hi,
            depth: task.depth + 1,
            side: 'G',
            status: 'queued',
          }
        : null;

    if (leftNode) treeNodes.push(leftNode);
    if (rightNode) treeNodes.push(rightNode);

    let pushDesc = '两侧子区间长度均 ≤ 1，无需入栈。';
    let codeLines = [4, 5];

    if (mode === 'sedgewick') {
      if (leftLen < rightLen) {
        if (rightNode) {
          stack.push({ id: rightNode.id, lo: rightNode.lo, hi: rightNode.hi, side: 'G', depth: rightNode.depth });
        }
        if (leftNode) {
          stack.push({ id: leftNode.id, lo: leftNode.lo, hi: leftNode.hi, side: 'L', depth: leftNode.depth });
        }
        codeLines = [5, 6, 7];
        if (leftNode && rightNode) {
          pushDesc = `左区间长度 ${leftLen} 小于右区间长度 ${rightLen}，因此把较大的右区间 [${mi + 1}, ${task.hi}) 先压入栈底暂存，较小的左区间 [${task.lo}, ${mi}) 放在栈顶优先处理。`;
        } else if (rightNode) {
          pushDesc = `左区间长度不超过 1 已有序，只需把右区间 [${mi + 1}, ${task.hi}) 压入任务栈。`;
        }
      } else {
        if (leftNode) {
          stack.push({ id: leftNode.id, lo: leftNode.lo, hi: leftNode.hi, side: 'L', depth: leftNode.depth });
        }
        if (rightNode) {
          stack.push({ id: rightNode.id, lo: rightNode.lo, hi: rightNode.hi, side: 'G', depth: rightNode.depth });
        }
        codeLines = [5, 8, 9];
        if (leftNode && rightNode) {
          pushDesc = `左区间长度 ${leftLen} 不小于右区间长度 ${rightLen}，因此把较大的左区间 [${task.lo}, ${mi}) 先压入栈底暂存，较小的右区间 [${mi + 1}, ${task.hi}) 放在栈顶优先处理。`;
        } else if (leftNode) {
          pushDesc = `右区间长度不超过 1 已有序，只需把左区间 [${task.lo}, ${mi}) 压入任务栈。`;
        }
      }
    } else {
      // Naive: always push right first, then left (left processed first)
      if (rightNode) {
        stack.push({ id: rightNode.id, lo: rightNode.lo, hi: rightNode.hi, side: 'G', depth: rightNode.depth });
      }
      if (leftNode) {
        stack.push({ id: leftNode.id, lo: leftNode.lo, hi: leftNode.hi, side: 'L', depth: leftNode.depth });
      }
      codeLines = [5, 6, 7];
      if (leftNode && rightNode) {
        pushDesc = `朴素策略不比较两侧长短，固定先把右区间 [${mi + 1}, ${task.hi}) 压栈，再把左区间 [${task.lo}, ${mi}) 压到栈顶。`;
      } else if (leftNode) {
        pushDesc = `右区间已有序，只需将左区间 [${task.lo}, ${mi}) 压栈。`;
      } else if (rightNode) {
        pushDesc = `左区间已有序，只需将右区间 [${mi + 1}, ${task.hi}) 压栈。`;
      }
    }

    peakStackSize = Math.max(peakStackSize, stack.length);

    steps.push({
      array: [...arr],
      fixedMask: [...fixedMask],
      activeInterval: [task.lo, task.hi],
      lastPivotRank: mi,
      stack: cloneStack(),
      treeNodes: cloneNodes(),
      peakStackSize,
      maxDepth,
      totalComparisons,
      totalMoves,
      codeLines,
      caption: `从栈顶取出区间 [${task.lo}, ${task.hi}) 完成一次划分，轴点 ${arr[mi]} 落位在下标 ${mi}。${pushDesc}`,
    });
  }

  for (let i = 0; i < n; i++) fixedMask[i] = true;
  steps.push({
    array: [...arr],
    fixedMask: [...fixedMask],
    activeInterval: null,
    lastPivotRank: null,
    stack: [],
    treeNodes: cloneNodes(),
    peakStackSize,
    maxDepth,
    totalComparisons,
    totalMoves,
    codeLines: [11],
    caption: `任务栈已经清空，所有元素均已就位。本次排序累计执行 ${totalComparisons} 次比较，辅助任务栈的峰值深度为 ${peakStackSize}。`,
  });

  return steps;
}
