export const meta = {
  id: 'skip-list',
  chapterId: 'ch08',
  section: '08-D1',
  codes: '08-D1 – D3',
  title: '跳转表的随机分层',
  tagline: '沿高层跳过一段有序数据，快到目标时再往下走，逐渐缩小查找范围。',
  keywords: 'skip list 跳表 随机塔 概率 期望',
  prereq: 'bst-ops',
  complexity: [
    ['期望查找', 'O(\\log n)', '固定独立提升概率'],
    ['期望空间', 'O(n)', '最坏查找为 O(n)'],
  ],
}
