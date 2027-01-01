export interface AvlNodeData {
  id: number;
  key: number;
  label?: string; // Optional display label (e.g., 'A', 'B' for fibAVL)
  lc: number | null;
  rc: number | null;
  parent: number | null;
  height: number;
  balFac: number;
}

export interface AvlTreeSnapshot {
  rootId: number | null;
  nodes: Record<number, AvlNodeData>;
  nextId: number;
  size: number;
}

export type RotationCase = 'LL' | 'LR' | 'RL' | 'RR';

export interface RotationDetail {
  gId: number;
  pId: number;
  vId: number;
  gKey: number;
  pKey: number;
  vKey: number;
  turnP: 0 | 1;
  turnV: 0 | 1;
  bitmask: string; // '00' | '01' | '10' | '11'
  caseType: RotationCase;
  isDouble: boolean;
  conceptualOps: string;
  aId: number;
  bId: number;
  cId: number;
  aKey: number;
  bKey: number;
  cKey: number;
  t0Id: number | null;
  t1Id: number | null;
  t2Id: number | null;
  t3Id: number | null;
  t0Keys: number[];
  t1Keys: number[];
  t2Keys: number[];
  t3Keys: number[];
  usedTieBreak: boolean;
  phase: 'identify' | 'restructured';
  heightBefore: number;
  heightAfter: number;
  balFacAfter: number;
}

export interface AvlStep {
  tree: AvlTreeSnapshot;
  operation: 'insert' | 'remove';
  targetKey: number;
  /** Newly inserted node or currently focused node */
  xId: number | null;
  /** Starting climb parent _p */
  pStartId: number | null;
  /** Current ancestor g being inspected during upward traversal */
  gId: number | null;
  /** All nodes currently having |BalFac| >= 2 */
  imbalancedIds: number[];
  /** Active rotation context if this step identifies or finishes a rotate(g) */
  rotation: RotationDetail | null;
  /** Nodes visited during search / upward climb */
  pathIds: number[];
  /** Cumulative number of rotate(g) calls performed in this operation */
  rotationsSoFar: number;
  /** Whether the upward climb stopped via early break */
  earlyBreak: boolean;
  /** Status of the operation */
  outcome: 'running' | 'done' | 'duplicate' | 'not-found';
  /** Highlighted lines in AVL_CODE */
  codeLines: number[];
  /** Concise invariant status */
  invariantText: string;
  /** Beginner-friendly explanatory caption */
  caption: string;
}

export const AVL_CODE: Record<'insert' | 'remove' | 'rotate', string[]> = {
  insert: [
    'BNP<T> AVL<T>::insert( const T& e ) {',
    '  BST::insert( e ); if ( _p == _x ) return _x; // 按 BST 规则插入叶节点',
    '  for ( BNP<T> g = _p; g; g = g->parent ) { // 自底向上逐层检查祖先 g',
    '    if ( !AvlBalanced( g ) ) g = rotate( g ); // 失衡时做一次 (3+4-2) 重构',
    '    g->updateHeight();',
    '    if ( 0 == BalFac( g ) ) break; // 平衡因子归零，子树高度已复原，提前终止',
    '  }',
    '  return _x;',
    '}',
  ],
  remove: [
    'bool AVL<T>::remove( const T& e ) {',
    '  if ( !BST::remove( e ) ) return false; // 按 BST 规则摘除目标节点',
    '  for ( BNP<T> g = _p; g; g = g->parent ) { // 自底向上逐层检查祖先 g',
    '    if ( !AvlBalanced( g ) ) g = rotate( g ); // 失衡时重构，但高度未必复原',
    '    g->updateHeight();',
    '    if ( 0 != BalFac( g ) ) break; // 仅当平衡因子非零时高度未降，可提前终止',
    '  }',
    '  return true;',
    '}',
  ],
  rotate: [
    'BNP<T> BST<T, H>::rotate( BNP<T> g ) {',
    '  BNP<T> p = TallerChild( g ); int TurnP = ( p == g->rc );',
    '  BNP<T> v = TallerChild( p ); int TurnV = ( v == p->rc );',
    '  BNP<T> r = ( TurnP == TurnV ) ? p : v;',
    '  ( FromParentTo( g ) = r )->parent = g->parent;',
    '  switch ( ( TurnP << 1 ) | TurnV ) {',
    '    case 0b00: return connect342( v, v->rc, p, p->rc, g ); // LL',
    '    case 0b01: return connect342( p, v->lc, v, v->rc, g ); // LR',
    '    case 0b10: return connect342( g, v->lc, v, v->rc, p ); // RL',
    '    default  : return connect342( g, p->lc, p, v->lc, v ); // RR',
    '  }',
    '}',
  ],
};

export function createEmptyAvl(): AvlTreeSnapshot {
  return { rootId: null, nodes: {}, nextId: 1, size: 0 };
}

export function cloneAvl(tree: AvlTreeSnapshot): AvlTreeSnapshot {
  const nodes: Record<number, AvlNodeData> = {};
  for (const k of Object.keys(tree.nodes)) {
    const id = Number(k);
    nodes[id] = { ...tree.nodes[id] };
  }
  return {
    rootId: tree.rootId,
    nodes,
    nextId: tree.nextId,
    size: tree.size,
  };
}

export function avlHeight(tree: AvlTreeSnapshot, id: number | null): number {
  if (id === null) return -1;
  return tree.nodes[id]?.height ?? -1;
}

export function getAvlTreeHeight(tree: AvlTreeSnapshot): number {
  return avlHeight(tree, tree.rootId);
}

/**
 * Recomputes true geometric heights and balance factors for every node in the tree.
 */
export function refreshAllHeightsAndBalFac(tree: AvlTreeSnapshot): number[] {
  const imbalanced: number[] = [];

  function dfs(id: number | null): number {
    if (id === null) return -1;
    const nd = tree.nodes[id];
    if (!nd) return -1;
    const hl = dfs(nd.lc);
    const hr = dfs(nd.rc);
    nd.height = 1 + Math.max(hl, hr);
    nd.balFac = hl - hr;
    if (nd.balFac <= -2 || nd.balFac >= 2) {
      imbalanced.push(id);
    }
    return nd.height;
  }

  dfs(tree.rootId);
  return imbalanced;
}

function collectSubtreeKeys(tree: AvlTreeSnapshot, id: number | null): number[] {
  const out: number[] = [];
  function dfs(cur: number | null) {
    if (cur === null) return;
    const nd = tree.nodes[cur];
    if (!nd) return;
    dfs(nd.lc);
    out.push(nd.key);
    dfs(nd.rc);
  }
  dfs(id);
  return out;
}

export function getSubtreeIds(tree: AvlTreeSnapshot, id: number | null): Set<number> {
  const out = new Set<number>();
  function dfs(cur: number | null) {
    if (cur === null) return;
    const nd = tree.nodes[cur];
    if (!nd) return;
    out.add(cur);
    dfs(nd.lc);
    dfs(nd.rc);
  }
  dfs(id);
  return out;
}

function tallerChild(tree: AvlTreeSnapshot, xId: number): { childId: number; usedTieBreak: boolean } {
  const x = tree.nodes[xId];
  const hl = avlHeight(tree, x.lc);
  const hr = avlHeight(tree, x.rc);
  if (hl > hr && x.lc !== null) return { childId: x.lc, usedTieBreak: false };
  if (hr > hl && x.rc !== null) return { childId: x.rc, usedTieBreak: false };
  // Equal height tie-break: same side as x relative to x->parent
  const parent = x.parent !== null ? tree.nodes[x.parent] : null;
  if (parent && parent.lc === xId && x.lc !== null) {
    return { childId: x.lc, usedTieBreak: true };
  }
  if (x.rc !== null) return { childId: x.rc, usedTieBreak: true };
  return { childId: x.lc as number, usedTieBreak: true };
}

function computeRotationPlan(tree: AvlTreeSnapshot, gId: number): RotationDetail {
  const g = tree.nodes[gId];
  const pPick = tallerChild(tree, gId);
  const pId = pPick.childId;
  const p = tree.nodes[pId];
  const turnP: 0 | 1 = pId === g.rc ? 1 : 0;

  const vPick = tallerChild(tree, pId);
  const vId = vPick.childId;
  const v = tree.nodes[vId];
  const turnV: 0 | 1 = vId === p.rc ? 1 : 0;

  const mask = (turnP << 1) | turnV;
  let caseType: RotationCase;
  let bitmask: string;
  let conceptualOps: string;
  let aId: number;
  let bId: number;
  let cId: number;
  let t0Id: number | null;
  let t1Id: number | null;
  let t2Id: number | null;
  let t3Id: number | null;

  if (mask === 0) {
    caseType = 'LL';
    bitmask = '00';
    conceptualOps = `单旋 zig(${g.key})`;
    aId = vId;
    bId = pId;
    cId = gId;
    t0Id = v.lc;
    t1Id = v.rc;
    t2Id = p.rc;
    t3Id = g.rc;
  } else if (mask === 1) {
    caseType = 'LR';
    bitmask = '01';
    conceptualOps = `双旋 zag(${p.key}) → zig(${g.key})`;
    aId = pId;
    bId = vId;
    cId = gId;
    t0Id = p.lc;
    t1Id = v.lc;
    t2Id = v.rc;
    t3Id = g.rc;
  } else if (mask === 2) {
    caseType = 'RL';
    bitmask = '10';
    conceptualOps = `双旋 zig(${p.key}) → zag(${g.key})`;
    aId = gId;
    bId = vId;
    cId = pId;
    t0Id = g.lc;
    t1Id = v.lc;
    t2Id = v.rc;
    t3Id = p.rc;
  } else {
    caseType = 'RR';
    bitmask = '11';
    conceptualOps = `单旋 zag(${g.key})`;
    aId = gId;
    bId = pId;
    cId = vId;
    t0Id = g.lc;
    t1Id = p.lc;
    t2Id = v.lc;
    t3Id = v.rc;
  }

  return {
    gId,
    pId,
    vId,
    gKey: g.key,
    pKey: p.key,
    vKey: v.key,
    turnP,
    turnV,
    bitmask,
    caseType,
    isDouble: turnP !== turnV,
    conceptualOps,
    aId,
    bId,
    cId,
    aKey: tree.nodes[aId].key,
    bKey: tree.nodes[bId].key,
    cKey: tree.nodes[cId].key,
    t0Id,
    t1Id,
    t2Id,
    t3Id,
    t0Keys: collectSubtreeKeys(tree, t0Id),
    t1Keys: collectSubtreeKeys(tree, t1Id),
    t2Keys: collectSubtreeKeys(tree, t2Id),
    t3Keys: collectSubtreeKeys(tree, t3Id),
    usedTieBreak: vPick.usedTieBreak,
    phase: 'identify',
    heightBefore: g.height,
    heightAfter: g.height,
    balFacAfter: 0,
  };
}

function applyConnect342(tree: AvlTreeSnapshot, plan: RotationDetail): number {
  const gParent = tree.nodes[plan.gId].parent;
  const gWasLeft = gParent !== null && tree.nodes[gParent].lc === plan.gId;

  const a = tree.nodes[plan.aId];
  const b = tree.nodes[plan.bId];
  const c = tree.nodes[plan.cId];

  // Reconnect b to g's former parent
  b.parent = gParent;
  if (gParent === null) {
    tree.rootId = plan.bId;
  } else if (gWasLeft) {
    tree.nodes[gParent].lc = plan.bId;
  } else {
    tree.nodes[gParent].rc = plan.bId;
  }

  // connect342(a, T1, b, T2, c): T0 stays a->lc, T3 stays c->rc
  b.lc = plan.aId;
  a.parent = plan.bId;
  a.rc = plan.t1Id;
  if (plan.t1Id !== null) tree.nodes[plan.t1Id].parent = plan.aId;

  b.rc = plan.cId;
  c.parent = plan.bId;
  c.lc = plan.t2Id;
  if (plan.t2Id !== null) tree.nodes[plan.t2Id].parent = plan.cId;

  refreshAllHeightsAndBalFac(tree);
  return plan.bId;
}

/**
 * Quietly builds a valid AVL tree from a sequence of keys.
 */
export function buildAvlFromKeys(keys: number[]): AvlTreeSnapshot {
  let tree = createEmptyAvl();
  for (const k of keys) {
    tree = generateAvlInsertTrace(tree, k).finalTree;
  }
  return tree;
}

/**
 * Directly builds a tree from an explicit BST-order key list (without rebalancing),
 * intended for setting up curated already-valid AVL initial configurations.
 */
export function buildPresetAvlTree(keys: number[]): AvlTreeSnapshot {
  const tree = createEmptyAvl();
  for (const e of keys) {
    let p: number | null = null;
    let x: number | null = tree.rootId;
    let exists = false;
    while (x !== null) {
      if (e === tree.nodes[x].key) {
        exists = true;
        break;
      }
      p = x;
      x = e < tree.nodes[x].key ? tree.nodes[x].lc : tree.nodes[x].rc;
    }
    if (exists) continue;
    const id = tree.nextId++;
    tree.nodes[id] = {
      id,
      key: e,
      lc: null,
      rc: null,
      parent: p,
      height: 0,
      balFac: 0,
    };
    if (p === null) tree.rootId = id;
    else if (e < tree.nodes[p].key) tree.nodes[p].lc = id;
    else tree.nodes[p].rc = id;
    tree.size++;
  }
  refreshAllHeightsAndBalFac(tree);
  return tree;
}

export interface AvlTraceResult {
  steps: AvlStep[];
  finalTree: AvlTreeSnapshot;
  rotationCount: number;
}

function nodeText(tree: AvlTreeSnapshot, id: number): string {
  const nd = tree.nodes[id];
  if (!nd) return '';
  return nd.label ? `${nd.label}(${nd.key})` : String(nd.key);
}

export function generateAvlInsertTrace(initialTree: AvlTreeSnapshot, e: number): AvlTraceResult {
  const tree = cloneAvl(initialTree);
  refreshAllHeightsAndBalFac(tree);
  const steps: AvlStep[] = [];
  let rotationCount = 0;

  // Step 0: initial tree before insertion
  steps.push({
    tree: cloneAvl(tree),
    operation: 'insert',
    targetKey: e,
    xId: null,
    pStartId: null,
    gId: null,
    imbalancedIds: [],
    rotation: null,
    pathIds: [],
    rotationsSoFar: 0,
    earlyBreak: false,
    outcome: 'running',
    codeLines: [1],
    invariantText: `插入前：全树共 ${tree.size} 个节点，树高 h = ${getAvlTreeHeight(tree)}，所有节点均满足 |BalFac| ≤ 1`,
    caption: `准备向当前 AVL 树中插入关键码 ${e}。第一步将先按照普通 BST 的规则定位并挂接新叶节点。`,
  });

  // BST search
  let p: number | null = null;
  let x: number | null = tree.rootId;
  const searchPath: number[] = [];
  while (x !== null) {
    searchPath.push(x);
    if (e === tree.nodes[x].key) {
      steps.push({
        tree: cloneAvl(tree),
        operation: 'insert',
        targetKey: e,
        xId: x,
        pStartId: x,
        gId: null,
        imbalancedIds: [],
        rotation: null,
        pathIds: [...searchPath],
        rotationsSoFar: 0,
        earlyBreak: true,
        outcome: 'duplicate',
        codeLines: [2],
        invariantText: `关键码 ${e} 已存在于树中：_p == _x，跳过插入`,
        caption: `树中已经存在关键码 ${e}，无需插入，原 AVL 树保持平衡不变。`,
      });
      return { steps, finalTree: tree, rotationCount: 0 };
    }
    p = x;
    x = e < tree.nodes[x].key ? tree.nodes[x].lc : tree.nodes[x].rc;
  }

  // Attach new leaf
  const newId = tree.nextId++;
  tree.nodes[newId] = {
    id: newId,
    key: e,
    lc: null,
    rc: null,
    parent: p,
    height: 0,
    balFac: 0,
  };
  if (p === null) tree.rootId = newId;
  else if (e < tree.nodes[p].key) tree.nodes[p].lc = newId;
  else tree.nodes[p].rc = newId;
  tree.size++;

  const imbalancedAfterInsert = refreshAllHeightsAndBalFac(tree);
  searchPath.push(newId);

  steps.push({
    tree: cloneAvl(tree),
    operation: 'insert',
    targetKey: e,
    xId: newId,
    pStartId: p,
    gId: null,
    imbalancedIds: [...imbalancedAfterInsert],
    rotation: null,
    pathIds: [...searchPath],
    rotationsSoFar: 0,
    earlyBreak: false,
    outcome: p === null ? 'done' : 'running',
    codeLines: [2],
    invariantText:
      imbalancedAfterInsert.length > 0
        ? `BST 插入 ${e} 后：共有 ${imbalancedAfterInsert.length} 个祖先失衡（${imbalancedAfterInsert.map((id) => nodeText(tree, id)).join('、')}）`
        : `BST 插入 ${e} 后：所有祖先均未失衡（|BalFac| ≤ 1）`,
    caption:
      p === null
        ? `原树为空，新节点 ${e} 成为根节点，全树自动满足 AVL 平衡。`
        : imbalancedAfterInsert.length > 1
          ? `将新叶 ${e} 接入 ${nodeText(tree, p)} 下方后，可以看到同时有 ${imbalancedAfterInsert.length} 个祖先的平衡因子变为 ±2。接下来将从 _p (${nodeText(tree, p)}) 自底向上回溯，寻找最低的失衡节点 g。`
          : imbalancedAfterInsert.length === 1
            ? `将新叶 ${e} 接入 ${nodeText(tree, p)} 下方后，祖先 ${nodeText(tree, imbalancedAfterInsert[0])} 的平衡因子变为 ±2。接下来从 _p (${nodeText(tree, p)}) 开始逐层上溯检查。`
            : `将新叶 ${e} 接入 ${nodeText(tree, p)} 下方后，没有节点失衡。接下来仍会沿 _p 向上确认高度并在平衡因子为 0 处提前停止。`,
  });

  if (p === null) {
    return { steps, finalTree: tree, rotationCount: 0 };
  }

  // Upward climb: for (g = _p; g; g = g->parent)
  let gId: number | null = p;
  const climbPath: number[] = [newId];

  while (gId !== null) {
    climbPath.push(gId);
    const gNode: AvlNodeData = tree.nodes[gId];
    const bf = gNode.balFac;
    const isImbalanced = bf <= -2 || bf >= 2;

    if (!isImbalanced) {
      const willBreak = bf === 0;
      const currentImb = refreshAllHeightsAndBalFac(tree);
      steps.push({
        tree: cloneAvl(tree),
        operation: 'insert',
        targetKey: e,
        xId: newId,
        pStartId: p,
        gId,
        imbalancedIds: currentImb,
        rotation: null,
        pathIds: [...climbPath],
        rotationsSoFar: rotationCount,
        earlyBreak: willBreak,
        outcome: willBreak || gNode.parent === null ? 'done' : 'running',
        codeLines: willBreak ? [3, 5, 6] : [3, 4, 5],
        invariantText: willBreak
          ? `检查祖先 g = ${nodeText(tree, gId)}：BalFac(g) = 0，触发 if (0 == BalFac(g)) break 提前终止`
          : `检查祖先 g = ${nodeText(tree, gId)}：BalFac(g) = ${bf > 0 ? `+${bf}` : bf}，局部平衡但子树高度增加，继续上溯`,
        caption: willBreak
          ? `节点 ${nodeText(tree, gId)} 的左右子树如今刚好等高（BalFac = 0），说明新叶补齐了它原本较矮的一侧，子树高度并未增加，更高祖先不会受影响，上溯提前结束。`
          : `节点 ${nodeText(tree, gId)} 仍满足 |BalFac| ≤ 1，不过它的高度因本次插入增加了 1，所以需要继续向上检查其父亲。`,
      });
      if (willBreak) break;
      gId = gNode.parent;
    } else {
      // Imbalanced: identify g, p, v and (3+4-2) mapping
      const plan = computeRotationPlan(tree, gId);
      const currentImb = refreshAllHeightsAndBalFac(tree);
      steps.push({
        tree: cloneAvl(tree),
        operation: 'insert',
        targetKey: e,
        xId: newId,
        pStartId: p,
        gId,
        imbalancedIds: currentImb,
        rotation: plan,
        pathIds: [...climbPath, plan.pId, plan.vId],
        rotationsSoFar: rotationCount,
        earlyBreak: false,
        outcome: 'running',
        codeLines: [3, 4],
        invariantText: `发现最低失衡祖先 g = ${nodeText(tree, gId)}（BalFac = ${bf > 0 ? `+${bf}` : bf}）：确定 p = ${plan.pKey}，v = ${plan.vKey}，拐向编码 ${plan.bitmask}（${plan.caseType}）`,
        caption: `上溯首次遇到失衡节点 g = ${plan.gKey}。沿更高孩子连续下行两步得到 p = ${plan.pKey} 与 v = ${plan.vKey}，拐向编码为 (${plan.turnP} << 1) | ${plan.turnV} = ${plan.bitmask}（${plan.caseType} 型），对应${plan.conceptualOps}，统一按中序 (${plan.aKey}, ${plan.bKey}, ${plan.cKey}) 执行 (3+4-2) 重构。`,
      });

      // Perform connect342
      const newSubRootId = applyConnect342(tree, plan);
      rotationCount++;
      const remainingImb = refreshAllHeightsAndBalFac(tree);
      const bNode = tree.nodes[newSubRootId];
      const finishedPlan: RotationDetail = {
        ...plan,
        phase: 'restructured',
        heightAfter: bNode.height,
        balFacAfter: bNode.balFac,
      };
      const willBreak = bNode.balFac === 0;

      steps.push({
        tree: cloneAvl(tree),
        operation: 'insert',
        targetKey: e,
        xId: newId,
        pStartId: p,
        gId: newSubRootId,
        imbalancedIds: remainingImb,
        rotation: finishedPlan,
        pathIds: [plan.aId, plan.bId, plan.cId],
        rotationsSoFar: rotationCount,
        earlyBreak: willBreak,
        outcome: 'done',
        codeLines: [4, 5, 6],
        invariantText: `重构完成：新子树根 b = ${bNode.key}，高度复原为 ${bNode.height}，BalFac(b) = ${bNode.balFac} → break，全树一揽子复衡`,
        caption: `执行 connect342(${plan.aKey}, T1, ${plan.bKey}, T2, ${plan.cKey}) 后，新子树根 ${bNode.key} 的高度恢复到插入前的 ${bNode.height}，平衡因子归零。此前上方所有失衡祖先都自动恢复平衡，插入复衡只需这一次旋转即可终止。`,
      });
      if (willBreak) break;
      gId = bNode.parent;
    }
  }

  return { steps, finalTree: tree, rotationCount };
}

export function generateAvlRemoveTrace(initialTree: AvlTreeSnapshot, e: number): AvlTraceResult {
  const tree = cloneAvl(initialTree);
  refreshAllHeightsAndBalFac(tree);
  const steps: AvlStep[] = [];
  let rotationCount = 0;

  steps.push({
    tree: cloneAvl(tree),
    operation: 'remove',
    targetKey: e,
    xId: null,
    pStartId: null,
    gId: null,
    imbalancedIds: [],
    rotation: null,
    pathIds: [],
    rotationsSoFar: 0,
    earlyBreak: false,
    outcome: 'running',
    codeLines: [1],
    invariantText: `删除前：全树共 ${tree.size} 个节点，树高 h = ${getAvlTreeHeight(tree)}，全树平衡`,
    caption: `准备从当前 AVL 树中删除关键码 ${e}。第一步先按普通 BST 规则定位并摘除节点，再自底向上检查失衡。`,
  });

  // BST search
  let xId: number | null = tree.rootId;
  const searchPath: number[] = [];
  while (xId !== null && tree.nodes[xId].key !== e) {
    searchPath.push(xId);
    xId = e < tree.nodes[xId].key ? tree.nodes[xId].lc : tree.nodes[xId].rc;
  }

  if (xId === null) {
    steps.push({
      tree: cloneAvl(tree),
      operation: 'remove',
      targetKey: e,
      xId: null,
      pStartId: null,
      gId: null,
      imbalancedIds: [],
      rotation: null,
      pathIds: [...searchPath],
      rotationsSoFar: 0,
      earlyBreak: true,
      outcome: 'not-found',
      codeLines: [2],
      invariantText: `未找到关键码 ${e}，删除返回 false`,
      caption: `树中不存在关键码 ${e}，删除操作直接返回 false，原树不变。`,
    });
    return { steps, finalTree: tree, rotationCount: 0 };
  }

  searchPath.push(xId);
  let swappedNote = '';

  // 2-child swap with direct successor eov(x->rc)
  if (tree.nodes[xId].lc !== null && tree.nodes[xId].rc !== null) {
    let sId = tree.nodes[xId].rc as number;
    while (tree.nodes[sId].lc !== null) {
      sId = tree.nodes[sId].lc as number;
    }
    const oldXKey = tree.nodes[xId].key;
    const oldXLabel = tree.nodes[xId].label;
    const oldSKey = tree.nodes[sId].key;
    const oldSLabel = tree.nodes[sId].label;
    tree.nodes[xId].key = oldSKey;
    tree.nodes[xId].label = oldSLabel;
    tree.nodes[sId].key = oldXKey;
    tree.nodes[sId].label = oldXLabel;
    swappedNote = `（先与直接后继 ${oldSLabel ? `${oldSLabel}(${oldSKey})` : oldSKey} 交换关键码，再实际摘除后继位置）`;
    xId = sId;
  }

  const pStartId = tree.nodes[xId].parent;
  const rId = tree.nodes[xId].lc !== null ? tree.nodes[xId].lc : tree.nodes[xId].rc;
  const removedDisplay = nodeText(tree, xId);

  if (rId !== null) tree.nodes[rId].parent = pStartId;
  if (pStartId === null) {
    tree.rootId = rId;
  } else if (tree.nodes[pStartId].lc === xId) {
    tree.nodes[pStartId].lc = rId;
  } else {
    tree.nodes[pStartId].rc = rId;
  }
  delete tree.nodes[xId];
  tree.size--;

  const imbalancedAfterDel = refreshAllHeightsAndBalFac(tree);

  steps.push({
    tree: cloneAvl(tree),
    operation: 'remove',
    targetKey: e,
    xId: rId,
    pStartId,
    gId: null,
    imbalancedIds: [...imbalancedAfterDel],
    rotation: null,
    pathIds: pStartId !== null ? [pStartId] : [],
    rotationsSoFar: 0,
    earlyBreak: false,
    outcome: pStartId === null ? 'done' : 'running',
    codeLines: [2],
    invariantText:
      imbalancedAfterDel.length > 0
        ? `BST 删除 ${removedDisplay} 后：瞬时失衡节点仅 1 个（${nodeText(tree, imbalancedAfterDel[0])}），从 _p = ${pStartId !== null ? nodeText(tree, pStartId) : 'nullptr'} 开始上溯`
        : `BST 删除 ${removedDisplay} 后：当前尚无节点失衡，从 _p = ${pStartId !== null ? nodeText(tree, pStartId) : 'nullptr'} 开始逐层检查`,
    caption:
      pStartId === null
        ? `节点 ${removedDisplay} 已摘除${swappedNote}，当前树根已更新，全树保持平衡。`
        : `按 BST 规则摘除节点 ${removedDisplay}${swappedNote}。留意此时全树至多出现一个失衡祖先；接下来从实际被删节点的父亲 _p = ${nodeText(tree, pStartId)} 逐层向上检查。`,
  });

  if (pStartId === null) {
    return { steps, finalTree: tree, rotationCount: 0 };
  }

  let gId: number | null = pStartId;
  const climbPath: number[] = [];

  while (gId !== null) {
    climbPath.push(gId);
    const gNode: AvlNodeData = tree.nodes[gId];
    const bf = gNode.balFac;
    const isImbalanced = bf <= -2 || bf >= 2;

    if (!isImbalanced) {
      const willBreak = bf !== 0;
      const currentImb = refreshAllHeightsAndBalFac(tree);
      steps.push({
        tree: cloneAvl(tree),
        operation: 'remove',
        targetKey: e,
        xId: rId,
        pStartId,
        gId,
        imbalancedIds: currentImb,
        rotation: null,
        pathIds: [...climbPath],
        rotationsSoFar: rotationCount,
        earlyBreak: willBreak,
        outcome: willBreak || gNode.parent === null ? 'done' : 'running',
        codeLines: willBreak ? [3, 5, 6] : [3, 4, 5],
        invariantText: willBreak
          ? `检查祖先 g = ${nodeText(tree, gId)}：BalFac(g) = ${bf > 0 ? `+${bf}` : bf} ≠ 0，高度未降，触发 break 提前终止`
          : `检查祖先 g = ${nodeText(tree, gId)}：BalFac(g) = 0，说明较高子树变矮、整体高度减 1，继续上溯`,
        caption: willBreak
          ? `节点 ${nodeText(tree, gId)} 平衡因子变为 ${bf > 0 ? `+${bf}` : bf}（非零），说明它原本左右等高、现在仅有一侧变矮，因此节点 ${nodeText(tree, gId)} 自身高度没有下降。上层祖先不受影响，可以提前终止。`
          : `节点 ${nodeText(tree, gId)} 平衡因子变为 0，说明原本较高的一侧变矮，导致整棵子树高度减少 1。这可能引发更高层祖先失衡，必须继续向上检查。`,
      });
      if (willBreak) break;
      gId = gNode.parent;
    } else {
      const plan = computeRotationPlan(tree, gId);
      const currentImb = refreshAllHeightsAndBalFac(tree);
      steps.push({
        tree: cloneAvl(tree),
        operation: 'remove',
        targetKey: e,
        xId: rId,
        pStartId,
        gId,
        imbalancedIds: currentImb,
        rotation: plan,
        pathIds: [...climbPath, plan.pId, plan.vId],
        rotationsSoFar: rotationCount,
        earlyBreak: false,
        outcome: 'running',
        codeLines: [3, 4],
        invariantText: `发现失衡祖先 g = ${nodeText(tree, gId)}（BalFac = ${bf > 0 ? `+${bf}` : bf}）：p = ${plan.pKey}，v = ${plan.vKey}${plan.usedTieBreak ? '（等高取同侧）' : ''}，编码 ${plan.bitmask}（${plan.caseType}）`,
        caption: plan.usedTieBreak
          ? `节点 g = ${plan.gKey} 失衡。较高孩子 p = ${plan.pKey} 的两个孩子刚好等高（BalFac(p) = 0），TallerChild 规则优先选择与 p 同侧的 v = ${plan.vKey}，构成 ${plan.caseType} 单旋，避免不必要的双旋。`
          : `节点 g = ${plan.gKey} 失衡，沿较高孩子连续选取得到 p = ${plan.pKey} 与 v = ${plan.vKey}，编码 ${plan.bitmask}（${plan.caseType}），对应${plan.conceptualOps}，执行 (3+4-2) 统一重构。`,
      });

      const heightBefore = gNode.height;
      const newSubRootId = applyConnect342(tree, plan);
      rotationCount++;
      const remainingImb = refreshAllHeightsAndBalFac(tree);
      const bNode = tree.nodes[newSubRootId];
      const finishedPlan: RotationDetail = {
        ...plan,
        phase: 'restructured',
        heightBefore,
        heightAfter: bNode.height,
        balFacAfter: bNode.balFac,
      };
      const willBreak = bNode.balFac !== 0;
      const isRootDone = bNode.parent === null;

      steps.push({
        tree: cloneAvl(tree),
        operation: 'remove',
        targetKey: e,
        xId: rId,
        pStartId,
        gId: newSubRootId,
        imbalancedIds: remainingImb,
        rotation: finishedPlan,
        pathIds: [plan.aId, plan.bId, plan.cId],
        rotationsSoFar: rotationCount,
        earlyBreak: willBreak,
        outcome: willBreak || isRootDone ? 'done' : 'running',
        codeLines: willBreak ? [4, 5, 6] : [4, 5],
        invariantText: willBreak
          ? `第 ${rotationCount} 次重构后：新根 b = ${bNode.key} 高度保持 ${bNode.height}，BalFac(b) = ${bNode.balFac > 0 ? `+${bNode.balFac}` : bNode.balFac} ≠ 0 → 提前终止`
          : isRootDone
            ? `第 ${rotationCount} 次重构到达树根：新根 b = ${bNode.key} 高度由 ${heightBefore} 降至 ${bNode.height}，复衡结束`
            : `第 ${rotationCount} 次重构后：新根 b = ${bNode.key} 高度由 ${heightBefore} 降至 ${bNode.height}，BalFac(b) = 0 → 失衡继续向上传播`,
        caption: willBreak
          ? `重构后新子树根 ${bNode.key} 的高度仍保持原来的 ${bNode.height}（平衡因子为 ${bNode.balFac > 0 ? `+${bNode.balFac}` : bNode.balFac}，非零）。既然高度没有缩小，更高层祖先必然安然无恙，循环立即结束。`
          : isRootDone
            ? `重构后树根变为 ${bNode.key}，整棵 AVL 树的高度从 ${heightBefore} 降至 ${bNode.height}，所有节点均恢复平衡。本次删除共触发 ${rotationCount} 次重构。`
            : `重构使局部子树恢复平衡，但新根 ${bNode.key} 的高度从 ${heightBefore} 降到了 ${bNode.height}（BalFac = 0）。高度下降会向上传递，可能导致更高层祖先接着失衡，因此继续上溯。`,
      });

      if (willBreak) break;
      gId = bNode.parent;
    }
  }

  return { steps, finalTree: tree, rotationCount };
}

/**
 * Helper to build the exact minimal Fibonacci AVL tree of height h (for presets and proof lab).
 */
export function buildFibAvlNumeric(h: number, useLetters = false): AvlTreeSnapshot {
  const tree = createEmptyAvl();
  let nextKey = 1;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function build(height: number, parentId: number | null): number {
    if (height < 0) return -1;
    const id = tree.nextId++;
    tree.nodes[id] = {
      id,
      key: 0,
      lc: null,
      rc: null,
      parent: parentId,
      height: 0,
      balFac: 0,
    };
    tree.size++;

    if (height >= 1) {
      const leftId = build(height - 1, id);
      tree.nodes[id].lc = leftId;
    }
    const k = nextKey++;
    tree.nodes[id].key = k;
    if (useLetters && k - 1 < alphabet.length) {
      tree.nodes[id].label = alphabet[k - 1];
    }
    if (height >= 2) {
      const rightId = build(height - 2, id);
      tree.nodes[id].rc = rightId;
    }
    return id;
  }

  if (h >= 0) {
    tree.rootId = build(h, null);
  }
  refreshAllHeightsAndBalFac(tree);
  return tree;
}
