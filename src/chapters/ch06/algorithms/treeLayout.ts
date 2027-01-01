export interface LayoutNodeInput {
  id: number;
  lc: number | null;
  rc: number | null;
}

export interface GhostSlot {
  id: number; // negative sentinel id, e.g. -1
  parentId: number;
  side: 'lc' | 'rc';
  label: string;
}

export interface PositionedNode {
  id: number;
  x: number;
  y: number;
  depth: number;
  inorderIndex: number;
  parentId: number | null;
  side: 'root' | 'lc' | 'rc';
  isGhost?: boolean;
  ghostLabel?: string;
}

export interface PositionedEdge {
  fromId: number;
  toId: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  side: 'lc' | 'rc';
  isGhost?: boolean;
}

export interface TreeLayoutResult {
  nodes: PositionedNode[];
  nodeMap: Record<number, PositionedNode>;
  edges: PositionedEdge[];
  width: number;
  height: number;
  nodeRadius: number;
  maxDepth: number;
}

export interface TreeLayoutOptions {
  nodeRadius?: number;
  colGap?: number;
  rowGap?: number;
  padX?: number;
  padTop?: number;
  padBottom?: number;
  ghost?: GhostSlot | null;
}

/**
 * Computes a collision-free inorder-based binary tree layout.
 * Guarantees left.x < parent.x < right.x for every node, matching the BST inorder strip,
 * while preventing exponential horizontal blow-up on skewed chains.
 */
export function computeTreeLayout(
  rootId: number | null,
  nodeDict: Record<number, LayoutNodeInput>,
  options: TreeLayoutOptions = {},
): TreeLayoutResult {
  const realCount = Object.keys(nodeDict).length;
  const totalCount = realCount + (options.ghost ? 1 : 0);

  const defaultRadius = totalCount >= 17 ? 24 : totalCount >= 13 ? 25 : 26;
  const defaultColGap = totalCount >= 17 ? 68 : totalCount >= 13 ? 74 : 82;
  const defaultRowGap = totalCount >= 17 ? 104 : 112;

  const nodeRadius = options.nodeRadius ?? defaultRadius;
  const colGap = options.colGap ?? defaultColGap;
  const rowGap = options.rowGap ?? defaultRowGap;
  const padX = options.padX ?? 96;
  const padTop = options.padTop ?? 88;
  const padBottom = options.padBottom ?? 72;
  const ghost = options.ghost ?? null;

  if (rootId === null && !ghost) {
    return {
      nodes: [],
      nodeMap: {},
      edges: [],
      width: 480,
      height: 220,
      nodeRadius,
      maxDepth: 0,
    };
  }

  // Empty tree with a root ghost slot (e.g., failed search / first insert into empty tree)
  if (rootId === null && ghost) {
    const x = 240;
    const y = padTop + 36;
    const gNode: PositionedNode = {
      id: ghost.id,
      x,
      y,
      depth: 0,
      inorderIndex: 0,
      parentId: null,
      side: 'root',
      isGhost: true,
      ghostLabel: ghost.label,
    };
    return {
      nodes: [gNode],
      nodeMap: { [gNode.id]: gNode },
      edges: [],
      width: 480,
      height: 200,
      nodeRadius,
      maxDepth: 0,
    };
  }

  const rawEntries: {
    id: number;
    depth: number;
    inorderIndex: number;
    parentId: number | null;
    side: 'root' | 'lc' | 'rc';
    isGhost?: boolean;
    ghostLabel?: string;
  }[] = [];

  let cursor = 0;
  let maxDepth = 0;

  function dfs(id: number, depth: number, parentId: number | null, side: 'root' | 'lc' | 'rc') {
    const node = nodeDict[id];
    if (!node) return;
    if (depth > maxDepth) maxDepth = depth;

    if (node.lc !== null) {
      dfs(node.lc, depth + 1, id, 'lc');
    } else if (ghost && ghost.parentId === id && ghost.side === 'lc') {
      if (depth + 1 > maxDepth) maxDepth = depth + 1;
      rawEntries.push({
        id: ghost.id,
        depth: depth + 1,
        inorderIndex: cursor++,
        parentId: id,
        side: 'lc',
        isGhost: true,
        ghostLabel: ghost.label,
      });
    }

    rawEntries.push({
      id,
      depth,
      inorderIndex: cursor++,
      parentId,
      side,
    });

    if (node.rc !== null) {
      dfs(node.rc, depth + 1, id, 'rc');
    } else if (ghost && ghost.parentId === id && ghost.side === 'rc') {
      if (depth + 1 > maxDepth) maxDepth = depth + 1;
      rawEntries.push({
        id: ghost.id,
        depth: depth + 1,
        inorderIndex: cursor++,
        parentId: id,
        side: 'rc',
        isGhost: true,
        ghostLabel: ghost.label,
      });
    }
  }

  if (rootId !== null) {
    dfs(rootId, 0, null, 'root');
  }

  const spanX = Math.max(0, (cursor - 1) * colGap);
  const naturalWidth = spanX + padX * 2;
  const width = Math.max(520, naturalWidth);
  const offsetX = (width - spanX) / 2;
  const height = Math.max(240, padTop + maxDepth * rowGap + padBottom);

  const nodes: PositionedNode[] = [];
  const nodeMap: Record<number, PositionedNode> = {};

  for (const item of rawEntries) {
    const pos: PositionedNode = {
      id: item.id,
      x: offsetX + item.inorderIndex * colGap,
      y: padTop + item.depth * rowGap,
      depth: item.depth,
      inorderIndex: item.inorderIndex,
      parentId: item.parentId,
      side: item.side,
      isGhost: item.isGhost,
      ghostLabel: item.ghostLabel,
    };
    nodes.push(pos);
    nodeMap[pos.id] = pos;
  }

  const edges: PositionedEdge[] = [];
  for (const child of nodes) {
    if (child.parentId === null) continue;
    const parent = nodeMap[child.parentId];
    if (!parent) continue;
    edges.push({
      fromId: parent.id,
      toId: child.id,
      x1: parent.x,
      y1: parent.y,
      x2: child.x,
      y2: child.y,
      side: child.side === 'lc' ? 'lc' : 'rc',
      isGhost: child.isGhost,
    });
  }

  return {
    nodes,
    nodeMap,
    edges,
    width,
    height,
    nodeRadius,
    maxDepth,
  };
}

/**
 * Computes edge endpoints trimmed to the circle borders so arrowheads and strokes sit cleanly.
 */
export function trimSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  trimStart: number,
  trimEnd: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: x1 + ux * trimStart,
    y1: y1 + uy * trimStart,
    x2: x2 - ux * trimEnd,
    y2: y2 - uy * trimEnd,
  };
}
