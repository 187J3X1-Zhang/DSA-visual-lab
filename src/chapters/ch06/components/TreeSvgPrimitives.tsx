import React from 'react';

export type PointerTone = 'teal' | 'emerald' | 'blue' | 'rose' | 'amber' | 'slate';

/* Harmonized Blue & Red visualization palette for SVG pointers */
const POINTER_PALETTE: Record<
  PointerTone,
  { stroke: string; fill: string; text: string; border: string }
> = {
  teal: { stroke: '#1d4ed8', fill: '#eff6ff', text: '#1e3a8a', border: '#93c5fd' },
  emerald: { stroke: '#2563eb', fill: '#eff6ff', text: '#1e40af', border: '#60a5fa' },
  blue: { stroke: '#1e40af', fill: '#dbeafe', text: '#172554', border: '#60a5fa' },
  rose: { stroke: '#dc2626', fill: '#fef2f2', text: '#991b1b', border: '#fca5a5' },
  amber: { stroke: '#b91c1c', fill: '#fee2e2', text: '#7f1d1d', border: '#f87171' },
  slate: { stroke: '#475569', fill: '#f8fafc', text: '#334155', border: '#cbd5e1' },
};

function estimatePillWidth(label: string): number {
  let w = 0;
  for (const ch of label) {
    w += ch.charCodeAt(0) > 127 ? 15.5 : 9.6;
  }
  return Math.max(46, Math.ceil(w) + 20);
}

interface SvgPointerArrowProps {
  /** Target node center */
  x: number;
  y: number;
  radius: number;
  /** Which side of parent the target node sits on, used to pick an edge-free quadrant */
  side: 'root' | 'lc' | 'rc';
  label: string;
  tone: PointerTone;
  /** Optional vertical slot offset (0, 1, ...) if multiple pointers attach to the same node */
  stackIndex?: number;
}

/**
 * Renders a crisp SVG pointer arrow with a rounded pill tag pointing into a tree node
 * from an edge-free direction (top for root, upper-left for left children, upper-right for right children).
 */
export const SvgPointerArrow: React.FC<SvgPointerArrowProps> = ({
  x,
  y,
  radius,
  side,
  label,
  tone,
  stackIndex = 0,
}) => {
  const palette = POINTER_PALETTE[tone];
  const pillW = estimatePillWidth(label);
  const pillH = 26;

  if (side === 'root') {
    const tipY = y - radius - 4;
    const baseY = tipY - 20 - stackIndex * 30;
    const pillCenterY = baseY - pillH / 2 - 2;
    return (
      <g className="pointer-events-none select-none">
        {stackIndex === 0 && (
          <>
            <line
              x1={x}
              y1={baseY}
              x2={x}
              y2={tipY}
              stroke={palette.stroke}
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <polygon
              points={`${x},${tipY + 1} ${x - 5},${tipY - 7} ${x + 5},${tipY - 7}`}
              fill={palette.stroke}
            />
          </>
        )}
        <rect
          x={x - pillW / 2}
          y={pillCenterY - pillH / 2}
          width={pillW}
          height={pillH}
          rx={7}
          fill={palette.fill}
          stroke={palette.border}
          strokeWidth={1.6}
        />
        <text
          x={x}
          y={pillCenterY + 5}
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="700"
          fontFamily="Consolas, 'SimSun', monospace"
          fill={palette.text}
        >
          {label}
        </text>
      </g>
    );
  }

  const dir = side === 'lc' ? -1 : 1;
  const tipX = x + dir * (radius * 0.78 + 3);
  const tipY = y - (radius * 0.78 + 3);
  const tailX = x + dir * (radius + 24);
  const tailY = y - (radius + 20) - stackIndex * 29;

  const dx = tipX - tailX;
  const dy = tipY - tailY;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const ahX1 = tipX - ux * 8 + px * 4.5;
  const ahY1 = tipY - uy * 8 + py * 4.5;
  const ahX2 = tipX - ux * 8 - px * 4.5;
  const ahY2 = tipY - uy * 8 - py * 4.5;

  const pillX = dir === -1 ? tailX - pillW + 8 : tailX - 8;
  const pillY = tailY - pillH - 2;

  return (
    <g className="pointer-events-none select-none">
      {stackIndex === 0 && (
        <>
          <line
            x1={tailX}
            y1={tailY}
            x2={tipX - ux * 3}
            y2={tipY - uy * 3}
            stroke={palette.stroke}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          <polygon
            points={`${tipX},${tipY} ${ahX1},${ahY1} ${ahX2},${ahY2}`}
            fill={palette.stroke}
          />
        </>
      )}
      <rect
        x={pillX}
        y={pillY}
        width={pillW}
        height={pillH}
        rx={7}
        fill={palette.fill}
        stroke={palette.border}
        strokeWidth={1.6}
      />
      <text
        x={pillX + pillW / 2}
        y={pillY + pillH / 2 + 5}
        textAnchor="middle"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="Consolas, 'SimSun', monospace"
        fill={palette.text}
      >
        {label}
      </text>
    </g>
  );
};

interface SvgBottomBadgeProps {
  x: number;
  y: number;
  radius: number;
  heightVal: number;
  balFac?: number;
  highlightImbalanced?: boolean;
}

/**
 * Renders a crisp, collision-free height (and optional BalFac) pill directly beneath a node.
 */
export const SvgBottomBadge: React.FC<SvgBottomBadgeProps> = ({
  x,
  y,
  radius,
  heightVal,
  balFac,
  highlightImbalanced = false,
}) => {
  const cy = y + radius + 16;

  if (balFac === undefined) {
    const w = 48;
    const h = 23;
    return (
      <g className="pointer-events-none select-none">
        <rect
          x={x - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          rx={6}
          fill="#ffffff"
          stroke="#bfdbfe"
          strokeWidth={1.3}
        />
        <text
          x={x}
          y={cy + 5}
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
          fontFamily="Consolas, monospace"
          fill="#1e3a8a"
        >
          h={heightVal}
        </text>
      </g>
    );
  }

  const bfStr = balFac > 0 ? `+${balFac}` : String(balFac);
  const isImb = Math.abs(balFac) >= 2;
  const bfFill = isImb
    ? '#fee2e2'
    : balFac === 0
      ? '#dbeafe'
      : '#eff6ff';
  const bfStroke = isImb
    ? '#dc2626'
    : balFac === 0
      ? '#60a5fa'
      : '#93c5fd';
  const bfText = isImb
    ? '#b91c1c'
    : balFac === 0
      ? '#1e3a8a'
      : '#1d4ed8';

  const w = 72;
  const h = 24;

  return (
    <g className="pointer-events-none select-none">
      <rect
        x={x - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={6}
        fill={isImb && highlightImbalanced ? bfFill : '#ffffff'}
        stroke={isImb ? bfStroke : '#cbd5e1'}
        strokeWidth={isImb ? 1.9 : 1.2}
      />
      {/* Left half: height */}
      <text
        x={x - 17}
        y={cy + 5}
        textAnchor="middle"
        fontSize="13.5"
        fontWeight="600"
        fontFamily="Consolas, monospace"
        fill="#475569"
      >
        h{heightVal}
      </text>
      <line
        x1={x - 1}
        y1={cy - 7}
        x2={x - 1}
        y2={cy + 7}
        stroke="#cbd5e1"
        strokeWidth={1.1}
      />
      {/* Right half: BalFac */}
      <rect
        x={x + 1}
        y={cy - h / 2 + 2}
        width={33}
        height={h - 4}
        rx={4}
        fill={bfFill}
      />
      <text
        x={x + 17.5}
        y={cy + 5}
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        fontFamily="Consolas, monospace"
        fill={bfText}
      >
        {bfStr}
      </text>
    </g>
  );
};
