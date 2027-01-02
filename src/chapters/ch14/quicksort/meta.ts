export const meta = {
  id: 'quicksort',
  chapterId: 'ch14',
  section: '14-A3',
  codes: '14-A3 · A4 · A5',
  title: '快速排序与栈优化',
  tagline: '每放好一个轴点，就留下两个较小的排序任务。观察先处理哪一个会怎样影响栈。',
  keywords: 'quicksort quick sort Sedgewick 后向分析 短边优先',
  prereq: 'partition',
  complexity: [
    ['随机轴点期望', 'O(n\\log n)', '互异键'],
    ['最坏时间', 'O(n^2)', '连续偏斜划分'],
  ],
}
