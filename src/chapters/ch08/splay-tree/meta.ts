export const meta = {
  id: 'splay-tree',
  chapterId: 'ch08',
  section: '08-A1',
  codes: '08-A1 – A4',
  title: '伸展树与摊还分析',
  tagline: '把刚访问的节点移到根，再查找附近的数，看看第二次要走多远。',
  keywords: 'splay tree zig zag 势能 摊还分析',
  prereq: 'bst-ops',
  complexity: [
    ['单次最坏', 'O(n)', '可能是一条长链'],
    ['每次摊还', 'O(\\log n)', '计入初始势能'],
  ],
}
