import { TONE, edge, ink, type Tone } from '../../design/viz'
type Series = { label: string; values: number[]; tone: Tone; dashed?: boolean }
export function Chart({
  series,
  x,
  marker,
  label,
  bars = false,
}: {
  series: Series[]
  x: number[]
  marker?: number
  label: string
  bars?: boolean
}) {
  const min = Math.min(0, ...series.flatMap((s) => s.values)),
    max = Math.max(1, ...series.flatMap((s) => s.values))
  const px = (i: number) => 54 + (504 * i) / Math.max(x.length - 1, 1),
    py = (y: number) => 190 - (160 * (y - min)) / (max - min)
  return (
    <div className="chart">
      <div className="legend">
        {series.map((s) => (
          <span key={s.label}>
            <i style={{ background: TONE[s.tone].solid }} />
            {s.label}
            {s.dashed ? '（理论）' : ''}
          </span>
        ))}
      </div>
      <svg viewBox="0 0 596 238" role="img" aria-label={label}>
        {[0, 1, 2, 3, 4].map((i) => {
          const n = min + ((max - min) * i) / 4
          return (
            <g key={i}>
              <path stroke="var(--color-line)" d={'M54 ' + py(n) + ' H560'} />
              <text x={26} y={py(n) + 4}>
                {+n.toFixed(2)}
              </text>
            </g>
          )
        })}
        <path stroke={edge} d="M54 27V190H560" fill="none" />
        {x.map(
          (n, i) =>
            i % Math.ceil(x.length / 9) === 0 && (
              <text key={i} x={px(i)} y={208}>
                {+n.toFixed(2)}
              </text>
            ),
        )}
        {series.map((s) => (
          <g key={s.label} stroke={TONE[s.tone].solid} fill={TONE[s.tone].solid}>
            {!bars && (
              <polyline
                strokeWidth={2}
                points={s.values.map((v, i) => [px(i), py(v)].join(',')).join(' ')}
                fill="none"
                strokeDasharray={s.dashed ? '5 4' : undefined}
              />
            )}
            {!s.dashed &&
              s.values.map((v, i) =>
                bars ? (
                  <rect key={i} x={px(i) - 6} width="12" y={py(v)} height={190 - py(v)} />
                ) : (
                  <circle key={i} cx={px(i)} cy={py(v)} r={2.7} />
                ),
              )}
          </g>
        ))}
        {marker != null && <path stroke={ink} d={'M' + px(marker) + ' 20V190'} />}
        <text x={300} y={231}>
          {label}
        </text>
      </svg>
    </div>
  )
}
export function Heatmap({ values }: { values: number[][] }) {
  const max = Math.max(1, ...values.flat())
  return (
    <div className="heat" style={{ gridTemplateColumns: 'repeat(' + values[0].length + ',1fr)' }}>
      {values.flat().map((v, i) => (
        <span
          key={i}
          style={{
            background:
              'color-mix(in srgb, var(--viz-a-solid) ' + Math.min(58, Math.ceil((v / max) * 5) * 12) + '%, white)',
          }}
        >
          {+v.toFixed(2)}
        </span>
      ))}
    </div>
  )
}
