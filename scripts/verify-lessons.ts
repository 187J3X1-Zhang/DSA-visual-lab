import assert from 'node:assert/strict'
import katex from 'katex'
import { renderToStaticMarkup } from 'react-dom/server'
import { lessons } from '../src/app/study'
import { glossary } from '../src/content/glossary'
import { drafts, parseInput } from '../src/lesson/mode'
import { locateDemo, restore, href, prepare } from '../src/viz/player/state'
import { elbow } from '../src/viz/layout/elbow'
import { analyzeModularClock } from '../src/chapters/ch09/collision-probing/trace'
import { generatePartitionTrace } from '../src/chapters/ch14/partition/trace'
import { generateKmpMatchTrace } from '../src/chapters/ch13/kmp-match/trace'
import { generateLinearSelectTrace } from '../src/chapters/ch14/linear-select/trace'
import { BFPRT_PRESETS } from '../src/chapters/ch14/linear-select/scenarios'
import * as heap from '../src/chapters/ch12/binary-heap/trace'
import { generateShellSortTrace } from '../src/chapters/ch14/shell-sort/trace'
import { verifyAllFibDeletions } from '../src/chapters/ch06/avl-fib-proof/trace'
import { buildKdTree, KD_PRESETS, generateKdQueryTrace } from '../src/chapters/ch07/kd-tree/trace'

assert.equal(analyzeModularClock(15).coveredCount, 9)
assert.equal(analyzeModularClock(11).coveredCount, 11)
for (const x of [-42, 0, 42]) assert.equal(elbow(0, 0, x, 85).replace(/[^A-Z]/g, ''), 'MVHQV')
for (let h = 0; h <= 5; h++) assert(verifyAllFibDeletions(h).every((v) => v.droppedByOne))
const avl = (await lessons.find((a) => a.id === 'avl-rebalance')!.load()).lab.modes[0]
const [ins, , , del] = avl.scenarios.map((s) => avl.build(s.data, '', s.id).at(-1)!.vars)
assert.deepEqual([ins.重构, ins.基本旋转, del.重构], [1, 2, 2])
const equal = Array(8).fill(5)
for (const v of ['LUG', 'DUP'] as const)
  assert.equal(generatePartitionTrace(equal, v).at(-1)!.finalPivotIndex, v === 'DUP' ? 4 : 0)
assert.equal(generatePartitionTrace([1, 2, 3, 4, 5, 6, 7, 8], 'DUP').at(-1)!.finalPivotIndex, 0)
assert(generatePartitionTrace(equal, 'LGU').every((s) => s.holeIndex == null))
const miss = generateKmpMatchTrace('000100001', '00001', 'kmp').filter(
  (s) => s.phase === 'compare-mismatch' && s.iBefore === 3,
)
assert.equal(miss.length, 4)
const kd = buildKdTree(KD_PRESETS[0].points)
for (const bbox of [true, false]) {
  const steps = generateKdQueryTrace(kd, KD_PRESETS[0].defaultQuery, bbox)
  assert.deepEqual([steps.length, steps.at(-1)!.hitPoints.length], [bbox ? 23 : 39, 7])
  const all = generateKdQueryTrace(kd, { x1: 0, x2: 100, y1: 0, y2: 100 }, bbox).at(-1)!
  assert.deepEqual([all.visitedCount, all.hitPoints.length], [1, 20])
}
for (const a of [[2, 3, 4, 5, 6, 1], BFPRT_PRESETS[1].values, [1, 1, 3, 1, 4, 4, 8, 8, 1]]) {
  const sorted = [...a].sort((x, y) => x - y)
  for (const q of [3, 5, 7])
    for (let k = 0; k < a.length; k++) {
      const steps = generateLinearSelectTrace(a, k, q)
      assert.equal(steps.at(-1)!.result, sorted[k])
      for (const [i, s] of steps.entries())
        if (s.phase === 'grid-proof') {
          const count = Math.min(s.guaranteedLECount!, s.guaranteedGECount!)
          assert(s.activeArray.filter((n) => n <= s.momValue!).length >= s.guaranteedLECount!)
          assert(s.activeArray.filter((n) => n >= s.momValue!).length >= s.guaranteedGECount!)
          if (steps[i + 2]) assert(steps[i + 2].activeArray.length <= s.activeArray.length - count)
        }
    }
}
for (const a of [[3, 5, 5, 7, 1], [1, 2, 3, 1, 4, 5, 3, 7], ...heap.HEAPIFY_PRESETS.map((s) => s.values)]) {
  for (const strategy of ['floyd', 'naive', 'sort'] as const) {
    const steps = strategy === 'sort' ? heap.generateHeapSortTrace(a) : heap.generateHeapifyTrace(a, strategy)
    heap.heapIdentities(steps, strategy === 'sort').forEach((ids, i) => {
      assert.equal(new Set(ids).size, a.length)
      ids.forEach((key, j) =>
        assert.equal(a[key], j === steps[i].holeIndex ? steps[i].backupValue : steps[i].array[j]),
      )
    })
  }
  for (const s of generateShellSortTrace(a, 'ps'))
    assert.deepEqual(
      s.ids.map((id) => a[id]),
      s.array,
    )
}
assert(Object.keys(glossary).length >= 60)
let frames = 0,
  combos = 0,
  links = 0
const failures = new Set<string>()
for (const a of lessons) {
  const { lab, content } = await a.load()
  const check = (ok: unknown, label: string) => {
    if (!ok) failures.add(a.id + ' · ' + label)
  }
  check(content.intro.trim() && content.cost.trim(), 'lesson introduction and cost explanation')
  for (const [title, explanation] of [...content.ideas, ...content.pitfalls]) {
    check(title.trim() && explanation.trim(), 'empty teaching text')
    check(
      !content.quizzes.some((q) => q.prompt.replace(/[？?]$/, '') === title.replace(/[？?]$/, '')),
      'duplicate prediction',
    )
  }
  for (const row of a.complexity) {
    const [, tex] = row
    check(row.length === 3 && row.every((x) => x.trim().length > 0), 'complexity columns')
    check((tex.match(/\(/g)?.length ?? 0) === (tex.match(/\)/g)?.length ?? 0), 'complexity parentheses')
    katex.renderToString(tex, { throwOnError: true })
  }
  check(a.title.length <= 20 && a.tagline.length <= 40 && a.complexity.length <= 3, 'meta')
  check(
    content.ideas.length >= 2 && content.ideas.length <= 4 && content.demos.length === content.ideas.length,
    'ideas',
  )
  check(content.pitfalls.length >= 3 && content.pitfalls.length <= 5, 'pitfalls')
  check(content.quizzes.length >= 2 && content.quizzes.every((q) => q.options[q.answer] && q.explain), 'quiz')
  for (const demo of content.demos) {
    const t = locateDemo(lab, demo)
    check(
      t.matched && t.config.scenario === demo.scenario && (!demo.mode || t.config.mode === demo.mode),
      'demo ' + demo.scenario,
    )
    check(!demo.variant || Object.hasOwn(prepare(lab, t.config).mode.variants!, demo.variant), 'demo variant')
    links++
  }
  for (const mode of lab.modes)
    for (const s of mode.scenarios) {
      const fields = mode.fields ?? []
      const parsed = parseInput(fields, drafts(s.data), s.data, mode.validate)
      check(!parsed.error, 'invalid preset ' + s.id)
      for (const variant of Object.keys(mode.variants ?? { '': 1 })) {
        const config = { mode: mode.id, scenario: s.id, variant }
        const steps = mode.build(s.data, variant, s.id)
        check(steps.length >= 3, 'prediction steps ' + s.id + ' ' + variant)
        check(steps.length && steps.some((v) => v.event === 'key'), 'events ' + s.id)
        const index = steps.length - 1
        for (const custom of fields.length ? [undefined, s.data] : [undefined]) {
          const url = href(a.chapterId, a.id, { ...config, custom }, index, true)
          const saved = restore(lab, a.id, url.split('?')[1])
          check(
            !saved.message &&
              saved.index === index &&
              saved.mode === mode.id &&
              saved.scenario === s.id &&
              saved.variant === variant,
            'restore ' + s.id + ' ' + variant,
          )
        }
        for (const frame of steps) {
          check(
            frame.title && frame.title.length <= 18 && frame.phase && /\d/.test(frame.detail),
            'narration ' + s.id,
          )
          check(!/undefined|NaN|Infinity|[\u0000-\u0008]/.test(frame.detail), 'narration values ' + s.id)
          check(
            frame.codeLines.length &&
              frame.codeLines.every((i) => i >= 1 && i <= frame.code.length && Number.isInteger(i)),
            'code ' + s.id,
          )
          const svg = renderToStaticMarkup(frame.picture)
          check(svg && !/NaN|undefined|Infinity/.test(svg), 'svg ' + s.id)
          frames++
        }
        combos++
      }
    }
}
assert.deepEqual([...failures], [])
console.log(
  `Verified ${lessons.length} lessons, ${combos} cases, ${frames} frames, ${links} demo links, ${Object.keys(glossary).length} glossary entries.`,
)
