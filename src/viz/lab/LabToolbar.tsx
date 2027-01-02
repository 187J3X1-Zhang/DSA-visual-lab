import { useState, useContext } from 'react'
import { Pencil, Shuffle, Settings2, Maximize2, Minimize2, Share2, Brain, Check } from 'lucide-react'
import { IconButton, Select, Segmented, Modal } from '../../ui/Controls'
import { drafts, parseInput } from '../../lesson/mode'
import type { Mode, Config, Values, Definition, Quiz } from '../../lesson/types'
import { Context } from '../../app/App'
import { defaults, prepare, href } from '../player/state'
export function Question({ quiz, done }: { quiz: Quiz; done: () => void }) {
  const [choice, set] = useState(-1)
  return (
    <Modal title="预测下一步" close={done} kind="quiz">
      <h3>{quiz.prompt}</h3>
      {quiz.options.map((opt, i) => (
        <button key={i} className="secondary" disabled={choice !== -1} onClick={() => set(i)}>
          {opt}
          {choice !== -1 && quiz.answer === i && <Check />}
        </button>
      ))}
      {choice !== -1 && (
        <p>
          <b>{choice === quiz.answer ? '回答正确。' : '再想一想。'}</b>
          {quiz.explain}
        </p>
      )}
      <button className="primary" onClick={done}>
        {choice < 0 ? '跳过本题' : '继续推演'}
      </button>
    </Modal>
  )
}
function Edit({
  mode,
  c,
  data,
  apply,
  close,
}: {
  mode: Mode
  c: Config
  data: Values
  apply: (c: Config) => void
  close: () => void
}) {
  const [draft, set] = useState(() => drafts(data)),
    [err, error] = useState('')
  const result = parseInput(mode.fields!, draft, data, mode.validate)
  return (
    <Modal title="编辑数据" close={close} kind="edit">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!result.error && result.data)
            try {
              mode.build(result.data, c.variant, c.scenario)
              apply({ ...c, custom: result.data, random: false })
              close()
            } catch (x) {
              error((x as Error).message)
            }
        }}
      >
        {mode.fields!.map((f) => (
          <label key={f.name}>
            {f.label}
            {f.choices ? (
              <select value={draft[f.name]} onChange={(e) => set({ ...draft, [f.name]: e.target.value })}>
                {Object.entries(f.choices).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            ) : (
              <input
                aria-invalid={result.field === f.name}
                value={draft[f.name] ?? ''}
                onChange={(e) => {
                  error('')
                  set({ ...draft, [f.name]: e.target.value })
                }}
              />
            )}
            <small>
              {f.hint ??
                (f.kind === 'array'
                  ? f.min + '–' + f.max + ' 个整数，用逗号或空格分隔'
                  : f.kind === 'int'
                    ? '整数 ' + f.min + ' 至 ' + f.max
                    : '')}
            </small>
          </label>
        ))}
        {(result.error || err) && <p role="alert">{result.error || err}</p>}
        <button className="primary" disabled={!!result.error}>
          应用
        </button>
      </form>
    </Modal>
  )
}
export function Toolbar({
  lab,
  c,
  apply,
  position,
  changeOptions,
  predict,
  toggle,
}: {
  lab: Definition
  c: Config
  apply: (c: Config) => void
  position: number
  changeOptions: (a: string[]) => void
  predict: boolean
  toggle: () => void
}) {
  const { lesson, focus, toggleFocus } = useContext(Context),
    [pop, open] = useState(''),
    [copied, copy] = useState(false)
  const mode = lab.modes.find((m) => m.id === c.mode)!,
    preset = mode.scenarios.find((s) => s.id === c.scenario)!,
    data = c.custom ?? preset.data
  const items = mode.scenarios.map((s) => ({ id: s.id, label: s.label, hint: s.hint ?? mode.label }))
  const close = () => open('')
  const url = location.href.split('#')[0] + href(lesson.chapterId, lesson.id, c, position, true)
  const [problem, report] = useState('')
  const change = (next: Config) => {
    try {
      prepare(lab, next)
      apply(next)
      close()
      report('')
    } catch (error) {
      report((error as Error).message)
      close()
    }
  }
  const variants = mode.variants ?? {}
  const many = Object.values(variants).join('').length > 12 || Object.keys(variants).length > 3
  const variantControl =
    mode.variants &&
    (many ? (
      <Select
        name="算法版本"
        items={Object.entries(variants).map(([id, label]) => ({ id, label }))}
        value={c.variant}
        onChange={(v) => change({ ...c, variant: v })}
      />
    ) : (
      <Segmented items={variants} value={c.variant} onChange={(v) => change({ ...c, variant: v })} />
    ))
  return (
    <>
      <div className="toolbar">
        {lab.modes.length > 1 && (
          <Select
            name="演示模式"
            items={lab.modes}
            value={c.mode}
            onChange={(id) => change(defaults(lab.modes.find((m) => m.id === id)!))}
          />
        )}
        <Select
          name="演示场景"
          items={items}
          value={c.custom ? (c.random ? '随机数据' : '自定义') : preset.id}
          onChange={(id) =>
            change({
              ...defaults(mode, id),
              options: c.options,
              ...(!mode.scenarios.find((s) => s.id === id)?.variant ? { variant: c.variant } : {}),
            })
          }
        />
        <div className="desktop variant">{variantControl}</div>
        <div className="actions">
          <div className="desktop actions">
            {mode.fields && (
              <IconButton label="编辑数据" onClick={() => open('edit')}>
                <Pencil />
              </IconButton>
            )}
            {mode.random && (
              <IconButton
                label="随机数据"
                onClick={() => change({ ...c, custom: mode.random!(data), random: true })}
              >
                <Shuffle />
              </IconButton>
            )}
            <button
              className="icon"
              aria-label="预测模式"
              data-tip="预测模式"
              aria-pressed={predict}
              onClick={toggle}
            >
              <Brain />
            </button>
          </div>
          <IconButton label="设置" onClick={() => open('settings')}>
            <Settings2 />
          </IconButton>
          <IconButton
            label="分享当前步骤"
            onClick={() => {
              copy(false)
              open('share')
            }}
          >
            <Share2 />
          </IconButton>
          <div className="desktop">
            <IconButton label={focus ? '退出专注' : '专注模式'} onClick={toggleFocus}>
              {focus ? <Minimize2 /> : <Maximize2 />}
            </IconButton>
          </div>
        </div>
      </div>
      {problem && (
        <button className="notice" onClick={() => report('')}>
          {problem}　关闭
        </button>
      )}
      <div className="hint">
        {c.custom
          ? '当前使用' + (c.random ? '随机' : '自定义') + '数据，共 ' + prepareCount(data) + '。'
          : (preset.hint ?? preset.label + '。' + lesson.tagline)}
      </div>
      {pop === 'settings' && (
        <Modal title="实验设置" close={close} kind="settings">
          <div className="settings-list">
            {variantControl}
            <label>
              <input type="checkbox" checked={predict} onChange={toggle} />
              关键步骤暂停预测
            </label>
            {lab.options?.map((o) => (
              <label key={o}>
                <input
                  type="checkbox"
                  checked={!!c.options?.includes(o)}
                  onChange={(e) =>
                    changeOptions(
                      e.target.checked
                        ? [...(c.options ?? []).filter((s) => !o.startsWith('只看') || !s.startsWith('只看')), o]
                        : c.options!.filter((t) => t !== o),
                    )
                  }
                />
                {o}
              </label>
            ))}
            {mode.fields && (
              <button className="secondary" onClick={() => open('edit')}>
                编辑数据
              </button>
            )}
            {mode.random && (
              <button
                className="secondary"
                onClick={() => change({ ...c, custom: mode.random!(data), random: true })}
              >
                随机数据
              </button>
            )}
            <button
              className="secondary"
              onClick={() => {
                toggleFocus()
                close()
              }}
            >
              {focus ? '退出专注' : '进入专注模式'}
            </button>
          </div>
        </Modal>
      )}
      {pop === 'edit' && <Edit mode={mode} c={c} data={data} apply={apply} close={close} />}
      {pop === 'share' && (
        <Modal title="分享当前步骤" close={close}>
          <p>
            {location.protocol === 'file:' ? '本地链接只对持有同一路径文件的设备有效。' : ''}
            {c.custom ? '链接包含本次输入的数据。' : '链接会还原演示模式、场景和当前步。'}
          </p>
          <input readOnly value={url} aria-label="分享链接" onFocus={(e) => e.target.select()} />
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url)
                copy(true)
              } catch {
                document.querySelector<HTMLInputElement>('input[aria-label=分享链接]')?.select()
              }
            }}
          >
            {copied ? '已复制' : '复制链接'}
          </button>
        </Modal>
      )}
    </>
  )
}
function prepareCount(v: Values) {
  if (v.values) return v.values.length + ' 个元素'
  if (v.text) return Array.from(v.text).length + ' 个字符'
  if (v.ops) return v.ops.split(/[\s,，]+/).length + ' 项操作'
  return Object.keys(v).length + ' 个参数'
}
