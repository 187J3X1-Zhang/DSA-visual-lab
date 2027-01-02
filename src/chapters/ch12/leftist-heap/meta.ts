export const meta = {
  id: 'leftist-heap',
  chapterId: 'ch12',
  section: '12-E1',
  codes: '12-E1 – E4',
  title: '左式堆与右链合并',
  tagline: '把两个堆合成一个堆，看看为什么沿着两条短短的右链就能完成合并。',
  keywords: 'leftist heap npl 藤 空路径长 融合',
  prereq: 'binary-heap',
  complexity: [
    ['合并', 'O(\\log(n+m))', '沿两条右链'],
    ['查最大值', 'O(1)', '根保存最大键'],
  ],
}
