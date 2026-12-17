const { open } = require('./view.cjs'),
  fs = require('node:fs'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url')
;(async () => {
  const { browser, page, errors, load, shot } = await open()
  const audit = {}
  try {
    await page.goto(pathToFileURL('Actors.html').href)
    await page.waitForFunction(() => document.querySelector('output').textContent.includes('s'), null, {
      timeout: 13000,
    })
    await shot('Actors')
    await page.locator('#bones').click()
    await page.locator('#reply').click()
    await page.locator('#seek').evaluate((e) => {
      e.value = 415
      e.dispatchEvent(new Event('input'))
    })
    await page.waitForFunction(() => document.getElementById('reply').getAttribute('aria-pressed') === 'true')
    await shot('Skeleton')
    await page.locator('#bones').click()
    audit.roles = await page.evaluate(async () => {
      const list = []
      for (const b of document.querySelectorAll('aside button')) {
        b.click()
        for (let i = 0; i < 100 && b.getAttribute('aria-pressed') !== 'true'; i++)
          await new Promise((r) => setTimeout(r, 25))
        list.push(document.querySelector('h1').textContent)
      }
      return list
    })
    assert.equal(new Set(audit.roles).size, 23)
    await page.setViewportSize({ width: 390, height: 800 })
    await page.selectOption('select', '2')
    await page.waitForTimeout(400)
    await shot('Mobile')
    await page.setViewportSize({ width: 962, height: 640 })
    await load(4)
    audit.repeat = await page.evaluate(async () => {
      const { level, camera, renderer, ink } = garden
      const e = document.querySelector('canvas'),
        s = []
      for (let j = 1; j <= 32; j++) {
        const r = level.scene.getObjectByName('Seed').position.clone().project(camera)
        const x = ((1 + r.x) * innerWidth) / 2,
          y = ((1 - r.y) * innerHeight) / 2
        for (let k = 0; k <= 26; k++) {
          e.dispatchEvent(
            new PointerEvent(k === 0 ? 'pointerdown' : k === 26 ? 'pointerup' : 'pointermove', {
              pointerId: 575,
              button: 0,
              clientX: x + 42 * Math.sin(k * 0.32 + j * 0.05),
              clientY: y - 5.7 * k,
              bubbles: true,
            }),
          )
          level.update(0.04)
        }
        if (j === 3 || j === 14 || j === 22 || j === 32) {
          for (let a = 0; a < 25; a++) level.update(0.08)
          ink.draw(level.scene, camera)
          s.push({
            ...level.state,
            calls: renderer.info.render.calls,
            tri: renderer.info.render.triangles,
            geo: renderer.info.memory.geometries,
            tex: renderer.info.memory.textures,
          })
          level.exit()
          await level.enter()
        }
      }
      return s
    })
    console.log(audit.repeat)
    assert.equal(audit.repeat.at(-1).plants, 14)
    assert.equal(audit.repeat.at(-1).count, 32)
    await shot('Planted')
    await page.evaluate(() => {
      garden.level.exit()
      garden.level.dispose()
      garden.level.dispose()
    })
    await load(6)
    audit.repeatVI = await page.evaluate(() => {
      const { game } = reviewVI,
        st = []
      for (let j = 0; j < 8; j++) {
        game.exit()
        game.enter('bridge')
        game.nav.jump('stair')
        game.update(0.07)
        game.nav.jump('bridge')
        game.update(0.05)
        game.draw()
        st.push(observatory())
      }
      return st
    })
    await page.evaluate(() => {
      reviewVI.game.exit()
      reviewVI.game.dispose()
      reviewVI.game.dispose()
    })
    console.log('23 objects and 8 scene cycles checked', errors)
    assert.ok(!errors.length)
  } finally {
    fs.writeFileSync('checks/repeat.json', JSON.stringify({ ...audit, errors }, null, 2))
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
