export const meta = {
  id: 'collision-probing',
  chapterId: 'ch09',
  section: '09-C1',
  codes: '09-C1 · C5 · C6',
  title: '冲突排解与平方试探',
  tagline: '让几个关键码从同一个桶出发，比较不同试探方法会经过哪些位置。',
  keywords: 'linear probing double hashing 平方试探 双散列 4k+3',
  prereq: 'hash-lazy',
  complexity: [
    ['单次探查最坏', 'O(M)', '至多尝试一轮'],
    ['双向平方覆盖', 'M', '表长为 4k+3 型素数'],
  ],
}
