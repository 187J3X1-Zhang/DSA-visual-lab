export const BTREE_PRESETS = [
  {
    id: 'cascade-overflow',
    label: '级联上溢分裂与树根增高（3 阶）',
    order: 3,
    initKeys: [10, 20, 30, 40, 50, 60],
    op: { type: 'insert', key: 70 },
  },
  {
    id: 'underflow-left',
    label: '下溢向左兄弟借键 #1L（4 阶）',
    order: 4,
    initKeys: [10, 20, 30, 40, 5, 15, 25],
    op: { type: 'remove', key: 40 },
  },
  {
    id: 'underflow-right',
    label: '下溢向右兄弟借键 #1R（4 阶）',
    order: 4,
    initKeys: [10, 20, 30, 40, 50, 60],
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'cascade-merge-root',
    label: '级联下溢合并与树根坍塌 #2→#0（3 阶）',
    order: 3,
    initKeys: [10, 20, 30, 40, 50, 60, 70],
    op: { type: 'remove', key: 10 },
  },
  {
    id: 'internal-remove',
    label: '5 阶内部节点删除与后继替换',
    order: 5,
    initKeys: [10, 20, 30, 40, 50, 60, 70, 80, 90, 25, 35, 45, 55, 65],
    op: { type: 'remove', key: 40 },
  },
]
