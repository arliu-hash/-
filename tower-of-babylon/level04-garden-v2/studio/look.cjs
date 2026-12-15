const { chromium } = require(process.env.PW_LIB || 'playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const mode = process.argv[2] || 'look'
    const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1 })
    const errs = []
    page.on('pageerror', (e) => {
      console.error(e)
      errs.push(e.message)
    })
    page.on('console', (msg) => {
      if (['error', 'warning'].includes(msg.type())) {
        console.log(msg.text().slice(0, 1100))
        if (msg.type() === 'error') errs.push(msg.text())
      }
    })
    const url = process.env.GARDEN || 'http://127.0.0.1:4185/'
    await page.goto(url)
    await page.waitForFunction(() => !document.querySelector('#vr')?.disabled, null, { timeout: 20000 })
    const shot = async (name) => {
      if (process.env.VERIFY_ONLY) name = 'check-' + name
      await page.screenshot({
        path: (process.env.VERIFY_ONLY ? 'output/playwright/' : 'previews/') + name + '.jpg',
        type: 'jpeg',
        quality: 95,
      })
      console.log(
        name,
        await page.evaluate(() =>
          window.garden
            ? [
                garden.level.state,
                garden.renderer.info.render.triangles,
                garden.renderer.info.render.calls,
                garden.renderer.info.memory,
              ]
            : document.querySelector('h1')?.innerText,
        ),
      )
    }
    const advance = async (n) =>
      page.evaluate((n) => {
        for (let i = 0; i < n; i++) garden.level.update(0.08)
      }, n)
    await page.waitForTimeout(600)
    if (mode === 'look') {
      await shot('01-entrance')
    } else if (mode === 'scene') {
      await page.click('#door')
      await page.waitForTimeout(760)
      await shot('02-gate')
      await page.click('#door')
      await page.waitForTimeout(760)
      for (const [idx, arr] of [
        [3, [-2.42, 1.44, 3.52, -0.95, -0.12]],
        [4, [3.34, 1.53, 2.8, 0.63, 0.04]],
        [5, [0, 8.4, 12, 0, -0.52]],
        [6, [0, 1.4, 0.5, 0, 0.54]],
      ]) {
        await page.evaluate(([x, y, z, yaw, pitch]) => {
          garden.level.rig.position.set(0, 0, 0)
          garden.camera.position.set(x, y, z)
          garden.camera.rotation.set(pitch, yaw, 0, 'YXZ')
        }, arr)
        await page.waitForTimeout(330)
        await shot('view-' + idx)
      }
    } else if (mode === 'gallery') {
      await page.waitForFunction(() => document.querySelector('#data')?.innerText.includes('构件'))
      await shot('gallery')
      await page.selectOption('#select', 'A01')
      await page.waitForFunction(() => document.querySelector('#data').innerText.startsWith('A01'))
      await page.click('#mesh')
      await shot('gallery-wire')
      await page.setViewportSize({ width: 393, height: 852 })
      await page.click('#mesh')
      await shot('gallery-phone')
    } else {
      const fs = require('node:fs')
      await new (Object.getPrototypeOf(async () => {}).constructor)(
        'page',
        'shot',
        'advance',
        'assert',
        fs.readFileSync('studio/flow.js', 'utf8'),
      )(page, shot, advance, assert)
    }
    assert(!errs.length)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
