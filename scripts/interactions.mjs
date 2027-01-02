import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const file = process.argv[2] === 'file'
const base = file
  ? pathToFileURL('dist-single/DSA-Visual-Lab.html').href
  : (process.argv[2] ?? 'http://127.0.0.1:5178/')
const browser = await chromium.launch(process.env.CI ? {} : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(5000)
const findings = new Set()
page.on('pageerror', (e) => findings.add(page.url() + ' ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') findings.add(m.text().slice(0, 120))
})
const part = 'ch14/partition',
  go = async (path) => {
    await page.goto(base + '#/' + path)
    const id = '#/' + path.split('?')[0]
    await page.waitForFunction(
      (id) =>
        location.hash.startsWith(id + '?') &&
        document.querySelector('.proof') &&
        document.querySelector('.stepno'),
      id,
    )
  }
const btn = (name) => page.getByRole('button', { name, exact: true })
const tap = async (n) => btn(n).click()
const key = async (k) => page.keyboard.press(k)
const waitForStep = (text) =>
  page.waitForFunction((text) => document.querySelector('.stepno')?.textContent === text, text)
const hash = () => new URLSearchParams(page.url().split('?').pop())
const checkRestore = async () => {
  const step = await page.locator('.stepno').innerText()
  const before = await page.locator('.pictures').innerText()
  await page.reload()
  await waitForStep(step)
  assert.equal(await page.locator('.pictures').innerText(), before)
}
try {
  if (file) await page.context().setOffline(true)
  await page.goto(base + '#/')
  await page.waitForSelector('.card-content')
  const palette = await page.locator('.catalog section[data-chapter]').evaluateAll((groups) =>
    groups.map((section) => {
      const diagram = section.querySelector('.illustration')
      const jump = document.querySelector('.jump [data-chapter="' + section.dataset.chapter + '"]')
      const tone = getComputedStyle(diagram).getPropertyValue('--color-accent').trim()
      return [
        section.dataset.chapter,
        tone,
        getComputedStyle(diagram).backgroundColor === getComputedStyle(jump).backgroundColor,
      ]
    }),
  )
  assert.deepEqual(palette, [
    ['6', '#315be4', true],
    ['7', '#057d7a', true],
    ['8', '#744ddd', true],
    ['9', '#bf5c15', true],
    ['12', '#315be4', true],
    ['13', '#057d7a', true],
    ['14', '#744ddd', true],
  ])
  if (!file && !base.includes('5178')) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByLabel('下载离线版').click()])
    assert.equal(await download.failure(), null)
    assert.equal(download.suggestedFilename(), 'DSA-Visual-Lab.html')
  }
  await tap('查找 87')
  assert.equal(await page.locator('.demo-hint strong').innerText(), '42 → 68 → 87')
  await page.evaluate(() =>
    localStorage.setItem(
      'dsa-visual-lab:study:v1',
      JSON.stringify({ saved: ['bst-ops'], learned: ['red-black'], recent: 'bst-ops' }),
    ),
  )
  await page.reload()
  await page.locator('.resume').waitFor()
  const card = page.locator('.card').first()
  assert.equal(await card.locator('button[aria-pressed=true]').count(), 1)
  await card.locator('button[aria-label^="标记掌握"]').click()
  await page.locator('a.navlink[href="#/learned"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.card').length === 2)
  await page.locator('a.navlink[href="#/saved"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.card').length === 1)
  await key('Control+k')
  await key('ArrowDown')
  assert.equal(await page.getByLabel('搜索关键词').getAttribute('aria-activedescendant'), 'course-1')
  await key('ArrowUp')
  await page.getByLabel('搜索关键词').fill('KMP')
  await key('Enter')
  await page.waitForSelector('.stepno')
  assert(page.url().includes('kmp-match'))
  await tap('收藏')
  await tap('标记掌握')
  await page.reload()
  await btn('已收藏').waitFor()
  await btn('已掌握').waitFor()
  await tap('演示模式')
  await page.getByRole('option', { name: /构造 next/ }).click()
  await key('End')
  await checkRestore()
  assert.equal(hash().get('m'), 'next')
  console.log('search, study and KMP modes passed')
  await go(part + '?s=allequal&v=DUP&t=12')
  await waitForStep('9 / 9')
  await page.locator('.notice').click()
  await key('r')
  await waitForStep('1 / 9')
  await key('4')
  assert.equal(await page.getByLabel('播放倍速').inputValue(), '4')
  await tap('预测模式')
  await page.locator('.transport .primary').click()
  await page.locator('dialog.quiz').waitFor()
  const step = hash().get('t')
  await key('ArrowRight')
  assert.equal(hash().get('t'), step)
  await page.locator('dialog.quiz .secondary').first().click()
  await page.locator('dialog.quiz .primary').click()
  await tap('预测模式')
  await tap('编辑数据')
  const input = page.locator('dialog.edit input').first()
  await input.fill('5,z,1')
  assert(await btn('应用').isDisabled())
  await input.fill('7, 6, 4, 7, 3')
  await input.press('Enter')
  await page.waitForFunction(() => location.hash.includes('local=1'))
  await tap('下一步')
  assert(!hash().has('data'))
  await tap('分享当前步骤')
  const share = await page.getByLabel('分享链接').inputValue()
  assert(share.includes('data=') && !share.includes('local='))
  await key('Escape')
  await page.goto(base + '#/')
  await page.locator('.resume').click()
  await page.waitForSelector('.stepno')
  assert.equal(hash().get('t'), '1')
  await checkRestore()
  await page.goto(share)
  await page.waitForSelector('.stepno')
  await checkRestore()
  await page.locator('.ideas article > button').last().click()
  await waitForStep('9 / 9')
  assert.equal(hash().get('s'), 'allequal')
  console.log('prediction, data privacy, sharing, resume and demos passed')
  for (const path of [
    'union-select?s=skewed&v=short',
    'union-select?s=edge&v=short',
    'union-select?s=skewed&v=first',
    'union-select?s=edge&v=first',
    'linear-select?s=tail&v=7',
  ]) {
    await go('ch14/' + path)
    await waitForStep('1 / 3')
    await tap('预测模式')
    for (let i = 0; i < 2; i++) {
      await tap('下一步')
      await page.locator('dialog.quiz .secondary').first().click()
      await page.locator('dialog.quiz .primary').click()
      await waitForStep(i + 2 + ' / 3')
    }
    await tap('预测模式')
  }
  console.log('both predictions available in all five short presets')
  await go('ch06/avl-rebalance')
  await tap('放大参考代码')
  await page.locator('.code-preview [data-current=true]').first().waitFor()
  await key('Escape')
  await tap('编辑数据')
  const ops = page.locator('dialog.edit input').last()
  await ops.fill('+38 -35 +49')
  await ops.press('Enter')
  await page.waitForFunction(() => location.hash.includes('local=1'))
  await tap('跳到结尾')
  await checkRestore()
  const paths = await page.locator('[data-tree-edge]').evaluateAll((a) => a.map((el) => el.getAttribute('d')))
  assert(paths.length && paths.every((d) => d.replace(/[^A-Z]/g, '') === 'MVHQV'))
  await go('ch07/kd-tree')
  await waitForStep('1 / 39')
  await page.locator('.toolbar .segment').getByText('包围盒', { exact: true }).click()
  await waitForStep('1 / 23')
  await key('End')
  await waitForStep('23 / 23')
  await checkRestore()
  await page.setViewportSize({ width: 390, height: 844 })
  await tap('设置')
  await page.getByText('只看树', { exact: true }).click()
  await tap('关闭')
  await page.waitForFunction(() => document.querySelectorAll('.pictures .art').length === 1)
  await page.locator('.pictures [role=button]').first().click()
  await tap('上一步')
  await waitForStep('22 / 23')
  console.log('AVL history, tree connectors, kd queries and mobile controls passed')
} finally {
  console.log('browser findings', Array.from(findings))
  await browser.close()
}
assert.equal(findings.size, 0)
