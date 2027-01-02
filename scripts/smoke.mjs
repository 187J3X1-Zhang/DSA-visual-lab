import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const target = process.argv[2] ?? 'http://127.0.0.1:5178/'
const base = target === 'file' ? pathToFileURL('dist-single/DSA-Visual-Lab.html').href : target
const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' })
const errors = new Set()
let current = ''
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(7000)
  if (target === 'file') await page.context().setOffline(true)
  page.on('pageerror', (e) => errors.add(current + ' ' + e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.add(current + ' ' + m.text().slice(0, 155))
  })
  await page.goto(base + '#/')
  await page.waitForSelector('.card-content')
  const routes = await page.locator('.card-content').evaluateAll((a) => a.map((t) => t.getAttribute('href')))
  assert.equal(routes.length, 26)
  for (const [i, route] of routes.entries()) {
    current = route
    await page.goto(base + route)
    await page.waitForFunction(
      (id) => location.hash.startsWith(id + '?') && document.querySelector('.lab [data-testid=lab-canvas]'),
      route,
    )
    await page.waitForSelector('.proof')
    for (const [w, h] of [
      [1440, 900],
      [1280, 800],
      [1366, 768],
      [390, 844],
    ]) {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForFunction((w) => window.innerWidth === w, w)
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
      const state = await page.evaluate(() => {
        const el = (s) => document.querySelector(s),
          r = (s) => el(s)?.getBoundingClientRect()
        const a = el('.source [data-current=true]'),
          b = el('.source')
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          bottom: r('.playbar')?.bottom,
          details: r('[data-step-detail]')?.bottom - r('.story')?.bottom,
          bar: r('.playbar')?.width,
          code: !!(
            a &&
            b &&
            a.getBoundingClientRect().top >= b.getBoundingClientRect().top - 1 &&
            a.getBoundingClientRect().top < b.getBoundingClientRect().bottom - 1
          ),
          tools: el('.toolbar').scrollWidth - el('.toolbar').clientWidth,
        }
      })
      if (
        state.wide > 1 ||
        state.bottom > h + 1 ||
        (w > 1100 && (!state.code || state.details > 1)) ||
        state.tools > 1
      )
        errors.add(route + ' ' + w + ': ' + JSON.stringify(state))
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const key of ['ArrowRight', 'ArrowLeft', 'Shift+ArrowRight', 'End', 'Home']) {
      await page.keyboard.press(key)
      await page.waitForTimeout(25)
      if (
        key === 'End' &&
        !(await page.locator('.transport .primary').getByText('重播').count()) &&
        !(await page.locator('.transport .primary').innerText()).includes('重播')
      )
        errors.add(route + ' end')
    }
    if (i % 6 === 0) console.log('checked', i + 1, route)
  }
  await page.goto(base + '#/_gallery')
  await page.waitForSelector('.lab')
  console.log('26 lessons × 4 viewports', target, errors.size, 'findings')
} finally {
  await browser.close()
  for (const e of errors) console.log(e)
}
assert.equal(errors.size, 0)
