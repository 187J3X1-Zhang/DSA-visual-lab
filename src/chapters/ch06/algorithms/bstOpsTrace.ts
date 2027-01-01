import type { GhostSlot } from './treeLayout';

export interface BstNodeData {
  id: number;
  key: number;
  lc: number | null;
  rc: number | null;
  parent: number | null;
  height: number;
}

export interface BstTreeSnapshot {
  rootId: number | null;
  nodes: Record<number, BstNodeData>;
  nextId: number;
  size: number;
}

export type BstOperationKind = 'search' | 'insert' | 'remove' | 'sequence';

export interface BstStep {
  tree: BstTreeSnapshot;
  operation: BstOperationKind;
  targetKey: number;
  /** Pointer _x: current / found / newly inserted node id, or -1 if ghost null */
  xId: number | null;
  /** Pointer _p: parent of _x (classic _hot) */
  pId: number | null;
  /** Pointer _r: replacement child during remove */
  rId: number | null;
  /** Direct inorder successor s during 2-child removal */
  sId: number | null;
  /** Optional ghost null slot where _x landed */
  ghost: GhostSlot | null;
  /** Nodes visited along the search / eov path */
  visitedIds: number[];
  /** Ancestor node whose height is currently being updated */
  updatingHeightId: number | null;
  /** Highlighted swap pair [nodeA, nodeB] during 2-child removal */
  swappedPair: [number, number] | null;
  /** Rewire edge highlight: from parent to replacement child */
  rewireArrow: { fromId: number; toId: number; label: string } | null;
  /** Inorder traversal keys + node ids in the current tree */
  inorder: { id: number; key: number }[];
  /** Active candidate slice [lo, hi) on the inorder strip, showing binary-search correspondence */
  activeInorderRange: [number, number] | null;
  /** Whether the operation finished successfully (hit / inserted / removed) */
  outcome: 'running' | 'found' | 'not-found' | 'inserted' | 'duplicate' | 'removed';
  /** Number of key comparisons so far */
  comparisons: number;
  /** Highlighted C++ code lines (1-indexed) */
  codeLines: number[];
  /** Concise invariant status line */
  invariantText: string;
  /** Beginner-friendly explanatory step caption */
  caption: string;
}

export const BST_CODE: Record<'search' | 'insert' | 'remove', string[]> = {
  search: [
    'BNP<T> BST<T, H>::search( const T& e ) {',
    '  for ( _p = nullptr, _x = _root; _x && ( e != _x->data ); ) {',
    '    _p = _x; // _p 紧随 _x，记录其父亲位置',
    '    _x = ( e < _p->data ) ? _p->lc : _p->rc; // 向左或向右深入',
    '  }',
    '  return _x; // 命中返回节点，失败返回 nullptr',
    '}',
  ],
  insert: [
    'BNP<T> BST<T, H>::insert( const T& e, int h = 0 ) {',
    '  if ( search( e ) ) return _p = _x; // 已存在相等关键码，不重复插入',
    '  _x = new BinNode<T>( e, _p, nullptr, nullptr, h ); // 创建新叶节点',
    '  ( _p ? ( *_x < *_p ? _p->lc : _p->rc ) : _root ) = _x; // 接入 _p 下方',
    '  if ( H && _p ) _p->updateHeightAbove(); // 逐层更新祖先高度',
    '  _size++; return _x;',
    '}',
  ],
  remove: [
    'bool BST<T, H>::remove( const T& e ) {',
    '  search( e ); if ( !_x ) return false; // 确认目标存在',
    '  if ( _x->lc && _x->rc ) { // 双分支：李代桃僵',
    '    BNP<T> s = eov( _x->rc ); swap( _x->data, s->data );',
    '    _x = s; _p = s->parent; // 焦点转移至直接后继 s',
    '  } // 此后 _x 至多只有一个孩子',
    '  _r = _x->lc ? _x->lc : _x->rc; // 单分支：子承父业',
    '  if ( _r ) _r->parent = _p;',
    '  ( _p ? ( _p->lc == _x ? _p->lc : _p->rc ) : _root ) = _r;',
    '  delete _x; _x = nullptr; _size--;',
    '  if ( H && _p ) _p->updateHeightAbove();',
    '  return true;',
    '}',
  ],
};

export function createEmptyBst(): BstTreeSnapshot {
  return { rootId: null, nodes: {}, nextId: 1, size: 0 };
}

export function cloneTree(tree: BstTreeSnapshot): BstTreeSnapshot {
  const nodes: Record<number, BstNodeData> = {};
  for (const key of Object.keys(tree.nodes)) {
    const id = Number(key);
    nodes[id] = { ...tree.nodes[id] };
  }
  return {
    rootId: tree.rootId,
    nodes,
    nextId: tree.nextId,
    size: tree.size,
  };
}

export function getNodeHeight(tree: BstTreeSnapshot, id: number | null): number {
  if (id === null) return -1;
  return tree.nodes[id]?.height ?? -1;
}

export function recomputeHeightAt(tree: BstTreeSnapshot, id: number): number {
  const nd = tree.nodes[id];
  if (!nd) return -1;
  const h = 1 + Math.max(getNodeHeight(tree, nd.lc), getNodeHeight(tree, nd.rc));
  nd.height = h;
  return h;
}

export function getTreeHeight(tree: BstTreeSnapshot): number {
  return getNodeHeight(tree, tree.rootId);
}

export function computeInorder(tree: BstTreeSnapshot): { id: number; key: number }[] {
  const res: { id: number; key: number }[] = [];
  function dfs(id: number | null) {
    if (id === null) return;
    const nd = tree.nodes[id];
    if (!nd) return;
    dfs(nd.lc);
    res.push({ id: nd.id, key: nd.key });
    dfs(nd.rc);
  }
  dfs(tree.rootId);
  return res;
}

function getSubtreeInorderBounds(
  inorder: { id: number; key: number }[],
  tree: BstTreeSnapshot,
  subRootId: number | null,
): [number, number] | null {
  if (subRootId === null || inorder.length === 0) return null;
  // Leftmost and rightmost nodes of subRoot
  let leftMost = subRootId;
  while (tree.nodes[leftMost]?.lc !== null) {
    leftMost = tree.nodes[leftMost].lc as number;
  }
  let rightMost = subRootId;
  while (tree.nodes[rightMost]?.rc !== null) {
    rightMost = tree.nodes[rightMost].rc as number;
  }
  const lo = inorder.findIndex((x) => x.id === leftMost);
  const hi = inorder.findIndex((x) => x.id === rightMost);
  if (lo < 0 || hi < 0) return null;
  return [lo, hi + 1];
}

/**
 * Builds a BST directly by inserting keys sequentially without tracing.
 */
export function buildBstFromKeys(keys: number[]): BstTreeSnapshot {
  const tree = createEmptyBst();
  for (const e of keys) {
    let p: number | null = null;
    let x: number | null = tree.rootId;
    let exists = false;
    while (x !== null) {
      const nd = tree.nodes[x];
      if (e === nd.key) {
        exists = true;
        break;
      }
      p = x;
      x = e < nd.key ? nd.lc : nd.rc;
    }
    if (exists) continue;
    const newId = tree.nextId++;
    tree.nodes[newId] = {
      id: newId,
      key: e,
      lc: null,
      rc: null,
      parent: p,
      height: 0,
    };
    if (p === null) {
      tree.rootId = newId;
    } else if (e < tree.nodes[p].key) {
      tree.nodes[p].lc = newId;
    } else {
      tree.nodes[p].rc = newId;
    }
    tree.size++;
    let cur = p;
    while (cur !== null) {
      recomputeHeightAt(tree, cur);
      cur = tree.nodes[cur].parent;
    }
  }
  return tree;
}

export interface BstTraceResult {
  steps: BstStep[];
  finalTree: BstTreeSnapshot;
}

function appendSearchSteps(
  tree: BstTreeSnapshot,
  e: number,
  operation: BstOperationKind,
  steps: BstStep[],
  baseComparisons: number,
): { foundId: number | null; parentId: number | null; side: 'lc' | 'rc' | null; visited: number[]; comparisons: number } {
  const inorder = computeInorder(tree);
  let comparisons = baseComparisons;
  const visited: number[] = [];

  if (tree.rootId === null) {
    const ghost: GhostSlot = { id: -1, parentId: -1, side: 'lc', label: 'nullptr' };
    steps.push({
      tree: cloneTree(tree),
      operation,
      targetKey: e,
      xId: -1,
      pId: null,
      rId: null,
      sId: null,
      ghost,
      visitedIds: [],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder,
      activeInorderRange: null,
      outcome: operation === 'search' ? 'not-found' : 'running',
      comparisons,
      codeLines: operation === 'search' ? [2, 6] : [2],
      invariantText: '当前为空树：_x = _root = nullptr，_p = nullptr',
      caption: `树中尚未存入任何节点，查找 ${e} 直接在空树根位置停下。`,
    });
    return { foundId: null, parentId: null, side: null, visited, comparisons };
  }

  let p: number | null = null;
  let x: number | null = tree.rootId;
  let lastSide: 'lc' | 'rc' | null = null;

  steps.push({
    tree: cloneTree(tree),
    operation,
    targetKey: e,
    xId: x,
    pId: null,
    rId: null,
    sId: null,
    ghost: null,
    visitedIds: [x],
    updatingHeightId: null,
    swappedPair: null,
    rewireArrow: null,
    inorder,
    activeInorderRange: [0, inorder.length],
    outcome: 'running',
    comparisons,
    codeLines: operation === 'search' ? [2] : [2],
    invariantText: `查找起点：_x 指向根节点 ${tree.nodes[x].key}，_p = nullptr，中序候选区间覆盖全部 ${inorder.length} 个节点`,
    caption: `从根节点 ${tree.nodes[x].key} 开始自顶向下查找关键码 ${e}，每次比较都会把剩余候选范围收缩到左子树或右子树。`,
  });

  while (x !== null) {
    const nd: BstNodeData = tree.nodes[x];
    if (!visited.includes(x)) visited.push(x);
    comparisons++;

    if (e === nd.key) {
      const idx = inorder.findIndex((item) => item.id === x);
      steps.push({
        tree: cloneTree(tree),
        operation,
        targetKey: e,
        xId: x,
        pId: p,
        rId: null,
        sId: null,
        ghost: null,
        visitedIds: [...visited],
        updatingHeightId: null,
        swappedPair: null,
        rewireArrow: null,
        inorder,
        activeInorderRange: idx >= 0 ? [idx, idx + 1] : null,
        outcome: operation === 'search' ? 'found' : 'running',
        comparisons,
        codeLines: operation === 'search' ? [2, 6] : [2],
        invariantText: `查找命中：_x->data == ${e}，父指针 _p = ${p !== null ? tree.nodes[p].key : 'nullptr'}`,
        caption: `当前节点 ${nd.key} 与目标 ${e} 相等，查找成功。记忆指针 _x 停留在目标节点，_p 指向其父亲${p !== null ? ` ${tree.nodes[p].key}` : '（根节点无父亲）'}。`,
      });
      return { foundId: x, parentId: p, side: lastSide, visited, comparisons };
    }

    const goLeft = e < nd.key;
    p = x;
    lastSide = goLeft ? 'lc' : 'rc';
    x = goLeft ? nd.lc : nd.rc;

    if (x !== null) {
      visited.push(x);
      const nextRange = getSubtreeInorderBounds(inorder, tree, x);
      steps.push({
        tree: cloneTree(tree),
        operation,
        targetKey: e,
        xId: x,
        pId: p,
        rId: null,
        sId: null,
        ghost: null,
        visitedIds: [...visited],
        updatingHeightId: null,
        swappedPair: null,
        rewireArrow: null,
        inorder,
        activeInorderRange: nextRange,
        outcome: 'running',
        comparisons,
        codeLines: operation === 'search' ? [3, 4] : [2],
        invariantText: `减而治之：${e} ${goLeft ? '<' : '>'} ${nd.key}，_p 推进到 ${nd.key}，_x 转向${goLeft ? '左' : '右'}孩子 ${tree.nodes[x].key}`,
        caption: `目标 ${e} ${goLeft ? '小于' : '大于'}节点 ${nd.key}，因此只可能位于其${goLeft ? '左' : '右'}子树中。对应下方中序序列，${goLeft ? '右侧' : '左侧'}元素一次性被整体排除。`,
      });
    } else {
      const ghost: GhostSlot = {
        id: -1,
        parentId: p,
        side: lastSide,
        label: 'nullptr',
      };
      steps.push({
        tree: cloneTree(tree),
        operation,
        targetKey: e,
        xId: -1,
        pId: p,
        rId: null,
        sId: null,
        ghost,
        visitedIds: [...visited],
        updatingHeightId: null,
        swappedPair: null,
        rewireArrow: null,
        inorder,
        activeInorderRange: null,
        outcome: operation === 'search' ? 'not-found' : 'running',
        comparisons,
        codeLines: operation === 'search' ? [3, 4, 6] : [2],
        invariantText: `抵达空子树：_x = nullptr，_p = ${nd.key}（${goLeft ? '左' : '右'}孩子为空）`,
        caption: `目标 ${e} ${goLeft ? '小于' : '大于'} ${nd.key}，但 ${nd.key} 没有${goLeft ? '左' : '右'}孩子，查找抵达空树位置并结束。此时 _p 恰好记住 ${e} 应接入的父节点 ${nd.key}。`,
      });
    }
  }

  return { foundId: null, parentId: p, side: lastSide, visited, comparisons };
}

export function generateBstSearchTrace(initialTree: BstTreeSnapshot, e: number): BstTraceResult {
  const tree = cloneTree(initialTree);
  const steps: BstStep[] = [];
  appendSearchSteps(tree, e, 'search', steps, 0);
  return { steps, finalTree: tree };
}

export function generateBstInsertTrace(initialTree: BstTreeSnapshot, e: number): BstTraceResult {
  const tree = cloneTree(initialTree);
  const steps: BstStep[] = [];
  const res = appendSearchSteps(tree, e, 'insert', steps, 0);

  if (res.foundId !== null) {
    const inorder = computeInorder(tree);
    const idx = inorder.findIndex((item) => item.id === res.foundId);
    steps.push({
      tree: cloneTree(tree),
      operation: 'insert',
      targetKey: e,
      xId: res.foundId,
      pId: res.foundId,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...res.visited],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder,
      activeInorderRange: idx >= 0 ? [idx, idx + 1] : null,
      outcome: 'duplicate',
      comparisons: res.comparisons,
      codeLines: [2],
      invariantText: `关键码 ${e} 已存在：置 _p = _x，跳过重复插入`,
      caption: `查找阶段已发现关键码 ${e}。按不存重复词条的约定，本次插入不改变树的结构，直接返回已有节点。`,
    });
    return { steps, finalTree: tree };
  }

  const newId = tree.nextId++;
  const parentId = res.parentId;
  tree.nodes[newId] = {
    id: newId,
    key: e,
    lc: null,
    rc: null,
    parent: parentId,
    height: 0,
  };
  if (parentId === null) {
    tree.rootId = newId;
  } else if (e < tree.nodes[parentId].key) {
    tree.nodes[parentId].lc = newId;
  } else {
    tree.nodes[parentId].rc = newId;
  }
  tree.size++;

  const inorderAfter = computeInorder(tree);
  const newIdx = inorderAfter.findIndex((item) => item.id === newId);
  steps.push({
    tree: cloneTree(tree),
    operation: 'insert',
    targetKey: e,
    xId: newId,
    pId: parentId,
    rId: null,
    sId: null,
    ghost: null,
    visitedIds: [...res.visited, newId],
    updatingHeightId: null,
    swappedPair: null,
    rewireArrow: parentId !== null ? { fromId: parentId, toId: newId, label: '接入新叶' } : null,
    inorder: inorderAfter,
    activeInorderRange: newIdx >= 0 ? [newIdx, newIdx + 1] : null,
    outcome: parentId === null ? 'inserted' : 'running',
    comparisons: res.comparisons,
    codeLines: [3, 4],
    invariantText:
      parentId === null
        ? `创建根节点 _x = ${e}，高度为 0，全树规模增至 ${tree.size}`
        : `创建新叶节点 _x = ${e}（h = 0），作为 _p (${tree.nodes[parentId].key}) 的${e < tree.nodes[parentId].key ? '左' : '右'}孩子接入`,
    caption:
      parentId === null
        ? `原树为空，新建节点 ${e} 直接成为整棵树的根，高度记为 0。`
        : `在刚才查找落空的空位创建新节点 ${e}，并挂接为 ${tree.nodes[parentId].key} 的${e < tree.nodes[parentId].key ? '左' : '右'}孩子。可以看到中序序列依然严格递增。`,
  });

  // Update ancestor heights step by step along _p->updateHeightAbove()
  let cur = parentId;
  let updatedAny = false;
  while (cur !== null) {
    const oldH = tree.nodes[cur].height;
    const newH = recomputeHeightAt(tree, cur);
    if (newH !== oldH) {
      updatedAny = true;
      steps.push({
        tree: cloneTree(tree),
        operation: 'insert',
        targetKey: e,
        xId: newId,
        pId: parentId,
        rId: null,
        sId: null,
        ghost: null,
        visitedIds: [...res.visited, newId],
        updatingHeightId: cur,
        swappedPair: null,
        rewireArrow: null,
        inorder: inorderAfter,
        activeInorderRange: newIdx >= 0 ? [newIdx, newIdx + 1] : null,
        outcome: 'running',
        comparisons: res.comparisons,
        codeLines: [5],
        invariantText: `更新祖先高度：节点 ${tree.nodes[cur].key} 的高度由 ${oldH} 增至 ${newH}`,
        caption: `新叶节点使节点 ${tree.nodes[cur].key} 所在子树增高，因此将它的高度从 ${oldH} 更新为 ${newH}，并继续向上检查其父节点。`,
      });
      cur = tree.nodes[cur].parent;
    } else {
      break;
    }
  }

  if (parentId !== null) {
    steps.push({
      tree: cloneTree(tree),
      operation: 'insert',
      targetKey: e,
      xId: newId,
      pId: parentId,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...res.visited, newId],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder: inorderAfter,
      activeInorderRange: newIdx >= 0 ? [newIdx, newIdx + 1] : null,
      outcome: 'inserted',
      comparisons: res.comparisons,
      codeLines: [5, 6],
      invariantText: `插入完成：全树规模 ${tree.size}，当前树高 h = ${getTreeHeight(tree)}`,
      caption: updatedAny
        ? `沿途受影响的祖先高度均已更新完毕，插入 ${e} 完成。查找与更新高度的总耗时均不超过树高 O(h)。`
        : `父节点 ${tree.nodes[parentId].key} 另一侧本就有同高子树，因此全树高度未变，插入 ${e} 直接完成。`,
    });
  }

  return { steps, finalTree: tree };
}

export function generateBstRemoveTrace(initialTree: BstTreeSnapshot, e: number): BstTraceResult {
  const tree = cloneTree(initialTree);
  const steps: BstStep[] = [];
  const res = appendSearchSteps(tree, e, 'remove', steps, 0);

  if (res.foundId === null) {
    const inorder = computeInorder(tree);
    steps.push({
      tree: cloneTree(tree),
      operation: 'remove',
      targetKey: e,
      xId: null,
      pId: res.parentId,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...res.visited],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder,
      activeInorderRange: null,
      outcome: 'not-found',
      comparisons: res.comparisons,
      codeLines: [2],
      invariantText: `删除失败：树中不存在关键码 ${e}，返回 false`,
      caption: `由于查找未命中关键码 ${e}，删除操作直接返回 false，原树保持不变。`,
    });
    return { steps, finalTree: tree };
  }

  let xId = res.foundId;
  let pId = tree.nodes[xId].parent;

  // Case 2: Both left and right children exist ("李代桃僵")
  if (tree.nodes[xId].lc !== null && tree.nodes[xId].rc !== null) {
    const inorderBefore = computeInorder(tree);
    const xIdx = inorderBefore.findIndex((item) => item.id === xId);

    steps.push({
      tree: cloneTree(tree),
      operation: 'remove',
      targetKey: e,
      xId,
      pId,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...res.visited],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder: inorderBefore,
      activeInorderRange: xIdx >= 0 ? [xIdx, Math.min(inorderBefore.length, xIdx + 2)] : null,
      outcome: 'running',
      comparisons: res.comparisons,
      codeLines: [3],
      invariantText: `双分支情形：节点 ${tree.nodes[xId].key} 同时拥有左、右孩子，需调用 eov(_x->rc) 寻找直接后继`,
      caption: `节点 ${tree.nodes[xId].key} 左右子树都不空，无法直接由单个孩子顶替。我们顺着它右子树的左链下行，寻找中序紧邻其后的直接后继节点 s。`,
    });

    // Walk eov(_x->rc)
    const vinePath: number[] = [];
    let sId = tree.nodes[xId].rc as number;
    vinePath.push(sId);
    while (tree.nodes[sId].lc !== null) {
      sId = tree.nodes[sId].lc as number;
      vinePath.push(sId);
    }

    steps.push({
      tree: cloneTree(tree),
      operation: 'remove',
      targetKey: e,
      xId,
      pId,
      rId: null,
      sId,
      ghost: null,
      visitedIds: [...res.visited, ...vinePath],
      updatingHeightId: null,
      swappedPair: [xId, sId],
      rewireArrow: null,
      inorder: inorderBefore,
      activeInorderRange: xIdx >= 0 ? [xIdx, Math.min(inorderBefore.length, xIdx + 2)] : null,
      outcome: 'running',
      comparisons: res.comparisons,
      codeLines: [4],
      invariantText: `找到直接后继 s = eov(_x->rc) = ${tree.nodes[sId].key}（在中序序列中紧邻 ${tree.nodes[xId].key} 右侧，且必无左孩子）`,
      caption: `沿右子树一直向左到底，定位到直接后继 s = ${tree.nodes[sId].key}。在下方中序序列中可以看到，${tree.nodes[sId].key} 紧贴在 ${tree.nodes[xId].key} 之后，且它一定没有左孩子。`,
    });

    // Perform swap(_x->data, s->data) and transfer focus
    const oldXKey = tree.nodes[xId].key;
    const oldSKey = tree.nodes[sId].key;
    tree.nodes[xId].key = oldSKey;
    tree.nodes[sId].key = oldXKey;
    const oldXId = xId;
    xId = sId;
    pId = tree.nodes[sId].parent;

    const inorderSwapped = computeInorder(tree);
    steps.push({
      tree: cloneTree(tree),
      operation: 'remove',
      targetKey: e,
      xId,
      pId,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...res.visited, ...vinePath],
      updatingHeightId: null,
      swappedPair: [oldXId, xId],
      rewireArrow: null,
      inorder: inorderSwapped,
      activeInorderRange: xIdx >= 0 ? [xIdx, Math.min(inorderSwapped.length, xIdx + 2)] : null,
      outcome: 'running',
      comparisons: res.comparisons,
      codeLines: [4, 5],
      invariantText: `李代桃僵：交换 ${oldXKey} 与 ${oldSKey} 的关键码，将待删焦点 _x 转移到原后继位置`,
      caption: `把 ${oldSKey} 换到原目标位置，把待删的 ${oldXKey} 换到后继位置，并令 _x 指向后者。此时中序序列里相邻两项暂时颠倒，但只要接下来把新 _x 摘除，整体顺序性就会立即恢复。`,
    });
  }

  // Case 0 or 1 child ("子承父业")
  const xNode = tree.nodes[xId];
  const rId = xNode.lc !== null ? xNode.lc : xNode.rc;
  const inorderNow = computeInorder(tree);
  const delIdx = inorderNow.findIndex((item) => item.id === xId);

  steps.push({
    tree: cloneTree(tree),
    operation: 'remove',
    targetKey: e,
    xId,
    pId,
    rId,
    sId: null,
    ghost: null,
    visitedIds: [xId],
    updatingHeightId: null,
    swappedPair: null,
    rewireArrow:
      pId !== null && rId !== null
        ? { fromId: pId, toId: rId, label: '子承父业' }
        : null,
    inorder: inorderNow,
    activeInorderRange: delIdx >= 0 ? [delIdx, delIdx + 1] : null,
    outcome: 'running',
    comparisons: res.comparisons,
    codeLines: [7, 8, 9],
    invariantText:
      rId !== null
        ? `单分支替换：_x (${xNode.key}) 至多一个孩子，以 _r (${tree.nodes[rId].key}) 接替其位置`
        : `叶节点删除：_x (${xNode.key}) 无孩子，接替者 _r = nullptr`,
    caption:
      rId !== null
        ? `此时待删节点 _x (${xNode.key}) 只有一个孩子 _r (${tree.nodes[rId].key})。只需让 _r 直接接替 _x 成为${pId !== null ? ` _p (${tree.nodes[pId].key}) 的新孩子` : '新的树根'}，即可保持原有拓扑与顺序性。`
        : `待删节点 _x (${xNode.key}) 是叶节点（接替者 _r 为空），只需将${pId !== null ? `父节点 _p (${tree.nodes[pId].key}) 对应的孩子指针置空` : '树根置空'}并释放 _x。`,
  });

  // Execute splice
  if (rId !== null) {
    tree.nodes[rId].parent = pId;
  }
  if (pId === null) {
    tree.rootId = rId;
  } else if (tree.nodes[pId].lc === xId) {
    tree.nodes[pId].lc = rId;
  } else {
    tree.nodes[pId].rc = rId;
  }
  delete tree.nodes[xId];
  tree.size--;

  const inorderFinal = computeInorder(tree);
  steps.push({
    tree: cloneTree(tree),
    operation: 'remove',
    targetKey: e,
    xId: null,
    pId,
    rId,
    sId: null,
    ghost: null,
    visitedIds: rId !== null ? [rId] : [],
    updatingHeightId: null,
    swappedPair: null,
    rewireArrow:
      pId !== null && rId !== null
        ? { fromId: pId, toId: rId, label: '已接替' }
        : null,
    inorder: inorderFinal,
    activeInorderRange: null,
    outcome: pId === null ? 'removed' : 'running',
    comparisons: res.comparisons,
    codeLines: [8, 9, 10],
    invariantText: `已释放 _x：全树规模降至 ${tree.size}，_p = ${pId !== null ? tree.nodes[pId].key : 'nullptr'}，_r = ${rId !== null ? tree.nodes[rId].key : 'nullptr'}`,
    caption: `节点 ${e} 已从树中移除并完成指针重接。观察下方中序遍历序列，剩余关键码严格保持单调递增。`,
  });

  // Update ancestor heights
  let cur = pId;
  let updatedAny = false;
  while (cur !== null) {
    const oldH = tree.nodes[cur].height;
    const newH = recomputeHeightAt(tree, cur);
    if (newH !== oldH) {
      updatedAny = true;
      steps.push({
        tree: cloneTree(tree),
        operation: 'remove',
        targetKey: e,
        xId: null,
        pId,
        rId,
        sId: null,
        ghost: null,
        visitedIds: [],
        updatingHeightId: cur,
        swappedPair: null,
        rewireArrow: null,
        inorder: inorderFinal,
        activeInorderRange: null,
        outcome: 'running',
        comparisons: res.comparisons,
        codeLines: [11],
        invariantText: `更新祖先高度：节点 ${tree.nodes[cur].key} 的高度由 ${oldH} 降至 ${newH}`,
        caption: `删除导致节点 ${tree.nodes[cur].key} 的子树变矮，将它的高度从 ${oldH} 更新为 ${newH}，并继续向上检查其父亲。`,
      });
      cur = tree.nodes[cur].parent;
    } else {
      break;
    }
  }

  if (pId !== null) {
    steps.push({
      tree: cloneTree(tree),
      operation: 'remove',
      targetKey: e,
      xId: null,
      pId,
      rId,
      sId: null,
      ghost: null,
      visitedIds: [],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: null,
      inorder: inorderFinal,
      activeInorderRange: null,
      outcome: 'removed',
      comparisons: res.comparisons,
      codeLines: [11, 12],
      invariantText: `删除完成：全树规模 ${tree.size}，当前树高 h = ${getTreeHeight(tree)}`,
      caption: updatedAny
        ? `祖先高度全部更新完毕，删除 ${e} 完成。查找、寻找后继与更新高度均沿单条竖直路径进行，总耗时 O(h)。`
        : `祖先子树高度未发生变化，删除 ${e} 完成。`,
    });
  }

  return { steps, finalTree: tree };
}

/**
 * Generates a compact multi-insert sequence trace to illustrate degeneration on sorted inputs.
 */
export function generateBstSequenceInsertTrace(keys: number[]): BstTraceResult {
  const tree = createEmptyBst();
  const steps: BstStep[] = [];
  let totalComp = 0;

  steps.push({
    tree: cloneTree(tree),
    operation: 'sequence',
    targetKey: keys[0] ?? 0,
    xId: null,
    pId: null,
    rId: null,
    sId: null,
    ghost: null,
    visitedIds: [],
    updatingHeightId: null,
    swappedPair: null,
    rewireArrow: null,
    inorder: [],
    activeInorderRange: null,
    outcome: 'running',
    comparisons: 0,
    codeLines: [1],
    invariantText: `准备按顺序依次插入：[${keys.join(', ')}]`,
    caption: `我们将依次把升序序列 [${keys.join(', ')}] 插入一棵空 BST，观察每个新节点都落向右链末端时树高如何线性增长。`,
  });

  for (let i = 0; i < keys.length; i++) {
    const e = keys[i];
    let p: number | null = null;
    let x: number | null = tree.rootId;
    const visited: number[] = [];
    while (x !== null) {
      visited.push(x);
      totalComp++;
      p = x;
      x = e < tree.nodes[x].key ? tree.nodes[x].lc : tree.nodes[x].rc;
    }

    const newId = tree.nextId++;
    tree.nodes[newId] = {
      id: newId,
      key: e,
      lc: null,
      rc: null,
      parent: p,
      height: 0,
    };
    if (p === null) {
      tree.rootId = newId;
    } else if (e < tree.nodes[p].key) {
      tree.nodes[p].lc = newId;
    } else {
      tree.nodes[p].rc = newId;
    }
    tree.size++;

    let cur = p;
    while (cur !== null) {
      recomputeHeightAt(tree, cur);
      cur = tree.nodes[cur].parent;
    }

    const inorder = computeInorder(tree);
    const isLast = i === keys.length - 1;
    steps.push({
      tree: cloneTree(tree),
      operation: 'sequence',
      targetKey: e,
      xId: newId,
      pId: p,
      rId: null,
      sId: null,
      ghost: null,
      visitedIds: [...visited, newId],
      updatingHeightId: null,
      swappedPair: null,
      rewireArrow: p !== null ? { fromId: p, toId: newId, label: `插入 ${e}` } : null,
      inorder,
      activeInorderRange: [inorder.length - 1, inorder.length],
      outcome: isLast ? 'inserted' : 'running',
      comparisons: totalComp,
      codeLines: [3, 4, 5],
      invariantText: `第 ${i + 1} 次插入 ${e}：规模 n = ${tree.size}，树高 h = ${getTreeHeight(tree)}（等于 n − 1）`,
      caption:
        i === 0
          ? `插入第 1 个元素 ${e} 作为根节点，当前树高为 0。`
          : `由于 ${e} 大于此前所有节点，查找一路向右走完整个链条（经过 ${visited.length} 个节点），最终挂在最右下角。树高随之增长到 ${getTreeHeight(tree)}。`,
    });
  }

  return { steps, finalTree: tree };
}

/**
 * Computes exact Catalan number C_n = (2n)! / ((n+1)! n!) for small n, or asymptotic approximation.
 */
export function catalanNumber(n: number): number {
  if (n <= 1) return 1;
  let c = 1;
  for (let i = 0; i < n; i++) {
    c = (c * 2 * (2 * i + 1)) / (i + 2);
  }
  return Math.round(c);
}
