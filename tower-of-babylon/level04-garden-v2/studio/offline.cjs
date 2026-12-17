const { chromium } = require(process.env.PW_LIB || 'playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 760 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 160))
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url())
    })
    await page.goto(pathToFileURL(process.cwd() + '/portable/index.html').href)
    await page.waitForFunction(() => !document.querySelector('#door').disabled)
    await page.mouse.move(452, 535)
    await page.mouse.down()
    for (let i = 1; i <= 16; i++) await page.mouse.move(452 + i * 8, 535 - i * 14)
    await page.mouse.up()
    await page.waitForFunction(() => document.querySelector('#hint').innerText.includes('圆'))
    await page.waitForTimeout(1700)
    await page.screenshot({ path: 'previews/offline.jpg', quality: 94 })
    await page.click('#help')
    await page.click('a[href="./gallery.html"]')
    await page.waitForFunction(() => document.querySelector('#data')?.innerText.includes('构件'))
    assert.equal(await page.locator('option').count(), 44)
    await page.selectOption('#select', 'P01')
    await page.waitForFunction(() => document.querySelector('#data').innerText.startsWith('P01'))
    await page.click('#mesh')
    await page.click('a[href="./index.html"]')
    await page.waitForFunction(() => !document.querySelector('#vr').disabled)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(580)
    await page.screenshot({ path: 'previews/mobile.jpg', quality: 95 })
    assert.deepEqual(errors, [])
    console.log('Offline OK. No network. Pull, release, gallery 44, wireframe, return, phone.')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
