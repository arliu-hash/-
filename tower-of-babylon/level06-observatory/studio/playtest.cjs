const { chromium } = require(process.env.PW_LIB || 'playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const errors = []
    const phone = process.argv.includes('touch')
    const p = await b.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1360, height: 840 },
      hasTouch: phone,
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text().slice(0, 1400))
        errors.push(m.text().slice(0, 160))
      }
    })
    p.on('pageerror', (e) => {
      console.error(e.stack.slice(0, 500))
      errors.push(e.message.slice(0, 100))
    })
    await p.goto(process.env.URL || pathToFileURL(process.cwd() + '/Play-VI.html').href)
    await p.waitForFunction(() => window.observatory, null, { timeout: 18000 })
    const state = () => p.evaluate(() => observatory())
    const shot = async (name) => {
      await p.waitForTimeout(240)
      await p.screenshot({ path: 'previews/' + name + '.jpg', type: 'jpeg', quality: 95 })
      console.log(name, await state())
    }
    await shot(phone ? 'pocket' : 'bridge')
    if (process.argv.includes('first')) return
    const drag = async (x, y, dx, dy) => {
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x + dx, y + dy, { steps: 5 })
      await p.mouse.up()
    }
    const wait = async (f) => p.waitForFunction(f, null, { timeout: 30000 })
    if (phone) {
      const c = await p.context().newCDPSession(p)
      for (const [i, dx] of [
        [0, 61],
        [1, -78],
        [2, 103],
      ]) {
        const box = await p.locator('[data-wheel="' + i + '"]').boundingBox()
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2
        const dispatch = (type, x) =>
          c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
        await dispatch('touchStart', x)
        for (let k = 1; k <= 5; k++) await dispatch('touchMove', x + (dx * k) / 5)
        await dispatch('touchEnd')
      }
      console.log(await state())
      await wait(() => observatory().age > 3)
      await shot('touch-complete')
      await p.tap('#action')
      await wait(() => observatory().place === 'lens')
      await shot('touch-lens')
    } else {
      await drag(698, 277, -181, 0)
      await shot('dusk')
      await drag(676, 221, -233, 0)
      await shot('rise')
      await drag(780, 400, -52, -307)
      await shot('convergence')
      await wait(() => observatory().age > 3)
      await shot('aligned')
      await p.click('#action')
      await wait(() => observatory().place === 'lens')
      await shot('lens')
      const d = await p.locator('[data-wheel="2"]').boundingBox()
      await drag(d.x + 22, d.y + 27, 140, 0)
      await shot('tilted')
      assert.ok(Math.abs((await state()).angles[2] - 2.09) > 0.6)
      await p.click('#gate')
      await shot('staircase')
      await p.click('#action')
      await wait(() => observatory().place === 'bridge')
      assert.ok((await state()).won)
      await p.click('#guide')
      assert.ok((await state()).paused)
      await shot('guide')
      await p.click('#restart')
      await wait(() => !observatory().won && !observatory().paused)
      await p.keyboard.press('1')
      await p.keyboard.press('Space')
      assert.ok((await state()).angles[0] > 0.1)
      await p.keyboard.down('w')
      await wait(() => observatory().pos[2] < 9.9)
      await p.keyboard.up('w')
      await p.click('#home')
      assert.equal((await state()).place, 'bridge')
    }
    assert.ok((await state()).triangles < 150000)
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
