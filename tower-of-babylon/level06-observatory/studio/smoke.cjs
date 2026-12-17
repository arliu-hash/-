const { chromium } = require(process.env.PW_LIB || 'playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('file://' + process.cwd() + '/Catalog.html')
    await page.locator('img').evaluateAll((images) =>
      Promise.all(
        images.map((o) => {
          o.loading = 'eager'
          return o.decode()
        }),
      ),
    )
    assert.equal(await page.locator('img').count(), 61)
    await page.getByAltText('B09', { exact: true }).click()
    await page.waitForFunction(() => window.inspectVI)
    assert.equal(await page.evaluate(() => inspectVI.modelId()), 'B09')
    console.log(await page.locator('footer').ariaSnapshot())
    await page.getByRole('button', { name: '塔中世界' }).click()
    assert.equal(await page.evaluate(() => inspectVI.rods[0].scale.x), 0.13)
    await page.getByRole('button', { name: '初见' }).click()
    assert.equal(await page.evaluate(() => inspectVI.rods[0].scale.x), 1)
    await page.getByRole('button', { name: '切换夜色' }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: '复位' }).click()
    await page.mouse.move(150, 390)
    await page.mouse.down()
    await page.mouse.move(220, 440)
    await page.mouse.up()
    assert.equal(await page.locator('body').evaluate((o) => o.scrollWidth), 390)
    assert.deepEqual(errors, [])
    console.log('PASS gallery, direct links, reveal, small-screen and orbit controls')
  } finally {
    await browser.close()
  }
})()
