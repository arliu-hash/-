import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Stroke } from '../src/plants/stroke.js'
import { V } from '../src/scene/geometry.js'
import { inputs, plantingPoint } from '../src/interaction/controls.js'
import { printStyle } from '../src/shaders/print.js'
import { nursery } from '../src/plants/nursery.js'
import validator from 'gltf-validator'
import { readFileSync } from 'node:fs'
const seed = V(0, 0.78, 2.38)
function trace(make) {
  const path = new Stroke(V(), 0)
  for (let i = 1; i <= 120; i++) path.push(make(i / 120), i / 60)
  return path
}
test('短拉收回、快速枝叶、停留只触发一次', () => {
  assert.equal(trace((t) => V(0, t * 0.1, 0)).valid, false)
  const slow = trace((t) => V(0, t, 0))
  assert.equal(slow.valid, true)
  assert(!slow.analyze().fast)
  slow.push(V(0, 1, 0), 3.1)
  slow.push(V(0, 1, 0), 5)
  assert.equal(slow.buds.length, 1)
  assert(trace((t) => V(t, 4 * t, 0)).analyze().fast)
})
test('波浪、闭环、立体螺旋', () => {
  const wave = trace((t) => V(0.14 * Math.sin(12 * t), 1.45 * t, 0))
  assert(wave.analyze().wavy)
  const arc = trace((t) => V(0.3 * Math.sin(Math.PI * 2 * t), 0.3 * (1 - Math.cos(Math.PI * 2 * t)), 0))
  assert.notEqual(arc.analyze().loop, null)
  const spiral = trace((t) => V(0.18 * Math.sin(t * 12), t, 0.18 * (1 - Math.cos(12 * t))))
  assert(spiral.analyze().spiral)
  assert.equal(spiral.analyze().loop, null)
})
test('种子、水面与梯田使用各自的种植高度', () => {
  const aim = (p) =>
    plantingPoint(
      new T.Ray(
        V(0, 1.55, 4.65),
        p
          .clone()
          .sub(V(0, 1.55, 4.65))
          .normalize(),
      ),
      seed,
    )
  assert(aim(seed).equals(seed))
  assert.equal(plantingPoint(new T.Ray(V(0, 2, 1), V(0, -1, 0)), seed).y, 0.196)
  assert.equal(plantingPoint(new T.Ray(V(5, 4, 5), V(0, -1, 0)), seed).y, 0.48)
})
test('模拟左右手扳机，近抓、远射、断连与回收', () => {
  const scene = new T.Scene(),
    rig = new T.Group(),
    camera = new T.PerspectiveCamera()
  scene.add(rig)
  rig.add(camera)
  rig.position.z = 4.65
  const u = printStyle(),
    xr = new T.EventDispatcher()
  const controllers = [new T.PerspectiveCamera(), new T.PerspectiveCamera()],
    grips = [new T.Group(), new T.Group()]
  xr.getController = (i) => controllers[i]
  xr.getControllerGrip = (i) => grips[i]
  xr.isPresenting = true
  let blooms = 0,
    t = 0,
    pulses = 0
  // 这里仅测试输入，使用空花头替身，实体 GLB 在单独测试中验证。
  const placeholder = { p: [], rest: [], colors: [], index: [] }
  const plants = nursery(scene, u, () => blooms++, { sun: placeholder, orchid: placeholder })
  const sound = { unlock() {}, note() {} }
  globalThis.window = new EventTarget()
  const c = inputs({
    scene,
    renderer: { xr, domElement: new EventTarget() },
    camera,
    rig,
    seed: { position: seed },
    plants,
    sound,
    portal() {},
    exterior: () => false,
    time: () => t,
    active: () => true,
    u,
  })
  c.attach()
  const step = () => {
    scene.updateMatrixWorld(true)
    t += 0.016
    c.update(0.016)
    plants.update(t)
  }
  for (let i = 0; i < 2; i++) {
    const h = controllers[i]
    h.position.set(0, 1.4, -0.35)
    h.lookAt(seed)
    grips[i].position.copy(i ? seed.clone().sub(rig.position) : h.position)
    h.dispatchEvent({
      type: 'connected',
      data: {
        handedness: i ? 'left' : 'right',
        gamepad: {
          buttons: [],
          axes: [0, 0, 0, 0],
          hapticActuators: [
            {
              pulse() {
                pulses++
              },
            },
          ],
        },
      },
    })
    step()
    h.dispatchEvent({ type: 'selectstart' })
    if (i) grips[i].position.y += 0.41
    else h.lookAt(V(0.35, 1.63, 2.38))
    step()
    h.dispatchEvent({ type: 'selectend' })
    assert.equal(blooms, i + 1)
  }
  assert(pulses >= 4)
  for (let i = 0; i < 22; i++) {
    const plant = plants.begin(seed, t)
    plants.pull(plant, V(0, 1.6, 2.4), t + 0.2)
    plants.finish(plant, t + 0.2)
  }
  assert.equal(plants.list.length, 14)
  grips[1].position.copy(seed).sub(rig.position)
  step()
  controllers[1].dispatchEvent({ type: 'selectstart' })
  controllers[1].dispatchEvent({ type: 'disconnected' })
  t += 1
  step()
  assert.equal(blooms, 24)
  assert(!plants.list.some((p) => p.phase === 'pull'))
  c.destroy()
  delete globalThis.window
})
test('44 份 Forma 单体及场景总成均通过 glTF 校验', async () => {
  const assets = JSON.parse(readFileSync('docs/assets.json'))
  assert.equal(Object.keys(assets).length, 44)
  for (const name of [...Object.values(assets).map((o) => o.file), 'models/HangingGarden-V2.glb']) {
    const report = await validator.validateBytes(new Uint8Array(readFileSync(name)))
    assert.equal(report.issues.numErrors, 0, name)
    assert.equal(report.issues.numWarnings, 0, name)
  }
})

test('超长手势压缩后仍能追踪笔尖且保持停留索引有效', () => {
  const path = new Stroke(V(), 0)
  for (let i = 1; i <= 1800; i++) {
    path.push(V(Math.sin(i * 0.04), 1 + 0.7 * Math.cos(i * 0.04), 0), i / 80)
  }
  assert(path.points.length <= 88)
  assert(path.length > 20)
  assert(path.last.distanceTo(path.points.at(-1)) < path.step + 0.001)
  assert(path.buds.every((k) => k < path.points.length))
})
test('北侧云海开口不会在空中生成种植面', () => {
  const ray = (x, z) => new T.Ray(V(x, 6, z), V(0, -1, 0))
  assert.equal(plantingPoint(ray(-5, -8), seed), undefined)
  assert(Math.abs(plantingPoint(ray(5, 8), seed).y - 1.8) < 1e-6)
})
test('实物 GLB、15 次种植、延时开花、12 秒后回收', async () => {
  const { readKit } = await import('../studio/read.mjs')
  const kit = await readKit(true, false)
  const scene = new T.Scene(),
    u = printStyle()
  let n = 0
  const plants = nursery(scene, u, () => n++, kit)
  for (let j = 0; j < 15; j++) {
    const p = plants.begin(seed, j * 5)
    for (let i = 1; i <= 36; i++) {
      const t = j * 5 + i / 36
      plants.pull(p, seed.clone().add(V(0.21 * Math.sin(i * 0.2), i * 0.036, 0)), t)
      plants.update(t)
    }
    plants.pull(p, p.stroke.last, j * 5 + 2.1)
    plants.update(j * 5 + 2.1)
    plants.finish(p, j * 5 + 2.2)
    assert(p.head.geometry === kit.G04.body)
    for (let i = 1; i <= 25; i++) plants.update(j * 5 + 2.2 + i * 0.075)
    assert(p.head.material.uniforms.layers.value.toArray().every((x) => x === 1))
    assert(p.stem.geometry.attributes.position.array.every(Number.isFinite))
  }
  assert.equal(n, 15)
  assert.equal(plants.list.length, 14)
  plants.update(100)
  plants.dispose()
  assert.equal(scene.children.length, 0)
})
test('花冠逐层展开并收敛，近远切换复用几何体', async () => {
  const { openPetals } = await import('../src/motion/spring.js')
  const spring = openPetals()
  const initial = spring.tick(0.04, 0.04)
  assert(initial[0] > 0 && initial[1] === 0 && initial[3] === 0)
  for (let i = 2; i <= 100; i++) spring.tick(0.025, 0.025 * i)
  assert(spring.s.value.every((x) => Math.abs(x - 1) < 0.001))
  const { readKit } = await import('../studio/read.mjs')
  const scene = new T.Scene(),
    bed = nursery(scene, printStyle(), () => {}, await readKit(true, false))
  for (let i = 0; i < 4; i++) {
    const p = bed.begin(seed, i)
    bed.pull(p, seed.clone().add(V(0.45, 1.6, 0)), i + 0.3)
    bed.finish(p, i + 0.4)
  }
  const old = bed.list[0]
  assert(old.simple && !old.stem.visible)
  const near = old.leaves.geometry
  bed.distanceLOD(V(0, 1, -9))
  const far = old.leaves.geometry
  assert.notEqual(far, near)
  assert(far.index.count < near.index.count)
  for (let i = 0; i < 10; i++) {
    bed.distanceLOD(seed)
    assert.equal(old.leaves.geometry, near)
    bed.distanceLOD(V(0, 1, -9))
    assert.equal(old.leaves.geometry, far)
  }
  bed.dispose()
})
