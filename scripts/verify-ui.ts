import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { lessons, routeFor } from '../src/app/study'

const base =
  process.argv[2] === 'file'
    ? pathToFileURL('dist-single/DSA-Visual-Lab.html').href
    : (process.argv[2] ?? 'http://127.0.0.1:5178/')
const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(6000)
const errors = new Set<string>()
let current = '',
  count = 0
page.on('pageerror', (e) => errors.add(current + ' ' + e.message.slice(0, 160)))
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) errors.add(current + ' ' + m.text().slice(0, 125))
})
try {
  if (base.startsWith('file:')) await page.context().setOffline(true)
  for (const a of lessons) {
    const { lab } = await a.load()
    let first = true
    for (const mode of lab.modes)
      for (const s of mode.scenarios)
        for (const variant of Object.keys(mode.variants ?? { '': 1 })) {
          const steps = mode.build(s.data, variant, s.id)
          const t = Math.max(
            steps.findIndex((f, i) => i > 0 && f.event),
            0,
          )
          current = [a.id, mode.id, s.id, variant].join('/')
          const url =
            base +
            routeFor(a) +
            '?' +
            new URLSearchParams({
              m: mode.id,
              s: s.id,
              v: variant,
              t: String(t),
            })
          await page.goto(url)
          await page.waitForFunction(() => !!document.querySelector('.lab'))
          await page.waitForFunction(
            ([len, num, detail]) => {
              const text = document.querySelector('[data-step-detail]')?.textContent
              return (
                document.querySelector('.proof') &&
                document.querySelector('.stepno')?.textContent === num + ' / ' + len &&
                text?.includes(detail)
              )
            },
            [steps.length, t + 1, steps[t].detail.replace(/[`$]/g, '').slice(0, 3)] as const,
          )
          const inspect = async () => {
            const result = await page.evaluate(() => {
              const canvas = document.querySelector('.viewport')!,
                story = document.querySelector('.story')!,
                lab = document.querySelector('.lab')!

              const bad = []
              if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page width')
              if (document.querySelector('.playbar')!.getBoundingClientRect().bottom > innerHeight + 1)
                bad.push('height ' + document.querySelector('.playbar')!.getBoundingClientRect().bottom)
              for (const section of ['#section-1', '#section-2']) {
                if (!document.querySelector(section + ' .reading')?.textContent?.trim())
                  bad.push(section + ' missing introduction')
              }
              if (
                Array.from(document.querySelectorAll('.ideas .term button')).some(
                  (el) => !getComputedStyle(el).display.startsWith('inline'),
                )
              )
                bad.push('term breaks paragraph')
              if (!canvas.textContent?.trim()) bad.push('empty diagram')
              if (!lab.querySelector('.source [data-current=true]')) bad.push('code')
              if (
                document.querySelector('[data-step-detail]')!.getBoundingClientRect().bottom >
                story.getBoundingClientRect().bottom + 2
              )
                bad.push('story')
              if (document.querySelector('.katex-error')) bad.push('formula')
              const nodes = Array.from(document.querySelectorAll('[data-tree-edge]'))
              if (
                /&var\(--|\b(?:NaN|undefined|Infinity)\b/.test(document.querySelector('.proof')?.textContent ?? '')
              )
                bad.push('proof text')
              if (location.hash.includes('/leftist-heap') && !document.querySelector('.proof [data-tree-edge]'))
                bad.push('proof edges')
              if (nodes.some((e) => e.getAttribute('d')?.replace(/[^A-Z]/g, '') !== 'MVHQV')) bad.push('edge')
              return bad
            })
            if (result.length) errors.add(current + ' ' + result.join(','))
          }
          await inspect()
          await page.keyboard.press('End')
          await page.waitForFunction(
            (n) => document.querySelector('.stepno')?.textContent === n + ' / ' + n,
            steps.length,
          )
          await inspect()
          if (first) {
            first = false
            await page
              .locator('details.derivation')
              .first()
              .evaluate((d: HTMLDetailsElement) => (d.open = true))
            await page.setViewportSize({ width: 390, height: 844 })
            await page.waitForFunction(() => innerWidth === 390)
            if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
              errors.add(current + ' mobile proof width')
            await page.setViewportSize({ width: 1280, height: 800 })
          }
          count++
        }
    console.log(a.id, count)
  }
} finally {
  await browser.close()
  console.log('reviewed', count, 'findings', errors.size)
  for (const x of errors) console.log(x)
}
assert.equal(errors.size, 0)
