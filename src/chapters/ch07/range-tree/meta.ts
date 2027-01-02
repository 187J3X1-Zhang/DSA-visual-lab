export const meta = {
  id: 'range-tree',
  chapterId: 'ch07',
  section: '07-C1',
  codes: '07-C1 – C4',
  title: '范围树与分散级联',
  tagline: '先按横坐标找出几组候选点，再从每组里选出纵坐标也合适的点。',
  keywords: 'range tree fractional cascading 规范子树 双藤蔓 分散级联',
  prereq: 'interval-segment',
  complexity: [
    ['普通二维查询', 'O(\\log^2 n+k)', '每棵子树独立二分'],
    ['带级联查询', 'O(\\log n+k)', '静态二维范围树'],
  ],
}
