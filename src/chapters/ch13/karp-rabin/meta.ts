export const meta = {
  id: 'karp-rabin',
  chapterId: 'ch13',
  section: '13-E1',
  codes: '13-E1 – E3',
  title: 'Karp–Rabin 滚动匹配',
  tagline: '窗口向右移动时，只更新移出和移入的部分，再用余数筛选可能匹配的位置。',
  keywords: 'KR Rabin Karp 指纹 滚动散列 伪命中 位宽',
  prereq: 'hash-lazy',
  complexity: [
    ['最坏时间', 'O(nm)', '大量伪命中时'],
    ['窗口更新', 'O(1)', '定长字运算'],
  ],
}
