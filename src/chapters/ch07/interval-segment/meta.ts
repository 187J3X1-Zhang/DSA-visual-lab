export const meta = {
  id: 'interval-segment',
  chapterId: 'ch07',
  section: '07-A',
  codes: '07-A · B',
  title: '区间树与线段树',
  tagline: '在数轴上选一个点，看看区间树和线段树分别怎样找出覆盖它的区间。',
  keywords: 'interval segment stabbing 穿刺 查询 中位线',
  prereq: 'bst-ops',
  complexity: [
    ['穿刺查询', 'O(\\log n+k)', '平衡结构及 k 个输出'],
    ['线段树存储', 'O(n\\log n)', '计入规范分解'],
  ],
}
