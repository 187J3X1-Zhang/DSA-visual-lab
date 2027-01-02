import { elbow } from '../viz/layout/elbow'
import { TONE, paper } from '../design/viz'
const ink = 'var(--color-accent)',
  edge = 'var(--demo-edge)'
const trees: Record<string, (number | null)[]> = {
  'bst-ops': [8, 3, 12, 1, 6, null, 14],
  'avl-rebalance': [6, 3, 9, 1, 4, 7, 12],
  'avl-fib-proof': [5, 3, 8, 2, 4, null, null, 1],
  'splay-tree': [7, 4, 9, null, 6, 8, null],
  'red-black': [5, 2, 8, 1, 3, 6, 9],
  'binary-heap': [9, 7, 8, 2, 5, 4, 6],
  'tournament-dary': [8, 7, 8, 7, 2, 8, 4],
  'leftist-heap': [9, 8, 5, 7, 6, 3, null],
}
function Diagram({ id }: { id: string }) {
  const tree = trees[id]
  if (tree) {
    const coords = [
      [120, 16],
      [67, 52],
      [173, 52],
      [40, 88],
      [94, 88],
      [146, 88],
      [200, 88],
      [25, 120],
    ]
    if (id === 'avl-fib-proof')
      coords.forEach((c) => {
        c[1] = c[1] * 0.72 + 3
        c[0] += 15
      })
    return (
      <>
        {tree.map((v, i) =>
          v && i > 0 ? (
            <path
              key={i}
              d={elbow(coords[(i - 1) >> 1][0], coords[(i - 1) >> 1][1], coords[i][0], coords[i][1], 0, 6)}
            />
          ) : null,
        )}
        {tree.map((v, i) => {
          const on =
            id === 'bst-ops'
              ? [0, 1, 4].includes(i)
              : id === 'avl-rebalance'
                ? [0, 1, 2].includes(i)
                : id === 'avl-fib-proof'
                  ? i === 1
                  : i === 0
          return (
            v && (
              <g key={i} transform={`translate(${coords[i]})`}>
                <circle
                  r={id === 'avl-fib-proof' ? 11 : 13}
                  fill={
                    id === 'red-black' ? (i > 2 ? TONE['rb-red'].fill : TONE['rb-black'].fill) : on ? ink : paper
                  }
                  stroke={id === 'red-black' ? 'none' : on ? ink : edge}
                />
                <text y={5} fill={id === 'red-black' || on ? paper : ink}>
                  {v}
                </text>
              </g>
            )
          )
        })}
      </>
    )
  }
  if (id === 'kd-tree' || id === 'range-tree') {
    return (
      <>
        <rect x={31} y={9} width={178} height={86} rx={3} />
        <path
          d={id === 'kd-tree' ? 'M115 9V95 M31 51H115 M115 39H209 M68 51V95M162 39V95' : 'M74 9V95M162 9V95'}
          strokeDasharray={id === 'kd-tree' ? '' : '5 4'}
        />
        {id === 'range-tree' && (
          <rect x={74} y={26} width={88} height={51} fill={edge} fillOpacity=".18" stroke={ink} />
        )}
        {[
          [54, 27],
          [97, 38],
          [48, 77],
          [89, 62],
          [137, 22],
          [157, 56],
          [135, 81],
          [181, 24],
          [187, 64],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={4} fill={ink} stroke="none" />
        ))}
      </>
    )
  }
  if (id === 'interval-segment')
    return (
      <>
        <path d="M12 89H229 M120 6V97" strokeDasharray="4 3" />
        {[
          [29, 97],
          [71, 176],
          [100, 222],
          [40, 138],
          [146, 190],
        ].map(([a, b], i) => (
          <g key={i} stroke={a < 120 && b > 120 ? ink : edge} strokeWidth={3}>
            <path d={`M${a} ${15 + 15 * i}H${b}`} />
            {[a, b].map((x) => (
              <circle key={x} cx={x} cy={15 + 15 * i} r={3} fill={paper} />
            ))}
          </g>
        ))}
      </>
    )
  if (id === 'b-tree')
    return (
      <>
        {[42, 120, 198].map((x) => (
          <path key={x} d={elbow(120, 27, x, 76)} />
        ))}
        {[
          [120, 27, '4  8'],
          [42, 76, '1  3'],
          [120, 76, '5  7'],
          [198, 76, '9  12'],
        ].map(([x, y, v], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <rect x="-28" y="-14" width="56" height="28" rx="5" fill={i ? paper : ink} />
            <text y="5" fill={i ? ink : paper}>
              {v}
            </text>
          </g>
        ))}
      </>
    )
  if (id === 'skip-list')
    return (
      <>
        {[2, 1, 0].map((l) => (
          <g key={l} transform={'translate(23 ' + (80 - l * 28) + ')'}>
            <path d="M0 0H192" />
            {[3, 1, 2, 1, 3, 2, 1].map(
              (h, i) =>
                h > l && (
                  <rect
                    key={i}
                    x={32 * i - 10}
                    y={-9}
                    rx={4}
                    width="20"
                    height="18"
                    fill={l === 2 ? ink : paper}
                  />
                ),
            )}
          </g>
        ))}
      </>
    )
  if (id === 'hash-lazy' || id === 'collision-probing') {
    const lazy = id === 'hash-lazy'
    return (
      <>
        <path
          d={lazy ? 'M54 35Q86 -2 118 35' : 'M54 35Q70 2 86 35Q102 2 118 35'}
          strokeDasharray={lazy ? '4 2' : undefined}
          stroke={ink}
        />
        {['', '8', lazy ? '×' : '15', '22', '', '5', ''].map((key, i) => (
          <g key={i} transform={'translate(' + (7 + i * 32) + ' 38)'}>
            <rect width={30} height={32} rx={4} fill={i === 3 ? ink : key === '×' ? 'url(#viz-hatch)' : paper} />
            <text x={15} y={21} fill={i === 3 ? paper : key === '×' ? TONE.error.solid : ink}>
              {key}
            </text>
            <text x={15} y={53} fill="var(--color-ink-3)">
              {i}
            </text>
          </g>
        ))}
      </>
    )
  }
  const strings: Record<string, string[]> = {
    'kmp-match': ['ABABAC', 'ABAC'],
    'boyer-moore': ['BANANA', 'ANA'],
    'karp-rabin': ['271828', '182'],
    'union-select': ['13579', '2468'],
    'hash-linear-sort': ['31221', '11223'],
  }
  const lines = strings[id] ?? [id === 'majority' ? '3532333' : id === 'partition' ? '6382594' : '4721953']
  const barHeights: Record<string, number[]> = {
    'shell-sort': [1, 6, 3, 7, 5, 8, 9],
    'linear-select': [3, 6, 8, 4, 5, 1, 9],
    quicksort: [1, 2, 4, 7, 5, 9, 8],
  }
  if (barHeights[id])
    return (
      <>
        {barHeights[id].map((n, i) => (
          <rect
            key={i}
            x={23 + i * 29}
            y={91 - n * 10}
            width={15}
            height={n * 10}
            rx="3"
            fill={i % 3 ? paper : ink}
            stroke={ink}
          />
        ))}
      </>
    )
  return (
    <>
      {lines.map((line, r) => (
        <g key={r} transform={`translate(${120 - line.length * 15} ${lines.length === 1 ? 48 : r * 38 + 33})`}>
          {Array.from(line).map((c, i) => (
            <g key={i} transform={'translate(' + i * 30 + ' 0)'}>
              <rect
                width="27"
                height="29"
                rx="5"
                y="-15"
                fill={(i === 2 || (id === 'partition' && i === 0)) && !r ? ink : paper}
              />
              <text x="13" y="5" fill={(i === 2 || (id === 'partition' && i === 0)) && !r ? paper : ink}>
                {c}
              </text>
            </g>
          ))}
        </g>
      ))}
      {lines.length === 1 && <path d="M26 72v6h71v-6m10 0v6h107v-6M90 26V12h60v14" stroke={ink} />}
    </>
  )
}
export function Thumbnail({ id }: { id: string }) {
  return (
    <svg
      className="thumbnail"
      aria-hidden="true"
      viewBox="0 0 240 105"
      fill="none"
      stroke={edge}
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <Diagram id={id} />
    </svg>
  )
}
