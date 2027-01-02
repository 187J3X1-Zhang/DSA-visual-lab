export const meta = {
  id: 'binary-heap',
  chapterId: 'ch12',
  section: '12-A',
  codes: '12-A · B1–B5',
  title: '完全二叉堆与 Floyd 建堆',
  tagline: '把树和数组中的同一个位置对照起来，沿着空位的移动看堆序怎样恢复。',
  keywords: 'binary heap heapify 堆排序 上滤 下滤 优先级队列',
  complexity: [
    ['自底向上建堆', 'O(n)', 'Floyd 法'],
    ['插入与删除堆顶', 'O(\\log n)', '大顶堆'],
  ],
}
