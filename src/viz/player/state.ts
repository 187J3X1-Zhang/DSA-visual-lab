import type { Config, Saved, Definition, Values, Mode, Demo } from '../../lesson/types'
import { read, buildHref } from '../../app/router'
import { drafts, parseInput } from '../../lesson/mode'
export function defaults(m: Mode, id?: string): Config {
  const s = m.scenarios.find((p) => p.id === id) ?? m.scenarios[0]
  return { mode: m.id, scenario: s.id, variant: s.variant ?? Object.keys(m.variants ?? {})[0] ?? '' }
}
export function prepare(lab: Definition, c: Config) {
  const mode = lab.modes.find((m) => m.id === c.mode) ?? lab.modes[0]
  const preset = mode.scenarios.find((s) => s.id === c.scenario) ?? mode.scenarios[0]
  const data = c.custom ?? preset.data
  const steps = mode.build(data, c.variant, preset.id)
  if (!steps.length) throw Error('没有可演示的步骤，请更换输入。')
  return { mode, preset, data, steps }
}
export function restore(lab: Definition, id: string, query: string): Saved & { message?: string } {
  const p = new URLSearchParams(query)
  const initial = { ...defaults(lab.modes[0]), index: 0 }
  try {
    const local =
      !p.has('data') && (p.has('resume') || p.has('local')) ? read<Saved | null>('position:' + id, null) : null
    if (!p.has('data') && (p.has('resume') || p.has('local')) && !local)
      return { ...initial, message: '本机没有该进度，已载入默认场景。' }
    const mid = local?.mode ?? p.get('m') ?? initial.mode
    const mode = lab.modes.find((m) => m.id === mid)
    if (!mode) throw Error()
    const s = local?.scenario ?? p.get('s') ?? mode.scenarios[0].id
    const preset = mode.scenarios.find((i) => i.id === s)
    if (!preset) throw Error()
    const config = defaults(mode, s)
    const v = local?.variant ?? p.get('v') ?? config.variant
    if (v && !Object.hasOwn(mode.variants ?? {}, v)) throw Error()
    config.variant = v || config.variant
    const raw = local?.custom ?? (p.has('data') ? JSON.parse(p.get('data')!) : null)
    if (raw) {
      const fields = mode.fields ?? []
      if (!fields.length) throw Error()
      const parsed = parseInput(fields, drafts(raw), preset.data, mode.validate)
      if (parsed.error || !parsed.data) throw Error()
      config.custom = parsed.data
      config.random = local?.random ?? p.has('random')
    }
    const options = local?.options ?? p.getAll('o')
    config.options = options.filter((k) => lab.options?.includes(k))
    const index = local?.index ?? Number(p.get('t') ?? 0)
    const last = prepare(lab, config).steps.length - 1
    const actual = Math.max(0, Math.min(last, Number.isSafeInteger(index) ? index : 0))
    return { ...config, index: actual, message: index !== actual ? '步号超出范围，已定位到有效步骤。' : undefined }
  } catch {
    return { ...initial, message: '链接中的参数无效，已恢复默认场景。' }
  }
}
export function href(ch: string, id: string, c: Config, index: number, share = false) {
  const p = new URLSearchParams({ m: c.mode, s: c.scenario })
  if (c.variant) p.set('v', c.variant)
  p.set('t', String(index))
  if (c.custom) {
    if (share) {
      p.set('data', JSON.stringify(c.custom))
      if (c.random) p.set('random', '1')
    } else p.set('local', '1')
  }
  c.options?.forEach((o) => p.append('o', o))
  return buildHref(ch, id, p.toString())
}
export function validated(mode: Mode, values: Values, base: Values) {
  const parsed = parseInput(mode.fields ?? [], drafts(values), base, mode.validate)
  if (!parsed.data || parsed.error) throw Error(parsed.error)
  return parsed.data
}

export function locateDemo(lab: Definition, demo: Demo) {
  const mode = lab.modes.find((m) => m.id === demo.mode) ?? lab.modes[0]
  const config = defaults(mode, demo.scenario)
  if (demo.variant) config.variant = demo.variant
  const { steps } = prepare(lab, config)
  const event = steps.findIndex((s, i) => i > 0 && s.event)
  const at = demo.at
  const match =
    at === 'last'
      ? steps.length - 1
      : at === 'start'
        ? 0
        : at
          ? steps.findIndex((s) => s.title.includes(at) || s.phase.includes(at) || s.tag === at)
          : -1
  return { config, index: match >= 0 ? match : Math.max(0, event), matched: !at || match >= 0 }
}
