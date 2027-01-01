export type SplayMode = 'double' | 'single';

export type SplayTag =
  | 'LL (zig-zig)'
  | 'RR (zag-zag)'
  | 'LR (zig-zag)'
  | 'RL (zag-zig)'
  | 'L (zig)'
  | 'R (zag)'
  | '单层 zig'
  | '单层 zag';

export interface SplayNodeSnap {
  id: number;
  key: number;
  lcId: number | null;
  rcId: number | null;
  parentId: number | null;
  depth: number;
  inOrderRank: number;
  subtreeSize: number;
  potential: number; // log2(|v|)
}

export interface SplayRotationArrow {
  fromId: number;
  toId: number;
  label: string;
  direction: 'cw' | 'ccw';
}

export interface SplayPotentialRecord {
  stepNo: number;
  opLabel: string;
  targetKey: number;
  tag: SplayTag;
  actualTk: number;
  sizeBeforeV: number;
  sizeAfterV: number;
  phiBeforeV: number;
  phiAfterV: number;
  deltaPhiTree: number;
  amortizedAk: number;
  boundValue: number;
  boundFormula: string;
  isFinalSingle: boolean;
}

export interface SplayTraceStep {
  nodes: SplayNodeSnap[];
  rootId: number | null;
  detachedLeftNodes: SplayNodeSnap[];
  detachedLeftRootId: number | null;
  phase:
    | 'init'
    | 'search-visit'
    | 'splay-identify'
    | 'splay-rotate'
    | 'insert-graft'
    | 'remove-detach'
    | 'remove-attach'
    | 'complete';
  opLabel: string;
  splayTag: SplayTag | null;
  focusV: number | null;
  focusP: number | null;
  focusG: number | null;
  visitedIds: number[];
  rotationArrow: SplayRotationArrow | null;
  treeHeight: number;
  totalPotential: number;
  cumulativeRotations: number;
  heightHistory: { label: string; height: number }[];
  potentialLog: SplayPotentialRecord[];
  caption: string;
  codeLines: number[];
}

export interface SplayTreeData {
  nodes: { id: number; key: number; lcId: number | null; rcId: number | null; parentId: number | null }[];
  rootId: number | null;
  nextId: number;
}

export type SplayOp =
  | { type: 'search'; key: number }
  | { type: 'insert'; key: number }
  | { type: 'remove'; key: number };

export const SPLAY_DOUBLE_CODE: string[] = [
  'template <typename T> BNP<T> Splay<T>::splay( BNP<T> v ) {',
  '   for ( BNP<T> p, g; (p = v->parent) && (g = p->parent); ) {',
  '      BNP<T> gg = g->parent;',
  '      switch ( ((p == g->rc) << 1) | (v == p->rc) ) {',
  '         case 0b00: /* LL: 先 zig(g) 再 zig(p) */',
  '            g->attachLc(p->rc); p->attachRc(g);',
  '            p->attachLc(v->rc); v->attachRc(p); break;',
  '         case 0b01: /* LR: 先 zag(p) 再 zig(g) */',
  '            p->attachRc(v->lc); g->attachLc(v->rc);',
  '            v->attachLc(p); v->attachRc(g); break;',
  '         case 0b10: /* RL: 先 zig(p) 再 zag(g) */',
  '            p->attachLc(v->rc); g->attachRc(v->lc);',
  '            v->attachRc(p); v->attachLc(g); break;',
  '         default:   /* RR: 先 zag(g) 再 zag(p) */',
  '            g->attachRc(p->lc); p->attachLc(g);',
  '            p->attachRc(v->lc); v->attachLc(p); break;',
  '      }',
  '      if ( !gg ) v->parent = nullptr;',
  '      else ( g == gg->lc ) ? gg->attachLc(v) : gg->attachRc(v);',
  '   }',
  '   if ( BNP<T> p = v->parent ) { /* 末尾至多一次单层旋转 L / R */',
  '      if ( v == p->lc ) { p->attachLc(v->rc); v->attachRc(p); }',
  '      else              { p->attachRc(v->lc); v->attachLc(p); }',
  '      v->parent = nullptr;',
  '   }',
  '   return _root = v;',
  '}',
];

export const SPLAY_SINGLE_CODE: string[] = [
  'template <typename T> BNP<T> Splay<T>::splaySingle( BNP<T> v ) {',
  '   while ( BNP<T> p = v->parent ) { /* 每次只向上考察父节点一层 */',
  '      BNP<T> g = p->parent;',
  '      if ( v == p->lc ) { /* 单层右旋 zig(p) */',
  '         p->attachLc(v->rc); v->attachRc(p);',
  '      } else {            /* 单层左旋 zag(p) */',
  '         p->attachRc(v->lc); v->attachLc(p);',
  '      }',
  '      if ( !g ) v->parent = nullptr;',
  '      else ( p == g->lc ) ? g->attachLc(v) : g->attachRc(v);',
  '   }',
  '   return _root = v;',
  '}',
];

interface MNode {
  id: number;
  key: number;
  lc: MNode | null;
  rc: MNode | null;
  parent: MNode | null;
}

class MutableSplay {
  root: MNode | null = null;
  nextId = 1;

  static fromData(data: SplayTreeData): MutableSplay {
    const t = new MutableSplay();
    t.nextId = data.nextId;
    const map = new Map<number, MNode>();
    for (const n of data.nodes) {
      map.set(n.id, { id: n.id, key: n.key, lc: null, rc: null, parent: null });
    }
    for (const n of data.nodes) {
      const cur = map.get(n.id);
      if (!cur) continue;
      cur.lc = n.lcId !== null ? (map.get(n.lcId) ?? null) : null;
      cur.rc = n.rcId !== null ? (map.get(n.rcId) ?? null) : null;
      cur.parent = n.parentId !== null ? (map.get(n.parentId) ?? null) : null;
    }
    t.root = data.rootId !== null ? (map.get(data.rootId) ?? null) : null;
    return t;
  }

  toData(): SplayTreeData {
    const nodes: SplayTreeData['nodes'] = [];
    const visit = (u: MNode | null) => {
      if (!u) return;
      nodes.push({
        id: u.id,
        key: u.key,
        lcId: u.lc?.id ?? null,
        rcId: u.rc?.id ?? null,
        parentId: u.parent?.id ?? null,
      });
      visit(u.lc);
      visit(u.rc);
    };
    visit(this.root);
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

  replaceChild(parent: MNode | null, oldChild: MNode, newChild: MNode | null) {
    if (!parent) {
      this.root = newChild;
      if (newChild) newChild.parent = null;
      return;
    }
    if (parent.lc === oldChild) {
      this.attachLc(parent, newChild);
    } else {
      this.attachRc(parent, newChild);
    }
  }

  zig(p: MNode) {
    const v = p.lc;
    if (!v) return;
    const g = p.parent;
    this.attachLc(p, v.rc);
    this.attachRc(v, p);
    this.replaceChild(g, p, v);
  }

  zag(p: MNode) {
    const v = p.rc;
    if (!v) return;
    const g = p.parent;
    this.attachRc(p, v.lc);
    this.attachLc(v, p);
    this.replaceChild(g, p, v);
  }
}

function snapshotSubtree(root: MNode | null): {
  nodes: SplayNodeSnap[];
  height: number;
  totalPotential: number;
  sizeMap: Map<number, number>;
} {
  const sizeMap = new Map<number, number>();
  const depthMap = new Map<number, number>();
  let maxDepth = -1;

  const calcSize = (u: MNode | null, depth: number): number => {
    if (!u) return 0;
    depthMap.set(u.id, depth);
    if (depth > maxDepth) maxDepth = depth;
    const s = 1 + calcSize(u.lc, depth + 1) + calcSize(u.rc, depth + 1);
    sizeMap.set(u.id, s);
    return s;
  };
  calcSize(root, 0);

  const nodes: SplayNodeSnap[] = [];
  let rank = 0;
  let totalPotential = 0;
  const inorder = (u: MNode | null) => {
    if (!u) return;
    inorder(u.lc);
    const sz = sizeMap.get(u.id) ?? 1;
    const phi = Math.log2(sz);
    totalPotential += phi;
    nodes.push({
      id: u.id,
      key: u.key,
      lcId: u.lc?.id ?? null,
      rcId: u.rc?.id ?? null,
      parentId: u.parent?.id ?? null,
      depth: depthMap.get(u.id) ?? 0,
      inOrderRank: rank++,
      subtreeSize: sz,
      potential: phi,
    });
    inorder(u.rc);
  };
  inorder(root);

  return {
    nodes,
    height: root ? maxDepth + 1 : 0,
    totalPotential,
    sizeMap,
  };
}

export function buildLeftChainData(n: number): SplayTreeData {
  const t = new MutableSplay();
  let prev: MNode | null = null;
  for (let k = n; k >= 1; k--) {
    const node: MNode = { id: t.nextId++, key: k, lc: null, rc: null, parent: null };
    if (!prev) {
      t.root = node;
    } else {
      t.attachLc(prev, node);
    }
    prev = node;
  }
  return t.toData();
}

export function buildBSTData(keys: number[]): SplayTreeData {
  const t = new MutableSplay();
  for (const k of keys) {
    if (!t.root) {
      t.root = { id: t.nextId++, key: k, lc: null, rc: null, parent: null };
      continue;
    }
    let cur: MNode | null = t.root;
    let hot: MNode = t.root;
    let exists = false;
    while (cur) {
      if (cur.key === k) {
        exists = true;
        break;
      }
      hot = cur;
      cur = k < cur.key ? cur.lc : cur.rc;
    }
    if (exists) continue;
    const node: MNode = { id: t.nextId++, key: k, lc: null, rc: null, parent: hot };
    if (k < hot.key) hot.lc = node;
    else hot.rc = node;
  }
  return t.toData();
}

export function generateSplayTrace(
  initialData: SplayTreeData,
  ops: SplayOp[],
  mode: SplayMode,
): { steps: SplayTraceStep[]; finalData: SplayTreeData } {
  const tree = MutableSplay.fromData(initialData);
  const steps: SplayTraceStep[] = [];
  let cumulativeRotations = 0;
  let potentialLog: SplayPotentialRecord[] = [];
  let detachedLeftRoot: MNode | null = null;

  const initSnap = snapshotSubtree(tree.root);
  const heightHistory: { label: string; height: number }[] = [
    { label: '初始', height: initSnap.height },
  ];

  const pushStep = (partial: {
    phase: SplayTraceStep['phase'];
    opLabel: string;
    splayTag?: SplayTag | null;
    focusV?: number | null;
    focusP?: number | null;
    focusG?: number | null;
    visitedIds?: number[];
    rotationArrow?: SplayRotationArrow | null;
    caption: string;
    codeLines?: number[];
  }) => {
    const mainSnap = snapshotSubtree(tree.root);
    const leftSnap = snapshotSubtree(detachedLeftRoot);
    steps.push({
      nodes: mainSnap.nodes,
      rootId: tree.root?.id ?? null,
      detachedLeftNodes: leftSnap.nodes,
      detachedLeftRootId: detachedLeftRoot?.id ?? null,
      phase: partial.phase,
      opLabel: partial.opLabel,
      splayTag: partial.splayTag ?? null,
      focusV: partial.focusV ?? null,
      focusP: partial.focusP ?? null,
      focusG: partial.focusG ?? null,
      visitedIds: partial.visitedIds ?? [],
      rotationArrow: partial.rotationArrow ?? null,
      treeHeight: mainSnap.height,
      totalPotential: mainSnap.totalPotential,
      cumulativeRotations,
      heightHistory: [...heightHistory],
      potentialLog: [...potentialLog],
      caption: partial.caption,
      codeLines: partial.codeLines ?? [],
    });
  };

  const opSummary =
    ops.length === 1
      ? ops[0].type === 'search'
        ? `search(${ops[0].key})`
        : ops[0].type === 'insert'
          ? `insert(${ops[0].key})`
          : `remove(${ops[0].key})`
      : `${ops.length} 步连续访问序列`;

  pushStep({
    phase: 'init',
    opLabel: opSummary,
    caption: `初始伸展树共含 ${initSnap.nodes.length} 个节点，当前树高为 ${initSnap.height}，树势能总和为 ${initSnap.totalPotential.toFixed(2)}。当前模式为${mode === 'double' ? '双层伸展（自底向上每次考察祖孙三代 g、p、v）' : '逐层伸展（每次仅与父节点 p 做单次旋转）'}。`,
    codeLines: [1],
  });

  const bstSearchNode = (
    targetKey: number,
    opLabel: string,
    recordSearchSteps: boolean,
  ): { found: MNode | null; hot: MNode | null; visited: number[] } => {
    let cur = tree.root;
    let hot: MNode | null = null;
    const visited: number[] = [];
    while (cur) {
      visited.push(cur.id);
      if (cur.key === targetKey) {
        if (recordSearchSteps) {
          pushStep({
            phase: 'search-visit',
            opLabel,
            focusV: cur.id,
            visitedIds: [...visited],
            caption: `沿搜索树路径抵达节点 ${cur.key}，与目标关键码 ${targetKey} 命中。接下来将节点 ${cur.key} 伸展至树根。`,
            codeLines: [1],
          });
        }
        return { found: cur, hot: cur.parent, visited };
      }
      hot = cur;
      const next = targetKey < cur.key ? cur.lc : cur.rc;
      if (recordSearchSteps) {
        pushStep({
          phase: 'search-visit',
          opLabel,
          focusV: cur.id,
          visitedIds: [...visited],
          caption: next
            ? `访问节点 ${cur.key}：目标 ${targetKey} ${targetKey < cur.key ? '小于' : '大于'} ${cur.key}，沿${targetKey < cur.key ? '左' : '右'}分支继续向下。`
            : `访问节点 ${cur.key}：目标 ${targetKey} ${targetKey < cur.key ? '小于' : '大于'} ${cur.key}，但该方向子树为空，查找止步于邻近节点 ${cur.key}。`,
          codeLines: [1],
        });
      }
      cur = next;
    }
    return { found: null, hot, visited };
  };

  const splayNode = (v: MNode, opLabel: string, compactSequence: boolean) => {
    if (mode === 'single') {
      while (v.parent) {
        const p = v.parent;
        const isLeft = v === p.lc;
        const tag: SplayTag = isLeft ? '单层 zig' : '单层 zag';
        const beforeSnap = snapshotSubtree(tree.root);
        const sizeBeforeV = beforeSnap.sizeMap.get(v.id) ?? 1;
        const phiBeforeV = Math.log2(sizeBeforeV);

        if (!compactSequence) {
          pushStep({
            phase: 'splay-identify',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            rotationArrow: {
              fromId: v.id,
              toId: p.id,
              label: isLeft ? 'zig(p)' : 'zag(p)',
              direction: isLeft ? 'cw' : 'ccw',
            },
            caption: `逐层伸展：节点 ${v.key} 是其父节点 ${p.key} 的${isLeft ? '左' : '右'}孩子，准备围绕 ${p.key} 执行一次 ${isLeft ? '右旋 zig(p)' : '左旋 zag(p)'}。`,
            codeLines: isLeft ? [4, 5] : [6, 7],
          });
        }

        if (isLeft) tree.zig(p);
        else tree.zag(p);
        cumulativeRotations += 1;

        const afterSnap = snapshotSubtree(tree.root);
        const sizeAfterV = afterSnap.sizeMap.get(v.id) ?? 1;
        const phiAfterV = Math.log2(sizeAfterV);
        const deltaPhi = afterSnap.totalPotential - beforeSnap.totalPotential;
        const amortized = 1 + deltaPhi;
        const bound = 1 + 3 * (phiAfterV - phiBeforeV);

        potentialLog.push({
          stepNo: potentialLog.length + 1,
          opLabel,
          targetKey: v.key,
          tag,
          actualTk: 1,
          sizeBeforeV,
          sizeAfterV,
          phiBeforeV,
          phiAfterV,
          deltaPhiTree: deltaPhi,
          amortizedAk: amortized,
          boundValue: bound,
          boundFormula: '1 + 3ΔΦ(v)',
          isFinalSingle: true,
        });

        pushStep({
          phase: 'splay-rotate',
          opLabel,
          splayTag: tag,
          focusV: v.id,
          focusP: p.id,
          caption: `完成${tag}，节点 ${v.key} 上升一层替代 ${p.key} 的位置（当前树高 ${afterSnap.height}，本步实际旋转 1 次，势能变化 ${deltaPhi >= 0 ? '+' : ''}${deltaPhi.toFixed(2)}）。`,
          codeLines: [9, 10],
        });
      }
      return;
    }

    // Double-layer splay (Splay::splay)
    while (v.parent && v.parent.parent) {
      const p: MNode = v.parent;
      const g: MNode = p.parent!;
      const pIsRight = p === g.rc;
      const vIsRight = v === p.rc;

      const beforeSnap = snapshotSubtree(tree.root);
      const sizeBeforeV = beforeSnap.sizeMap.get(v.id) ?? 1;
      const phiBeforeV = Math.log2(sizeBeforeV);

      let tag: SplayTag;
      if (!pIsRight && !vIsRight) {
        tag = 'LL (zig-zig)';
        if (!compactSequence) {
          pushStep({
            phase: 'splay-identify',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: p.id,
              toId: g.id,
              label: '先 zig(g)',
              direction: 'cw',
            },
            caption: `识别为 LL（zig-zig）同侧结构：v=${v.key}、p=${p.key}、g=${g.key} 排成一条向左倾斜的链。双层伸展的关键在于先旋转祖父 zig(g)，再旋转父亲 zig(p)，从而把路径折叠压缩。`,
            codeLines: [5, 6, 7],
          });
        }
        tree.zig(g);
        cumulativeRotations += 1;
        if (!compactSequence) {
          pushStep({
            phase: 'splay-rotate',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: v.id,
              toId: p.id,
              label: '再 zig(p)',
              direction: 'cw',
            },
            caption: `LL 第 1 步：先执行 zig(${g.key})，使 p=${p.key} 上浮至原祖父位置；紧接着对 p=${p.key} 执行 zig(${p.key})。`,
            codeLines: [6],
          });
        }
        tree.zig(p);
        cumulativeRotations += 1;
      } else if (pIsRight && vIsRight) {
        tag = 'RR (zag-zag)';
        if (!compactSequence) {
          pushStep({
            phase: 'splay-identify',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: p.id,
              toId: g.id,
              label: '先 zag(g)',
              direction: 'ccw',
            },
            caption: `识别为 RR（zag-zag）同侧结构：v=${v.key}、p=${p.key}、g=${g.key} 排成向右倾斜的链。先执行 zag(${g.key})，再执行 zag(${p.key})，将链状路径折半缩短。`,
            codeLines: [14, 15, 16],
          });
        }
        tree.zag(g);
        cumulativeRotations += 1;
        if (!compactSequence) {
          pushStep({
            phase: 'splay-rotate',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: v.id,
              toId: p.id,
              label: '再 zag(p)',
              direction: 'ccw',
            },
            caption: `RR 第 1 步：先执行 zag(${g.key})，使 p=${p.key} 上浮；随后执行 zag(${p.key})，把 v=${v.key} 推升两层。`,
            codeLines: [15],
          });
        }
        tree.zag(p);
        cumulativeRotations += 1;
      } else if (!pIsRight && vIsRight) {
        tag = 'LR (zig-zag)';
        if (!compactSequence) {
          pushStep({
            phase: 'splay-identify',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: v.id,
              toId: p.id,
              label: '先 zag(p) 后 zig(g)',
              direction: 'ccw',
            },
            caption: `识别为 LR（zig-zag）之字形结构：v=${v.key} 的中序位置夹在 p=${p.key} 与 g=${g.key} 之间。依次执行 zag(${p.key}) 与 zig(${g.key})，将 v 推升为新的局部子树根。`,
            codeLines: [8, 9, 10],
          });
        }
        tree.zag(p);
        cumulativeRotations += 1;
        tree.zig(g);
        cumulativeRotations += 1;
      } else {
        tag = 'RL (zag-zig)';
        if (!compactSequence) {
          pushStep({
            phase: 'splay-identify',
            opLabel,
            splayTag: tag,
            focusV: v.id,
            focusP: p.id,
            focusG: g.id,
            rotationArrow: {
              fromId: v.id,
              toId: p.id,
              label: '先 zig(p) 后 zag(g)',
              direction: 'cw',
            },
            caption: `识别为 RL（zag-zig）之字形结构：v=${v.key} 位于 g=${g.key} 与 p=${p.key} 之间。依次执行 zig(${p.key}) 与 zag(${g.key})，使 v 跃升两层。`,
            codeLines: [11, 12, 13],
          });
        }
        tree.zig(p);
        cumulativeRotations += 1;
        tree.zag(g);
        cumulativeRotations += 1;
      }

      const afterSnap = snapshotSubtree(tree.root);
      const sizeAfterV = afterSnap.sizeMap.get(v.id) ?? 1;
      const phiAfterV = Math.log2(sizeAfterV);
      const deltaPhi = afterSnap.totalPotential - beforeSnap.totalPotential;
      const amortized = 2 + deltaPhi;
      const isZigZag = tag === 'LR (zig-zag)' || tag === 'RL (zag-zig)';
      const bound = (isZigZag ? 2 : 3) * (phiAfterV - phiBeforeV);

      potentialLog.push({
        stepNo: potentialLog.length + 1,
        opLabel,
        targetKey: v.key,
        tag,
        actualTk: 2,
        sizeBeforeV,
        sizeAfterV,
        phiBeforeV,
        phiAfterV,
        deltaPhiTree: deltaPhi,
        amortizedAk: amortized,
        boundValue: bound,
        boundFormula: isZigZag ? '2ΔΦ(v) ≤ 3ΔΦ(v)' : '3ΔΦ(v)',
        isFinalSingle: false,
      });

      pushStep({
        phase: 'splay-rotate',
        opLabel,
        splayTag: tag,
        focusV: v.id,
        focusP: p.id,
        focusG: g.id,
        caption: `完成双层伸展 ${tag}：节点 ${v.key} 跃升两层，当前树高 ${afterSnap.height}。本步实际旋转 2 次，树势能变化 ${deltaPhi >= 0 ? '+' : ''}${deltaPhi.toFixed(2)}，摊还代价 A = ${amortized.toFixed(2)}（不超过理论界 ${bound.toFixed(2)}）。`,
        codeLines: [18, 19],
      });
    }

    // Optional final single rotation L / R
    if (v.parent) {
      const p = v.parent;
      const isLeft = v === p.lc;
      const tag: SplayTag = isLeft ? 'L (zig)' : 'R (zag)';
      const beforeSnap = snapshotSubtree(tree.root);
      const sizeBeforeV = beforeSnap.sizeMap.get(v.id) ?? 1;
      const phiBeforeV = Math.log2(sizeBeforeV);

      if (!compactSequence) {
        pushStep({
          phase: 'splay-identify',
          opLabel,
          splayTag: tag,
          focusV: v.id,
          focusP: p.id,
          rotationArrow: {
            fromId: v.id,
            toId: p.id,
            label: isLeft ? '收尾 zig(r)' : '收尾 zag(r)',
            direction: isLeft ? 'cw' : 'ccw',
          },
          caption: `节点 ${v.key} 仅有父节点 ${p.key}（树根）而无祖父，执行末尾唯一一次单层旋转 ${tag} 即可抵达树根。`,
          codeLines: [21, 22, 23],
        });
      }

      if (isLeft) tree.zig(p);
      else tree.zag(p);
      cumulativeRotations += 1;

      const afterSnap = snapshotSubtree(tree.root);
      const sizeAfterV = afterSnap.sizeMap.get(v.id) ?? 1;
      const phiAfterV = Math.log2(sizeAfterV);
      const deltaPhi = afterSnap.totalPotential - beforeSnap.totalPotential;
      const amortized = 1 + deltaPhi;
      const bound = 1 + 3 * (phiAfterV - phiBeforeV);

      potentialLog.push({
        stepNo: potentialLog.length + 1,
        opLabel,
        targetKey: v.key,
        tag,
        actualTk: 1,
        sizeBeforeV,
        sizeAfterV,
        phiBeforeV,
        phiAfterV,
        deltaPhiTree: deltaPhi,
        amortizedAk: amortized,
        boundValue: bound,
        boundFormula: '1 + 3ΔΦ(v)',
        isFinalSingle: true,
      });

      pushStep({
        phase: 'splay-rotate',
        opLabel,
        splayTag: tag,
        focusV: v.id,
        focusP: p.id,
        caption: `完成收尾单旋 ${tag}，节点 ${v.key} 正式成为新树根（树高 ${afterSnap.height}，本步摊还代价 A = ${amortized.toFixed(2)}）。`,
        codeLines: [24, 26],
      });
    }
  };

  const compactSequence = ops.length > 2;

  for (const op of ops) {
    if (op.type === 'search') {
      const label = `search(${op.key})`;
      if (!tree.root) {
        pushStep({
          phase: 'complete',
          opLabel: label,
          caption: `当前树为空，查找 ${op.key} 结束。`,
          codeLines: [1],
        });
        continue;
      }
      const { found, hot, visited } = bstSearchNode(op.key, label, !compactSequence);
      const target = found ?? hot;
      if (target) {
        if (compactSequence) {
          pushStep({
            phase: 'search-visit',
            opLabel: label,
            focusV: target.id,
            visitedIds: visited,
            caption: `执行 ${label}：沿路径访问 ${visited.length} 个节点抵达 ${target.key}，开始将其伸展至树根。`,
            codeLines: [1],
          });
        }
        splayNode(target, label, compactSequence);
        const snap = snapshotSubtree(tree.root);
        heightHistory.push({ label: `s(${op.key})`, height: snap.height });
        pushStep({
          phase: 'complete',
          opLabel: label,
          focusV: target.id,
          caption: found
            ? `查找 ${op.key} 成功，目标节点已置于树根。当前树高 ${snap.height}，累计旋转 ${cumulativeRotations} 次。`
            : `树中不含 ${op.key}，邻近节点 ${target.key} 已伸展至树根（便于后续局部访问）。当前树高 ${snap.height}。`,
          codeLines: [26],
        });
      }
    } else if (op.type === 'insert') {
      const label = `insert(${op.key})`;
      if (!tree.root) {
        tree.root = { id: tree.nextId++, key: op.key, lc: null, rc: null, parent: null };
        heightHistory.push({ label: `i(${op.key})`, height: 1 });
        pushStep({
          phase: 'complete',
          opLabel: label,
          focusV: tree.root.id,
          caption: `向空树中插入关键码 ${op.key}，直接成为唯一根节点。`,
          codeLines: [1],
        });
        continue;
      }
      const { found, hot } = bstSearchNode(op.key, label, true);
      const target = found ?? hot;
      if (target) {
        splayNode(target, label, false);
      }
      if (tree.root && tree.root.key === op.key) {
        pushStep({
          phase: 'complete',
          opLabel: label,
          focusV: tree.root.id,
          caption: `关键码 ${op.key} 已存在于树中并伸展至树根，无需重复插入。`,
          codeLines: [26],
        });
        continue;
      }
      const oldRoot = tree.root!;
      const newNode: MNode = { id: tree.nextId++, key: op.key, lc: null, rc: null, parent: null };
      if (oldRoot.key < op.key) {
        const oldRc = oldRoot.rc;
        oldRoot.rc = null;
        tree.attachLc(newNode, oldRoot);
        tree.attachRc(newNode, oldRc);
        tree.root = newNode;
        const snap = snapshotSubtree(tree.root);
        heightHistory.push({ label: `i(${op.key})`, height: snap.height });
        pushStep({
          phase: 'insert-graft',
          opLabel: label,
          focusV: newNode.id,
          focusP: oldRoot.id,
          caption: `分裂与嫁接：原根 ${oldRoot.key} 小于新键 ${op.key}，断开原根的右子树并重新连接：新根 ${op.key} 以原根 ${oldRoot.key} 为左子、以原右子树为右子。插入完成，当前树高 ${snap.height}。`,
          codeLines: [26],
        });
      } else {
        const oldLc = oldRoot.lc;
        oldRoot.lc = null;
        tree.attachLc(newNode, oldLc);
        tree.attachRc(newNode, oldRoot);
        tree.root = newNode;
        const snap = snapshotSubtree(tree.root);
        heightHistory.push({ label: `i(${op.key})`, height: snap.height });
        pushStep({
          phase: 'insert-graft',
          opLabel: label,
          focusV: newNode.id,
          focusP: oldRoot.id,
          caption: `分裂与嫁接：新键 ${op.key} 小于原根 ${oldRoot.key}，断开原根的左子树并重新连接：新根 ${op.key} 以原左子树为左子、以原根 ${oldRoot.key} 为右子。插入完成，当前树高 ${snap.height}。`,
          codeLines: [26],
        });
      }
    } else if (op.type === 'remove') {
      const label = `remove(${op.key})`;
      if (!tree.root) {
        pushStep({
          phase: 'complete',
          opLabel: label,
          caption: `当前树为空，无法删除 ${op.key}。`,
          codeLines: [1],
        });
        continue;
      }
      const { found, hot } = bstSearchNode(op.key, label, true);
      const target = found ?? hot;
      if (target) splayNode(target, label, false);
      if (!tree.root || tree.root.key !== op.key) {
        pushStep({
          phase: 'complete',
          opLabel: label,
          focusV: tree.root?.id ?? null,
          caption: `树中不存在关键码 ${op.key}，邻近节点已伸展至树根，删除未改变节点集合。`,
          codeLines: [26],
        });
        continue;
      }

      const leftSub = tree.root.lc;
      const rightSub = tree.root.rc;
      if (leftSub) leftSub.parent = null;
      if (rightSub) rightSub.parent = null;

      if (!rightSub) {
        tree.root = leftSub;
        const snap = snapshotSubtree(tree.root);
        heightHistory.push({ label: `d(${op.key})`, height: snap.height });
        pushStep({
          phase: 'complete',
          opLabel: label,
          focusV: tree.root?.id ?? null,
          caption: `摘除树根 ${op.key} 后右子树为空，直接由左子树继任全树。删除完成，当前树高 ${snap.height}。`,
          codeLines: [26],
        });
      } else {
        detachedLeftRoot = leftSub;
        tree.root = rightSub;
        pushStep({
          phase: 'remove-detach',
          opLabel: label,
          focusV: rightSub.id,
          caption: `摘除树根 ${op.key}，将左子树 L 暂存一侧，以右子树 R 为当前树。接下来在 R 中再次查找 ${op.key}（必然失败），借此把 R 中最小节点推升到树根。`,
          codeLines: [1],
        });

        const { hot: minInR } = bstSearchNode(op.key, `${label} · R 中寻最小`, true);
        if (minInR) {
          splayNode(minInR, `${label} · 提升后继`, false);
        }

        if (tree.root && detachedLeftRoot) {
          tree.attachLc(tree.root, detachedLeftRoot);
          const attachedRootId = tree.root.id;
          const attachedKey = tree.root.key;
          detachedLeftRoot = null;
          const snap = snapshotSubtree(tree.root);
          heightHistory.push({ label: `d(${op.key})`, height: snap.height });
          pushStep({
            phase: 'remove-attach',
            opLabel: label,
            focusV: attachedRootId,
            caption: `右子树最小节点 ${attachedKey} 已升至树根且左孩子必然为空，将暂存的左子树 L 整体接为其左孩子。删除 ${op.key} 完成，当前树高 ${snap.height}。`,
            codeLines: [26],
          });
        } else {
          detachedLeftRoot = null;
          const snap = snapshotSubtree(tree.root);
          heightHistory.push({ label: `d(${op.key})`, height: snap.height });
          pushStep({
            phase: 'complete',
            opLabel: label,
            focusV: tree.root?.id ?? null,
            caption: `原左子树为空，右子树最小节点已成为新根，删除 ${op.key} 完成。`,
            codeLines: [26],
          });
        }
      }
    }
  }

  return { steps, finalData: tree.toData() };
}
