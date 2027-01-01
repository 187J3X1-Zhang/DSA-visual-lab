// Small, static previews. The interactive traces live in the chapter modules.
const trees: Record<string, (number | null)[]> = {
  'bst-ops': [8, 3, 10, 1, 6, null, 14],
  'avl-rebalance': [6, 3, 9, 1, 4, 7, 12],
  'avl-fib-proof': [8, 5, 13, 3, null, null, null],
  'splay-tree': [7, 4, 9, null, 6, 8, null],
  'red-black': [5, 2, 8, 1, 3, 6, 9],
  'binary-heap': [9, 7, 8, 2, 5, 4, 6],
  'tournament-dary': [2, 2, 4, 2, 7, 6, 4],
  'leftist-heap': [9, 8, 5, 7, 6, 3, null],
};

function DiagramContent({ id, chapter }: { id: string; chapter: number }) {
  const nodes = trees[id];
  if (nodes) {
    const positions = [[90,16],[51,47],[129,47],[30,78],[72,78],[108,78],[150,78]];
    return <>
      {nodes.map((val, i) => {
        if (!val || !i) return null;
        const [x,y] = positions[Math.floor((i-1)/2)];
        return <line key={i} x1={x} y1={y} x2={positions[i][0]} y2={positions[i][1]}/>;
      })}
      {nodes.map((val,i) => {
        if (!val) return null;
        const [x,y] = positions[i];
        const fill = id === 'red-black' ? (i > 2 ? '#eb5268' : '#233451') : i === 0 || (id === 'bst-ops' && (i === 1 || i === 4)) ? 'currentColor' : 'white';
        return <g key={i}><circle cx={x} cy={y} r="12" fill={fill} stroke={fill === 'white' ? 'currentColor' : fill}/>
          <text x={x} y={y+4} fill={fill === 'white' ? 'currentColor' : 'white'}>{val}</text></g>;
      })}
    </>;
  }
  if (id === 'b-tree') return <>
    <path d="M66 34L30 61 M90 34V61 M114 34L150 61"/>
    {[['4','8'],['1','3'],['5','7'],['9','12']].map(([a,b],i) =>
      <g key={i} transform={'translate(' + (i ? 6+(i-1)*60 : 66) + ' ' + (i ? 61 : 10) + ')'}>
        <rect width="48" height="24" rx="5" fill={i ? 'white' : 'currentColor'}/>
        <path d="M24 0V24" stroke={i ? 'currentColor' : 'white'}/>
        <text x="12" y="16" fill={i ? 'currentColor' : 'white'}>{a}</text>
        <text x="36" y="16" fill={i ? 'currentColor' : 'white'}>{b}</text>
      </g>)}
  </>;
  if (id === 'skip-list') return <>
    <path d="M18 17H162 M18 47H162 M18 77H162 M18 17V77 M90 17V77 M162 17V77 M54 47V77 M126 47V77"/>
    {[1,2,4,6,9].map((v,i) => <g key={i}>
      {(i%2 ? [47,77] : [17,47,77]).map(y =>
        <g key={y} transform={'translate(' + (18+36*i) + ' ' + y + ')'}>
          <circle r="11" fill={y === 17 ? 'currentColor' : 'white'}/>
          <text y="4" fill={y === 17 ? 'white' : 'currentColor'}>{v}</text>
        </g>)}
    </g>)}
  </>;
  if (id === 'range-tree') return <>
    <rect x="19" y="10" width="142" height="74" rx="4" fill="white"/>
    <rect x="58" y="27" width="65" height="39" fillOpacity=".14" strokeDasharray="4 3"/>
    {[[32,35],[45,72],[63,54],[75,35],[84,77],[95,50],[110,15],[113,57],[136,31],[145,73]].map(([x,y]) =>
      <circle key={x} cx={x} cy={y} r="3.5" fill={x>58 && x<123 && y>27 && y<66 ? 'currentColor' : 'white'}/>)}
  </>;
  if (chapter === 7) {
    if (id === 'kd-tree') return <>
      <rect x="23" y="11" width="134" height="71" rx="3" fill="white"/>
      <path d="M90 11V82 M23 39H90 M90 55H157 M53 39V82 M124 11V55"/>
      {[[45,28],[69,49],[53,68],[90,31],[124,36],[141,55],[117,69]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="3" fill="currentColor"/>)}
    </>;
    return <>
      {[23,47,72,108].map((x,i) => <rect key={x} x={x} width={67-i*6}
        height="9" y={18+17*i} rx="4" fill="currentColor" opacity={i%2 ? .5 : .94}/>)}
      <path d="M85 9V85" strokeDasharray="4 3" stroke="#e45746"/>
    </>;
  }
  if (id === 'hash-lazy' || id === 'collision-probing') {
    const lazy = id === 'hash-lazy';
    return <>
      {lazy ? <path d="M46 30Q68 2 90 30" fill="none" strokeDasharray="3 2"/> :
        <path d="M46 30Q57 9 68 30Q79 9 90 30" fill="none"/>}
      {['', '8', lazy ? '×' : '15', '22', '', '5', ''].map((value,i) =>
        <g key={i} transform={'translate(' + (13+22*i) + ' 34)'}>
          <rect width="22" height="26" fill={i === 3 ? 'currentColor' : 'white'}/>
          <text x="11" y="17" fill={i === 3 ? 'white' : value === '×' ? '#c83551' : 'currentColor'}>{value}</text>
          <text x="11" y="44">{i}</text>
        </g>)}
    </>;
  }
  if (chapter === 13) {
    const offset = ['kmp-match','boyer-moore','karp-rabin'].indexOf(id);
    return <>{Array.from('ABABACA').map((ch,i) => <g key={i} transform={'translate(' + (15+i*22) + ' 19)'}>
      <rect width="18" height="23" rx="3" fill="white"/><text x="9" y="15">{ch}</text>
      {i >= offset && i < offset + 4 && <>
        <rect width="18" height="23" y="34" rx="3" fill="currentColor"/>
        <text x="9" y="49" fill="white">{ch}</text>
      </>}
    </g>)}</>;
  }
  const heights: Record<string, number[]> = {
    'hash-linear-sort': [1,2,3,3,5,8,9], partition: [3,1,4,5,8,6,9],
    quicksort: [1,2,4,7,5,9,8], majority: [6,2,6,4,6,6,3],
    'quick-select': [4,2,3,5,9,7,8], 'linear-select': [3,6,8,4,5,1,9],
    'shell-sort': [1,6,3,7,5,8,9],
  };
  const values = heights[id] ?? [1,4,6,8,2,5,9];
  return <>{values.map((h,i) => <rect key={i} x={17+i*22} y={79-h*7} rx="3" width="15"
    height={h*7} stroke="none" opacity={(id === 'majority' ? h === 6 : i === 3) ? 1 : .3+i*.07} fill="currentColor"/>)}</>;
}

export function Diagram(props: { id: string; chapter: number }) {
  return <svg aria-hidden="true" viewBox="0 0 180 94" className="lab-diagram" stroke="currentColor" strokeWidth="1.5" fill="currentColor">
    <DiagramContent {...props}/>
  </svg>;
}
