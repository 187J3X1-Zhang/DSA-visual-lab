export const meta = {
  id: 'avl-fib-proof',
  chapterId: 'ch06',
  section: '06-D1',
  codes: '06-D1',
  title: 'AVL 树高的 Fibonacci 证明',
  tagline: '先找出撑起指定高度最少需要多少个节点，再由节点数推算树高上限。',
  keywords: 'AVL Fibonacci 斐波那契 树高 极瘦 黄金比例',
  prereq: 'avl-rebalance',
  complexity: [
    ['最少节点', 'F_{h+3}-1', '空树高度 −1'],
    ['高度上界', 'O(\\log n)', 'n 个节点'],
  ],
}
