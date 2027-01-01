export type LeftistMode = 'meld' | 'insert' | 'delMax';

export interface LeftistNodeSnap {
  id: string;
  val: number;
  npl: number;
  origin: 'A' | 'B' | 'new';
  left: LeftistNodeSnap | null;
  right: LeftistNodeSnap | null;
}

export interface LeftistStep {
  /** Primary tree (Heap A or merged tree so far) */
  treeA: LeftistNodeSnap | null;
  /** Secondary residual tree (Heap B waiting to merge), or null once attached */
  treeB: LeftistNodeSnap | null;
  /** Label above Tree A and Tree B */
  labelA: string;
  labelB: string;
  /** Node id currently visited by pointer `a` */
  activeNodeId: string | null;
  /** Node ids on the highlighted rightmost spine of treeA */
  spineAIds: string[];
  /** Node ids on the highlighted rightmost spine of treeB */
  spineBIds: string[];
  /** Node id that was just flipped (left/right children swapped) */
  flippedNodeId: string | null;
  /** Node id whose npl was just updated */
  nplUpdatedNodeId: string | null;
  /** Visual cue when swapping a->rc with b or attaching b */
  mergeAction: 'none' | 'swap-roots' | 'swap-rc-b' | 'attach-b' | 'flip' | 'update-npl' | 'detach-root';
  /** Extracted max value when in delMax mode */
  extractedMax: number | null;
  phase: 'init' | 'phase1' | 'phase2' | 'done';
  phaseLabel: string;
  invariantText: string;
  caption: string;
  codeLines: number[];
}

export const LEFTIST_MELD_CODE: string[] = [
  'template <typename T> BNP<T> meld(BNP<T> a, BNP<T> b) {',
  '  if (!a) return b;  if (!b) return a;',
  '  if (*a < *b) swap(a, b);           // 确保 a 为较大堆顶',
  '  for (; a->rc; a = a->rc)           // 阶段一：沿右侧链二路归并',
  '    if (*(a->rc) < *b) {             // 仅当右孩子小于 b 时接入 b',
  '      b->parent = a; swap(a->rc, b); // 原右子堆转入 b 继续归并',
  '    }',
  '  (a->rc = b)->parent = a;           // 将残余 b 直接挂接至藤尾',
  '  for (; a; a->npl = NPL(a->rc) + 1, b = a, a = a->parent) {',
  '    if (NPL(a->lc) < NPL(a->rc))     // 阶段二：自底向上回溯修正',
  '      swap(a->lc, a->rc);            // 翻转左右子树恢复左倾性',
  '  }',
  '  return b;',
  '}',
];

export const LEFTIST_INSERT_CODE: string[] = [
  'template <typename T> void LeftHeap<T>::insert(T e) {',
  '  // 将单元素封装为 npl = 1 的单节点左式堆，直接与原堆融合',
  '  _root = meld(_root, new BinNode<T>(e, nullptr, nullptr, nullptr, 1));',
  '  _size++;',
  '}',
];

export const LEFTIST_DELMAX_CODE: string[] = [
  'template <typename T> T LeftHeap<T>::delMax() {',
  '  BNP<T> lHeap = _root->lc; if (lHeap) lHeap->parent = nullptr;',
  '  BNP<T> rHeap = _root->rc; if (rHeap) rHeap->parent = nullptr;',
  '  T e = _root->data; delete _root; _size--;',
  '  _root = meld(lHeap, rHeap);        // 摘除堆顶后融合左右子堆',
  '  return e;',
  '}',
];

interface MutableNode {
  id: string;
  val: number;
  npl: number;
  origin: 'A' | 'B' | 'new';
  left: MutableNode | null;
  right: MutableNode | null;
  parent: MutableNode | null;
}

function makeNode(
  id: string,
  val: number,
  origin: 'A' | 'B' | 'new',
  left: MutableNode | null = null,
  right: MutableNode | null = null,
): MutableNode {
  const nplL = left ? left.npl : 0;
  const nplR = right ? right.npl : 0;
  const node: MutableNode = {
    id,
    val,
    npl: Math.min(nplL, nplR) + 1,
    origin,
    left,
    right,
    parent: null,
  };
  if (left) left.parent = node;
  if (right) right.parent = node;
  return node;
}

function cloneSnap(node: MutableNode | null): LeftistNodeSnap | null {
  if (!node) return null;
  return {
    id: node.id,
    val: node.val,
    npl: node.npl,
    origin: node.origin,
    left: cloneSnap(node.left),
    right: cloneSnap(node.right),
  };
}

function rightSpineIds(root: MutableNode | null): string[] {
  const ids: string[] = [];
  let cur = root;
  while (cur) {
    ids.push(cur.id);
    cur = cur.right;
  }
  return ids;
}

function nplOf(node: MutableNode | null): number {
  return node ? node.npl : 0;
}

export interface LeftistPreset {
  id: string;
  label: string;
  description: string;
  build: () => { a: MutableNode; b: MutableNode };
}

export const LEFTIST_MELD_PRESETS: LeftistPreset[] = [
  {
    id: 'slide-p55',
    label: '经典示例：A(17,13,6,12) ⊕ B(15,10,8)',
    description: '对应讲义第 12-E3 节完整演示，包含两次右侧链切换与两次回溯翻转',
    build: () => ({
      a: makeNode(
        'a17',
        17,
        'A',
        makeNode('a13', 13, 'A', makeNode('a6', 6, 'A'), null),
        makeNode('a12', 12, 'A'),
      ),
      b: makeNode(
        'b15',
        15,
        'B',
        makeNode('b10', 10, 'B'),
        makeNode('b8', 8, 'B'),
      ),
    }),
  },
  {
    id: 'deep-merge',
    label: '多层交错：A(25 根, 6 节点) ⊕ B(22 根, 4 节点)',
    description: '更大规模的左右两堆融合，直观展示左侧子堆整体跟随不动的特点',
    build: () => ({
      a: makeNode(
        'a25',
        25,
        'A',
        makeNode('a20', 20, 'A', makeNode('a14', 14, 'A', makeNode('a5', 5, 'A'), null), makeNode('a11', 11, 'A')),
        makeNode('a18', 18, 'A', makeNode('a9', 9, 'A'), null),
      ),
      b: makeNode(
        'b22',
        22,
        'B',
        makeNode('b16', 16, 'B', makeNode('b7', 7, 'B'), null),
        makeNode('b12', 12, 'B'),
      ),
    }),
  },
  {
    id: 'tail-attach',
    label: '藤尾直挂：A(30 根) ⊕ B(14 根)',
    description: 'B 堆顶小于 A 右侧链全部节点，直接挂接至藤尾后触发回溯翻转',
    build: () => ({
      a: makeNode(
        'a30',
        30,
        'A',
        makeNode('a24', 24, 'A', makeNode('a12', 12, 'A'), makeNode('a10', 10, 'A')),
        makeNode('a19', 19, 'A'),
      ),
      b: makeNode(
        'b14',
        14,
        'B',
        makeNode('b11', 11, 'B'),
        makeNode('b6', 6, 'B'),
      ),
    }),
  },
];

function buildDefaultBaseHeap(): MutableNode {
  // Resulting heap of slide p.57 L: 17(15(10, 12(8)), 13(6))
  return makeNode(
    'n17',
    17,
    'A',
    makeNode('n15', 15, 'A', makeNode('n10', 10, 'A'), makeNode('n12', 12, 'A', makeNode('n8', 8, 'A'), null)),
    makeNode('n13', 13, 'A', makeNode('n6', 6, 'A'), null),
  );
}

/**
 * Core iterative meld trace generator matching `PQ_Leftheap_meld.iterative.h`.
 */
function runMeldTrace(
  steps: LeftistStep[],
  rootA: MutableNode | null,
  rootB: MutableNode | null,
  labelA: string,
  labelB: string,
  extractedMax: number | null,
) {
  if (!rootA) {
    steps.push({
      treeA: cloneSnap(rootB),
      treeB: null,
      labelA: '融合结果',
      labelB: '',
      activeNodeId: rootB ? rootB.id : null,
      spineAIds: rightSpineIds(rootB),
      spineBIds: [],
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'none',
      extractedMax,
      phase: 'done',
      phaseLabel: '退化返回',
      invariantText: '左堆为空，直接返回另一侧左式堆',
      caption: '其中一棵堆为空，融合操作直接返回非空的那一棵左式堆。',
      codeLines: [2],
    });
    return;
  }
  if (!rootB) {
    steps.push({
      treeA: cloneSnap(rootA),
      treeB: null,
      labelA: '融合结果',
      labelB: '',
      activeNodeId: rootA.id,
      spineAIds: rightSpineIds(rootA),
      spineBIds: [],
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'none',
      extractedMax,
      phase: 'done',
      phaseLabel: '退化返回',
      invariantText: '右堆为空，直接返回左侧左式堆',
      caption: '其中一棵堆为空，融合操作直接返回非空的那一棵左式堆。',
      codeLines: [2],
    });
    return;
  }

  let a: MutableNode = rootA;
  let b: MutableNode = rootB;

  // Compare roots
  if (a.val < b.val) {
    const tmp = a;
    a = b;
    b = tmp;
    steps.push({
      treeA: cloneSnap(a),
      treeB: cloneSnap(b),
      labelA: `主堆 a（堆顶 ${a.val}）`,
      labelB: `待并入 b（堆顶 ${b.val}）`,
      activeNodeId: a.id,
      spineAIds: rightSpineIds(a),
      spineBIds: rightSpineIds(b),
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'swap-roots',
      extractedMax,
      phase: 'phase1',
      phaseLabel: '阶段一：确定较大堆顶',
      invariantText: `因原堆顶 ${b.val} < ${a.val}，交换两者角色，使 a 指向较大堆顶 ${a.val}`,
      caption: `比较两堆的根节点：${a.val} 更大，因此以 ${a.val} 所在堆作为主堆 a，另一堆作为待并入堆 b，随后沿右侧链做二路归并。`,
      codeLines: [3],
    });
  } else {
    steps.push({
      treeA: cloneSnap(a),
      treeB: cloneSnap(b),
      labelA: `${labelA}（主堆 a）`,
      labelB: `${labelB}（待并入 b）`,
      activeNodeId: a.id,
      spineAIds: rightSpineIds(a),
      spineBIds: rightSpineIds(b),
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'none',
      extractedMax,
      phase: 'phase1',
      phaseLabel: '阶段一：沿右侧链归并',
      invariantText: `堆顶 ${a.val} >= ${b.val}，以 ${a.val} 为新堆根，左子堆整体不动，沿右侧链向下推进`,
      caption: `比较两个堆顶：${a.val} 不小于 ${b.val}，所以 ${a.val} 确定成为最终的堆顶，它的左子堆完全不需要拆动。接下来把 ${a.val} 的右侧链与 b 堆做二路归并。`,
      codeLines: [3, 4],
    });
  }

  const head = a;
  head.parent = null;

  // Phase 1: iterative merge down rightmost spine
  while (a.right !== null) {
    const rc = a.right;
    if (rc.val < b.val) {
      const oldRc = rc;
      const incomingB = b;

      steps.push({
        treeA: cloneSnap(head),
        treeB: cloneSnap(b),
        labelA: '主堆（沿右侧链推进）',
        labelB: `待并入子堆 b（根 ${b.val}）`,
        activeNodeId: a.id,
        spineAIds: rightSpineIds(head),
        spineBIds: rightSpineIds(b),
        flippedNodeId: null,
        nplUpdatedNodeId: null,
        mergeAction: 'swap-rc-b',
        extractedMax,
        phase: 'phase1',
        phaseLabel: `阶段一：接入 b(${b.val})`,
        invariantText: `当前节点 a = ${a.val} 的右孩子 ${oldRc.val} < b(${incomingB.val})，交换 a->rc 与 b`,
        caption: `考察主堆右侧链节点 ${a.val}：它的右孩子是 ${oldRc.val}，小于待并入堆顶 ${incomingB.val}。因此让 ${incomingB.val}（连同它的左子堆）接入为 ${a.val} 的新右孩子，而原来的 ${oldRc.val} 转为新的待并入堆 b。`,
        codeLines: [4, 5, 6],
      });

      incomingB.parent = a;
      oldRc.parent = null;
      a.right = incomingB;
      b = oldRc;

      steps.push({
        treeA: cloneSnap(head),
        treeB: cloneSnap(b),
        labelA: '主堆（已接入节点）',
        labelB: `待并入子堆 b（根 ${b.val}）`,
        activeNodeId: a.right.id,
        spineAIds: rightSpineIds(head),
        spineBIds: rightSpineIds(b),
        flippedNodeId: null,
        nplUpdatedNodeId: null,
        mergeAction: 'none',
        extractedMax,
        phase: 'phase1',
        phaseLabel: `阶段一：推进至 ${a.right.val}`,
        invariantText: `${a.val} 的右孩子已换为 ${a.right.val}，指针 a 下移一层继续与 b(${b.val}) 归并`,
        caption: `交换完成，指针 a 沿右侧链向下推进到 ${a.right.val}，继续把它的右孩子与剩余子堆 b(${b.val}) 比较。`,
        codeLines: [4],
      });
    } else {
      steps.push({
        treeA: cloneSnap(head),
        treeB: cloneSnap(b),
        labelA: '主堆（沿右侧链推进）',
        labelB: `待并入子堆 b（根 ${b.val}）`,
        activeNodeId: a.right.id,
        spineAIds: rightSpineIds(head),
        spineBIds: rightSpineIds(b),
        flippedNodeId: null,
        nplUpdatedNodeId: null,
        mergeAction: 'none',
        extractedMax,
        phase: 'phase1',
        phaseLabel: `阶段一：保持 ${rc.val}`,
        invariantText: `当前节点 ${a.val} 的右孩子 ${rc.val} >= b(${b.val})，无需切换，指针 a 直接下移至 ${rc.val}`,
        caption: `考察 ${a.val} 的右孩子 ${rc.val}：它不小于待并入堆顶 ${b.val}，保持当前连接不动，指针 a 沿右侧链直接步进到 ${rc.val}。`,
        codeLines: [4, 5],
      });
    }
    a = a.right;
  }

  // Attach residual b at the end of right spine
  a.right = b;
  b.parent = a;

  steps.push({
    treeA: cloneSnap(head),
    treeB: null,
    labelA: '合并后的树（待回溯修正左倾性）',
    labelB: '',
    activeNodeId: a.id,
    spineAIds: rightSpineIds(head),
    spineBIds: [],
    flippedNodeId: null,
    nplUpdatedNodeId: null,
    mergeAction: 'attach-b',
    extractedMax,
    phase: 'phase1',
    phaseLabel: '阶段一完成：藤尾直挂',
    invariantText: `节点 ${a.val} 的右孩子已空，直接将残余堆 b(${b.val}) 挂接为 ${a.val} 的右子堆`,
    caption: `右侧链已走到末端节点 ${a.val}（其右孩子为空），直接把剩余的子堆 ${b.val} 整体挂接在 ${a.val} 的右侧。此时整棵树已经满足堆序性，接下来进入阶段二，自底向上回溯更新 npl 并修正左倾性。`,
    codeLines: [8],
  });

  // Phase 2: backtrack up the right spine, flipping if NPL(lc) < NPL(rc) and updating npl
  let cur: MutableNode | null = a;
  while (cur !== null) {
    const leftNpl = nplOf(cur.left);
    const rightNpl = nplOf(cur.right);

    if (leftNpl < rightNpl) {
      const prevLeftLabel = cur.left ? String(cur.left.val) : '空';
      const prevRightLabel = cur.right ? String(cur.right.val) : '空';
      const tmp = cur.left;
      cur.left = cur.right;
      cur.right = tmp;
      const newNpl = nplOf(cur.right) + 1;
      cur.npl = newNpl;

      steps.push({
        treeA: cloneSnap(head),
        treeB: null,
        labelA: '阶段二：回溯翻转与更新 npl',
        labelB: '',
        activeNodeId: cur.id,
        spineAIds: rightSpineIds(head),
        spineBIds: [],
        flippedNodeId: cur.id,
        nplUpdatedNodeId: cur.id,
        mergeAction: 'flip',
        extractedMax,
        phase: 'phase2',
        phaseLabel: `回溯节点 ${cur.val}：翻转（flip）`,
        invariantText: `原左孩子(${prevLeftLabel}) npl=${leftNpl} < 原右孩子(${prevRightLabel}) npl=${rightNpl}，执行左右子树翻转，更新 npl(${cur.val}) = ${newNpl}`,
        caption: `回溯至节点 ${cur.val}：发现左子堆的 npl（${leftNpl}）小于右子堆的 npl（${rightNpl}），违背了左倾性。立即翻转它的左右子树（此举绝不破坏堆序性），并更新 npl(${cur.val}) = npl(右孩子) + 1 = ${newNpl}。`,
        codeLines: [9, 10, 11],
      });
    } else {
      const newNpl = rightNpl + 1;
      cur.npl = newNpl;

      steps.push({
        treeA: cloneSnap(head),
        treeB: null,
        labelA: '阶段二：回溯检查与更新 npl',
        labelB: '',
        activeNodeId: cur.id,
        spineAIds: rightSpineIds(head),
        spineBIds: [],
        flippedNodeId: null,
        nplUpdatedNodeId: cur.id,
        mergeAction: 'update-npl',
        extractedMax,
        phase: 'phase2',
        phaseLabel: `回溯节点 ${cur.val}：保持左倾`,
        invariantText: `左孩子 npl=${leftNpl} >= 右孩子 npl=${rightNpl}，已满足左倾，更新 npl(${cur.val}) = ${newNpl}`,
        caption: `回溯至节点 ${cur.val}：左子堆 npl（${leftNpl}）不小于右子堆 npl（${rightNpl}），无需翻转，直接更新 npl(${cur.val}) = ${rightNpl} + 1 = ${newNpl} 并继续向上。`,
        codeLines: [9, 10],
      });
    }

    cur = cur.parent;
  }

  steps.push({
    treeA: cloneSnap(head),
    treeB: null,
    labelA: '融合后的左式堆',
    labelB: '',
    activeNodeId: head.id,
    spineAIds: rightSpineIds(head),
    spineBIds: [],
    flippedNodeId: null,
    nplUpdatedNodeId: null,
    mergeAction: 'none',
    extractedMax,
    phase: 'done',
    phaseLabel: '融合完成',
    invariantText: `新堆顶为 ${head.val}，右侧链长度 npl(root) = ${head.npl}，堆序性与左倾性全部恢复`,
    caption: `回溯到达根节点 ${head.val}，融合操作圆满结束。整趟过程仅沿两条右侧链下行再回溯一次，总耗时与右侧链长度同阶，严格为 O(log n)。`,
    codeLines: [13],
  });
}

export function generateLeftistMeldTrace(presetId: string): LeftistStep[] {
  const preset = LEFTIST_MELD_PRESETS.find((p) => p.id === presetId) ?? LEFTIST_MELD_PRESETS[0];
  const { a, b } = preset.build();
  const steps: LeftistStep[] = [
    {
      treeA: cloneSnap(a),
      treeB: cloneSnap(b),
      labelA: '左式堆 A',
      labelB: '左式堆 B',
      activeNodeId: null,
      spineAIds: rightSpineIds(a),
      spineBIds: rightSpineIds(b),
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'none',
      extractedMax: null,
      phase: 'init',
      phaseLabel: '初始两棵左式堆',
      invariantText: `堆 A 右侧链长 ${a.npl}，堆 B 右侧链长 ${b.npl}；所有节点均满足左倾性 npl(lc) >= npl(rc)`,
      caption: `准备将左式堆 A 与左式堆 B 融合。注意两棵堆高亮显示的右侧链（最右侧藤）都非常短；融合算法只在这两条链上做归并与回溯修正。`,
      codeLines: [1],
    },
  ];
  runMeldTrace(steps, a, b, '左式堆 A', '左式堆 B', null);
  return steps;
}

export function generateLeftistInsertTrace(insertValue: number): LeftistStep[] {
  const base = buildDefaultBaseHeap();
  const single = makeNode(`new-${insertValue}`, insertValue, 'new');
  const steps: LeftistStep[] = [
    {
      treeA: cloneSnap(base),
      treeB: cloneSnap(single),
      labelA: '原左式堆',
      labelB: `新单节点堆（e = ${insertValue}, npl = 1）`,
      activeNodeId: single.id,
      spineAIds: rightSpineIds(base),
      spineBIds: [single.id],
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'none',
      extractedMax: null,
      phase: 'init',
      phaseLabel: '插入规约为融合',
      invariantText: `将待插入元素 ${insertValue} 封装为 npl = 1 的单节点左式堆，调用 meld(root, single)`,
      caption: `在左式堆中，插入操作不需要单独设计上滤逻辑：只需把新元素 ${insertValue} 包装成一棵仅含 1 个节点（npl = 1）的左式堆，再与原堆做一次融合即可。`,
      codeLines: [1, 2, 3],
    },
  ];
  runMeldTrace(steps, base, single, '原左式堆', `单节点堆(${insertValue})`, null);
  return steps;
}

export function generateLeftistDelMaxTrace(): LeftistStep[] {
  const base = buildDefaultBaseHeap();
  const maxVal = base.val;
  const steps: LeftistStep[] = [
    {
      treeA: cloneSnap(base),
      treeB: null,
      labelA: '当前左式堆',
      labelB: '',
      activeNodeId: base.id,
      spineAIds: rightSpineIds(base),
      spineBIds: [],
      flippedNodeId: null,
      nplUpdatedNodeId: null,
      mergeAction: 'detach-root',
      extractedMax: null,
      phase: 'init',
      phaseLabel: '定位堆顶最大元',
      invariantText: `最大元素位于根节点 ${maxVal}；摘除根节点后，原堆自然分裂为左子堆与右子堆`,
      caption: `左式堆的 delMax 同样可以规约为融合操作：直接摘除堆顶元素 ${maxVal}，将其留下的左子堆 lHeap 与右子堆 rHeap 融合成一棵新的左式堆。`,
      codeLines: [1, 2, 3, 4],
    },
  ];

  const lHeap = base.left;
  const rHeap = base.right;
  if (lHeap) lHeap.parent = null;
  if (rHeap) rHeap.parent = null;

  steps.push({
    treeA: cloneSnap(lHeap),
    treeB: cloneSnap(rHeap),
    labelA: '原左子堆 lHeap',
    labelB: '原右子堆 rHeap',
    activeNodeId: null,
    spineAIds: rightSpineIds(lHeap),
    spineBIds: rightSpineIds(rHeap),
    flippedNodeId: null,
    nplUpdatedNodeId: null,
    mergeAction: 'detach-root',
    extractedMax: maxVal,
    phase: 'phase1',
    phaseLabel: `摘除 ${maxVal}，拆分两子堆`,
    invariantText: `已取出最大元 ${maxVal}，接下来调用 meld(lHeap, rHeap) 将两子堆合二为一`,
    caption: `堆顶 ${maxVal} 已经移除。剩下的左子堆 lHeap 与右子堆 rHeap 各自都已是合法左式堆，只需调用一次 O(log n) 的 meld 即可恢复成单个左式堆。`,
    codeLines: [4, 5],
  });

  runMeldTrace(steps, lHeap, rHeap, '左子堆 lHeap', '右子堆 rHeap', maxVal);
  return steps;
}

/**
 * Helper for the Proof Lab: compares right-spine length over repeated merges of equal-sized heaps
 * WITH flips (leftist invariant preserved) vs WITHOUT flips (right spine doubles on every merge).
 */
export interface FlipComparisonRow {
  merges: number;
  nodes: number;
  withFlipSpine: number;
  withoutFlipSpine: number;
}

export function computeFlipExperiment(rounds: number): FlipComparisonRow[] {
  const rows: FlipComparisonRow[] = [];
  let nodes = 1;
  let withoutFlip = 1;
  for (let step = 0; step <= rounds; step++) {
    const withFlip = Math.floor(Math.log2(nodes + 1));
    rows.push({
      merges: step,
      nodes,
      withFlipSpine: withFlip,
      withoutFlipSpine: withoutFlip,
    });
    nodes = nodes * 2;
    withoutFlip = withoutFlip * 2;
  }
  return rows;
}
