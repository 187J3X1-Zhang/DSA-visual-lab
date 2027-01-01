export type BTreeOrder = 3 | 4 | 5;

export type BTreeNodeStatus =
  | 'normal'
  | 'visiting'
  | 'found'
  | 'overflow'
  | 'underflow'
  | 'sibling-donor'
  | 'merged'
  | 'new-node';

export interface BTreeNodeSnap {
  id: number;
  keys: number[];
  childIds: (number | null)[];
  parentId: number | null;
  depth: number;
  status: BTreeNodeStatus;
  highlightKeyIndex: number | null;
  tagText: string | null;
}

export interface BTreeArrowHint {
  fromNodeId: number;
  toNodeId: number;
  label: string;
  tone: 'teal' | 'amber' | 'emerald' | 'blue' | 'rose';
}

export interface BTreeTraceStep {
  order: BTreeOrder;
  minWays: number; // a = ceil(b/2)
  nodes: BTreeNodeSnap[];
  rootId: number;
  totalKeys: number;
  height: number; // depth of external nodes (nullptr)
  diskIOs: number;
  ramComparisons: number;
  caseTag: string | null;
  visitedNodeIds: number[];
  arrowHints: BTreeArrowHint[];
  caption: string;
  codeLines: number[];
  codeSection: 'search' | 'insert' | 'remove';
}

export interface BTreeData {
  order: BTreeOrder;
  nodes: { id: number; keys: number[]; childIds: (number | null)[]; parentId: number | null }[];
  rootId: number;
  nextId: number;
}

export const BTREE_SEARCH_CODE: string[] = [
  'template <typename T> BTNP<T> BTree<T>::search( const T& e ) {',
  '   for ( _x = _root; ; _x = _x->way[_k + 1] ) { /* 逐层深入（触发磁盘 I/O） */',
  '      _k = _x->key.search( e );                /* 页内顺序或二分查找（RAM） */',
  '      if ( (-1 != _k) && (e == _x->key[_k]) )  /* 命中关键码 */',
  '         return _x;',
  '      if ( !_x->way[_k + 1] )                  /* 抵达外部节点，查找失败 */',
  '         return nullptr;',
  '   }',
  '}',
];

export const BTREE_INSERT_CODE: string[] = [
  'template <typename T> void BTree<T>::solveOverflow() {',
  '   while ( _b < _x->way.size() ) {             /* 上溢：关键码数达到 b */',
  '      Rank s = _b - _a + 1;                    /* 分裂点：右侧起点 s */',
  '      BTNP<T> u = new BTNode<T>(_b);           /* 新建右侧分裂节点 u */',
  '      u->key.insert(0, _x->key, s, _b);        /* 转移后缀关键码与分支 */',
  '      u->way.insert(0, _x->way, s, _b + 1);',
  '      BTNP<T> p = _x->parent;',
  '      if ( !p ) _root = p = new BTNode<T>(_b, _x); /* 仅根分裂时全树增高 */',
  '      _k = p->way.find(_x);',
  '      p->key.insert(_k, _x->key.remove(s - 1));    /* 中位数轴点上升至父节点 */',
  '      p->way.insert(_k + 1, u); u->parent = p;',
  '      _x = p;                                  /* 上升一层，检查是否级联上溢 */',
  '   }',
  '}',
];

export const BTREE_REMOVE_CODE: string[] = [
  'template <typename T> void BTree<T>::solveUnderflow() {',
  '   while ( _a > _x->way.size() ) {             /* 下溢：分支数跌破 a */',
  '      BTNP<T> p = _x->parent;',
  '      if ( !p ) {                              /* Case #0: 已抵达树根 */',
  '         if ( _x->key.size() < 1 && _N > 0 )',
  '            { _root = _x->way[0]; _root->parent = nullptr; }',
  '         break;',
  '      }',
  '      Rank k = p->way.find(_x);',
  '      BTNP<T> ls = (0 < k) ? p->way[k - 1] : nullptr;',
  '      if ( ls && _a < ls->way.size() ) {       /* Case #1L: 向左兄弟借键 */',
  '         _x->key.insert(0, p->key[k - 1]);',
  '         p->key[k - 1] = ls->key.remove(); break;',
  '      }',
  '      BTNP<T> rs = (k < p->key.size()) ? p->way[k + 1] : nullptr;',
  '      if ( rs && _a < rs->way.size() ) {       /* Case #1R: 向右兄弟借键 */',
  '         _x->key.insert(p->key[k]);',
  '         p->key[k] = rs->key.remove(0); break;',
  '      }',
  '      /* Case #2: 与兄弟合并，父节点吐还分隔关键码后继续上溯 */',
  '      mergeWithSibling(p, k);',
  '      _x = p;',
  '   }',
  '}',
];

interface MNode {
  id: number;
  keys: number[];
  children: (MNode | null)[];
  parent: MNode | null;
}

class MutableBTree {
  order: BTreeOrder;
  minWays: number;
  root: MNode;
  nextId = 1;

  constructor(order: BTreeOrder) {
    this.order = order;
    this.minWays = Math.ceil(order / 2);
    this.root = { id: this.nextId++, keys: [], children: [null], parent: null };
  }

  static fromData(data: BTreeData): MutableBTree {
    const t = new MutableBTree(data.order);
    t.nextId = data.nextId;
    const map = new Map<number, MNode>();
    for (const nd of data.nodes) {
      map.set(nd.id, { id: nd.id, keys: [...nd.keys], children: [], parent: null });
    }
    for (const nd of data.nodes) {
      const cur = map.get(nd.id);
      if (!cur) continue;
      cur.children = nd.childIds.map((cid) => (cid !== null ? (map.get(cid) ?? null) : null));
      cur.parent = nd.parentId !== null ? (map.get(nd.parentId) ?? null) : null;
    }
    t.root = map.get(data.rootId) ?? t.root;
    return t;
  }

  toData(): BTreeData {
    const nodes: BTreeData['nodes'] = [];
    const dfs = (u: MNode) => {
      nodes.push({
        id: u.id,
        keys: [...u.keys],
        childIds: u.children.map((c) => c?.id ?? null),
        parentId: u.parent?.id ?? null,
      });
      for (const c of u.children) {
        if (c) dfs(c);
      }
    };
    dfs(this.root);
    return { order: this.order, nodes, rootId: this.root.id, nextId: this.nextId };
  }

  countKeys(): number {
    let total = 0;
    const dfs = (u: MNode) => {
      total += u.keys.length;
      for (const c of u.children) {
        if (c) dfs(c);
      }
    };
    dfs(this.root);
    return total;
  }

  getHeight(): number {
    if (this.root.keys.length === 0) return 0;
    let h = 1;
    let cur = this.root;
    while (cur.children[0]) {
      cur = cur.children[0];
      h++;
    }
    return h;
  }

  silentInsert(key: number) {
    let cur = this.root;
    while (true) {
      let k = -1;
      for (let i = 0; i < cur.keys.length; i++) {
        if (cur.keys[i] === key) return;
        if (cur.keys[i] < key) k = i;
        else break;
      }
      const next = cur.children[k + 1];
      if (!next) {
        cur.keys.splice(k + 1, 0, key);
        cur.children.splice(k + 2, 0, null);
        break;
      }
      cur = next;
    }

    let x: MNode | null = cur;
    while (x && x.children.length > this.order) {
      const s = this.order - this.minWays + 1;
      const pivot = x.keys[s - 1];
      const u: MNode = {
        id: this.nextId++,
        keys: x.keys.splice(s),
        children: x.children.splice(s),
        parent: null,
      };
      x.keys.splice(s - 1, 1);
      for (const ch of u.children) {
        if (ch) ch.parent = u;
      }
      let p: MNode | null = x.parent;
      if (!p) {
        p = { id: this.nextId++, keys: [], children: [x], parent: null };
        x.parent = p;
        this.root = p;
      }
      const idx = p.children.indexOf(x);
      p.keys.splice(idx, 0, pivot);
      p.children.splice(idx + 1, 0, u);
      u.parent = p;
      x = p;
    }
  }
}

export function buildBTreeFromKeys(order: BTreeOrder, keys: number[]): BTreeData {
  const t = new MutableBTree(order);
  for (const k of keys) t.silentInsert(k);
  return t.toData();
}

function snapshotBTree(
  tree: MutableBTree,
  overrides: Map<
    number,
    { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
  >,
): BTreeNodeSnap[] {
  const list: BTreeNodeSnap[] = [];
  const dfs = (u: MNode, depth: number) => {
    const ov = overrides.get(u.id);
    list.push({
      id: u.id,
      keys: [...u.keys],
      childIds: u.children.map((c) => c?.id ?? null),
      parentId: u.parent?.id ?? null,
      depth,
      status: ov?.status ?? 'normal',
      highlightKeyIndex: ov?.highlightKeyIndex ?? null,
      tagText: ov?.tagText ?? null,
    });
    for (const c of u.children) {
      if (c) dfs(c, depth + 1);
    }
  };
  dfs(tree.root, 0);
  return list;
}

export function generateBTreeTrace(
  initialData: BTreeData,
  op: { type: 'search' | 'insert' | 'remove'; key: number },
): { steps: BTreeTraceStep[]; finalData: BTreeData } {
  const tree = MutableBTree.fromData(initialData);
  const steps: BTreeTraceStep[] = [];
  let diskIOs = 0;
  let ramComparisons = 0;
  const visitedNodeIds: number[] = [];

  const pushStep = (opts: {
    overrides?: Map<
      number,
      { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
    >;
    caseTag?: string | null;
    arrowHints?: BTreeArrowHint[];
    caption: string;
    codeLines: number[];
    codeSection: 'search' | 'insert' | 'remove';
  }) => {
    steps.push({
      order: tree.order,
      minWays: tree.minWays,
      nodes: snapshotBTree(tree, opts.overrides ?? new Map()),
      rootId: tree.root.id,
      totalKeys: tree.countKeys(),
      height: tree.getHeight(),
      diskIOs,
      ramComparisons,
      caseTag: opts.caseTag ?? null,
      visitedNodeIds: [...visitedNodeIds],
      arrowHints: opts.arrowHints ?? [],
      caption: opts.caption,
      codeLines: opts.codeLines,
      codeSection: opts.codeSection,
    });
  };

  const a = tree.minWays;
  const b = tree.order;
  const section: 'search' | 'insert' | 'remove' = op.type;

  pushStep({
    caption: `当前为 ${b} 阶 B-树（即 (${a}, ${b})-树），每个非根节点的关键码数须保持在 [${a - 1}, ${b - 1}] 之间，树高 h = ${tree.getHeight()}。准备执行 ${op.type}(${op.key})。`,
    codeLines: [1],
    codeSection: section,
  });

  // Step 1: Search down to node
  let cur = tree.root;
  let foundNode: MNode | null = null;
  let foundIdx = -1;
  let lastK = -1;

  while (true) {
    diskIOs += 1;
    visitedNodeIds.push(cur.id);

    let k = -1;
    let hit = false;
    for (let i = 0; i < cur.keys.length; i++) {
      ramComparisons += 1;
      if (cur.keys[i] === op.key) {
        k = i;
        hit = true;
        break;
      }
      if (cur.keys[i] < op.key) {
        k = i;
      } else {
        break;
      }
    }

    const ov = new Map<
      number,
      { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
    >();

    if (hit) {
      foundNode = cur;
      foundIdx = k;
      lastK = k;
      ov.set(cur.id, { status: 'found', highlightKeyIndex: k, tagText: `命中 key[${k}]` });
      pushStep({
        overrides: ov,
        caseTag: '查找命中',
        caption: `第 ${diskIOs} 次节点访问（${diskIOs === 1 ? '常驻内存树根' : '磁盘读页'}）：在节点 [${cur.keys.join(', ')}] 内完成页内扫描，命中目标关键码 ${op.key}（累计页内比较 ${ramComparisons} 次）。`,
        codeLines: [3, 4, 5],
        codeSection: 'search',
      });
      break;
    }

    const next = cur.children[k + 1];
    lastK = k;
    ov.set(cur.id, {
      status: 'visiting',
      highlightKeyIndex: k >= 0 ? k : null,
      tagText: next ? `沿 way[${k + 1}] 深入` : '叶节点止步',
    });

    const arrows: BTreeArrowHint[] = next
      ? [{ fromNodeId: cur.id, toNodeId: next.id, label: `I/O #${diskIOs + 1}`, tone: 'teal' }]
      : [];

    pushStep({
      overrides: ov,
      caseTag: next ? `磁盘下探 #${diskIOs}` : '抵达叶节点',
      arrowHints: arrows,
      caption: next
        ? `在节点 [${cur.keys.join(', ')}] 内完成 RAM 扫描，未命中 ${op.key}；确定应沿第 ${k + 1} 号分支向下读入子节点页。`
        : cur.keys.length === 0
          ? `当前为空树根节点，查找 ${op.key} 止步于此。`
          : `在叶节点 [${cur.keys.join(', ')}] 内扫描完毕，未找到 ${op.key}，对应分支指向外部节点 nullptr。`,
      codeLines: next ? [2, 3] : [6, 7],
      codeSection: 'search',
    });

    if (!next) break;
    cur = next;
  }

  if (op.type === 'search') {
    pushStep({
      overrides: foundNode
        ? new Map([[foundNode.id, { status: 'found', highlightKeyIndex: foundIdx, tagText: '查找成功' }]])
        : new Map([[cur.id, { status: 'visiting', tagText: '查找失败' }]]),
      caseTag: foundNode ? '查找成功' : '查找失败',
      caption: foundNode
        ? `查找 ${op.key} 成功，全程访问 ${diskIOs} 个节点（其中外存读页至多 ${Math.max(0, diskIOs - 1)} 次），页内比较 ${ramComparisons} 次。`
        : `查找 ${op.key} 失败，在深度为 ${tree.getHeight()} 的外部节点处终止，全程访问 ${diskIOs} 个节点。`,
      codeLines: foundNode ? [5] : [7],
      codeSection: 'search',
    });
    return { steps, finalData: tree.toData() };
  }

  if (op.type === 'insert') {
    if (foundNode) {
      pushStep({
        overrides: new Map([[foundNode.id, { status: 'found', highlightKeyIndex: foundIdx, tagText: '已存在' }]]),
        caseTag: '重复跳过',
        caption: `关键码 ${op.key} 已存在于树中，B-树不允许重复键，插入操作结束。`,
        codeLines: [1],
        codeSection: 'insert',
      });
      return { steps, finalData: tree.toData() };
    }

    // Insert into leaf cur at lastK + 1
    const insertPos = lastK + 1;
    cur.keys.splice(insertPos, 0, op.key);
    cur.children.splice(insertPos + 1, 0, null);

    const isOverflow = cur.children.length > b;
    pushStep({
      overrides: new Map([
        [
          cur.id,
          {
            status: isOverflow ? 'overflow' : 'found',
            highlightKeyIndex: insertPos,
            tagText: isOverflow ? `上溢（${cur.keys.length} 键 > ${b - 1}）` : '直接插入',
          },
        ],
      ]),
      caseTag: isOverflow ? '发生上溢' : '叶节点直接插入',
      caption: isOverflow
        ? `将 ${op.key} 插入叶节点后，该节点包含 ${cur.keys.length} 个关键码（超过上限 ${b - 1}），触发上溢，准备执行分裂修复。`
        : `将 ${op.key} 插入叶节点 [${cur.keys.join(', ')}]，关键码数未超过上限 ${b - 1}，无需分裂，插入完成。`,
      codeLines: [2],
      codeSection: 'insert',
    });

    let x: MNode | null = cur;
    let splitRound = 0;
    while (x && x.children.length > b) {
      splitRound += 1;
      const s = b - a + 1;
      const pivotIdx = s - 1;
      const pivotKey = x.keys[pivotIdx];
      const willGrowRoot = x.parent === null;

      pushStep({
        overrides: new Map([
          [
            x.id,
            {
              status: 'overflow',
              highlightKeyIndex: pivotIdx,
              tagText: `轴点 ${pivotKey} 上升`,
            },
          ],
        ]),
        caseTag: willGrowRoot ? `第 ${splitRound} 轮上溢 · 树根分裂` : `第 ${splitRound} 轮上溢分裂`,
        arrowHints: x.parent
          ? [{ fromNodeId: x.id, toNodeId: x.parent.id, label: `提升 ${pivotKey}`, tone: 'amber' }]
          : [],
        caption: willGrowRoot
          ? `根节点 [${x.keys.join(', ')}] 发生上溢，选中位关键码 ${pivotKey}（下标 ${pivotIdx}）单独提升为新的树根；这是 B-树高度增加的唯一途径。`
          : `节点 [${x.keys.join(', ')}] 发生上溢，以中位关键码 ${pivotKey}（下标 ${pivotIdx}）为界，将右侧关键码分入新节点，并把 ${pivotKey} 上交至父节点。`,
        codeLines: willGrowRoot ? [3, 4, 8, 10] : [3, 4, 5, 6, 10],
        codeSection: 'insert',
      });

      const u: MNode = {
        id: tree.nextId++,
        keys: x.keys.splice(s),
        children: x.children.splice(s),
        parent: null,
      };
      x.keys.splice(pivotIdx, 1);
      for (const ch of u.children) {
        if (ch) ch.parent = u;
      }

      let p: MNode | null = x.parent;
      if (!p) {
        p = { id: tree.nextId++, keys: [], children: [x], parent: null };
        x.parent = p;
        tree.root = p;
      }
      const idx = p.children.indexOf(x);
      p.keys.splice(idx, 0, pivotKey);
      p.children.splice(idx + 1, 0, u);
      u.parent = p;

      const parentOverflow = p.children.length > b;
      const ov = new Map<
        number,
        { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
      >();
      ov.set(x.id, { status: 'visiting', tagText: '分裂左半' });
      ov.set(u.id, { status: 'new-node', tagText: '新建右半 u' });
      ov.set(p.id, {
        status: parentOverflow ? 'overflow' : 'found',
        highlightKeyIndex: idx,
        tagText: willGrowRoot ? '新树根（高度 +1）' : parentOverflow ? '父节点级联上溢' : '吸收轴点',
      });

      pushStep({
        overrides: ov,
        caseTag: willGrowRoot
          ? '树高增至 ' + tree.getHeight()
          : parentOverflow
            ? '级联上溢继续'
            : '分裂完成',
        arrowHints: [{ fromNodeId: x.id, toNodeId: p.id, label: `轴点 ${pivotKey}`, tone: 'amber' }],
        caption: willGrowRoot
          ? `分裂完成：左侧保留 [${x.keys.join(', ')}]，右侧新建 [${u.keys.join(', ')}]，新树根 [${pivotKey}] 诞生，全树高度增至 ${tree.getHeight()}。`
          : parentOverflow
            ? `分裂后父节点 [${p.keys.join(', ')}] 吸收了 ${pivotKey}，关键码数达到 ${p.keys.length}，触发级联上溢，继续向上修复。`
            : `分裂后父节点 [${p.keys.join(', ')}] 吸收了 ${pivotKey} 且未越界，上溢修复结束。`,
        codeLines: parentOverflow ? [11, 12] : [10, 11],
        codeSection: 'insert',
      });

      x = p;
    }

    pushStep({
      caseTag: '插入完成',
      caption: `关键码 ${op.key} 插入并完成所有平衡修复。当前树共 ${tree.countKeys()} 个关键码，树高 ${tree.getHeight()}。`,
      codeLines: [13],
      codeSection: 'insert',
    });

    return { steps, finalData: tree.toData() };
  }

  // op.type === 'remove'
  if (!foundNode) {
    pushStep({
      caseTag: '目标不存在',
      caption: `树中不存在关键码 ${op.key}，无需删除。`,
      codeLines: [1],
      codeSection: 'remove',
    });
    return { steps, finalData: tree.toData() };
  }

  let x = foundNode;
  let k = foundIdx;

  // If internal node, replace with direct successor in leaf
  if (x.children[0] !== null) {
    let succ = x.children[k + 1]!;
    while (succ.children[0] !== null) {
      succ = succ.children[0];
    }
    const succKey = succ.keys[0];
    const ov = new Map<
      number,
      { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
    >();
    ov.set(x.id, { status: 'visiting', highlightKeyIndex: k, tagText: `待替换 ${op.key}` });
    ov.set(succ.id, { status: 'found', highlightKeyIndex: 0, tagText: `直接后继 ${succKey}` });
    pushStep({
      overrides: ov,
      caseTag: '非叶转叶 · 后继替换',
      arrowHints: [{ fromNodeId: succ.id, toNodeId: x.id, label: `后继 ${succKey} 上移`, tone: 'blue' }],
      caption: `关键码 ${op.key} 位于内部节点，沿右侧分支一路向左找到叶节点中的直接后继 ${succKey}，用 ${succKey} 覆盖 ${op.key}，从而把删除问题转化为叶节点删除。`,
      codeLines: [1],
      codeSection: 'remove',
    });

    x.keys[k] = succKey;
    x = succ;
    k = 0;
  }

  // Remove key at leaf x.keys[k]
  const removedLeafKey = x.keys[k];
  x.keys.splice(k, 1);
  x.children.pop();

  const underflow = x.children.length < a && (x.parent !== null || (x.keys.length === 0 && tree.countKeys() > 0));
  pushStep({
    overrides: new Map([
      [
        x.id,
        {
          status: underflow ? 'underflow' : 'visiting',
          tagText: underflow ? `下溢（${x.keys.length} 键 < ${a - 1}）` : '删除完成',
        },
      ],
    ]),
    caseTag: underflow ? '叶节点发生下溢' : '直接删除',
    caption: underflow
      ? `从叶节点移除 ${removedLeafKey} 后，剩余关键码仅 ${x.keys.length} 个（低于下限 ${a - 1}），触发下溢修复。`
      : `从叶节点移除 ${removedLeafKey} 后仍满足下限要求，无需调整。`,
    codeLines: [2],
    codeSection: 'remove',
  });

  // solveUnderflow
  let curX: MNode | null = x;
  while (curX && curX.children.length < a) {
    const p: MNode | null = curX.parent;
    if (!p) {
      // Case #0: root
      if (curX.keys.length < 1 && curX.children[0]) {
        const soleChild: MNode = curX.children[0];
        pushStep({
          overrides: new Map([
            [curX.id, { status: 'underflow', tagText: '空树根即将坍塌' }],
            [soleChild.id, { status: 'new-node', tagText: '继任新根' }],
          ]),
          caseTag: 'Case #0 · 树根坍塌',
          arrowHints: [{ fromNodeId: soleChild.id, toNodeId: curX.id, label: '树高 -1', tone: 'rose' }],
          caption: `下溢传播至树根且树根已无关键码，由其唯一子节点接任新树根，全树高度降低一层（这是 B-树降低高度的唯一途径）。`,
          codeLines: [4, 5, 6],
          codeSection: 'remove',
        });
        tree.root = soleChild;
        soleChild.parent = null;
        pushStep({
          overrides: new Map([[soleChild.id, { status: 'found', tagText: `新树根（h=${tree.getHeight()}）` }]]),
          caseTag: 'Case #0 完成',
          caption: `树根坍塌完成，全树高度降至 ${tree.getHeight()}，下溢修复结束。`,
          codeLines: [7],
          codeSection: 'remove',
        });
      }
      break;
    }

    const idx = p.children.indexOf(curX);
    const ls: MNode | null = idx > 0 ? p.children[idx - 1] : null;
    const rs: MNode | null = idx < p.keys.length ? p.children[idx + 1] : null;

    // Case #1L: borrow from left sibling
    if (ls && ls.children.length > a) {
      const donorKey = ls.keys[ls.keys.length - 1];
      const pivotKey = p.keys[idx - 1];
      const ov = new Map<
        number,
        { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
      >();
      ov.set(curX.id, { status: 'underflow', tagText: '下溢节点' });
      ov.set(ls.id, { status: 'sibling-donor', highlightKeyIndex: ls.keys.length - 1, tagText: `富裕左兄借出 ${donorKey}` });
      ov.set(p.id, { status: 'visiting', highlightKeyIndex: idx - 1, tagText: `轴点 ${pivotKey} 下移` });

      pushStep({
        overrides: ov,
        caseTag: 'Case #1L · 向左兄弟借键',
        arrowHints: [
          { fromNodeId: ls.id, toNodeId: p.id, label: `${donorKey} 上升`, tone: 'emerald' },
          { fromNodeId: p.id, toNodeId: curX.id, label: `${pivotKey} 补位`, tone: 'emerald' },
        ],
        caption: `情况 #1L：左兄弟 [${ls.keys.join(', ')}] 关键码富裕（共 ${ls.keys.length} 个），执行右旋借键：父轴点 ${pivotKey} 落入下溢节点左端，左兄弟最大键 ${donorKey} 升至父节点补位。`,
        codeLines: [11, 12, 13],
        codeSection: 'remove',
      });

      curX.keys.unshift(pivotKey);
      p.keys[idx - 1] = ls.keys.pop()!;
      const movedChild = ls.children.pop() ?? null;
      curX.children.unshift(movedChild);
      if (movedChild) movedChild.parent = curX;

      pushStep({
        overrides: new Map([
          [curX.id, { status: 'found', highlightKeyIndex: 0, tagText: '恢复平衡' }],
          [p.id, { status: 'found', highlightKeyIndex: idx - 1, tagText: '已更新轴点' }],
          [ls.id, { status: 'normal', tagText: '仍满足下限' }],
        ]),
        caseTag: 'Case #1L 完成',
        caption: `左借完成，受影响的节点均满足阶次约束，且父节点关键码总数未变，修复立即结束。`,
        codeLines: [13],
        codeSection: 'remove',
      });
      break;
    }

    // Case #1R: borrow from right sibling
    if (rs && rs.children.length > a) {
      const donorKey = rs.keys[0];
      const pivotKey = p.keys[idx];
      const ov = new Map<
        number,
        { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
      >();
      ov.set(curX.id, { status: 'underflow', tagText: '下溢节点' });
      ov.set(rs.id, { status: 'sibling-donor', highlightKeyIndex: 0, tagText: `富裕右兄借出 ${donorKey}` });
      ov.set(p.id, { status: 'visiting', highlightKeyIndex: idx, tagText: `轴点 ${pivotKey} 下移` });

      pushStep({
        overrides: ov,
        caseTag: 'Case #1R · 向右兄弟借键',
        arrowHints: [
          { fromNodeId: rs.id, toNodeId: p.id, label: `${donorKey} 上升`, tone: 'emerald' },
          { fromNodeId: p.id, toNodeId: curX.id, label: `${pivotKey} 补位`, tone: 'emerald' },
        ],
        caption: `情况 #1R：右兄弟 [${rs.keys.join(', ')}] 关键码富裕（共 ${rs.keys.length} 个），执行左旋借键：父轴点 ${pivotKey} 落入下溢节点右端，右兄弟最小键 ${donorKey} 升至父节点补位。`,
        codeLines: [16, 17, 18],
        codeSection: 'remove',
      });

      curX.keys.push(pivotKey);
      p.keys[idx] = rs.keys.shift()!;
      const movedChild = rs.children.shift() ?? null;
      curX.children.push(movedChild);
      if (movedChild) movedChild.parent = curX;

      pushStep({
        overrides: new Map([
          [curX.id, { status: 'found', highlightKeyIndex: curX.keys.length - 1, tagText: '恢复平衡' }],
          [p.id, { status: 'found', highlightKeyIndex: idx, tagText: '已更新轴点' }],
          [rs.id, { status: 'normal', tagText: '仍满足下限' }],
        ]),
        caseTag: 'Case #1R 完成',
        caption: `右借完成，各节点均满足阶次约束，父节点关键码数量保持不变，修复结束。`,
        codeLines: [18],
        codeSection: 'remove',
      });
      break;
    }

    // Case #2: merge with sibling
    let leftNode: MNode;
    let rightNode: MNode;
    let pivotIndex: number;
    if (rs) {
      leftNode = curX;
      rightNode = rs;
      pivotIndex = idx;
    } else {
      leftNode = ls!;
      rightNode = curX;
      pivotIndex = idx - 1;
    }
    const pivotKey = p.keys[pivotIndex];

    const preMergeOv = new Map<
      number,
      { status?: BTreeNodeStatus; highlightKeyIndex?: number | null; tagText?: string | null }
    >();
    preMergeOv.set(leftNode.id, { status: leftNode === curX ? 'underflow' : 'merged', tagText: '合并左端' });
    preMergeOv.set(rightNode.id, { status: rightNode === curX ? 'underflow' : 'merged', tagText: '合并右端' });
    preMergeOv.set(p.id, { status: 'visiting', highlightKeyIndex: pivotIndex, tagText: `吐还分隔键 ${pivotKey}` });

    pushStep({
      overrides: preMergeOv,
      caseTag: 'Case #2 · 与兄弟合并',
      arrowHints: [
        { fromNodeId: p.id, toNodeId: leftNode.id, label: `吐还 ${pivotKey}`, tone: 'blue' },
        { fromNodeId: rightNode.id, toNodeId: leftNode.id, label: '并入左侧', tone: 'blue' },
      ],
      caption: `情况 #2：左右兄弟均不富裕，无法借键。从父节点取出分隔关键码 ${pivotKey}，将 [${leftNode.keys.join(', ')}]、${pivotKey} 与 [${rightNode.keys.join(', ')}] 合并为一个节点。`,
      codeLines: [20, 21],
      codeSection: 'remove',
    });

    p.keys.splice(pivotIndex, 1);
    p.children.splice(pivotIndex + 1, 1);
    leftNode.keys.push(pivotKey, ...rightNode.keys);
    for (const ch of rightNode.children) {
      if (ch) ch.parent = leftNode;
    }
    leftNode.children.push(...rightNode.children);

    const parentNowUnderflow =
      p.children.length < a && (p.parent !== null || (p.keys.length === 0 && tree.countKeys() > 0));
    pushStep({
      overrides: new Map([
        [leftNode.id, { status: 'merged', tagText: '合并后新节点' }],
        [
          p.id,
          {
            status: parentNowUnderflow ? 'underflow' : 'found',
            tagText: parentNowUnderflow ? '父节点级联下溢' : '父节点仍合法',
          },
        ],
      ]),
      caseTag: parentNowUnderflow ? '父节点级联下溢' : '合并完成',
      caption: parentNowUnderflow
        ? `合并生成 [${leftNode.keys.join(', ')}]。但父节点失去 ${pivotKey} 后仅剩 ${p.keys.length} 个关键码，继续向上层传播修复。`
        : `合并生成 [${leftNode.keys.join(', ')}]，父节点仍满足阶次约束，下溢修复结束。`,
      codeLines: [22],
      codeSection: 'remove',
    });

    curX = p;
  }

  pushStep({
    caseTag: '删除完成',
    caption: `关键码 ${op.key} 删除与平衡修复全部完成。当前共 ${tree.countKeys()} 个关键码，树高 ${tree.getHeight()}。`,
    codeLines: [23],
    codeSection: 'remove',
  });

  return { steps, finalData: tree.toData() };
}
