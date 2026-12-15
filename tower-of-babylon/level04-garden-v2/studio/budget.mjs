// 单眼近似上界。这里没有连接头显，不把几何统计当作 GPU 帧率。
import * as T from 'three'
import { readKit } from './read.mjs'
import { assemble } from '../src/scene/garden.js'
import { sky, pigment, printStyle } from '../src/shaders/print.js'
import { nursery } from '../src/plants/nursery.js'
import { pollen, pollenThread } from '../src/effects/pollen.js'
import { writeFileSync } from 'node:fs'
const kit = await readKit(true, false)
const scene = new T.Scene(),
  u = printStyle(),
  eye = new T.PerspectiveCamera(102, 1.09, 0.035, 135)
const room = assemble(
  scene,
  {
    stone: pigment(u),
    water: pigment(u, 1),
    seasonal: pigment(u, 2),
    light: pigment(u, 3),
    hero: pigment(u, 4),
  },
  kit,
)
const dust = pollen(scene)
scene.add(sky(u))
pollenThread(scene, room.seed, u)
const V = (...args) => new T.Vector3(...args)
const p = nursery(scene, u, () => {}, kit)
const seed = V(0, 0.78, 2.38)
let t = 0
for (let i = 0; i < 14; i++) {
  const plant = p.begin(seed, t)
  for (let j = 1; j <= 100; j++) {
    const a = 0.16 * j,
      x = 0.43 * Math.sin(a),
      y = 0.019 * j,
      z = 0.37 * (1 - Math.cos(a))
    t += 0.018
    p.pull(plant, seed.clone().add(V(x, y, z)), t)
    if (j === 29 || j === 55 || j === 100) p.pull(plant, plant.stroke.last, (t += 1.05))
  }
  p.finish(plant, t)
  p.update((t += 2.5))
}
p.update((t += 5))
u.season.value = 1
room.animate(t, 1)
dust.update(t, 1)
const views = [
  ['Seed', 0, 4.65],
  ['Entry', 3.35, 5.31],
  ['Pool', -2.7, 1],
  ['Side', 7, 0],
  ['Exit', 0, -8.5],
  ['Gate', 0, 10.65],
  ['Stairs', -9, 15.33],
]
const results = []
for (const [name, x, z] of views) {
  room.gate.visible = ['Gate', 'Stairs'].includes(name)
  for (const height of [1.19, 1.68])
    for (let i = 0; i < 12; i++)
      for (const pitch of [-0.26, 0.15])
        for (const offset of [-0.032, 0.032]) {
          const yaw = (Math.PI * i) / 6
          eye.position.set(
            x + Math.cos(yaw) * offset,
            height + (name === 'Stairs' ? -1.5 : 0),
            z - Math.sin(yaw) * offset,
          )
          eye.rotation.set(pitch, yaw, 0, 'YXZ')
          eye.updateMatrixWorld()
          p.distanceLOD(eye.position)
          scene.updateMatrixWorld()
          room.cull(eye, true)
          const frustum = new T.Frustum().setFromProjectionMatrix(
            new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
          )
          let triangles = 160,
            calls = 2 // 两个定位光点
          scene.traverseVisible((m) => {
            if (
              !(m.isMesh || m.isPoints) ||
              (m.frustumCulled && !frustum.intersectsObject(m)) ||
              m.count === 0
            )
              return
            calls++
            if (m.isMesh)
              triangles +=
                (Math.min(
                  m.geometry.drawRange.count,
                  m.geometry.index?.count ?? m.geometry.attributes.position.count,
                ) /
                  3) *
                m.count
          })
          results.push({ name, height, yaw: i * 30, pitch, offset, triangles, calls })
        }
}
const peak = (key) => results.reduce((a, b) => (a[key] > b[key] ? a : b))
const stats = {
  views: results.length,
  plants: p.list.length,
  peakTriangles: peak('triangles'),
  peakCalls: peak('calls'),
  perLocation: views.map(([name]) => [
    name,
    Math.max(...results.filter((o) => o.name === name).map((o) => o.triangles)),
    Math.max(...results.filter((o) => o.name === name).map((o) => o.calls)),
  ]),
}
console.log(stats)
writeFileSync('docs/vr-estimate.json', JSON.stringify(stats, null, 2))
if (stats.peakTriangles.triangles > 150000 || stats.peakCalls.calls > 100) process.exitCode = 1
