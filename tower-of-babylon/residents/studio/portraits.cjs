const { open } = require('./view.cjs')
;(async () => {
  const { page, load, shot, browser, errors } = await open()
  try {
    await page.setViewportSize({ width: 850, height: 900 })
    for (const l of [4, 6]) {
      await load(l)
      await page.addStyleTag({
        content:
          'body> *:not(canvas):not(#stage), header,footer,#ui,#dials,#console{visibility:hidden!important}canvas{visibility:visible!important;opacity:1!important}',
      })
      const shots =
        l === 4
          ? [
              ['AnimalKeeper', 0.82],
              ['WaterTender', 0.07],
              ['Cultivator', 0.34],
              ['WaderKeeper', 0.17],
            ]
          : [
              ['Surveyor', 0.43],
              ['Artisan', 0.35],
              ['Mason', 2.25],
            ]
      for (let [id, angle] of shots) {
        await page.evaluate(
          ([id, a, l]) => {
            const { camera, game, level } = window.garden || window.reviewVI,
              scene = (level || game).scene
            let target = scene.getObjectByName('Site_' + id),
              rig = camera.parent
            rig.position.copy(target.position)
            rig.position.x += 2.69 * Math.sin(a)
            rig.position.z += 2.69 * Math.cos(a)
            rig.rotation.y = a
            camera.position.set(0, 1.34, 0)
            camera.rotation.set(-0.144, 0, 0, 'YXZ')
            camera.fov = 50
            camera.updateProjectionMatrix()
            rig.updateMatrixWorld(true)
            for (let i = 0; i < 35; i++) (level || game).update(0.017)
          },
          [id, angle, l],
        )
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        )
        await shot(id)
      }
    }
    console.log(errors)
  } finally {
    await browser.close()
  }
})()
