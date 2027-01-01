export type RBColor = 'R' | 'B';

export type RBCaseTag =
  | 'RR-1'
  | 'RR-2'
  | 'BB-1'
  | 'BB-2R'
  | 'BB-2B'
  | 'BB-3'
  | '直接染黑'
  | '根染黑'
  | '平衡完成'
  | null;

export interface RBNodeSnap {
  id: number;
  key: number;
  color: RBColor;
  lcId: number | null;
  rcId: number | null;
  parentId: number | null;
  depth: number;
  inOrderRank: number;
  blackHeight: number;
  roleLabel: string | null;
  isViolation: boolean;
}

export interface B24SuperNodeSnap {
  id: string;
  entries: { id: number; key: number; color: RBColor; isViolation?: boolean }[];
  childIds: (string | null)[];
  parentId: string | null;
  depth: number;
  status: 'normal' | 'overflow' | 'reorder' | 'underflow' | 'highlight';
  note: string | null;
}

export interface RBRotationArrow {
  fromId: number;
  toId: number;
  label: string;
  direction: 'cw' | 'ccw';
}

export interface RBTraceStep {
  nodes: RBNodeSnap[];
  rootId: number | null;
  b24Nodes: B24SuperNodeSnap[];
  b24RootId: string | null;
  doubleBlackNull: { parentId: number; side: 'lc' | 'rc' } | null;
  caseTag: RBCaseTag;
  rotationsCount: number;
  recolorsCount: number;
  treeBlackHeight: number;
  treeHeight: number;
  rotationArrow: RBRotationArrow | null;
  caption: string;
  codeSection: 'insert' | 'remove';
  codeLines: number[];
}

export interface RBTreeData {
  nodes: {
    id: number;
    key: number;
    color: RBColor;
    lcId: number | null;
    rcId: number | null;
    parentId: number | null;
  }[];
  rootId: number | null;
  nextId: number;
}

export const RB_INSERT_CODE: string[] = [
  'template <typename T> void RedBlack<T>::solveDoubleRed() {',
  '   for ( BNP<T> x = _x; ; ) {',
  '      if ( !x->parent ) { x->color = RBT_BLACK; break; } /* 抵达树根 */',
  '      BNP<T> p = x->parent; if ( IsBlack(p) ) break;     /* 父黑则终止 */',
  '      BNP<T> g = p->parent; BNP<T> u = Uncle(x);',
  '      if ( IsBlack(u) ) {                /* RR-1：叔父为黑（含 nullptr） */',
  '         rotate(g)->color = RBT_BLACK;   /* 3+4 重构：1~2 次旋转 */',
  '         g->color = RBT_RED; break;      /* 原祖父转红，一蹴而就 */',
  '      } else {                           /* RR-2：叔父为红（0 次旋转） */',
  '         p->color = u->color = RBT_BLACK;/* 等价于 4 阶 B-树分裂 */',
  '         g->color = RBT_RED; g->height++;',
  '         x = g;                          /* 祖父上交，继续上溯 */',
  '      }',
  '   }',
  '}',
];

export const RB_REMOVE_CODE: string[] = [
  'template <typename T> void RedBlack<T>::solveDoubleBlack() {',
  '   while ( _p ) {',
  '      BNP<T> s = ( _r == _p->lc ) ? _p->rc : _p->lc;',
  '      if ( IsBlack(s) ) {',
  '         if ( IsRed(s->lc) || IsRed(s->rc) ) { /* BB-1：黑兄有红子 t */',
  '            BNP<T> b = rotate(_p);             /* 1~2 次旋转借键 */',
  '            b->color = _p->color;',
  '            b->lc->color = b->rc->color = RBT_BLACK; break;',
  '         } else {                              /* 黑兄无红子：BB-2 */',
  '            s->color = RBT_RED; _p->height--;',
  '            if ( IsRed(_p) ) { _p->color = RBT_BLACK; break; } /* BB-2R */',
  '            else { _r = _p; _p = _r->parent; }                 /* BB-2B */',
  '         }',
  '      } else {                                 /* BB-3：红兄 s（1 旋） */',
  '         s->color = RBT_BLACK; _p->color = RBT_RED;',
  '         rotate(_p);                           /* 必转入 BB-1 或 BB-2R */',
  '      }',
  '   }',
  '}',
];

interface MNode {
  id: number;
  key: number;
  color: RBColor;
  lc: MNode | null;
  rc: MNode | null;
  parent: MNode | null;
}

const isBlack = (n: MNode | null): boolean => !n || n.color === 'B';
const isRed = (n: MNode | null): boolean => !!n && n.color === 'R';

class MutableRBT {
  root: MNode | null = null;
  nextId = 1;

  static fromData(data: RBTreeData): MutableRBT {
    const t = new MutableRBT();
    t.nextId = data.nextId;
    const map = new Map<number, MNode>();
    for (const nd of data.nodes) {
      map.set(nd.id, {
        id: nd.id,
        key: nd.key,
        color: nd.color,
        lc: null,
        rc: null,
        parent: null,
      });
    }
    for (const nd of data.nodes) {
      const cur = map.get(nd.id);
      if (!cur) continue;
      cur.lc = nd.lcId !== null ? (map.get(nd.lcId) ?? null) : null;
      cur.rc = nd.rcId !== null ? (map.get(nd.rcId) ?? null) : null;
      cur.parent = nd.parentId !== null ? (map.get(nd.parentId) ?? null) : null;
    }
    t.root = data.rootId !== null ? (map.get(data.rootId) ?? null) : null;
    return t;
  }

  toData(): RBTreeData {
    const nodes: RBTreeData['nodes'] = [];
    const dfs = (u: MNode | null) => {
      if (!u) return;
      nodes.push({
        id: u.id,
        key: u.key,
        color: u.color,
        lcId: u.lc?.id ?? null,
        rcId: u.rc?.id ?? null,
        parentId: u.parent?.id ?? null,
      });
      dfs(u.lc);
      dfs(u.rc);
    };
    dfs(this.root);
    return { nodes, rootId: this.root?.id ?? null, nextId: this.nextId };
  }

  attachLc(p: MNode, c: MNode | null) {
    p.lc = c;
    if (c) c.parent = p;
  }

  attachRc(p: MNode, c: MNode | null) {
    p.rc = c;
    if (c) c.parent = p;
  }

  replaceChild(p: MNode | null, oldChild: MNode, newChild: MNode | null) {
    if (!p) {
      this.root = newChild;
      if (newChild) newChild.parent = null;
      return;
    }
    if (p.lc === oldChild) this.attachLc(p, newChild);
    else this.attachRc(p, newChild);
  }

  connect34(
    a: MNode,
    b: MNode,
    c: MNode,
    t0: MNode | null,
    t1: MNode | null,
    t2: MNode | null,
    t3: MNode | null,
  ): MNode {
    this.attachLc(a, t0);
    this.attachRc(a, t1);
    this.attachLc(c, t2);
    this.attachRc(c, t3);
    this.attachLc(b, a);
    this.attachRc(b, c);
    return b;
  }

  /** Rotate around g -> p -> v (3+4 restructuring). Returns { newRoot, rotations } */
  rotateAt(v: MNode): { newRoot: MNode; rotations: 1 | 2; shape: 'LL' | 'LR' | 'RL' | 'RR' } {
    const p = v.parent!;
    const g = p.parent!;
    const gg = g.parent;
    let newRoot: MNode;
    let rotations: 1 | 2;
    let shape: 'LL' | 'LR' | 'RL' | 'RR';

    if (p === g.lc) {
      if (v === p.lc) {
        shape = 'LL';
        rotations = 1;
        newRoot = this.connect34(v, p, g, v.lc, v.rc, p.rc, g.rc);
      } else {
        shape = 'LR';
        rotations = 2;
        newRoot = this.connect34(p, v, g, p.lc, v.lc, v.rc, g.rc);
      }
    } else {
      if (v === p.rc) {
        shape = 'RR';
        rotations = 1;
        newRoot = this.connect34(g, p, v, g.lc, p.lc, v.lc, v.rc);
      } else {
        shape = 'RL';
        rotations = 2;
        newRoot = this.connect34(g, v, p, g.lc, v.lc, v.rc, p.rc);
      }
    }
    this.replaceChild(gg, g, newRoot);
    return { newRoot, rotations, shape };
  }

  /** Single rotation raising s above p (used in BB-3) */
  singleRotateUp(s: MNode) {
    const p = s.parent!;
    const g = p.parent;
    if (s === p.lc) {
      this.attachLc(p, s.rc);
      this.attachRc(s, p);
    } else {
      this.attachRc(p, s.lc);
      this.attachLc(s, p);
    }
    this.replaceChild(g, p, s);
  }
}

function computeBlackHeights(root: MNode | null): {
  bhMap: Map<number, number>;
  height: number;
  rootBH: number;
} {
  const bhMap = new Map<number, number>();
  let maxDepth = 0;

  const dfs = (u: MNode | null, depth: number): number => {
    if (!u) return 1; // Stature(nullptr) = Height(0) + IsBlack(1) = 1
    if (depth > maxDepth) maxDepth = depth;
    const ls = dfs(u.lc, depth + 1);
    const rs = dfs(u.rc, depth + 1);
    const bh = Math.max(ls, rs);
    bhMap.set(u.id, bh);
    return bh + (u.color === 'B' ? 1 : 0);
  };

  dfs(root, 1);
  return {
    bhMap,
    height: root ? maxDepth : 0,
    rootBH: root ? (bhMap.get(root.id) ?? 0) : 0,
  };
}

function buildB24Projection(
  root: MNode | null,
  violationIds: Set<number>,
  doubleBlackNull: { parentId: number; side: 'lc' | 'rc' } | null,
  doubleBlackNodeId: number | null,
  caseTag: RBCaseTag,
): { b24Nodes: B24SuperNodeSnap[]; b24RootId: string | null } {
  if (!root) return { b24Nodes: [], b24RootId: null };
  const result: B24SuperNodeSnap[] = [];

  const collectSupernode = (
    anchor: MNode,
    parentSuperId: string | null,
    depth: number,
  ): string => {
    const superId = `s-${anchor.id}`;
    const entries: B24SuperNodeSnap['entries'] = [];
    const childBranches: (MNode | 'DB_NULL' | null)[] = [];

    // In-order collect anchor + any attached red subtree (including transient double-red!)
    const absorb = (u: MNode, isAnchor: boolean) => {
      if (u.lc && u.lc.color === 'R') {
        absorb(u.lc, false);
      } else if (u.lc) {
        childBranches.push(u.lc);
      } else if (doubleBlackNull && doubleBlackNull.parentId === u.id && doubleBlackNull.side === 'lc') {
        childBranches.push('DB_NULL');
      } else {
        childBranches.push(null);
      }

      entries.push({
        id: u.id,
        key: u.key,
        color: u.color,
        isViolation: violationIds.has(u.id) || (!isAnchor && u.parent?.color === 'R'),
      });

      if (u.rc && u.rc.color === 'R') {
        absorb(u.rc, false);
      } else if (u.rc) {
        childBranches.push(u.rc);
      } else if (doubleBlackNull && doubleBlackNull.parentId === u.id && doubleBlackNull.side === 'rc') {
        childBranches.push('DB_NULL');
      } else {
        childBranches.push(null);
      }
    };

    absorb(anchor, true);

    const hasDoubleRedInside = entries.some((e) => e.isViolation) && (caseTag === 'RR-1' || caseTag === 'RR-2');
    let status: B24SuperNodeSnap['status'] = 'normal';
    let note: string | null = null;

    if (entries.length >= 4) {
      status = 'overflow';
      note = '4 键上溢（RR-2 分裂）';
    } else if (hasDoubleRedInside && caseTag === 'RR-1') {
      status = 'reorder';
      note = '居中非黑（RR-1 旋转）';
    } else if (doubleBlackNodeId !== null && entries.some((e) => e.id === doubleBlackNodeId)) {
      status = 'underflow';
      note = '黑高度亏缺（下溢）';
    } else if (entries.some((e) => violationIds.has(e.id))) {
      status = 'highlight';
    }

    const childIds: (string | null)[] = [];
    const curSnap: B24SuperNodeSnap = {
      id: superId,
      entries,
      childIds,
      parentId: parentSuperId,
      depth,
      status,
      note,
    };
    result.push(curSnap);

    for (let i = 0; i < childBranches.length; i++) {
      const br = childBranches[i];
      if (br === null) {
        childIds.push(null);
      } else if (br === 'DB_NULL') {
        const dbId = `db-${anchor.id}-${i}`;
        result.push({
          id: dbId,
          entries: [],
          childIds: [],
          parentId: superId,
          depth: depth + 1,
          status: 'underflow',
          note: '缺黑空节点（下溢）',
        });
        childIds.push(dbId);
      } else {
        const cid = collectSupernode(br, superId, depth + 1);
        childIds.push(cid);
      }
    }

    return superId;
  };

  const b24RootId = collectSupernode(root, null, 0);
  return { b24Nodes: result, b24RootId };
}

function snapshotRBT(
  tree: MutableRBT,
  roles: Map<number, string>,
  violationIds: Set<number>,
  doubleBlackNull: { parentId: number; side: 'lc' | 'rc' } | null,
  doubleBlackNodeId: number | null,
  caseTag: RBCaseTag,
): {
  nodes: RBNodeSnap[];
  b24Nodes: B24SuperNodeSnap[];
  b24RootId: string | null;
  treeBlackHeight: number;
  treeHeight: number;
} {
  const { bhMap, height, rootBH } = computeBlackHeights(tree.root);
  const nodes: RBNodeSnap[] = [];
  let rank = 0;

  const inorder = (u: MNode | null, depth: number) => {
    if (!u) return;
    inorder(u.lc, depth + 1);
    nodes.push({
      id: u.id,
      key: u.key,
      color: u.color,
      lcId: u.lc?.id ?? null,
      rcId: u.rc?.id ?? null,
      parentId: u.parent?.id ?? null,
      depth,
      inOrderRank: rank++,
      blackHeight: bhMap.get(u.id) ?? 1,
      roleLabel: roles.get(u.id) ?? null,
      isViolation: violationIds.has(u.id),
    });
    inorder(u.rc, depth + 1);
  };
  inorder(tree.root, 0);

  const { b24Nodes, b24RootId } = buildB24Projection(
    tree.root,
    violationIds,
    doubleBlackNull,
    doubleBlackNodeId,
    caseTag,
  );

  return { nodes, b24Nodes, b24RootId, treeBlackHeight: rootBH, treeHeight: height };
}

/** Helper to construct a verified valid RBT from an explicit specification */
interface NodeSpec {
  key: number;
  color: RBColor;
  lc?: NodeSpec;
  rc?: NodeSpec;
}

function buildFromSpec(spec: NodeSpec): RBTreeData {
  const t = new MutableRBT();
  const build = (s: NodeSpec | undefined, parent: MNode | null): MNode | null => {
    if (!s) return null;
    const node: MNode = {
      id: t.nextId++,
      key: s.key,
      color: s.color,
      lc: null,
      rc: null,
      parent,
    };
    node.lc = build(s.lc, node);
    node.rc = build(s.rc, node);
    return node;
  };
  t.root = build(spec, null);
  return t.toData();
}

export interface RBPreset {
  id: string;
  caseCode: 'RR-1' | 'RR-2' | 'BB-1' | 'BB-2R' | 'BB-2B' | 'BB-3';
  label: string;
  shortDesc: string;
  initialTree: RBTreeData;
  op: { type: 'insert' | 'remove'; key: number };
}

export const RB_PRESETS: RBPreset[] = [
  {
    id: 'rr1',
    caseCode: 'RR-1',
    label: 'RR-1 · 黑叔父旋转终止',
    shortDesc: '插入 12 后父红叔黑，经一次 3+4 重构与调色立即修复',
    initialTree: buildFromSpec({
      key: 30,
      color: 'B',
      lc: {
        key: 15,
        color: 'B',
        lc: { key: 10, color: 'R' },
      },
      rc: {
        key: 45,
        color: 'B',
        lc: { key: 40, color: 'R' },
        rc: { key: 50, color: 'R' },
      },
    }),
    op: { type: 'insert', key: 12 },
  },
  {
    id: 'rr2',
    caseCode: 'RR-2',
    label: 'RR-2 · 红叔父重染色上溯',
    shortDesc: '插入 2 后连续两层触发 RR-2（0 次旋转），最终树根染黑并增高',
    initialTree: buildFromSpec({
      key: 40,
      color: 'B',
      lc: {
        key: 20,
        color: 'R',
        lc: {
          key: 10,
          color: 'B',
          lc: { key: 5, color: 'R' },
          rc: { key: 15, color: 'R' },
        },
        rc: {
          key: 30,
          color: 'B',
          lc: { key: 25, color: 'R' },
          rc: { key: 35, color: 'R' },
        },
      },
      rc: {
        key: 60,
        color: 'R',
        lc: { key: 50, color: 'B' },
        rc: { key: 70, color: 'B' },
      },
    }),
    op: { type: 'insert', key: 2 },
  },
  {
    id: 'bb1',
    caseCode: 'BB-1',
    label: 'BB-1 · 黑兄有红子借键',
    shortDesc: '删除黑叶 10 后黑兄 30 拥有红子 35，旋转一次即可恢复黑平衡',
    initialTree: buildFromSpec({
      key: 20,
      color: 'B',
      lc: { key: 10, color: 'B' },
      rc: {
        key: 30,
        color: 'B',
        lc: { key: 25, color: 'R' },
        rc: { key: 35, color: 'R' },
      },
    }),
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'bb2r',
    caseCode: 'BB-2R',
    label: 'BB-2R · 红父合并即止',
    shortDesc: '删除黑叶 10 后黑兄 30 无红子、父 20 为红，0 次旋转直接完工',
    initialTree: buildFromSpec({
      key: 40,
      color: 'B',
      lc: {
        key: 20,
        color: 'R',
        lc: { key: 10, color: 'B' },
        rc: { key: 30, color: 'B' },
      },
      rc: {
        key: 60,
        color: 'B',
        lc: { key: 50, color: 'R' },
        rc: { key: 70, color: 'R' },
      },
    }),
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'bb2b',
    caseCode: 'BB-2B',
    label: 'BB-2B · 黑父合并上溯',
    shortDesc: '删除黑叶 10 后连续触发 BB-2B 向上传递，0 次旋转使全树黑高减 1',
    initialTree: buildFromSpec({
      key: 40,
      color: 'B',
      lc: {
        key: 20,
        color: 'B',
        lc: { key: 10, color: 'B' },
        rc: { key: 30, color: 'B' },
      },
      rc: {
        key: 60,
        color: 'B',
        lc: { key: 50, color: 'B' },
        rc: { key: 70, color: 'B' },
      },
    }),
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'bb3',
    caseCode: 'BB-3',
    label: 'BB-3 · 红兄旋转转 BB-1',
    shortDesc: '删除黑叶 10 遭遇红兄 40，先经 BB-3 单旋转出黑兄与红父，再由 BB-1 收尾',
    initialTree: buildFromSpec({
      key: 20,
      color: 'B',
      lc: { key: 10, color: 'B' },
      rc: {
        key: 40,
        color: 'R',
        lc: {
          key: 30,
          color: 'B',
          rc: { key: 35, color: 'R' },
        },
        rc: { key: 50, color: 'B' },
      },
    }),
    op: { type: 'remove', key: 10 },
  },
];

export function generateRedBlackTrace(
  initialData: RBTreeData,
  op: { type: 'insert' | 'remove'; key: number },
): { steps: RBTraceStep[]; finalData: RBTreeData } {
  const tree = MutableRBT.fromData(initialData);
  const steps: RBTraceStep[] = [];
  let rotationsCount = 0;
  let recolorsCount = 0;

  const pushStep = (opts: {
    roles?: Map<number, string>;
    violationIds?: Set<number>;
    doubleBlackNull?: { parentId: number; side: 'lc' | 'rc' } | null;
    doubleBlackNodeId?: number | null;
    caseTag?: RBCaseTag;
    rotationArrow?: RBRotationArrow | null;
    caption: string;
    codeSection: 'insert' | 'remove';
    codeLines: number[];
  }) => {
    const snap = snapshotRBT(
      tree,
      opts.roles ?? new Map(),
      opts.violationIds ?? new Set(),
      opts.doubleBlackNull ?? null,
      opts.doubleBlackNodeId ?? null,
      opts.caseTag ?? null,
    );
    steps.push({
      nodes: snap.nodes,
      rootId: tree.root?.id ?? null,
      b24Nodes: snap.b24Nodes,
      b24RootId: snap.b24RootId,
      doubleBlackNull: opts.doubleBlackNull ?? null,
      caseTag: opts.caseTag ?? null,
      rotationsCount,
      recolorsCount,
      treeBlackHeight: snap.treeBlackHeight,
      treeHeight: snap.treeHeight,
      rotationArrow: opts.rotationArrow ?? null,
      caption: opts.caption,
      codeSection: opts.codeSection,
      codeLines: opts.codeLines,
    });
  };

  pushStep({
    caption: `初始红黑树满足全部四条性质，树根黑高度为 ${computeBlackHeights(tree.root).rootBH}。准备执行 ${op.type}(${op.key})。`,
    codeSection: op.type,
    codeLines: [1],
  });

  if (op.type === 'insert') {
    if (!tree.root) {
      tree.root = { id: tree.nextId++, key: op.key, color: 'B', lc: null, rc: null, parent: null };
      recolorsCount += 1;
      pushStep({
        roles: new Map([[tree.root.id, '新根']]),
        caseTag: '根染黑',
        caption: `空树插入 ${op.key}，新节点作为树根并染成黑色，满足所有红黑树性质。`,
        codeSection: 'insert',
        codeLines: [3],
      });
      return { steps, finalData: tree.toData() };
    }

    let cur: MNode | null = tree.root;
    let hot: MNode = tree.root;
    while (cur) {
      if (cur.key === op.key) {
        pushStep({
          roles: new Map([[cur.id, '已存在']]),
          caseTag: '平衡完成',
          caption: `关键码 ${op.key} 已存在于树中，无需重复插入。`,
          codeSection: 'insert',
          codeLines: [1],
        });
        return { steps, finalData: tree.toData() };
      }
      hot = cur;
      cur = op.key < cur.key ? cur.lc : cur.rc;
    }

    const inserted: MNode = {
      id: tree.nextId++,
      key: op.key,
      color: 'R',
      lc: null,
      rc: null,
      parent: hot,
    };
    if (op.key < hot.key) hot.lc = inserted;
    else hot.rc = inserted;

    if (isBlack(hot)) {
      pushStep({
        roles: new Map([
          [inserted.id, 'x (新红)'],
          [hot.id, 'p (黑)'],
        ]),
        caseTag: '平衡完成',
        caption: `按 BST 规则将 ${op.key} 作为红节点插入到黑父 ${hot.key} 下方。黑高度与红黑约束均未受损，无需修正。`,
        codeSection: 'insert',
        codeLines: [4],
      });
      return { steps, finalData: tree.toData() };
    }

    // Double-red fix loop
    let x: MNode = inserted;
    pushStep({
      roles: new Map([
        [x.id, 'x'],
        [hot.id, 'p'],
      ]),
      violationIds: new Set([x.id, hot.id]),
      caption: `将 ${op.key} 染红插入后，节点 x=${x.key} 与父节点 p=${hot.key} 同为红色，出现双红缺陷，启动 solveDoubleRed 修复。`,
      codeSection: 'insert',
      codeLines: [2],
    });

    while (true) {
      if (!x.parent) {
        x.color = 'B';
        recolorsCount += 1;
        pushStep({
          roles: new Map([[x.id, 'x → 根染黑']]),
          caseTag: '根染黑',
          caption: `上溯抵达树根 ${x.key}，强制将其染成黑色。全树黑高度增加 1，双红修复彻底结束（累计旋转 ${rotationsCount} 次、重染色 ${recolorsCount} 次）。`,
          codeSection: 'insert',
          codeLines: [3],
        });
        break;
      }
      const p = x.parent;
      if (isBlack(p)) {
        pushStep({
          roles: new Map([
            [x.id, 'x'],
            [p.id, 'p (黑)'],
          ]),
          caseTag: '平衡完成',
          caption: `当前节点 x=${x.key} 的父节点 p=${p.key} 为黑色，不再存在双红缺陷，修复完成。`,
          codeSection: 'insert',
          codeLines: [4],
        });
        break;
      }

      const g = p.parent!;
      const u = p === g.lc ? g.rc : g.lc;

      if (isBlack(u)) {
        // RR-1
        const roles = new Map<number, string>([
          [x.id, 'x'],
          [p.id, 'p'],
          [g.id, 'g'],
        ]);
        if (u) roles.set(u.id, 'u (黑叔)');

        pushStep({
          roles,
          violationIds: new Set([x.id, p.id]),
          caseTag: 'RR-1',
          rotationArrow: {
            fromId: p.id,
            toId: g.id,
            label: '3+4 重构',
            direction: p === g.lc ? 'cw' : 'ccw',
          },
          caption: `情形 RR-1：叔父 ${u ? `u=${u.key}` : 'u=nullptr'} 为黑色。在等价 (2,4) B-树视角下，x、p、g 位于同一个三键节点内，只是居中关键码非黑。只需绕 g=${g.key} 执行 3+4 局部重构，将新子树根染黑、原祖父 g 染红即可一次收工。`,
          codeSection: 'insert',
          codeLines: [6, 7, 8],
        });

        const { newRoot, rotations, shape } = tree.rotateAt(x);
        newRoot.color = 'B';
        g.color = 'R';
        rotationsCount += rotations;
        recolorsCount += 2;

        pushStep({
          roles: new Map([
            [newRoot.id, '新根 b (黑)'],
            [newRoot.lc!.id, 'a (红)'],
            [newRoot.rc!.id, 'c (红)'],
          ]),
          caseTag: 'RR-1',
          caption: `RR-1 修复完成（形态 ${shape}，执行 ${rotations} 次旋转）：居中节点 ${newRoot.key} 升为黑根，两侧节点 ${newRoot.lc!.key} 与 ${newRoot.rc!.key} 为红孩子。全树恢复合法，无需继续向上传播。`,
          codeSection: 'insert',
          codeLines: [7, 8],
        });
        break;
      } else {
        // RR-2
        const roles = new Map<number, string>([
          [x.id, 'x'],
          [p.id, 'p (红)'],
          [g.id, 'g (黑)'],
          [u!.id, 'u (红叔)'],
        ]);

        pushStep({
          roles,
          violationIds: new Set([x.id, p.id, u!.id]),
          caseTag: 'RR-2',
          caption: `情形 RR-2：叔父 u=${u!.key} 同为红色。在等价 (2,4) B-树中，这等价于 4 键超级节点发生上溢分裂。无需任何旋转，只需将 p=${p.key}、u=${u!.key} 染黑，并将 g=${g.key} 染红上交，继续向上检查。`,
          codeSection: 'insert',
          codeLines: [9, 10, 11, 12],
        });

        p.color = 'B';
        u!.color = 'B';
        g.color = 'R';
        recolorsCount += 3;

        pushStep({
          roles: new Map([
            [p.id, 'p → 黑'],
            [u!.id, 'u → 黑'],
            [g.id, 'g → 红（上溯）'],
          ]),
          violationIds: g.parent && isRed(g.parent) ? new Set([g.id, g.parent.id]) : new Set(),
          caseTag: 'RR-2',
          caption: `RR-2 重染色完成（0 次旋转）：p=${p.key} 与 u=${u!.key} 转为黑色，g=${g.key} 转为红色。接下来以 x = ${g.key} 继续向上检查是否再次产生双红。`,
          codeSection: 'insert',
          codeLines: [12],
        });

        x = g;
      }
    }

    return { steps, finalData: tree.toData() };
  }

  // op.type === 'remove'
  let target: MNode | null = tree.root;
  while (target && target.key !== op.key) {
    target = op.key < target.key ? target.lc : target.rc;
  }
  if (!target) {
    pushStep({
      caseTag: '平衡完成',
      caption: `树中不存在关键码 ${op.key}，无需删除。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    return { steps, finalData: tree.toData() };
  }

  // Standard BST remove: if two children, swap value with direct successor
  let x = target;
  if (x.lc && x.rc) {
    let succ = x.rc;
    while (succ.lc) succ = succ.lc;
    pushStep({
      roles: new Map([
        [x.id, `待删 ${x.key}`],
        [succ.id, `直接后继 ${succ.key}`],
      ]),
      caption: `待删节点 ${x.key} 同时拥有左右分支，用其右子树最小节点（直接后继 ${succ.key}）替换其关键码，将删除位置转移至至多单分支的节点 ${succ.key}。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    const tmp = x.key;
    x.key = succ.key;
    succ.key = tmp;
    x = succ;
  }

  const deletedColor = x.color;
  const pInit = x.parent;
  const rInit = x.lc ?? x.rc;
  const deletedSide: 'lc' | 'rc' = pInit && pInit.lc === x ? 'lc' : 'rc';

  tree.replaceChild(pInit, x, rInit);

  if (!tree.root) {
    pushStep({
      caseTag: '平衡完成',
      caption: `删除唯一根节点 ${op.key} 后树为空。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    return { steps, finalData: tree.toData() };
  }

  if (deletedColor === 'R') {
    pushStep({
      roles: pInit ? new Map([[pInit.id, 'p']]) : new Map(),
      caseTag: '平衡完成',
      caption: `被摘除的节点为红色，删除后各条路径上的黑节点数不变，所有红黑树性质依然满足，删除直接完成。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    return { steps, finalData: tree.toData() };
  }

  if (isRed(rInit)) {
    rInit!.color = 'B';
    recolorsCount += 1;
    pushStep({
      roles: new Map([[rInit!.id, 'r → 染黑']]),
      caseTag: '直接染黑',
      caption: `被摘除节点为黑色，但接替者 r=${rInit!.key} 为红色。只需让 r 继承黑色（重染色 1 次、0 次旋转），该路径黑高度立即复原。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    return { steps, finalData: tree.toData() };
  }

  if (!pInit) {
    // Deleted root and rInit is new root (black)
    if (tree.root) tree.root.color = 'B';
    pushStep({
      caseTag: '平衡完成',
      caption: `被删除的是树根且继任者已成为新黑根，删除完成。`,
      codeSection: 'remove',
      codeLines: [1],
    });
    return { steps, finalData: tree.toData() };
  }

  // Double Black: deletedColor === 'B' and rInit is Black (or null)
  let r: MNode | null = rInit;
  let p: MNode | null = pInit;
  let sideOfR: 'lc' | 'rc' = deletedSide;

  pushStep({
    roles: new Map([
      [p.id, 'p'],
      ...(r ? [[r.id, 'r (双黑)'] as [number, string]] : []),
    ]),
    violationIds: r ? new Set([r.id]) : new Set(),
    doubleBlackNull: r === null ? { parentId: p.id, side: sideOfR } : null,
    doubleBlackNodeId: r ? r.id : null,
    caption: `被摘除节点与接替者 ${r ? `r=${r.key}` : 'r=nullptr'} 同为黑色，导致父节点 p=${p.key} 的${sideOfR === 'lc' ? '左' : '右'}分支黑高度亏缺 1 层（双黑缺陷），进入 solveDoubleBlack 修复。`,
    codeSection: 'remove',
    codeLines: [2, 3],
  });

  while (p) {
    const s = sideOfR === 'lc' ? p.rc : p.lc;
    if (!s) break;

    if (isBlack(s)) {
      const redChild =
        sideOfR === 'lc'
          ? isRed(s.rc)
            ? s.rc
            : isRed(s.lc)
              ? s.lc
              : null
          : isRed(s.lc)
            ? s.lc
            : isRed(s.rc)
              ? s.rc
              : null;

      if (redChild) {
        // BB-1
        const roles = new Map<number, string>([
          [p.id, 'p'],
          [s.id, 's (黑兄)'],
          [redChild.id, 't (红侄)'],
        ]);
        if (r) roles.set(r.id, 'r (双黑)');

        pushStep({
          roles,
          violationIds: new Set(r ? [r.id, redChild.id] : [redChild.id]),
          doubleBlackNull: r === null ? { parentId: p.id, side: sideOfR } : null,
          doubleBlackNodeId: r ? r.id : null,
          caseTag: 'BB-1',
          rotationArrow: {
            fromId: s.id,
            toId: p.id,
            label: 'BB-1 借键旋转',
            direction: s === p.lc ? 'cw' : 'ccw',
          },
          caption: `情形 BB-1：黑兄 s=${s.key} 至少有一个红孩子 t=${redChild.key}。在 (2,4) B-树视角下，等价于向富裕兄弟借一个关键码。绕 p、s、t 做 3+4 重构，新根继承原 p 的颜色，两子均染黑，双黑缺陷立即消除。`,
          codeSection: 'remove',
          codeLines: [5, 6, 7, 8],
        });

        const oldPColor = p.color;
        const { newRoot, rotations, shape } = tree.rotateAt(redChild);
        newRoot.color = oldPColor;
        if (newRoot.lc) newRoot.lc.color = 'B';
        if (newRoot.rc) newRoot.rc.color = 'B';
        rotationsCount += rotations;
        recolorsCount += 3;

        pushStep({
          roles: new Map([
            [newRoot.id, `新根 b (${oldPColor === 'R' ? '红' : '黑'})`],
            ...(newRoot.lc ? [[newRoot.lc.id, '黑'] as [number, string]] : []),
            ...(newRoot.rc ? [[newRoot.rc.id, '黑'] as [number, string]] : []),
          ]),
          caseTag: 'BB-1',
          caption: `BB-1 修复完成（形态 ${shape}，执行 ${rotations} 次旋转）：新根 ${newRoot.key} 继承了原父节点颜色，两侧孩子均转为黑色，全树恢复黑平衡（累计旋转 ${rotationsCount} 次、重染色 ${recolorsCount} 次）。`,
          codeSection: 'remove',
          codeLines: [7, 8],
        });
        break;
      } else {
        // BB-2R or BB-2B
        const pWasRed = isRed(p);
        const tag: RBCaseTag = pWasRed ? 'BB-2R' : 'BB-2B';
        const roles = new Map<number, string>([
          [p.id, pWasRed ? 'p (红父)' : 'p (黑父)'],
          [s.id, 's (黑兄)'],
        ]);
        if (r) roles.set(r.id, 'r (双黑)');

        pushStep({
          roles,
          violationIds: new Set(r ? [r.id, s.id] : [s.id]),
          doubleBlackNull: r === null ? { parentId: p.id, side: sideOfR } : null,
          doubleBlackNodeId: r ? r.id : null,
          caseTag: tag,
          caption: pWasRed
            ? `情形 BB-2R：黑兄 s=${s.key} 无红孩子且父 p=${p.key} 为红色。等价于在 (2,4) B-树中将下溢节点与兄弟合并，父节点吐出红键 p 后仍有黑键留守不会继续下溢。0 次旋转，只需将 s 染红、p 染黑即可结束。`
            : `情形 BB-2B：黑兄 s=${s.key} 无红孩子且父 p=${p.key} 同为黑色。等价于 (2,4) B-树合并后父节点也随之空缺下溢。0 次旋转，只需将 s 染红使 p 两侧重新对齐，但 p 的黑高度下降 1 层，将双黑缺陷上移至 p。`,
          codeSection: 'remove',
          codeLines: pWasRed ? [9, 10, 11] : [9, 10, 12],
        });

        s.color = 'R';
        recolorsCount += 1;

        if (pWasRed) {
          p.color = 'B';
          recolorsCount += 1;
          pushStep({
            roles: new Map([
              [p.id, 'p → 黑'],
              [s.id, 's → 红'],
            ]),
            caseTag: 'BB-2R',
            caption: `BB-2R 修复完成（0 次旋转）：s=${s.key} 转为红色、p=${p.key} 转为黑色，全树黑高度与红黑约束全部恢复（累计旋转 ${rotationsCount} 次、重染色 ${recolorsCount} 次）。`,
            codeSection: 'remove',
            codeLines: [11],
          });
          break;
        } else {
          const nextP: MNode | null = p.parent;
          const nextSide: 'lc' | 'rc' = nextP && nextP.lc === p ? 'lc' : 'rc';
          pushStep({
            roles: new Map([
              [s.id, 's → 红'],
              [p.id, nextP ? '新 r (双黑上溯)' : '抵达树根'],
            ]),
            violationIds: nextP ? new Set([p.id]) : new Set(),
            doubleBlackNodeId: nextP ? p.id : null,
            caseTag: 'BB-2B',
            caption: nextP
              ? `BB-2B 完成一轮（0 次旋转）：s=${s.key} 染红，p=${p.key} 两侧黑高度齐平但整体少 1，将双黑缺陷上溯至父节点 ${nextP.key} 处继续修复。`
              : `BB-2B 上溯至树根 ${p.key}：s=${s.key} 染红，全树黑高度整体减少 1 层，删除修复彻底结束（累计旋转 ${rotationsCount} 次、重染色 ${recolorsCount} 次）。`,
            codeSection: 'remove',
            codeLines: [12],
          });
          r = p;
          p = nextP;
          sideOfR = nextSide;
        }
      }
    } else {
      // BB-3: red sibling s
      const roles = new Map<number, string>([
        [p.id, 'p (黑)'],
        [s.id, 's (红兄)'],
      ]);
      if (r) roles.set(r.id, 'r (双黑)');

      pushStep({
        roles,
        violationIds: new Set(r ? [r.id, s.id] : [s.id]),
        doubleBlackNull: r === null ? { parentId: p.id, side: sideOfR } : null,
        doubleBlackNodeId: r ? r.id : null,
        caseTag: 'BB-3',
        rotationArrow: {
          fromId: s.id,
          toId: p.id,
          label: s === p.lc ? 'BB-3 zig(p)' : 'BB-3 zag(p)',
          direction: s === p.lc ? 'cw' : 'ccw',
        },
        caption: `情形 BB-3：兄弟 s=${s.key} 为红色（其孩子必为黑色）。在 (2,4) B-树中只是交换同一超级节点内 s 与 p 的角色。对 p=${p.key} 执行 1 次单旋并互换 s 与 p 的颜色，使 r 获得新的黑兄弟 s' 与红父 p，下一步必然落入 BB-1 或 BB-2R。`,
        codeSection: 'remove',
        codeLines: [14, 15, 16],
      });

      s.color = 'B';
      p.color = 'R';
      tree.singleRotateUp(s);
      rotationsCount += 1;
      recolorsCount += 2;

      const newS = sideOfR === 'lc' ? p.rc : p.lc;
      pushStep({
        roles: new Map([
          [s.id, '原 s → 黑'],
          [p.id, 'p → 红父'],
          ...(newS ? [[newS.id, "新黑兄 s'"] as [number, string]] : []),
          ...(r ? [[r.id, 'r (双黑)'] as [number, string]] : []),
        ]),
        violationIds: r ? new Set([r.id]) : new Set(),
        doubleBlackNull: r === null ? { parentId: p.id, side: sideOfR } : null,
        doubleBlackNodeId: r ? r.id : null,
        caseTag: 'BB-3',
        caption: `BB-3 单旋完成：s=${s.key} 升为黑节点，p=${p.key} 降为红父，双黑节点 r 现在面对黑兄 ${newS ? newS.key : '空'}。由于父节点已转红，下一轮必定直接进入 BB-1 或 BB-2R 结束修复。`,
        codeSection: 'remove',
        codeLines: [16],
      });
      // Notice p and r and sideOfR remain valid for the next iteration!
    }
  }

  return { steps, finalData: tree.toData() };
}
