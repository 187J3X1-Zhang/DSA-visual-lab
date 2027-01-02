import type { Values, Frame, Field, Scenario } from './types'
export const list = (name: keyof Values = 'values', label = '输入序列', min = 2, max = 12): Field => ({
  name,
  label,
  min,
  max,
  kind: 'array',
})
export const num = (name: keyof Values, label: string, min = -999, max = 999): Field => ({
  name,
  label,
  min,
  max,
  kind: 'int',
})
export const choice = (name: keyof Values, label: string, choices: Record<string, string>): Field => ({
  name,
  label,
  choices,
  kind: 'choice',
})
export const str = (name: keyof Values, label: string, max: number, hint?: string): Field => ({
  name,
  label,
  max,
  kind: 'str',
  hint,
})
export const seed = num('seed', '随机种子', 1, 1000000)
export const rank = num('k', '目标下标 k（从 0 计）', 0, 63)
export const key = num('key', '关键码')
export const rankCheck = ({ k = 0, values = [], A = [], B = [] }: Values) =>
  k >= values.length + A.length + B.length ? '目标下标必须小于元素总数' : undefined
export const dice = (n = 10, max = 12) => Array.from({ length: n }, () => Math.floor(Math.random() * max) + 1)
export const arrRandom = (v: Values) => ({ ...v, values: dice(v.values?.length) })
export const presets = (
  a: { id: string; label: string; hint?: string; values: number[]; k?: number }[],
  hint: string,
): Scenario[] =>
  a.map((p) => ({
    id: p.id,
    label: p.label,
    hint: p.hint ?? hint,
    data: { values: p.values, ...(p.k == null ? {} : { k: p.k }) },
  }))
export type Raw = { caption: string; invariantText?: string; codeLines: number[] }
type Show = Pick<Frame, 'picture' | 'phase' | 'title'> & Partial<Frame>
export function trace<T extends Raw>(
  steps: T[],
  code: string[] | ((s: T) => string[]),
  render: (s: T, i: number) => Show,
): Frame[] {
  const result = steps.map((s, i): Frame => {
    const view = render(s, i)
    const lines = typeof code === 'function' ? code(s) : code
    const vars = view.vars ?? {}
    const detail = view.detail ?? s.caption
    return { vars, detail, invariant: s.invariantText, code: lines, codeLines: s.codeLines, ...view }
  })
  const keyframes = result.filter((s) => s.event)
  if (!keyframes.length && result.length) result[Math.floor(result.length / 2)].event = 'key'
  return result
}
export const event = (key: unknown) => (key ? ('key' as const) : undefined)
export function parseInput(
  fields: Field[],
  draft: Record<string, string>,
  initial: Values,
  check?: (d: Values) => string | undefined,
): { error?: string; data?: Values; field?: keyof Values } {
  const data = { ...initial }
  for (const { name, label, kind, min = 1, max = 99, choices } of fields) {
    const value = draft[name]?.trim() ?? ''
    const error = (message: string) => ({ error: label + '，' + message, field: name })
    if (!value) return error('请填写此项')
    let v: number | number[] | string = value
    if (kind === 'array' || kind === 'int' || kind === 'decimal') {
      const parts = kind === 'array' ? value.split(/[\s，,]+/) : [value]
      if (kind === 'decimal') {
        if (!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return error('请输入数值')
      } else if (parts.some((s) => !/^[-+]?\d+$/.test(s))) return error('请输入整数')
      const ns = parts.map(Number)
      if (kind === 'array') {
        if (ns.length < min || ns.length > max)
          return error('需要 ' + min + '–' + max + ' 个整数，识别到 ' + ns.length + ' 个')
        if (ns.some((n) => Math.abs(n) > 9999)) return error('每个数的绝对值不能超过 9999')
        v = ns
      } else {
        v = ns[0]
        if (v < min || v > max) return error('范围为 ' + min + ' 到 ' + max)
      }
    } else if (kind === 'choice' && !Object.hasOwn(choices!, value)) return error('请选择有效选项')
    else if (Array.from(value).length > max) return error('最多 ' + max + ' 个字符')
    Object.assign(data, { [name]: v })
  }
  return { data, error: check?.(data) }
}
export const drafts = (v: Values) =>
  Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.isArray(x) ? x.join(', ') : String(x)]))
