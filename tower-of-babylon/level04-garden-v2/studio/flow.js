const state = () => page.evaluate(() => garden.level.state)
const seed = () =>
  page.evaluate(() => {
    const obj = garden.level.scene.getObjectByName('Seed')
    garden.camera.updateWorldMatrix(true, false)
    const v = obj.position.clone().project(garden.camera)
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
  })
const begin = async () => {
  const [x, y] = await seed()
  await page.mouse.move(x, y)
  await page.mouse.down()
  return [x, y]
}
const release = async () => {
  await page.mouse.up()
  await advance(24)
}
await page.mouse.click(...(await seed()))
await advance(9)
assert.equal((await state()).plants, 0)
let [x, y] = await begin()
for (let i = 1; i <= 12; i++) await page.mouse.move(x - 7 * i + 30 * Math.sin(i * 0.52), y - 22 * i)
await advance(5)
await shot('07-pull')
await release()
assert.equal((await state()).count, 1)
await shot('08-bloom')
;[x, y] = await begin()
for (let i = 1; i <= 18; i++) {
  const a = i * 0.55
  await page.mouse.move(x + 18 * i + 52 * Math.sin(a), y - 9 * i + 32 * (Math.cos(a) - 1))
}
await advance(16)
await shot('09-hold')
await release()
assert.equal((await state()).count, 2)
;[x, y] = await begin()
for (let i = 1; i <= 24; i++) {
  const a = (i * Math.PI) / 12
  await page.mouse.move(x + 88 * Math.sin(a), y + 88 * (Math.cos(a) - 1))
}
await release()
assert.equal((await state()).count, 3)
await advance(154)
await shot('10-awake')
assert.equal((await state()).season, 1)
await page.click('#door')
await page.waitForTimeout(550)
await shot('02-gate')
await page.click('#door')
assert(!(await state()).exterior)
assert.equal((await state()).count, 3)
const stress = async (n) =>
  page.evaluate((n) => {
    const c = document.querySelector('canvas')
    const e = (type, x, y) =>
      c.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: 'mouse',
          clientX: x,
          clientY: y,
          bubbles: true,
          buttons: type === 'pointerup' ? 0 : 1,
        }),
      )
    const l = garden.level
    for (let i = 0; i < n; i++) {
      garden.camera.updateWorldMatrix(true, false)
      const v = l.scene.getObjectByName('Seed').position.clone().project(garden.camera)
      const x = ((v.x + 1) * innerWidth) / 2,
        y = ((1 - v.y) * innerHeight) / 2
      e('pointerdown', x, y)
      for (let j = 1; j <= 20; j++) {
        e(
          'pointermove',
          x + Math.sin(i * 2.401) * j * 10 + Math.sin(j * 0.4) * 45,
          y - j * (8 + Math.cos(i) * 6),
        )
        l.update(0.02)
      }
      e('pointerup', x + Math.sin(i * 2.401) * 200 + Math.sin(8) * 45, y - 20 * (8 + Math.cos(i) * 6))
      l.update(0.04)
      if (l.state.count < 4 + i)
        throw Error(
          JSON.stringify([
            i,
            x,
            y,
            l.state,
            garden.camera.rotation.toArray(),
            l.rig.position.toArray(),
          ]),
        )
    }
  }, n)
await stress(14)
await advance(30)
await shot('11-full')
assert.equal((await state()).plants, 14)
assert.equal((await state()).count, 17)
await stress(40)
await advance(26)
await shot('12-recycle')
assert.equal((await state()).count, 57)
const fail = await page.evaluate(async () => {
  const { level: l, camera, renderer } = garden
  const before = renderer.info.memory.geometries
  for (let i = 0; i < 8; i++) {
    l.portal('stairs')
    l.portal('garden')
    l.exit()
    await l.enter()
  }
  const result = [l.state.count, before, renderer.info.render.triangles, renderer.info.render.calls]
  // 门洞双向穿越。模拟真实平移碰撞，放在已完成演出的回归尾部。
  l.rig.position.set(0, 0, 7.71)
  l.update(0.016)
  if (!l.state.exterior) throw Error('south')
  l.rig.position.set(0, 0, 7.81)
  l.update(0.016)
  if (l.state.exterior) throw Error('return')
  l.rig.position.set(0, 0, -9.67)
  l.update(0.016)
  if (!l.state.exterior) throw Error('north')
  l.portal('garden')
  garden.shutdown()
  l.dispose()
  result.push(renderer.info.memory.geometries)
  return result
})
console.log('return / gpu', fail)
assert.equal(fail[0], 57)
assert.equal(fail[4], 0)
assert(fail[2] < 150000 && fail[3] < 100)
