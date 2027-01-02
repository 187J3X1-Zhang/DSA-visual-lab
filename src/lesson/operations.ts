import { str } from './mode'
import type { Values } from './types'
export const operationField = str(
  'ops',
  '操作序列',
  180,
  '用空格分隔。+38 插入，-12 删除，?7 查找。保留原序列可接续操作。',
)
export function operations(ops: string) {
  return ops
    .trim()
    .split(/[\s,，]+/)
    .map((t) => ({
      type: t[0] === '+' ? ('insert' as const) : t[0] === '-' ? ('remove' as const) : ('search' as const),
      key: Number(t.slice(1)),
    }))
}
export function checkOperations(v: Values, search = true) {
  const ops = v.ops ?? ''
  if (!/^[+?-]\d{1,3}([\s,，]+[+?-]\d{1,3})*$/.test(ops.trim())) return '操作格式如 +38 -12，关键码 0–999'
  if (!search && ops.includes('?')) return '此处仅支持插入和删除'
  if (operations(ops).length > 14) return '每次演示最多 14 个操作'
  if (v.values && new Set(v.values).size !== v.values.length) return '初始关键码不能重复'
}
export function runOps<Tree, S>(
  base: Tree,
  ops: string,
  apply: (tree: Tree, op: ReturnType<typeof operations>[number]) => { steps: S[]; finalData: Tree },
) {
  const steps: S[] = []
  for (const op of operations(ops)) {
    const r = apply(base, op)
    base = r.finalData
    steps.push(...r.steps)
  }
  return steps
}
