const { chromium } = require(process.env.PW_LIB || 'playwright'),
  fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1060 } })
    page.on('pageerror', (e) => console.error(e))
    await page.goto((process.env.GARDEN || 'http://127.0.0.1:4185/') + 'gallery.html?plate')
    await page.waitForSelector('#print')
    fs.mkdirSync('docs/orthographic', { recursive: true })
    for (const id of await page.locator('option').evaluateAll((opts) => opts.map((o) => o.value))) {
      await page.locator('select').selectOption(id, { force: true })
      await page.waitForFunction((key) => document.querySelector('#print').dataset.id === key, id)
      const bytes = await page.locator('#print').evaluate((c) => c.toDataURL('image/png').split(',')[1])
      fs.writeFileSync('docs/orthographic/' + id + '.png', Buffer.from(bytes, 'base64'))
      console.log(id)
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
