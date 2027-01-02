import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const palette =
  /\b(?:bg|text|border|ring|fill|stroke|from|to|via|outline|decoration)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/
const rules = [
  [/(?:^|['"\s:(=])#[\da-f]{3,8}\b|\b(?:rgba?|hsla?)\(/i, 'use a design token'],
  [palette, 'use semantic colors'],
  [
    /\bbg-(?:gradient|linear|radial|conic)-|(?:^|['"\s])(?:from|via|to)-(?:\w+-\d+|\[|white|black|transparent)\b|gradient\(/,
    'no gradients',
  ],
]
let count = 0
for (const dir of ['app', 'lesson', 'chapters', 'ui', 'viz', 'content']) {
  const root = join('src', dir)
  for (const filename of readdirSync(root, { recursive: true })) {
    if (!/\.(?:tsx?|css)$/.test(filename)) continue
    const path = join(root, filename),
      src = readFileSync(path, 'utf8').trimEnd()
    const lines = src.split('\n')
    function fail(msg) {
      process.exitCode = 1
      console.error(path + ' ' + msg)
    }
    const limit = ['viz', 'ui'].includes(dir)
      ? 400
      : dir === 'chapters' && filename.endsWith('.tsx')
        ? filename.endsWith('Lab.tsx')
          ? 350
          : 450
        : Infinity
    if (lines.length > limit) fail(`${lines.length} lines, limit ${limit}`)
    for (const [test, msg] of rules) {
      const n = lines.findIndex((line) => test.test(line))
      if (n >= 0) fail(`line ${n + 1} ${msg} (${lines[n].match(test)[0]})`)
    }
    count++
  }
}
if (!process.exitCode) console.log('Conventions verified in ' + count + ' files.')
