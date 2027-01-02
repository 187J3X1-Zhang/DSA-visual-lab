export const meta = {
  id: 'shell-sort',
  chapterId: 'ch14',
  section: '14-C1',
  codes: '14-C1 · C2 · C3',
  title: '希尔排序与增量序列',
  tagline: '先让相隔较远的元素有机会交换次序，再用最后一趟插入排序整理相邻位置。',
  keywords: 'Shell sort shellsort 希尔 增量 定理 K 邮票 Hibbard Pratt',
  prereq: 'hash-linear-sort',
  complexity: [
    ['原始折半序列最坏', 'O(n^2)', '依赖增量选择'],
    ['辅助空间', 'O(1)', '原地插入'],
  ],
}
