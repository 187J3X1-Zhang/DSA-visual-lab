export interface TournamentTreeStep {
  /** 8 leaf entries; null represents lazy-deleted sentinel (-infinity) */
  leaves: (number | null)[];
  /** Winner tree internal nodes (length 7, 0-based heap indexing: 0 is root, children of i are 2i+1, 2i+2) */
  winnerInternal: (number | null)[];
  /** Leaf index corresponding to each winnerInternal slot */
  winnerLeafOrigin: number[];
  /** Loser tree internal nodes (length 7, 0-based tree indexing: 0 is top match below crown) */
  loserInternal: (number | null)[];
  /** Leaf index stored in each loserInternal slot */
  loserLeafOrigin: number[];
  /** Champion sitting in the crown above the loser tree */
  loserChampion: number | null;
  loserChampionLeaf: number;
  /** Extracted sorted sequence so far (descending) */
  output: number[];
  /** Active leaf being replaced/replayed */
  activeLeaf: number | null;
  /** Active internal index (0..6) being compared/updated, or -1 for crown */
  activeInternal: number | null;
  /** Current challenger travelling up the loser tree */
  loserChallenger: number | null;
  /** Winner tree visited path segments for arrow rendering: node ids where 'I0'..'I6' are internal, 'L0'..'L7' are leaves */
  winnerPath: string[];
  /** Loser tree visited path segments for arrow rendering: 'C' is crown, 'I0'..'I6' internal, 'L0'..'L7' leaves */
  loserPath: string[];
  /** Cumulative stats */
  comparisons: number;
  winnerNodesVisited: number;
  loserNodesVisited: number;
  roundNodesWinner: number;
  roundNodesLoser: number;
  phaseLabel: string;
  invariantText: string;
  caption: string;
  codeLines: number[];
}

export const TOURNAMENT_CODE: string[] = [
  'void tournamentSort(int* A, int n) {',
  '  createTree(A, n);                // 叶节点存选手，逐层建树 O(n)',
  '  for (int k = 0; k < n; k++) {',
  '    output[k] = champion();        // 摘除当前冠军',
  '    int x = championLeaf();        // 定位冠军对应的叶节点 x',
  '    leaf[x] = NEG_INF;             // 懒惰删除（置为负无穷哨兵）',
  '    replay(x);                     // 从 x 沿父链自底向上重赛，每层 1 次比较',
  '  }',
  '}',
  '// 败者树重赛：只需沿父链直上，每层仅访问 1 个节点',
  'void replayLoser(int x) {',
  '  int cur = x;',
  '  for (int p = parent(x); p >= 0; p = parent(p))',
  '    if (key(cur) < key(loser[p])) swap(cur, loser[p]);',
  '  crown = cur;                     // 未尝败绩者登顶为新冠军',
  '}',
];

export const TOURNAMENT_PRESETS = [
  {
    id: 'slide',
    label: '经典示例 [4, 1, 8, 7, 5, 3, 2, 6]',
    values: [4, 1, 8, 7, 5, 3, 2, 6],
  },
  {
    id: 'balanced',
    label: '均衡样例 [12, 5, 19, 8, 15, 3, 17, 10]',
    values: [12, 5, 19, 8, 15, 3, 17, 10],
  },
  {
    id: 'ascending',
    label: '升序输入 [1, 2, 3, 4, 5, 6, 7, 8]',
    values: [1, 2, 3, 4, 5, 6, 7, 8],
  },
];

function cmpKey(a: number | null, b: number | null): number {
  const va = a === null ? -Infinity : a;
  const vb = b === null ? -Infinity : b;
  if (va === vb) return 0;
  return va > vb ? 1 : -1;
}

/**
 * Generates synchronized step-by-step trace for BOTH Winner Tree and Loser Tree
 * on an 8-element input array.
 */
export function generateTournamentTrace(input8: number[]): TournamentTreeStep[] {
  const leaves: (number | null)[] = input8.slice(0, 8);
  while (leaves.length < 8) leaves.push(0);

  // Build initial Winner Tree & Loser Tree (7 internal nodes 0..6, 8 leaves at heap slots 7..14)
  const winnerInternal: (number | null)[] = new Array(7).fill(null);
  const winnerLeafOrigin: number[] = new Array(7).fill(0);
  const loserInternal: (number | null)[] = new Array(7).fill(null);
  const loserLeafOrigin: number[] = new Array(7).fill(0);

  // Helper to get key & leaf index of slot s (0..6 internal winner, 7..14 leaf)
  const getWinnerSlot = (s: number): { val: number | null; leaf: number } => {
    if (s >= 7) return { val: leaves[s - 7], leaf: s - 7 };
    return { val: winnerInternal[s], leaf: winnerLeafOrigin[s] };
  };

  let initComparisons = 0;
  for (let i = 6; i >= 0; i--) {
    const left = getWinnerSlot(2 * i + 1);
    const right = getWinnerSlot(2 * i + 2);
    initComparisons += 1;
    if (cmpKey(left.val, right.val) >= 0) {
      winnerInternal[i] = left.val;
      winnerLeafOrigin[i] = left.leaf;
      loserInternal[i] = right.val;
      loserLeafOrigin[i] = right.leaf;
    } else {
      winnerInternal[i] = right.val;
      winnerLeafOrigin[i] = right.leaf;
      loserInternal[i] = left.val;
      loserLeafOrigin[i] = left.leaf;
    }
  }

  let loserChampion = winnerInternal[0];
  let loserChampionLeaf = winnerLeafOrigin[0];

  const steps: TournamentTreeStep[] = [];
  const output: number[] = [];
  let comparisons = initComparisons;
  let winnerNodesVisited = 0;
  let loserNodesVisited = 0;

  steps.push({
    leaves: [...leaves],
    winnerInternal: [...winnerInternal],
    winnerLeafOrigin: [...winnerLeafOrigin],
    loserInternal: [...loserInternal],
    loserLeafOrigin: [...loserLeafOrigin],
    loserChampion,
    loserChampionLeaf,
    output: [],
    activeLeaf: loserChampionLeaf,
    activeInternal: -1,
    loserChallenger: loserChampion,
    winnerPath: [],
    loserPath: [],
    comparisons,
    winnerNodesVisited: 0,
    loserNodesVisited: 0,
    roundNodesWinner: 0,
    roundNodesLoser: 0,
    phaseLabel: '建树完成',
    invariantText: `8 位选手共比 7 场产生首位冠军 ${loserChampion}（来自叶位 ${loserChampionLeaf}）`,
    caption: `初始锦标赛建树完成。胜者树的每个内部节点记录胜者（冠军 ${loserChampion} 沿路径重复出现 3 次）；败者树的内部节点记录各场败者，仅在顶端皇冠位单独记录冠军 ${loserChampion}。`,
    codeLines: [1, 2],
  });

  // Perform 8 extractions (for the last element, after lazy-deleting it we show final sentinel state)
  for (let round = 0; round < 8; round++) {
    const champVal = loserChampion;
    const champLeaf = loserChampionLeaf;
    if (champVal === null) break;

    output.push(champVal);
    leaves[champLeaf] = null;

    steps.push({
      leaves: [...leaves],
      winnerInternal: [...winnerInternal],
      winnerLeafOrigin: [...winnerLeafOrigin],
      loserInternal: [...loserInternal],
      loserLeafOrigin: [...loserLeafOrigin],
      loserChampion,
      loserChampionLeaf,
      output: [...output],
      activeLeaf: champLeaf,
      activeInternal: null,
      loserChallenger: null,
      winnerPath: [`L${champLeaf}`],
      loserPath: [`L${champLeaf}`],
      comparisons,
      winnerNodesVisited,
      loserNodesVisited,
      roundNodesWinner: 0,
      roundNodesLoser: 0,
      phaseLabel: `第 ${round + 1} 轮：摘除冠军 ${champVal}`,
      invariantText: `摘除冠军 ${champVal} 并归入输出序列，其所在叶节点 L${champLeaf} 标记为负无穷哨兵`,
      caption: `第 ${round + 1} 轮：读出当前冠军 ${champVal}，顺着叶子引用定位到叶位 ${champLeaf} 并设为负无穷哨兵（记作 $）。接下来从该叶位自底向上重赛，选出下一位冠军。`,
      codeLines: [4, 5, 6],
    });

    // Replay bottom-up across the 3 internal levels
    let slot = 7 + champLeaf;
    let challengerVal: number | null = null;
    let challengerLeaf = champLeaf;
    const wPath: string[] = [`L${champLeaf}`];
    const lPath: string[] = [`L${champLeaf}`];
    let roundW = 0;
    let roundL = 0;

    for (let level = 0; level < 3; level++) {
      const siblingSlot = slot % 2 === 1 ? slot + 1 : slot - 1;
      const parentInternal = Math.floor((slot - 1) / 2);

      // Winner tree visits sibling THEN parent (2 nodes per level)
      const siblingId = siblingSlot >= 7 ? `L${siblingSlot - 7}` : `I${siblingSlot}`;
      const parentId = `I${parentInternal}`;
      wPath.push(siblingId, parentId);
      roundW += 2;
      winnerNodesVisited += 2;

      const leftSlot = 2 * parentInternal + 1;
      const rightSlot = 2 * parentInternal + 2;
      const leftInfo = getWinnerSlot(leftSlot);
      const rightInfo = getWinnerSlot(rightSlot);
      comparisons += 1;

      if (cmpKey(leftInfo.val, rightInfo.val) >= 0) {
        winnerInternal[parentInternal] = leftInfo.val;
        winnerLeafOrigin[parentInternal] = leftInfo.leaf;
      } else {
        winnerInternal[parentInternal] = rightInfo.val;
        winnerLeafOrigin[parentInternal] = rightInfo.leaf;
      }

      // Loser tree visits ONLY parent directly (1 node per level)
      lPath.push(parentId);
      roundL += 1;
      loserNodesVisited += 1;

      const prevLoserVal = loserInternal[parentInternal];
      const prevLoserLeaf = loserLeafOrigin[parentInternal];
      const prevChallengerVal = challengerVal;

      if (cmpKey(challengerVal, prevLoserVal) < 0) {
        // Challenger loses to stored loser; stored loser advances!
        loserInternal[parentInternal] = challengerVal;
        loserLeafOrigin[parentInternal] = challengerLeaf;
        challengerVal = prevLoserVal;
        challengerLeaf = prevLoserLeaf;
      }

      const fmt = (v: number | null) => (v === null ? '$' : String(v));
      steps.push({
        leaves: [...leaves],
        winnerInternal: [...winnerInternal],
        winnerLeafOrigin: [...winnerLeafOrigin],
        loserInternal: [...loserInternal],
        loserLeafOrigin: [...loserLeafOrigin],
        loserChampion,
        loserChampionLeaf,
        output: [...output],
        activeLeaf: champLeaf,
        activeInternal: parentInternal,
        loserChallenger: challengerVal,
        winnerPath: [...wPath],
        loserPath: [...lPath],
        comparisons,
        winnerNodesVisited,
        loserNodesVisited,
        roundNodesWinner: roundW,
        roundNodesLoser: roundL,
        phaseLabel: `第 ${round + 1} 轮重赛 · 第 ${level + 1} 层`,
        invariantText: `本层 1 次比较：胜者树绕经兄弟 + 父节点（累计访问 ${roundW} 节点），败者树直上父节点（累计访问 ${roundL} 节点）`,
        caption: `重赛第 ${level + 1} 层（节点 I${parentInternal}）：胜者树需先读取兄弟节点 ${fmt(getWinnerSlot(siblingSlot).val)} 再更新父节点为 ${fmt(winnerInternal[parentInternal])}；败者树则让当前晋级者 ${fmt(prevChallengerVal)} 直接与节点内的原败者 ${fmt(prevLoserVal)} 交锋，败者 ${fmt(loserInternal[parentInternal])} 留守，胜者 ${fmt(challengerVal)} 继续直上。`,
        codeLines: [7, 13, 14],
      });

      slot = parentInternal;
    }

    loserChampion = challengerVal;
    loserChampionLeaf = challengerLeaf;
    lPath.push('C');

    const nextDesc =
      loserChampion === null
        ? '全部 8 位选手已依次出列，锦标赛排序完成。'
        : `本轮重赛结束，新冠军 ${loserChampion} 登顶。对比两棵树可见：二者每层都只需 1 次比较，但败者树省去了全部兄弟节点跳转，单轮仅访问 h = 3 个节点（胜者树为 2h = 6 个）。`;

    steps.push({
      leaves: [...leaves],
      winnerInternal: [...winnerInternal],
      winnerLeafOrigin: [...winnerLeafOrigin],
      loserInternal: [...loserInternal],
      loserLeafOrigin: [...loserLeafOrigin],
      loserChampion,
      loserChampionLeaf,
      output: [...output],
      activeLeaf: loserChampion === null ? null : loserChampionLeaf,
      activeInternal: -1,
      loserChallenger: loserChampion,
      winnerPath: [...wPath],
      loserPath: [...lPath],
      comparisons,
      winnerNodesVisited,
      loserNodesVisited,
      roundNodesWinner: roundW,
      roundNodesLoser: roundL,
      phaseLabel: loserChampion === null ? '排序完成' : `新冠军 ${loserChampion} 产生`,
      invariantText:
        loserChampion === null
          ? `输出序列：[${output.join(', ')}]，累计比较 ${comparisons} 次`
          : `新冠军为 ${loserChampion}（叶位 ${loserChampionLeaf}），已输出 ${output.length} 个元素`,
      caption: nextDesc,
      codeLines: [15],
    });
  }

  return steps;
}

// ============================================================================
// Tab B: d-ary Heap (12-D)
// ============================================================================

export type DaryOperation = 'siftUp' | 'siftDown';

export interface DaryHeapStep {
  d: number;
  array: number[];
  heapSize: number;
  holeIndex: number | null;
  backupValue: number | null;
  focusIndex: number | null;
  comparingIndices: number[];
  arrow: { from: number; to: number; label: string; tone: 'amber' | 'teal' | 'rose' } | null;
  comparisons: number;
  moves: number;
  height: number;
  phaseLabel: string;
  invariantText: string;
  caption: string;
  codeLines: number[];
}

export const DARY_CODE: string[] = [
  'inline Rank parent(Rank k, int d) { return (k - 1) / d; }',
  'inline Rank child(Rank k, int i, int d) { return k * d + i; } // 1 <= i <= d',
  'void siftUpDary(int* A, Rank k, int d) {      // O(log_d n)：上山容易',
  '  int e = A[k];',
  '  for (Rank p; k > 0 && A[p = parent(k, d)] < e; A[k] = A[p], k = p);',
  '  A[k] = e;',
  '}',
  'void siftDownDary(int* A, Rank n, Rank k, int d) { // O(d log_d n)：下山难',
  '  int e = A[k];',
  '  while (child(k, 1, d) < n) {',
  '    Rank best = maxChild(A, n, k, d);         // 需比较最多 d 个孩子',
  '    if (A[best] <= e) break;',
  '    A[k] = A[best]; k = best;',
  '  }',
  '  A[k] = e;',
  '}',
];

export const DARY_BASE_VALUES = [
  88, 76, 73, 69, 64, 59, 55, 51, 47, 43, 40, 36, 31, 27, 22, 16,
];

export const daryParent = (k: number, d: number): number => Math.floor((k - 1) / d);
export const daryChild = (k: number, i: number, d: number): number => k * d + i;

export function daryDepth(k: number, d: number): number {
  let depth = 0;
  let cur = k;
  while (cur > 0) {
    cur = daryParent(cur, d);
    depth += 1;
  }
  return depth;
}

/**
 * Builds a valid max d-ary heap deterministically from a fixed 16-element dataset
 * so d = 2, 3, 4 each have strictly decreasing tree heights (4, 3, 2).
 */
export function buildValidDaryHeap(values: number[], d: number): number[] {
  const arr = [...values];
  const n = arr.length;
  for (let start = daryParent(n - 1, d); start >= 0; start--) {
    let k = start;
    const e = arr[k];
    while (daryChild(k, 1, d) < n) {
      let best = daryChild(k, 1, d);
      const end = Math.min(n - 1, daryChild(k, d, d));
      for (let c = best + 1; c <= end; c++) {
        if (arr[c] > arr[best]) best = c;
      }
      if (e < arr[best]) {
        arr[k] = arr[best];
        k = best;
      } else {
        break;
      }
    }
    arr[k] = e;
  }
  return arr;
}

export function generateDaryTrace(
  d: number,
  operation: DaryOperation,
): { steps: DaryHeapStep[]; summaryByD: Record<number, { height: number; comparisons: number; moves: number }> } {
  const summaryByD: Record<number, { height: number; comparisons: number; moves: number }> = {};
  for (const fanout of [2, 3, 4]) {
    const res = buildSingleDaryTrace(fanout, operation);
    const last = res[res.length - 1];
    summaryByD[fanout] = {
      height: last.height,
      comparisons: last.comparisons,
      moves: last.moves,
    };
  }
  return {
    steps: buildSingleDaryTrace(d, operation),
    summaryByD,
  };
}

function buildSingleDaryTrace(d: number, operation: DaryOperation): DaryHeapStep[] {
  const arr = buildValidDaryHeap(DARY_BASE_VALUES, d);
  const n = arr.length;
  const height = daryDepth(n - 1, d);
  const steps: DaryHeapStep[] = [];
  let comparisons = 0;
  let moves = 0;

  if (operation === 'siftUp') {
    const targetIdx = n - 1;
    const oldVal = arr[targetIdx];
    const newVal = 99;

    steps.push({
      d,
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: targetIdx,
      comparingIndices: [targetIdx],
      arrow: null,
      comparisons: 0,
      moves: 0,
      height,
      phaseLabel: '准备上滤（increase）',
      invariantText: `当前为 ${d} 叉堆（n = ${n}），树高 h = ${height}；拟将末节点 A[${targetIdx}] 从 ${oldVal} 提升为 ${newVal}`,
      caption: `在图算法的优先级更新（increase）中，底层节点的优先级升高后需要执行上滤。此处把最深层节点 A[${targetIdx}] 由 ${oldVal} 改为 ${newVal}，观察它登顶所需的步数。`,
      codeLines: [1, 3],
    });

    arr[targetIdx] = newVal;
    let k = targetIdx;
    const e = newVal;
    moves += 1;

    steps.push({
      d,
      array: [...arr],
      heapSize: n,
      holeIndex: k,
      backupValue: e,
      focusIndex: k,
      comparingIndices: [],
      arrow: null,
      comparisons,
      moves,
      height,
      phaseLabel: '备份并腾空',
      invariantText: `备份 e = ${e}，在下标 ${k} 留出空位，每向上一层只需 1 次比较`,
      caption: `将新值 ${e} 暂存到局部变量中。由于 ${d} 叉树的高度仅为 ${height}，上滤沿父链每层只需与唯一父节点比较 1 次，树越矮爬升越快。`,
      codeLines: [4],
    });

    while (k > 0) {
      const p = daryParent(k, d);
      comparisons += 1;
      if (arr[p] < e) {
        steps.push({
          d,
          array: [...arr],
          heapSize: n,
          holeIndex: k,
          backupValue: e,
          focusIndex: k,
          comparingIndices: [p],
          arrow: { from: p, to: k, label: `${arr[p]} 下移`, tone: 'amber' },
          comparisons,
          moves,
          height,
          phaseLabel: '沿父链攀升',
          invariantText: `parent(${k}) = ⌊(${k}−1)/${d}⌋ = ${p}，因 A[${p}] = ${arr[p]} < ${e}，父节点下移`,
          caption: `定位父节点 A[${p}] = ${arr[p]}。由于 ${arr[p]} < ${e}，将 ${arr[p]} 下移至空位 ${k}，空位直接跃升至下标 ${p}。`,
          codeLines: [5],
        });
        arr[k] = arr[p];
        moves += 1;
        k = p;
      } else {
        break;
      }
    }

    arr[k] = e;
    moves += 1;
    steps.push({
      d,
      array: [...arr],
      heapSize: n,
      holeIndex: null,
      backupValue: null,
      focusIndex: k,
      comparingIndices: [k],
      arrow: null,
      comparisons,
      moves,
      height,
      phaseLabel: '上滤完成',
      invariantText: `${d} 叉堆上滤全程仅比较 ${comparisons} 次（= 树高 ${height}），移动 ${moves} 次`,
      caption: `${e} 落位至堆顶 A[${k}]。在 ${d} 叉堆中，最坏上滤比较次数等于树高 ${height}，充分体现了“上山容易”的优势。`,
      codeLines: [6],
    });

    return steps;
  }

  // delMax / siftDown
  const maxVal = arr[0];
  const lastVal = arr[n - 1];
  steps.push({
    d,
    array: [...arr],
    heapSize: n,
    holeIndex: null,
    backupValue: null,
    focusIndex: 0,
    comparingIndices: [0, n - 1],
    arrow: { from: n - 1, to: 0, label: '末位补顶', tone: 'rose' },
    comparisons: 0,
    moves: 0,
    height,
    phaseLabel: '准备下滤（delMax）',
    invariantText: `摘除堆顶 A[0] = ${maxVal}，由末节点 A[${n - 1}] = ${lastVal} 补位后执行下滤`,
    caption: `现在考察 ${d} 叉堆的摘除操作 delMax：将末节点 ${lastVal} 移到堆顶并缩容为 ${n - 1}，然后从堆顶开始逐层下滤。每下一层都必须在最多 ${d} 个孩子中挑出最大者。`,
    codeLines: [2, 8],
  });

  arr[0] = lastVal;
  arr[n - 1] = maxVal;
  const newSize = n - 1;
  moves += 2;
  let k = 0;
  const e = arr[0];
  moves += 1;

  steps.push({
    d,
    array: [...arr],
    heapSize: newSize,
    holeIndex: 0,
    backupValue: e,
    focusIndex: 0,
    comparingIndices: [],
    arrow: null,
    comparisons,
    moves,
    height,
    phaseLabel: '新堆顶下滤',
    invariantText: `堆规模缩为 ${newSize}，备份新堆顶 e = ${e}，在下标 0 留出空位`,
    caption: `原最大值 ${maxVal} 已移出堆外。备份补位元素 ${e}，准备在每一层遍历它的全部有效孩子（最多 ${d} 个）。`,
    codeLines: [9, 10],
  });

  while (daryChild(k, 1, d) < newSize) {
    const firstChild = daryChild(k, 1, d);
    const lastChild = Math.min(newSize - 1, daryChild(k, d, d));
    const children: number[] = [];
    for (let c = firstChild; c <= lastChild; c++) children.push(c);

    let best = firstChild;
    for (let c = firstChild + 1; c <= lastChild; c++) {
      comparisons += 1;
      if (arr[c] > arr[best]) best = c;
    }
    comparisons += 1;

    if (e < arr[best]) {
      steps.push({
        d,
        array: [...arr],
        heapSize: newSize,
        holeIndex: k,
        backupValue: e,
        focusIndex: k,
        comparingIndices: children,
        arrow: { from: best, to: k, label: `${arr[best]} 上移`, tone: 'teal' },
        comparisons,
        moves,
        height,
        phaseLabel: `比较 ${children.length} 个孩子`,
        invariantText: `在 ${children.length} 个孩子 [${children.join(', ')}] 中花费 ${children.length} 次比较确定最大孩子 A[${best}] = ${arr[best]}`,
        caption: `空位 ${k} 有 ${children.length} 个孩子（下标 ${children.join('、')}）。先在孩子间比较 ${children.length - 1} 次找出最大者 A[${best}] = ${arr[best]}，再与 ${e} 比较 1 次，确认由 ${arr[best]} 上移补位。`,
        codeLines: [11, 12, 13],
      });
      arr[k] = arr[best];
      moves += 1;
      k = best;
    } else {
      steps.push({
        d,
        array: [...arr],
        heapSize: newSize,
        holeIndex: k,
        backupValue: e,
        focusIndex: k,
        comparingIndices: children,
        arrow: null,
        comparisons,
        moves,
        height,
        phaseLabel: '满足堆序',
        invariantText: `最大孩子 A[${best}] = ${arr[best]} <= e = ${e}，下滤停止`,
        caption: `在孩子中选出最大者 A[${best}] = ${arr[best]}，不大于 ${e}，下滤循环提前终止。`,
        codeLines: [11, 12],
      });
      break;
    }
  }

  arr[k] = e;
  moves += 1;
  steps.push({
    d,
    array: [...arr],
    heapSize: newSize,
    holeIndex: null,
    backupValue: null,
    focusIndex: k,
    comparingIndices: [k],
    arrow: null,
    comparisons,
    moves,
    height,
    phaseLabel: '下滤完成',
    invariantText: `e = ${e} 落位于 A[${k}]；全程比较 ${comparisons} 次、移动 ${moves} 次`,
    caption: `下滤结束，${e} 填入空位 A[${k}]。虽然增大分叉度 d 压低了树高，但每层需在 d 个孩子中择优，使得下滤总比较次数随 d 增长，呈现“上山容易、下山难”的权衡。`,
    codeLines: [15],
  });

  return steps;
}
