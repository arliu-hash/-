const { open } = require('./view.cjs')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
;(async () => {
  const { browser, page, errors, load, shot } = await open()
  const info = {}
  async function stats(key) {
    info[key] = await page.evaluate(() => {
      const { level, game, renderer } = window.garden || window.reviewVI
      const l = level || game,
        r = renderer.info,
        sites = l.scene.getObjectByName('Residents')
      const tri = {}
      l.scene.traverseVisible((o) => {
        if (o.isMesh && o.geometry.index)
          tri[o.name] =
            (tri[o.name] || 0) + (o.geometry.index.count * (o.isInstancedMesh ? o.count : 1)) / 3
      })
      return {
        state: level ? level.state : window.observatory(),
        calls: r.render.calls,
        tris: r.render.triangles,
        geometries: r.memory.geometries,
        sites: sites.children.filter((o) => o.name.startsWith('Site_')).length,
        top: Object.entries(tri)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8),
      }
    })
    console.log(key, info[key].tris, info[key].calls)
  }
  async function motion(key) {
    const samples = await page.evaluate(() => {
      const { game, level } = window.garden || window.reviewVI,
        l = game || level
      const actors = []
      l.scene.traverse((m) => {
        if (m.isSkinnedMesh) actors.push(m)
      })
      const snapshot = () => actors.map((a) => a.skeleton.bones.flatMap((b) => b.quaternion.toArray()))
      const before = snapshot()
      for (let i = 0; i < 27; i++) l.update(1 / 60)
      const after = snapshot()
      return actors.map((a, i) => [
        a.name,
        Math.max(...after[i].map((x, k) => Math.abs(x - before[i][k]))),
      ])
    })
    info[key] = samples
    console.log(
      key,
      samples.map(([n, f]) => n + ':' + f.toFixed(4)),
    )
    assert.ok(samples.length && samples.every(([n, m]) => m > 0.00001))
  }
  const ticks = async (frames) =>
    page.evaluate((n) => {
      const l = window.garden?.level || window.reviewVI.game
      while (n--) l.update(1 / 60)
    }, frames)
  const frame = () =>
    page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
  try {
    await load(4)
    await frame()
    await stats('garden')
    await shot('L4')
    const seed = () =>
      page.evaluate(() => {
        const { level, camera } = garden,
          p = level.scene.getObjectByName('Seed').position.clone().project(camera)
        return [(innerWidth * (1 + p.x)) / 2, (innerHeight * (1 - p.y)) / 2]
      })
    const [x, y] = await seed()
    await page.mouse.move(x, y)
    await frame()
    await ticks(12)
    info.hover = await page.evaluate(() => ({
      attention: garden.level.uniforms.attention.value,
      cursor: document.querySelector('canvas').style.cursor,
      visible: garden.level.scene.children.some((q) => q.name === 'SeedCompass' && q.visible),
    }))
    console.log(info.hover)
    assert.ok(info.hover.attention > 0.8 && info.hover.visible)
    await shot('Hover')
    await page.mouse.down()
    for (let i = 1; i <= 13; i++) await page.mouse.move(x + 68 * Math.sin(i / 2.55), y - 18 * i)
    await frame()
    info.tipError = await page.evaluate(
      ([x, y]) => {
        let { level, camera } = garden,
          r = level.scene.getObjectByName('Drawn_1')
        const p = r.children[2].getWorldPosition(camera.position.clone()).project(camera)
        return Math.hypot((innerWidth * (p.x + 1)) / 2 - x, (innerHeight * (1 - p.y)) / 2 - y)
      },
      [x + 68 * Math.sin(13 / 2.55), y - 234],
    )
    console.log('Tip error px', info.tipError)
    await shot('Drawing')
    assert.ok(info.tipError < 0.5)
    await page.mouse.up()
    await ticks(34)
    await frame()
    await shot('Relay')
    await ticks(81)
    await frame()
    await shot('Bloom')
    assert.equal(await page.evaluate(() => garden.level.state.count), 1)
    for (let k = 0; k < 2; k++) {
      const [a, b] = await seed()
      await page.evaluate(
        ([a, b, k]) => {
          const e = document.querySelector('canvas')
          function move(x, y, type = 'pointermove') {
            e.dispatchEvent(
              new PointerEvent(type, {
                pointerId: 73,
                button: 0,
                pointerType: 'pen',
                clientX: x,
                clientY: y,
                bubbles: true,
              }),
            )
            garden.level.update(1 / 60)
          }
          move(a, b, 'pointerdown')
          for (let t = 1; t <= 60; t++)
            move(a + (k ? 1 : -1) * (t * 1.9 + 49 * Math.sin(t * 0.225)), b - 3.65 * t)
          if (k) for (let t = 0; t < 75; t++) garden.level.update(1 / 60)
          move(a + (k ? 1 : -1) * (114 + 49 * Math.sin(13.5)), b - 219, 'pointerup')
        },
        [a, b, k],
      )
    }
    await ticks(745)
    await frame()
    await stats('awakened')
    await shot('Awakened')
    assert.equal(info.awakened.state.count, 3)
    assert.equal(info.awakened.state.season, 1)
    await motion('garden-movement')
    console.log('Garden ok')
    await page.evaluate(() => {
      for (let i = 0; i < 4; i++) {
        garden.level.portal('stairs')
        garden.level.update(0.07)
        garden.level.portal('garden')
        garden.level.update(0.07)
      }
    })
    await frame()
    await stats('reentry')
    await load(6)
    await frame()
    await stats('bridge')
    await shot('L6')
    await page.locator('[data-wheel="0"]').click()
    await frame()
    console.log('after mouse', await page.evaluate(() => observatory().angles))
    await page.evaluate(() => {
      const { game } = reviewVI
      game.m.items.forEach((h) => game.m.nudge(h.i, h.target - h.angle))
    })
    await ticks(258)
    await frame()
    await stats('reveal')
    await shot('Revelation')
    assert.ok(info.reveal.state.won)
    await motion('observatory-movement')
    await page.evaluate(() => reviewVI.game.travel('lens'))
    await ticks(130)
    await frame()
    await shot('Microcosm')
    await page.evaluate(() => {
      let { game } = reviewVI
      game.restart()
      game.m.nudge(0, 3.12)
    })
    await ticks(138)
    await frame()
    await stats('night')
    await shot('Dusk')
    for (const place of ['stair', 'bridge', 'gallery', 'bridge'])
      await page.evaluate((place) => {
        const { game } = reviewVI
        game.nav.jump(place)
        game.update(0.05)
      }, place)
    await frame()
    await stats('return')
    assert.ok(!errors.length)
  } finally {
    fs.writeFileSync('checks/game.json', JSON.stringify({ ...info, errors }, null, 2))
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
