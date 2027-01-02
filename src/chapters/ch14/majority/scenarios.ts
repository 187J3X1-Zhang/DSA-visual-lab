export const MAJ_PRESETS = [
  {
    id: 'has-maj',
    label: '存在多数元素（3 占 6/9）',
    values: [3, 5, 3, 2, 3, 3, 1, 3, 3],
  },
  {
    id: 'pi-trap',
    label: '经典反例：圆周率各位（众数未过半）',
    values: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5],
  },
  {
    id: 'multi-prune',
    label: '多段前缀依次抵消（4 占 6/11）',
    values: [1, 2, 7, 7, 8, 4, 4, 4, 4, 4, 4],
  },
  {
    id: 'exact-half',
    label: '边界案例：恰占一半（2 占 3/6）',
    values: [2, 1, 2, 3, 2, 4],
  },
]
