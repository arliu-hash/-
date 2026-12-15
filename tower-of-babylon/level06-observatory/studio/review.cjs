const { chromium } = require(process.env.PW_LIB || 'playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    let p = await b.newPage({ viewport: { width: +process.env.W || 1200, height: +process.env.H || 750 } })
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 1500))
    })
    p.on('pageerror', (e) => console.error(e.message.slice(0, 350)))
    await p.goto('file://' + process.cwd() + '/Observatory.html')
    await p.waitForFunction(() => window.inspectVI, null, { timeout: 20000 })
    console.log(await p.locator('footer').ariaSnapshot(), await p.evaluate(() => inspectVI.rods.length))
    if (!process.env.UI) await p.addStyleTag({ content: 'header,footer{opacity:0}' })
    const grid = process.argv.includes('catalog')
    const cases = grid ? Object.keys(require('../docs/names.json')) : process.argv.slice(2)
    for (const i of cases) {
      if (i.match(/^[A-Z]/)) {
        await p.selectOption('select', i)
        await p.waitForFunction((id) => inspectVI.modelId() === id, i)
      } else await p.evaluate((i) => inspectVI.select(+i), i)
      await p.screenshot({
        path: (grid ? 'previews/kit/' : 'previews/') + i + '.jpg',
        type: 'jpeg',
        quality: grid ? 89 : 95,
      })
      const [triangles, calls] = await p.evaluate(() => [
        inspectVI.stats().triangles,
        inspectVI.stats().calls,
      ])
      console.log(i, triangles, calls)
      if (grid) assert.equal(triangles, require('../docs/forma-report.json')[i].expanded + 4)
    }
  } finally {
    await b.close()
  }
})()
