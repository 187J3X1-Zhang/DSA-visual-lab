export const meta = {
  id: 'avl-rebalance',
  chapterId: 'ch06',
  section: '06-C2',
  codes: '06-C2 · D2–D5',
  title: 'AVL 复衡与旋转',
  tagline: '从新插入的叶子往回看，找到最先失衡的节点，学会用旋转恢复平衡。',
  keywords: 'AVL 3+4-2 重构 LL LR RL RR 平衡因子 zig zag connect342',
  prereq: 'bst-ops',
  complexity: [
    ['查找与插删', 'O(\\log n)', '平衡树'],
    ['局部重构', 'O(1)', '插入至多一次重构'],
  ],
}
