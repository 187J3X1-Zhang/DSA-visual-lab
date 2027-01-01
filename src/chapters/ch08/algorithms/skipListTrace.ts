export interface SkipListTowerSnap {
  colIndex: number;
  key: number | '-inf' | '+inf';
  label: string;
  height: number;
  isSentinel: boolean;
  status: 'normal' | 'active' | 'found' | 'new-tower' | 'removing';
  /** For each level h in 0..height-1, index of successor column on level h (or null for tail) */
  succCols: (number | null)[];
}

export interface SkipListPathSegment {
  fromCol: number;
  fromLevel: number;
  toCol: number;
  toLevel: number;
  kind: 'right' | 'down' | 'link-new' | 'unlink';
}

export interface SkipListTraceStep {
  towers: SkipListTowerSnap[];
  maxLevel: number; // total height of head/tail
  activeCol: number | null;
  activeLevel: number | null;
  peekCol: number | null;
  pathSegments: SkipListPathSegment[];
  horizontalSteps: number;
  verticalSteps: number;
  coinFlips: ('H' | 'T')[];
  caseTag: string | null;
  caption: string;
  codeSection: 'search' | 'insert' | 'remove';
  codeLines: number[];
}

export interface SkipListData {
  /** Sorted array of data towers (excluding head/tail sentinels) */
  entries: { key: number; height: number }[];
}

export const SKIPLIST_SEARCH_CODE: string[] = [
  'template <typename T> TowerPosi<T> Skiplist<T>::search( const T& e ) {',
  '   _x = head;                                  /* 从 head 塔顶层出发 */',
  '   for ( Rank h = height(_x) - 1; -1 != h; h-- ) /* 逐层下降，直至 S0 */',
  '      while ( (tower(_x)[h].succ != tail) &&',
  '              (key(tower(_x)[h].succ) <= e) )',
  '         _x = tower(_x)[h].succ;               /* 同层尽量向右跨越 */',
  '   return _x == head ? nullptr : _x;           /* 止步于不大于 e 的最后一座塔 */',
  '}',
];

export const SKIPLIST_INSERT_CODE: string[] = [
  'template <typename T> TowerPosi<T> Skiplist<T>::insert( const T& e ) {',
  '   search( e ); if ( (_x != head) && (e == key(_x)) ) return _x;',
  '   TowerPosi<T> pred = _x, succ = _x->succ;',
  '   _x = List::insert( _x, Tower<T>( e ) );     /* 紧邻 _x 右侧建空塔 */',
  '   for ( Rank h = 0; !h || (rand() & 1); h++ ) { /* 掷硬币逐层长高 */',
  '      if ( height(head) < h + 1 ) {            /* 必要时扩充顶层空表 */',
  '         tower(head).insert( Brick(nullptr, tail) );',
  '         tower(tail).insert( Brick(head, nullptr) );',
  '      }',
  '      while ( height(pred) == h ) pred = tower(pred)[h-1].pred;',
  '      while ( height(succ) == h ) succ = tower(succ)[h-1].succ;',
  '      tower(_x).insert( Brick(pred, succ) );   /* 砖块入塔并互联前后 */',
  '      tower(pred)[h].succ = tower(succ)[h].pred = _x;',
  '   }',
  '   return _x;',
  '}',
];

export const SKIPLIST_REMOVE_CODE: string[] = [
  'template <typename T> bool Skiplist<T>::remove( const T& e ) {',
  '   search( e ); if ( (_x == head) || (e != key(_x)) ) return false;',
  '   for ( Rank h = height(_x) - 1; -1 != h; h-- ) { /* 自顶而下逐砖拆解 */',
  '      Brick<T>& b = tower(_x)[h];',
  '      tower(b.pred)[h].succ = b.succ;          /* 恢复前驱与后继直连 */',
  '      tower(b.succ)[h].pred = b.pred;',
  '      if ( head == b.pred && b.succ == tail ) { /* 及时回收顶层空表 */',
  '         tower(head).remove(h); tower(tail).remove(h);',
  '      }',
  '   }',
  '   List::remove( _x ); return true;',
  '}',
];

/** Curated skiplist example (compact & legible 11 keys with varied tower heights) */
export const DEFAULT_SKIPLIST_DATA: SkipListData = {
  entries: [
    { key: 2, height: 3 },
    { key: 4, height: 2 },
    { key: 6, height: 1 },
    { key: 8, height: 4 },
    { key: 9, height: 1 },
    { key: 10, height: 2 },
    { key: 12, height: 1 },
    { key: 13, height: 5 },
    { key: 15, height: 3 },
    { key: 18, height: 1 },
  ],
};

function buildTowerSnapshots(
  entries: { key: number; height: number }[],
  sentinelHeight: number,
  statusByKey?: Map<number, SkipListTowerSnap['status']>,
): SkipListTowerSnap[] {
  const maxH = Math.max(1, sentinelHeight, ...entries.map((e) => e.height));
  const raw: { key: number | '-inf' | '+inf'; label: string; height: number; isSentinel: boolean }[] = [
    { key: '-inf', label: '-∞', height: maxH, isSentinel: true },
    ...entries.map((e) => ({
      key: e.key,
      label: String(e.key),
      height: e.height,
      isSentinel: false,
    })),
    { key: '+inf', label: '+∞', height: maxH, isSentinel: true },
  ];

  const towers: SkipListTowerSnap[] = raw.map((item, colIndex) => ({
    colIndex,
    key: item.key,
    label: item.label,
    height: item.height,
    isSentinel: item.isSentinel,
    status:
      typeof item.key === 'number' && statusByKey?.has(item.key)
        ? (statusByKey.get(item.key) ?? 'normal')
        : 'normal',
    succCols: Array.from({ length: item.height }, () => null),
  }));

  // Compute level-by-level successor pointers
  for (let h = 0; h < maxH; h++) {
    let prevCol = 0;
    for (let col = 1; col < towers.length; col++) {
      if (towers[col].height > h) {
        towers[prevCol].succCols[h] = col;
        prevCol = col;
      }
    }
  }

  return towers;
}

export function generateSkipListTrace(
  initialData: SkipListData,
  op:
    | { type: 'search'; key: number }
    | { type: 'insert'; key: number; heightMode: 'coin' | 'manual'; manualHeight?: number; seed?: number }
    | { type: 'remove'; key: number },
): { steps: SkipListTraceStep[]; finalData: SkipListData } {
  const entries = initialData.entries.map((e) => ({ ...e })).sort((a, b) => a.key - b.key);
  let sentinelHeight = Math.max(1, ...entries.map((e) => e.height));
  const steps: SkipListTraceStep[] = [];
  const pathSegments: SkipListPathSegment[] = [];
  let horizontalSteps = 0;
  let verticalSteps = 0;
  let coinFlips: ('H' | 'T')[] = [];

  const pushStep = (opts: {
    activeCol?: number | null;
    activeLevel?: number | null;
    peekCol?: number | null;
    statusByKey?: Map<number, SkipListTowerSnap['status']>;
    caseTag?: string | null;
    caption: string;
    codeSection: 'search' | 'insert' | 'remove';
    codeLines: number[];
  }) => {
    const towers = buildTowerSnapshots(entries, sentinelHeight, opts.statusByKey);
    steps.push({
      towers,
      maxLevel: Math.max(1, sentinelHeight),
      activeCol: opts.activeCol ?? null,
      activeLevel: opts.activeLevel ?? null,
      peekCol: opts.peekCol ?? null,
      pathSegments: [...pathSegments],
      horizontalSteps,
      verticalSteps,
      coinFlips: [...coinFlips],
      caseTag: opts.caseTag ?? null,
      caption: opts.caption,
      codeSection: opts.codeSection,
      codeLines: opts.codeLines,
    });
  };

  pushStep({
    activeCol: 0,
    activeLevel: sentinelHeight - 1,
    caption: `当前跳转表共含 ${entries.length} 座关键码塔，顶层为 S${sentinelHeight - 1}（总高度 ${sentinelHeight}）。准备从左侧哨兵塔 head（-∞）顶层出发执行 ${op.type}(${op.key})。`,
    codeSection: op.type,
    codeLines: [1, 2],
  });

  // Search phase (shared by search / insert / remove)
  const runSearch = (targetKey: number): { foundEntryIdx: number | null; predEntryIdx: number } => {
    const towers = buildTowerSnapshots(entries, sentinelHeight);
    let curCol = 0;

    for (let h = sentinelHeight - 1; h >= 0; h--) {
      while (true) {
        const nextCol = towers[curCol].succCols[h];
        if (nextCol === null) break;
        const nextTower = towers[nextCol];
        if (!nextTower.isSentinel && typeof nextTower.key === 'number' && nextTower.key <= targetKey) {
          pathSegments.push({
            fromCol: curCol,
            fromLevel: h,
            toCol: nextCol,
            toLevel: h,
            kind: 'right',
          });
          horizontalSteps += 1;
          const prevLabel = towers[curCol].label;
          curCol = nextCol;
          pushStep({
            activeCol: curCol,
            activeLevel: h,
            caseTag: `第 ${h} 层横向右跳`,
            caption: `在 S${h} 层，当前位于 ${prevLabel}，右侧相邻塔 ${nextTower.label} 满足 ${nextTower.label} ≤ ${targetKey}，向右跳转至塔 ${nextTower.label}。`,
            codeSection: 'search',
            codeLines: [4, 5, 6],
          });
        } else {
          // Cannot advance further on level h
          if (h > 0) {
            pathSegments.push({
              fromCol: curCol,
              fromLevel: h,
              toCol: curCol,
              toLevel: h - 1,
              kind: 'down',
            });
            verticalSteps += 1;
            pushStep({
              activeCol: curCol,
              activeLevel: h - 1,
              peekCol: nextCol,
              caseTag: `降至 S${h - 1} 层`,
              caption: `在 S${h} 层探查右侧邻塔 ${nextTower.label}（${nextTower.isSentinel ? '已达哨兵 +∞' : `${nextTower.label} > ${targetKey}`}），停止右移并沿当前塔 ${towers[curCol].label} 下降一层至 S${h - 1}。`,
              codeSection: 'search',
              codeLines: [3, 4],
            });
          } else {
            pushStep({
              activeCol: curCol,
              activeLevel: 0,
              peekCol: nextCol,
              caseTag: '抵达底层 S0',
              caption: `在底层 S0 探查右侧邻塔 ${nextTower.label}（${nextTower.isSentinel ? '已达哨兵 +∞' : `${nextTower.label} > ${targetKey}`}），查找止步于不大于 ${targetKey} 的最后一座塔 ${towers[curCol].label}。`,
              codeSection: 'search',
              codeLines: [7],
            });
          }
          break;
        }
      }
    }

    const landedKey = towers[curCol].key;
    if (typeof landedKey === 'number' && landedKey === targetKey) {
      return { foundEntryIdx: curCol - 1, predEntryIdx: curCol - 1 };
    }
    // curCol === 0 means pred is head (-1), otherwise entry index is curCol - 1
    return { foundEntryIdx: null, predEntryIdx: curCol - 1 };
  };

  const { foundEntryIdx, predEntryIdx } = runSearch(op.key);

  if (op.type === 'search') {
    const hit = foundEntryIdx !== null;
    pushStep({
      activeCol: hit ? foundEntryIdx + 1 : predEntryIdx + 1,
      activeLevel: 0,
      statusByKey: hit ? new Map([[op.key, 'found']]) : undefined,
      caseTag: hit ? '查找命中' : '查找失败',
      caption: hit
        ? `查找 ${op.key} 成功，停留在关键码为 ${op.key} 的塔底。全程共横向右跳 ${horizontalSteps} 步、纵向下落 ${verticalSteps} 步。`
        : `查找 ${op.key} 失败，停留在不大于 ${op.key} 的最近前驱 ${predEntryIdx >= 0 ? entries[predEntryIdx].key : '-∞'} 处。全程共横向 ${horizontalSteps} 步、纵向 ${verticalSteps} 步。`,
      codeSection: 'search',
      codeLines: [7],
    });
    return { steps, finalData: { entries } };
  }

  if (op.type === 'insert') {
    if (foundEntryIdx !== null) {
      pushStep({
        activeCol: foundEntryIdx + 1,
        activeLevel: 0,
        statusByKey: new Map([[op.key, 'found']]),
        caseTag: '关键码已存在',
        caption: `关键码 ${op.key} 已存在于跳转表中，禁止重复插入，操作结束。`,
        codeSection: 'insert',
        codeLines: [2],
      });
      return { steps, finalData: { entries } };
    }

    // Determine target tower height
    let targetHeight = 1;
    if (op.heightMode === 'manual') {
      targetHeight = Math.max(1, Math.min(6, op.manualHeight ?? 2));
      coinFlips = [
        ...Array.from({ length: targetHeight - 1 }, () => 'H' as const),
        'T' as const,
      ];
    } else {
      // Deterministic PRNG seeded by seed + key so React memo is pure
      let rng = ((op.seed ?? 137) * 1664525 + op.key * 1013904223) >>> 0;
      const flips: ('H' | 'T')[] = [];
      while (targetHeight < 6) {
        rng = (rng * 1664525 + 1013904223) >>> 0;
        const head = ((rng >>> 16) & 1) === 1;
        if (head) {
          flips.push('H');
          targetHeight += 1;
        } else {
          flips.push('T');
          break;
        }
      }
      coinFlips = flips;
    }

    const insertIdx = predEntryIdx + 1;
    entries.splice(insertIdx, 0, { key: op.key, height: 0 });
    const newCol = insertIdx + 1;

    // Clear search arrows so build-tower links stand out cleanly
    pathSegments.length = 0;

    pushStep({
      activeCol: newCol,
      activeLevel: 0,
      statusByKey: new Map([[op.key, 'new-tower']]),
      caseTag: op.heightMode === 'coin' ? `掷硬币决定塔高 = ${targetHeight}` : `手动设定塔高 = ${targetHeight}`,
      caption: `在紧邻前驱 ${predEntryIdx >= 0 ? entries[predEntryIdx].key : '-∞'} 的右侧创建新塔 ${op.key}。${
        op.heightMode === 'coin'
          ? `掷硬币结果序列为 [${coinFlips.map((c) => (c === 'H' ? '正' : '反')).join('、')}]，新塔将逐层长高至 ${targetHeight} 层。`
          : `按设定逐层砌砖，新塔将长高至 ${targetHeight} 层。`
      }`,
      codeSection: 'insert',
      codeLines: [3, 4, 5],
    });

    for (let h = 0; h < targetHeight; h++) {
      let grewTop = false;
      if (sentinelHeight < h + 1) {
        sentinelHeight = h + 1;
        grewTop = true;
      }
      entries[insertIdx].height = h + 1;

      // Find level-h pred and succ cols
      const snapTowers = buildTowerSnapshots(entries, sentinelHeight);
      let predCol = 0;
      for (let c = newCol - 1; c >= 0; c--) {
        if (snapTowers[c].height > h) {
          predCol = c;
          break;
        }
      }
      let succCol = snapTowers.length - 1;
      for (let c = newCol + 1; c < snapTowers.length; c++) {
        if (snapTowers[c].height > h) {
          succCol = c;
          break;
        }
      }

      pathSegments.push(
        { fromCol: predCol, fromLevel: h, toCol: newCol, toLevel: h, kind: 'link-new' },
        { fromCol: newCol, fromLevel: h, toCol: succCol, toLevel: h, kind: 'link-new' },
      );

      pushStep({
        activeCol: newCol,
        activeLevel: h,
        statusByKey: new Map([[op.key, 'new-tower']]),
        caseTag: grewTop ? `扩充顶层 S${h} 并砌砖` : `在 S${h} 层砌砖互联`,
        caption: grewTop
          ? `新塔高度超出当前表高，先在顶部扩充一层空表 S${h}（连接 head 与 tail），再砌入第 ${h} 层砖块并与前驱 ${snapTowers[predCol].label}、后继 ${snapTowers[succCol].label} 双向互连。`
          : `在 S${h} 层越过较矮塔顶，找到同层前驱 ${snapTowers[predCol].label} 与后继 ${snapTowers[succCol].label}，为塔 ${op.key} 砌入新砖并建立双向链接。`,
        codeSection: 'insert',
        codeLines: grewTop ? [6, 7, 8, 12, 13] : [10, 11, 12, 13],
      });
    }

    pushStep({
      activeCol: newCol,
      activeLevel: targetHeight - 1,
      statusByKey: new Map([[op.key, 'found']]),
      caseTag: '插入完成',
      caption: `关键码 ${op.key}（塔高 ${targetHeight}）插入完毕，当前跳转表共 ${entries.length} 座塔、总层高 ${sentinelHeight}。`,
      codeSection: 'insert',
      codeLines: [15],
    });

    return { steps, finalData: { entries } };
  }

  // op.type === 'remove'
  if (foundEntryIdx === null) {
    pushStep({
      activeCol: predEntryIdx + 1,
      activeLevel: 0,
      caseTag: '目标不存在',
      caption: `跳转表中不存在关键码 ${op.key}，无需删除。`,
      codeSection: 'remove',
      codeLines: [2],
    });
    return { steps, finalData: { entries } };
  }

  const targetCol = foundEntryIdx + 1;
  const origHeight = entries[foundEntryIdx].height;
  pathSegments.length = 0;

  pushStep({
    activeCol: targetCol,
    activeLevel: origHeight - 1,
    statusByKey: new Map([[op.key, 'removing']]),
    caseTag: `定位待删塔（高 ${origHeight}）`,
    caption: `已命中关键码 ${op.key}（塔高 ${origHeight}），接下来自顶而下逐砖解除链接，并及时清理空顶层。`,
    codeSection: 'remove',
    codeLines: [2, 3],
  });

  for (let h = origHeight - 1; h >= 0; h--) {
    const beforeTowers = buildTowerSnapshots(entries, sentinelHeight);
    let predCol = 0;
    for (let c = targetCol - 1; c >= 0; c--) {
      if (beforeTowers[c].height > h) {
        predCol = c;
        break;
      }
    }
    let succCol = beforeTowers.length - 1;
    for (let c = targetCol + 1; c < beforeTowers.length; c++) {
      if (beforeTowers[c].height > h) {
        succCol = c;
        break;
      }
    }

    const isSoleInLayer = predCol === 0 && succCol === beforeTowers.length - 1;
    entries[foundEntryIdx].height = h;

    pathSegments.push({
      fromCol: predCol,
      fromLevel: h,
      toCol: succCol,
      toLevel: h,
      kind: 'unlink',
    });

    if (isSoleInLayer && sentinelHeight > 1 && h === sentinelHeight - 1) {
      sentinelHeight -= 1;
      pushStep({
        activeCol: targetCol,
        activeLevel: Math.max(0, h - 1),
        statusByKey: new Map([[op.key, 'removing']]),
        caseTag: `拆除 S${h} 砖并回收空顶层`,
        caption: `拆除塔 ${op.key} 在 S${h} 层的砖块后，该层前驱为 head、后继为 tail（变为空表），立即将哨兵顶层 S${h} 清理回收，总表高降至 ${sentinelHeight}。`,
        codeSection: 'remove',
        codeLines: [5, 6, 7, 8],
      });
    } else {
      pushStep({
        activeCol: targetCol,
        activeLevel: h,
        statusByKey: new Map([[op.key, 'removing']]),
        caseTag: `拆除 S${h} 层砖块`,
        caption: `拆除塔 ${op.key} 在 S${h} 层的砖块，直接恢复前驱 ${beforeTowers[predCol].label} 与后继 ${beforeTowers[succCol].label} 之间的横向链接。`,
        codeSection: 'remove',
        codeLines: [4, 5, 6],
      });
    }
  }

  entries.splice(foundEntryIdx, 1);
  sentinelHeight = Math.max(1, ...entries.map((e) => e.height));
  pathSegments.length = 0;

  pushStep({
    caseTag: '删除完成',
    caption: `塔 ${op.key} 所有砖块均已解链并销毁整塔。当前跳转表剩余 ${entries.length} 座塔，总高度 ${sentinelHeight}。`,
    codeSection: 'remove',
    codeLines: [11],
  });

  return { steps, finalData: { entries } };
}

/** Seeded Monte Carlo simulation of N towers with promotion probability p */
export function simulateSkipListTowers(
  numTowers: number,
  p: number,
  seed: number,
): {
  histogram: { level: number; count: number; expected: number }[];
  totalBricks: number;
  expectedBricks: number;
  maxHeight: number;
  avgHeight: number;
} {
  let state = (seed * 1664525 + 1013904223) >>> 0;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const counts = new Map<number, number>();
  let totalBricks = 0;
  let maxHeight = 1;

  for (let i = 0; i < numTowers; i++) {
    let h = 1;
    while (nextRand() < p && h < 32) {
      h += 1;
    }
    counts.set(h, (counts.get(h) ?? 0) + 1);
    totalBricks += h;
    if (h > maxHeight) maxHeight = h;
  }

  const displayLevels = Math.max(8, Math.min(14, maxHeight));
  const histogram: { level: number; count: number; expected: number }[] = [];
  for (let lv = 1; lv <= displayLevels; lv++) {
    histogram.push({
      level: lv,
      count: counts.get(lv) ?? 0,
      expected: numTowers * (1 - p) * Math.pow(p, lv - 1),
    });
  }

  return {
    histogram,
    totalBricks,
    expectedBricks: numTowers / (1 - p),
    maxHeight,
    avgHeight: totalBricks / numTowers,
  };
}
