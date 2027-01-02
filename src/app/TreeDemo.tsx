import { useState } from 'react'
import { elbow } from '../viz/layout/elbow'

// Adapted from Casie-Liu's homepage experiment in PR #1.
const keys = [42, 21, 68, 12, 33, 54, 87]
const coords = [
  [170, 20],
  [82, 80],
  [258, 80],
  [36, 140],
  [128, 140],
  [212, 140],
  [304, 140],
]
export function TreeDemo() {
  const [target, setTarget] = useState(4)
  const path = [0]
  while (path.at(-1) !== target) {
    const i = path.at(-1)!
    path.push(i * 2 + (keys[target] < keys[i] ? 1 : 2))
  }
  return (
    <div className="tree-demo" role="group" aria-label="选择节点查看二叉搜索树的查找路径">
      <div className="demo-map">
        <svg viewBox="0 0 340 160" fill="none" aria-hidden="true">
          {[false, true].map((selected) =>
            coords.slice(1).map(([x, y], i) => {
              if (selected !== path.includes(i + 1)) return null
              const [px, py] = coords[i >> 1]
              return (
                <path
                  key={i}
                  d={elbow(px, py, x, y)}
                  stroke={selected ? 'var(--color-accent)' : 'var(--demo-edge)'}
                  strokeWidth={selected ? 2.5 : 1.7}
                />
              )
            }),
          )}
        </svg>
        {coords.map(([x, y], i) => (
          <button
            key={keys[i]}
            style={{ left: x / 3.4 + '%', top: y / 1.6 + '%' }}
            aria-pressed={target === i}
            aria-label={'查找 ' + keys[i]}
            data-path={path.includes(i)}
            onClick={() => setTarget(i)}
          >
            {keys[i]}
          </button>
        ))}
      </div>
      <div className="demo-hint" aria-live="polite">
        点击节点查找 <strong>{path.map((i) => keys[i]).join(' → ')}</strong>
      </div>
    </div>
  )
}
