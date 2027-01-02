import type { Lesson } from '../lesson/types'
import ch06 from '../chapters/ch06'
import ch07 from '../chapters/ch07'
import ch08 from '../chapters/ch08'
import ch09 from '../chapters/ch09'
import ch12 from '../chapters/ch12'
import ch13 from '../chapters/ch13'
import ch14 from '../chapters/ch14'
export const CURRICULUM: { id: string; number: number; title: string; intro: string; algorithms: Lesson[] }[] = [
  {
    id: 'ch06',
    number: 6,
    title: '二叉搜索树',
    intro:
      '二叉搜索树把较小的数放在左边，把较大的数放在右边，一次比较就能排除一整棵子树。把同一组数换个顺序插入，查找同一个数时，走过的路径可能长短悬殊。接下来我们沿着这些路径观察树高的变化，再看 AVL 树怎样用局部旋转控制整棵树的高度。',
    algorithms: ch06,
  },
  {
    id: 'ch07',
    number: 7,
    title: '搜索树应用',
    intro:
      '有些查找要列出一整组答案，例如找出同一时刻正在进行的活动，或地图上落入某个矩形的地点。先在数轴上观察一次查询怎样收集区间，再把查找扩展到平面。范围树为各组点预先排好序，kd 树通过逐层切分平面来缩小搜索范围。',
    algorithms: ch07,
  },
  {
    id: 'ch08',
    number: 8,
    title: '高级搜索树',
    intro:
      '有的树会把刚访问过的节点移到根，有的树把许多关键码放在同一个节点里。这些选择和使用场景有关。连续访问同一批数据时，可以观察伸展树怎样调整路径。读取磁盘上的记录时，更值得关注一次查找要读多少页。再把红黑树与多路树放在一起看，就能理解颜色记录了哪些结构信息。最后，跳转表展示了怎样用随机分层加快查找。',
    algorithms: ch08,
  },
  {
    id: 'ch09',
    number: 9,
    title: '词典与散列',
    intro:
      '散列函数根据关键码算出一个桶号，让查找有了明确的起点。两个关键码可能算出同一个桶号，删除其中一个还会影响另一个的查找路径。先跟着一次插入和删除辨认桶的三种状态，再比较几条解决冲突的路径。最后看一看，按值分桶怎样帮助我们计算间距和安排排序位置。',
    algorithms: ch09,
  },
  {
    id: 'ch12',
    number: 12,
    title: '优先级队列',
    intro:
      '从一批任务中反复取出优先级最高的一个，是优先级队列最常见的用法。二叉堆让优先级最高的元素留在根，锦标赛树记住每轮比较的结果。观察取走一个元素后哪些地方需要更新，再看左式堆如何把两批任务合并成一批。',
    algorithms: ch12,
  },
  {
    id: 'ch13',
    number: 13,
    title: '串与模式匹配',
    intro:
      '在一段文字中寻找一段指定的字符串时，已经比较过的字符能为下一次尝试提供线索。KMP 利用刚匹配好的片段决定从哪里接着比。Boyer–Moore 从右端开始，借助失配位置排除一批起点。Karp–Rabin 则先为每段等长文本算一个便于比较的数值，只在数值相同时逐字核对。',
    algorithms: ch13,
  },
  {
    id: 'ch14',
    number: 14,
    title: '排序与选取',
    intro:
      '把数组中的一个数放到它排好序后的位置，就能把剩下的任务分成左右两部分。快速排序要把两边都排好，快速选取只需继续处理目标所在的一边。顺着这个区别，可以看出选轴方法怎样影响总工作量。最后再换一种思路，观察希尔排序怎样让相距很远的元素提前靠近最终位置。',
    algorithms: ch14,
  },
]
export type Chapter = (typeof CURRICULUM)[number]
