// Comprehensive deterministic trace verification across ALL 7 exam chapters (Ch 6–9, 12–14)

// Ch 06
import {
  buildBstFromKeys,
  computeInorder,
  generateBstInsertTrace,
  generateBstRemoveTrace,
  generateBstSearchTrace,
} from '../src/chapters/ch06/algorithms/bstOpsTrace';
import {
  buildAvlFromKeys,
  generateAvlInsertTrace,
  generateAvlRemoveTrace,
} from '../src/chapters/ch06/algorithms/avlRebalanceTrace';
import {
  buildFibMetricsTable,
  verifyAllFibDeletions,
} from '../src/chapters/ch06/algorithms/avlFibTrace';

// Ch 07
import {
  buildIntervalTree,
  buildSegmentTree,
  generateIntervalQueryTrace,
  generateSegInsertTrace,
  generateSegQueryTrace,
  INTERVAL_PRESETS,
} from '../src/chapters/ch07/algorithms/stabbingTrace';
import {
  buildRangeTree,
  generateCascadeTrace,
  generateMlstTrace,
  generateVine1DTrace,
  RANGE_2D_PRESETS,
} from '../src/chapters/ch07/algorithms/rangeTreeTrace';
import {
  buildKdTree,
  generateKdQueryTrace,
  KD_SLIDE20_POINTS,
} from '../src/chapters/ch07/algorithms/kdTreeTrace';

// Ch 08
import {
  buildLeftChainData,
  generateSplayTrace,
} from '../src/chapters/ch08/algorithms/splayTrace';
import {
  buildBTreeFromKeys,
  generateBTreeTrace,
} from '../src/chapters/ch08/algorithms/btreeTrace';
import {
  generateRedBlackTrace,
  RB_PRESETS,
  type RBNodeSnap,
} from '../src/chapters/ch08/algorithms/redBlackTrace';
import {
  DEFAULT_SKIPLIST_DATA,
  generateSkipListTrace,
} from '../src/chapters/ch08/algorithms/skipListTrace';

// Ch 09
import {
  buildSeededSnapshot,
  generateHashLazyTrace,
} from '../src/chapters/ch09/algorithms/hashLazyTrace';
import { analyzeModularClock } from '../src/chapters/ch09/algorithms/probingTrace';
import {
  generateCountingSortTrace,
  generateMaxGapTrace,
  generateRadixSortTrace,
} from '../src/chapters/ch09/algorithms/linearHashSortTrace';

// Ch 12
import {
  computeHeapifyStats,
  generateDelMaxTrace,
  generateHeapSortTrace,
  generateInsertTrace,
} from '../src/chapters/ch12/algorithms/binaryHeapTrace';
import {
  buildValidDaryHeap,
  generateDaryTrace,
  generateTournamentTrace,
} from '../src/chapters/ch12/algorithms/tournamentDaryTrace';
import {
  generateLeftistDelMaxTrace,
  generateLeftistInsertTrace,
  generateLeftistMeldTrace,
  LEFTIST_MELD_PRESETS,
  type LeftistNodeSnap,
} from '../src/chapters/ch12/algorithms/leftistHeapTrace';

// Ch 13
import {
  computeNextBasic,
  computeNextImproved,
  generateKmpMatchTrace,
} from '../src/chapters/ch13/algorithms/kmpTrace';
import { generateBmTrace } from '../src/chapters/ch13/algorithms/bmTrace';
import { generateKarpRabinTrace } from '../src/chapters/ch13/algorithms/karpRabinTrace';

// Ch 14
import { generatePartitionTrace } from '../src/chapters/ch14/algorithms/partitionTrace';
import { generateQuickSortTrace } from '../src/chapters/ch14/algorithms/quicksortTrace';
import { generateMajorityTrace } from '../src/chapters/ch14/algorithms/majorityTrace';
import { generateUnionSelectTrace } from '../src/chapters/ch14/algorithms/unionSelectTrace';
import { generateQuickSelectTrace } from '../src/chapters/ch14/algorithms/quickSelectTrace';
import { generateLinearSelectTrace } from '../src/chapters/ch14/algorithms/linearSelectTrace';
import {
  generateShellSortTrace,
  isGOrdered,
  type ShellSeqId,
} from '../src/chapters/ch14/algorithms/shellSortTrace';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
}

function isSorted(arr: number[]): boolean {
  for (let i = 1; i < arr.length; i++) if (arr[i - 1] > arr[i]) return false;
  return true;
}

// =========================================================================
// CHAPTER 6: BST & AVL
// =========================================================================
{
  const bst = buildBstFromKeys([36, 27, 58, 6, 53, 64, 40, 46]);
  const sHit = generateBstSearchTrace(bst, 53);
  assert(sHit.steps[sHit.steps.length - 1].xId !== null, 'Ch06 BST search hit');
  const ins = generateBstInsertTrace(bst, 42);
  const inordAfterIns = computeInorder(ins.finalTree).map((x) => x.key);
  assert(isSorted(inordAfterIns) && inordAfterIns.includes(42), 'Ch06 BST insert preserves order');
  const rem = generateBstRemoveTrace(ins.finalTree, 36); // 2-child root delete!
  const inordAfterRem = computeInorder(rem.finalTree).map((x) => x.key);
  assert(isSorted(inordAfterRem) && !inordAfterRem.includes(36), 'Ch06 BST 2-child root remove');

  // AVL insert & remove balance check
  let avl = buildAvlFromKeys([10, 20, 30, 15, 25, 5, 35, 1, 7, 22]);
  const avlIns = generateAvlInsertTrace(avl, 18);
  avl = avlIns.finalTree;
  for (const nd of Object.values(avl.nodes)) {
    assert(Math.abs(nd.balFac) <= 1, `Ch06 AVL insert balFac violation at ${nd.key}: ${nd.balFac}`);
  }
  const avlRem = generateAvlRemoveTrace(avl, 10);
  for (const nd of Object.values(avlRem.finalTree.nodes)) {
    assert(Math.abs(nd.balFac) <= 1, `Ch06 AVL remove balFac violation at ${nd.key}: ${nd.balFac}`);
  }

  // Fibonacci AVL S(0..5) = 1, 2, 4, 7, 12, 20 & every deletion drops height
  const fibTable = buildFibMetricsTable(5);
  assert(
    JSON.stringify(fibTable.map((r) => r.minNodes)) === JSON.stringify([1, 2, 4, 7, 12, 20]),
    'Ch06 fibAVL S(0..5) mismatch',
  );
  const checks = verifyAllFibDeletions(4);
  assert(checks.length === 12 && checks.every((c) => c.droppedByOne), 'Ch06 fibAVL(4) every deletion drops height');
  console.log('✓ Chapter 06 (BST & AVL) verified');
}

// =========================================================================
// CHAPTER 7: Search Tree Applications
// =========================================================================
{
  const slideIntervals = INTERVAL_PRESETS[0].intervals;
  const intTree = buildIntervalTree(slideIntervals);
  const segTree = buildSegmentTree(slideIntervals);
  for (const qx of [2.5, 5.5, 8.5, 11.5]) {
    const brute = slideIntervals.filter((s) => s.l <= qx && qx <= s.r).map((s) => s.id).sort();
    const itTrace = generateIntervalQueryTrace(intTree, qx);
    const itAns = [...itTrace[itTrace.length - 1].hitIds].sort();
    assert(JSON.stringify(itAns) === JSON.stringify(brute), `Ch07 IntervalTree qx=${qx} mismatch`);

    const stTrace = generateSegQueryTrace(segTree, qx);
    const stAns = [...stTrace[stTrace.length - 1].hitIds].sort();
    assert(JSON.stringify(stAns) === JSON.stringify(brute), `Ch07 SegmentTree qx=${qx} mismatch`);
  }
  const segIns = generateSegInsertTrace(segTree, slideIntervals[0]);
  assert(segIns.length > 0, 'Ch07 SegmentTree insert trace non-empty');

  const slidePts = RANGE_2D_PRESETS[0].points;
  const rt = buildRangeTree(slidePts);
  const v1 = generateVine1DTrace(rt, 18, 72);
  assert(v1.length > 0, 'Ch07 RangeTree 1D vine non-empty');
  const mlst = generateMlstTrace(rt, { x1: 18, x2: 72, y1: 20, y2: 75 });
  const casc = generateCascadeTrace(rt, { x1: 18, x2: 72, y1: 20, y2: 75 });
  const brute2d = slidePts.filter(
    (p) => p.x > 18 && p.x <= 72 && p.y > 20 && p.y <= 75,
  ).map((p) => p.id).sort();
  const mlstAns = mlst[mlst.length - 1].hitPoints.map((p) => p.id).sort();
  const cascAns = casc[casc.length - 1].hitPoints.map((p) => p.id).sort();
  assert(JSON.stringify(mlstAns) === JSON.stringify(brute2d), 'Ch07 MLST mismatch');
  assert(JSON.stringify(cascAns) === JSON.stringify(brute2d), 'Ch07 Fractional Cascading mismatch');

  const kd = buildKdTree(KD_SLIDE20_POINTS);
  const rect = { x1: 22, x2: 78, y1: 20, y2: 72 };
  const kdPlain = generateKdQueryTrace(kd, rect, false);
  const kdBbox = generateKdQueryTrace(kd, rect, true);
  const bruteKd = KD_SLIDE20_POINTS.filter(
    (p) => p.x >= rect.x1 && p.x <= rect.x2 && p.y >= rect.y1 && p.y <= rect.y2,
  ).map((p) => p.id).sort();
  const plainAns = kdPlain[kdPlain.length - 1].hitPoints.map((p) => p.id).sort();
  const bboxAns = kdBbox[kdBbox.length - 1].hitPoints.map((p) => p.id).sort();
  assert(JSON.stringify(plainAns) === JSON.stringify(bruteKd), 'Ch07 kdTree plain mismatch');
  assert(JSON.stringify(bboxAns) === JSON.stringify(bruteKd), 'Ch07 kdTree bbox mismatch');
  console.log('✓ Chapter 07 (Interval, Segment, Range, kd-Tree) verified');
}

// =========================================================================
// CHAPTER 8: Splay, B-Tree, Red-Black Tree & SkipList
// =========================================================================
{
  // Splay: Double vs Single on left-skewed chain 1..8
  const chain = buildLeftChainData(8);
  const dbl = generateSplayTrace(chain, [{ type: 'search', key: 1 }], 'double');
  const sgl = generateSplayTrace(chain, [{ type: 'search', key: 1 }], 'single');
  const dblLast = dbl.steps[dbl.steps.length - 1];
  const sglLast = sgl.steps[sgl.steps.length - 1];
  assert(dblLast.treeHeight < sglLast.treeHeight, `Ch08 Splay double (${dblLast.treeHeight}) should fold shorter than single (${sglLast.treeHeight})`);

  // B-Tree order 3, 4, 5 insert & remove
  for (const order of [3, 4, 5] as const) {
    let bt = buildBTreeFromKeys(order, [10, 20, 30, 40, 50, 60, 70, 80, 90, 15, 25, 35]);
    const btIns = generateBTreeTrace(bt, { type: 'insert', key: 27 });
    bt = btIns.finalData;
    const btRem = generateBTreeTrace(bt, { type: 'remove', key: 40 });
    bt = btRem.finalData;
    const lastStep = btRem.steps[btRem.steps.length - 1];
    assert(lastStep.totalKeys === 12, `Ch08 B-Tree(${order}) key count mismatch: ${lastStep.totalKeys}`);
  }

  // Red-Black Tree: verify ALL 4 RB rules on every preset!
  const verifyRB = (nodes: RBNodeSnap[], rootId: number | null, label: string) => {
    if (rootId === null) return;
    const map = new Map(nodes.map((n) => [n.id, n]));
    const root = map.get(rootId)!;
    assert(root.color === 'B', `Ch08 RB (${label}) root must be Black`);
    const check = (id: number | null, minK: number, maxK: number): number => {
      if (id === null) return 1;
      const nd = map.get(id)!;
      assert(nd.key > minK && nd.key < maxK, `Ch08 RB (${label}) BST order violation at ${nd.key}`);
      if (nd.color === 'R') {
        if (nd.lcId !== null) assert(map.get(nd.lcId)!.color === 'B', `Ch08 RB (${label}) double red left at ${nd.key}`);
        if (nd.rcId !== null) assert(map.get(nd.rcId)!.color === 'B', `Ch08 RB (${label}) double red right at ${nd.key}`);
      }
      const lb = check(nd.lcId, minK, nd.key);
      const rb = check(nd.rcId, nd.key, maxK);
      assert(lb === rb, `Ch08 RB (${label}) black-height mismatch at ${nd.key}: ${lb} vs ${rb}`);
      return lb + (nd.color === 'B' ? 1 : 0);
    };
    check(rootId, -Infinity, Infinity);
  };

  for (const preset of RB_PRESETS) {
    const res = generateRedBlackTrace(preset.initialTree, preset.op);
    const last = res.steps[res.steps.length - 1];
    verifyRB(last.nodes, last.rootId, preset.id);
    if (preset.op.type === 'insert') {
      assert(last.rotationsCount <= 2, `Ch08 RB insert (${preset.id}) exceeded 2 rotations: ${last.rotationsCount}`);
    } else {
      assert(last.rotationsCount <= 3, `Ch08 RB remove (${preset.id}) exceeded 3 rotations: ${last.rotationsCount}`);
    }
  }

  // SkipList search / insert / remove
  const slIns = generateSkipListTrace(DEFAULT_SKIPLIST_DATA, {
    type: 'insert',
    key: 11,
    heightMode: 'manual',
    manualHeight: 3,
  });
  assert(slIns.finalData.entries.some((e) => e.key === 11), 'Ch08 SkipList insert');
  assert(isSorted(slIns.finalData.entries.map((e) => e.key)), 'Ch08 SkipList stays sorted');
  const slRem = generateSkipListTrace(slIns.finalData, { type: 'remove', key: 8 });
  assert(!slRem.finalData.entries.some((e) => e.key === 8), 'Ch08 SkipList remove');
  console.log('✓ Chapter 08 (Splay, B-Tree, Red-Black, SkipList) verified');
}

// =========================================================================
// CHAPTER 9: HashTable, Probing & Linear Hash Sorting
// =========================================================================
{
  const seeded = buildSeededSnapshot(11, [14, 25, 36, 5]);
  const htRes = generateHashLazyTrace(seeded, [
    { type: 'remove', key: 25 },
    { type: 'get', key: 36 },
    { type: 'put', key: 47 },
  ]);
  const htLast = htRes.steps[htRes.steps.length - 1];
  assert(htLast.N <= htLast.U && htLast.U * 2 <= htLast.M, 'Ch09 HashTable load invariant');

  // 4k+3 vs 4k+1 modular clock theorem
  for (const p of [7, 11, 19, 23]) {
    const clk = analyzeModularClock(p);
    assert(clk.modType === 'prime-4k3' && clk.collisionResidues.length === 0 && clk.coveredCount === p, `Ch09 4k+3 prime ${p}`);
  }
  for (const p of [5, 13, 17]) {
    const clk = analyzeModularClock(p);
    assert(clk.modType === 'prime-4k1' && clk.collisionResidues.length > 0 && clk.fourK1Proof !== null, `Ch09 4k+1 prime ${p}`);
  }

  // MaxGap, CountingSort, RadixSort
  const mg = generateMaxGapTrace([3, 19, 7, 12, 2, 25, 10]);
  assert(mg[mg.length - 1].bestGap?.size === 7, `Ch09 MaxGap expected 7, got ${mg[mg.length - 1].bestGap?.size}`);
  const cs = generateCountingSortTrace([4, 2, 2, 5, 1, 4, 0, 2], 'backward');
  const csOut = cs[cs.length - 1].output.map((x) => x!.value);
  assert(isSorted(csOut), 'Ch09 CountingSort sorted');
  const rs = generateRadixSortTrace([329, 457, 657, 839, 436, 720, 355]);
  assert(isSorted(rs[rs.length - 1].array), 'Ch09 RadixSort sorted');
  console.log('✓ Chapter 09 (HashTable, 4k+3 Clock, MaxGap/Counting/Radix) verified');
}

// =========================================================================
// CHAPTER 12: Priority Queues
// =========================================================================
{
  const asc15 = Array.from({ length: 15 }, (_, i) => i + 1);
  const stats = computeHeapifyStats(asc15);
  assert(stats.floyd.comparisons <= stats.naive.comparisons, 'Ch12 Floyd beats Naive on ascending input');
  const hs = generateHeapSortTrace([3, 1, 6, 2, 9, 7, 4, 8, 5]);
  assert(isSorted(hs[hs.length - 1].array), 'Ch12 HeapSort sorted');
  const insH = generateInsertTrace([9, 8, 6, 5, 7, 3, 4], 12);
  assert(insH[insH.length - 1].array[0] === 12, 'Ch12 Heap insert max');
  const delH = generateDelMaxTrace([12, 9, 6, 8, 7, 3, 4, 5]);
  assert(delH[delH.length - 1].array[0] === 9, 'Ch12 Heap delMax');

  // Tournament Winner vs Loser
  const trn = generateTournamentTrace([4, 1, 8, 7, 5, 3, 2, 6]);
  const trnLast = trn[trn.length - 1];
  assert(JSON.stringify(trnLast.output) === JSON.stringify([8, 7, 6, 5, 4, 3, 2, 1]), 'Ch12 Tournament output');
  assert(trnLast.loserNodesVisited < trnLast.winnerNodesVisited, 'Ch12 Loser tree visits fewer nodes than Winner tree');

  // d-ary Heap
  const dh = buildValidDaryHeap([10, 40, 20, 70, 30, 50, 80, 60, 15, 25], 3);
  assert(dh[0] === 80, 'Ch12 buildValidDaryHeap max at root');
  const dTrUp = generateDaryTrace(3, 'siftUp');
  const dLastUp = dTrUp.steps[dTrUp.steps.length - 1];
  assert(dLastUp.array[0] === Math.max(...dLastUp.array.slice(0, dLastUp.heapSize)), 'Ch12 d-ary siftUp max at root');
  const dTrDown = generateDaryTrace(3, 'siftDown');
  const dLastDown = dTrDown.steps[dTrDown.steps.length - 1];
  assert(dLastDown.array[0] === Math.max(...dLastDown.array.slice(0, dLastDown.heapSize)), 'Ch12 d-ary siftDown max at root');

  // Leftist Heap: verify heap order & NPL leftist property!
  const verifyLeftist = (nd: LeftistNodeSnap | null, label: string): number => {
    if (!nd) return 0;
    const nl = verifyLeftist(nd.left, label);
    const nr = verifyLeftist(nd.right, label);
    if (nd.left) assert(nd.val >= nd.left.val, `Ch12 Leftist (${label}) heap order left`);
    if (nd.right) assert(nd.val >= nd.right.val, `Ch12 Leftist (${label}) heap order right`);
    assert(nl >= nr, `Ch12 Leftist (${label}) left-leaning violated at ${nd.val}: ${nl} < ${nr}`);
    assert(nd.npl === nr + 1, `Ch12 Leftist (${label}) npl mismatch at ${nd.val}`);
    return nd.npl;
  };
  for (const p of LEFTIST_MELD_PRESETS) {
    const tr = generateLeftistMeldTrace(p.id);
    verifyLeftist(tr[tr.length - 1].treeA, `meld:${p.id}`);
  }
  const lIns = generateLeftistInsertTrace(16);
  verifyLeftist(lIns[lIns.length - 1].treeA, 'insert:16');
  const lDel = generateLeftistDelMaxTrace();
  verifyLeftist(lDel[lDel.length - 1].treeA, 'delMax');
  console.log('✓ Chapter 12 (BinaryHeap, Tournament, d-ary, LeftistHeap) verified');
}

// =========================================================================
// CHAPTER 13: Strings (KMP, Boyer-Moore, Karp-Rabin)
// =========================================================================
{
  assert(
    JSON.stringify(computeNextBasic(Array.from('MAMAMMIA'))) === JSON.stringify([-1, 0, 0, 1, 2, 3, 1, 0]),
    'Ch13 KMP raw next(MAMAMMIA)',
  );
  assert(
    JSON.stringify(computeNextImproved(Array.from('MAMAMMIA'))) === JSON.stringify([-1, 0, -1, 0, -1, 3, 1, 0]),
    'Ch13 KMP improved next(MAMAMMIA)',
  );
  assert(
    JSON.stringify(computeNextImproved(Array.from('00001'))) === JSON.stringify([-1, -1, -1, -1, 3]),
    'Ch13 KMP improved next(00001)',
  );

  const kmpText = '000100001';
  const kmpPat = '00001';
  for (const v of ['bf', 'kmp', 'kmp-improved'] as const) {
    const tr = generateKmpMatchTrace(kmpText, kmpPat, v);
    const last = tr[tr.length - 1];
    assert(last.phase === 'found' && last.align === 4, `Ch13 ${v} match index expected 4`);
    if (v !== 'bf') {
      assert(last.kAfter <= 2 * kmpText.length, `Ch13 KMP potential 2i-j exceeded 2n: ${last.kAfter}`);
    }
  }

  // Boyer-Moore
  const bm1 = generateBmTrace('鱼戏莲叶东鱼戏莲叶西鱼戏莲叶北', '鱼戏莲叶北', 'bm-bc-gs');
  assert(bm1[bm1.length - 1].phase === 'found' && bm1[bm1.length - 1].align === 10, 'Ch13 BM Chinese match');
  const bmBcWorst = generateBmTrace('0000000000000', '10000', 'bm-bc');
  const bmGsWorst = generateBmTrace('0000000000000', '10000', 'bm-bc-gs');
  assert(
    bmGsWorst[bmGsWorst.length - 1].comparisons < bmBcWorst[bmBcWorst.length - 1].comparisons,
    'Ch13 BM BC+GS should beat BC-only on binary worst case',
  );

  // Karp-Rabin Slide 64 exact spurious hit check!
  const kr = generateKarpRabinTrace('27182818284590452', '18284', 97);
  const krLast = kr[kr.length - 1];
  assert(krLast.phase === 'found' && krLast.windowStart === 6, `Ch13 KR expected match at 6, got ${krLast.windowStart}`);
  assert(krLast.spuriousHits >= 1, 'Ch13 KR Slide 64 should record spurious hit 71828 % 97 == 48');
  console.log('✓ Chapter 13 (KMP, Boyer-Moore, Karp-Rabin) verified');
}

// =========================================================================
// CHAPTER 14: Sorting & Selection
// =========================================================================
{
  const slide8 = [6, 3, 8, 2, 5, 9, 4, 5, 1, 7];
  const lug = generatePartitionTrace(slide8, 'LUG', 0);
  const lastLug = lug[lug.length - 1];
  assert(
    JSON.stringify(lastLug.items.map((x) => x!.value)) === JSON.stringify([1, 3, 5, 2, 5, 4, 6, 9, 8, 7]),
    'Ch14 LUG Slide 8',
  );
  assert(lastLug.items[2]!.tag === 'b' && lastLug.items[4]!.tag === 'a', 'Ch14 LUG 5a/5b instability');

  const allEq = [5, 5, 5, 5, 5, 5, 5, 5];
  assert(generatePartitionTrace(allEq, 'LUG', 0).at(-1)!.finalPivotIndex === 0, 'Ch14 LUG all-equal');
  assert(generatePartitionTrace(allEq, 'DUP', 0).at(-1)!.finalPivotIndex === 4, 'Ch14 DUP all-equal');

  const rev16 = [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  const sed = generateQuickSortTrace(rev16, 'sedgewick', 'worst');
  const nav = generateQuickSortTrace(rev16, 'naive', 'worst');
  assert(isSorted(sed.at(-1)!.array) && sed.at(-1)!.peakStackSize < nav.at(-1)!.peakStackSize, 'Ch14 QuickSort Sedgewick');

  assert(generateMajorityTrace([3, 5, 3, 2, 3, 3, 1, 3, 3]).at(-1)!.isMajority === true, 'Ch14 Majority true');
  assert(generateMajorityTrace([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5]).at(-1)!.isMajority === false, 'Ch14 Majority false');

  const A = [1, 2, 4, 6, 8, 9, 10, 12, 13, 16, 18, 19, 22, 25];
  const B = [1, 3, 5, 6, 7, 9, 11, 14, 15, 17, 18, 20, 21, 22, 23, 24, 26];
  const merged = [...A, ...B].sort((x, y) => x - y);
  for (let k = 0; k < merged.length; k++) {
    assert(generateUnionSelectTrace(A, B, k, true).at(-1)!.result === merged[k], `Ch14 unionSelect k=${k}`);
  }

  const selArr = [29, 12, 44, 7, 31, 18, 5, 40, 22, 15, 36, 9, 27, 3, 48, 19, 33, 11, 25, 42, 14, 38, 8, 21, 30];
  const selSorted = [...selArr].sort((a, b) => a - b);
  for (const k of [0, 12, selArr.length - 1]) {
    const qsLast = generateQuickSelectTrace(selArr, k, 'random').at(-1)!;
    assert(qsLast.array[qsLast.mi] === selSorted[k], `Ch14 quickSelect k=${k}`);
    assert(generateLinearSelectTrace(selArr, k, 5).at(-1)!.result === selSorted[k], `Ch14 linearSelect k=${k}`);
  }

  const worstShell = [11, 4, 14, 3, 10, 0, 15, 1, 9, 6, 8, 7, 13, 2, 12, 5];
  for (const seqId of ['shell', 'ps', 'pratt', 'sedgewick'] as ShellSeqId[]) {
    const tr = generateShellSortTrace(worstShell, seqId);
    assert(isSorted(tr.at(-1)!.array), `Ch14 ShellSort ${seqId}`);
    const completed: number[] = [];
    for (const st of tr) {
      if (st.phase === 'pass-end') {
        completed.push(st.d);
        for (const g of completed) assert(isGOrdered(st.array, g), `Ch14 Theorem K ${seqId}`);
      }
    }
  }
  console.log('✓ Chapter 14 (Sorting & Selection) verified');
}

console.log('\nALL 7 CHAPTERS (26 MODULES) TRACE ENGINE INVARIANTS PASSED!');
