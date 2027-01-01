import { useState } from 'react';

const keys = [42, 21, 68, 12, 33, 54, 87];
const points = [[160, 24], [80, 81], [240, 81], [40, 138], [120, 138], [200, 138], [280, 138]];

export function TreeDemo() {
  const [target, setTarget] = useState(4);
  const path = [0];
  while (path.at(-1) !== target) {
    const index = path.at(-1)!;
    path.push(index * 2 + (keys[target] < keys[index] ? 1 : 2));
  }
  return <div className="lab-demo" role="group" aria-label="选择节点查看二叉搜索树的查找路径">
    <div>
      <svg viewBox="0 0 320 162" aria-hidden="true">
        {points.slice(1).map(([x, y], i) => {
          const [px, py] = points[Math.floor(i / 2)];
          return <line key={i} x1={px} y1={py} x2={x} y2={y}
            stroke={path.includes(i + 1) ? '#69f5dc' : '#ffffff58'} strokeWidth="2"/>;
        })}
      </svg>
      {keys.map((key, i) => <button key={key}
        style={{ left: points[i][0] / 3.2 + '%', top: points[i][1] / 1.62 + '%' }}
        className={path.includes(i) ? 'on-path' : ''} aria-pressed={i === target}
        aria-label={'查找 ' + key} onClick={() => setTarget(i)}>{key}</button>)}
    </div>
    <span aria-live="polite">点击节点查找 <b>{path.map(i => keys[i]).join(' → ')}</b></span>
  </div>;
}
