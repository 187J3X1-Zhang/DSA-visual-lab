export const meta = {
  id: 'hash-lazy',
  chapterId: 'ch09',
  section: '09-A',
  codes: '09-A · B · C2–C4',
  title: '懒惰删除与重散列',
  tagline: '删去一个发生过冲突的关键码，再查找它后面的记录，看看删除标记起了什么作用。',
  keywords: 'hash table dictionary 墓碑 故居 装填因子 rehash',
  complexity: [
    ['期望查找', 'O(1)', '均匀散列且控制装填率'],
    ['最坏查找', 'O(M)', '表长 M'],
  ],
}
