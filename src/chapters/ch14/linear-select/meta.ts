export const meta = {
  id: 'linear-select',
  chapterId: 'ch14',
  section: '14-B4',
  codes: '14-B4',
  title: '线性选取与中位数的中位数',
  tagline: '先从每个小组取出一个代表，再利用这些代表选出能排除足够多元素的轴点。',
  keywords: 'BFPRT linear select 中位数的中位数 五元组',
  prereq: 'quick-select',
  complexity: [
    ['最坏时间', 'O(n)', '固定五元组与递归选轴'],
    ['首个递归规模', '\\lceil n/5\\rceil', '含不满组'],
  ],
}
