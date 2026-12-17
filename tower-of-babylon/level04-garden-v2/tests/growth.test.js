import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readKit } from '../studio/read.mjs'
import { limits } from '../config/garden.js'
import { printStyle } from '../src/shaders/print.js'
import { nursery } from '../src/plants/nursery.js'
import { Growth } from '../src/motion/growth.js'

const root = new T.Vector3(0, 0.78, 2.38)
const reach = (dy) => root.clone().add(new T.Vector3(0, dy, 0))
const kit = await readKit(true, false)
function fixture() {
  const scene = new T.Scene(),
    blooms = []
  const bed = nursery(scene, printStyle(), (tip) => blooms.push(tip), kit)
  return { bed, scene, blooms }
}

test('短拉回收，中等长度在松手才开始，重复松手只结算一次', () => {
  const { bed, scene, blooms } = fixture()
  const short = bed.begin(root, 0)
  bed.pull(short, reach(0.11), 0.1)
  bed.update(0.1)
  assert.equal(bed.finish(short, 0.1), false)
  bed.update(0.64)
  assert.equal(scene.children.length, 0)
  const p = bed.begin(root, 1)
  bed.pull(p, reach(0.32), 1.26)
  bed.update(1.26)
  assert.equal(p.flow.started, null)
  assert.equal(p.head.geometry, kit.B05.body)
  assert.equal(bed.finish(p, 1.3), true)
  assert.equal(p.flow.started, 1.3)
  assert.equal(bed.finish(p, 1.32), false)
  assert.equal(blooms.length, 1)
  bed.dispose()
})

test('整段长拉提前开花，松手时同一模型、姿态和时钟连续', () => {
  const { bed, blooms } = fixture()
  const p = bed.begin(root, 0)
  for (let i = 1; i <= 72; i++) {
    bed.pull(p, reach(i / 72), i / 72)
    bed.update(i / 72)
  }
  const began = p.flow.started
  assert(began > 0.42 && began < 0.5)
  assert.equal(blooms.length, 0)
  const layers = p.head.material.uniforms.layers.value.clone()
  assert(layers.x > layers.y && layers.y > layers.z && layers.z > layers.w)
  const head = p.head.geometry,
    rot = p.head.quaternion.clone(),
    scale = p.head.scale.clone()
  bed.finish(p, 1)
  bed.update(1)
  assert.equal(p.head.geometry, head)
  assert.equal(p.flow.started, began)
  assert(layers.equals(p.head.material.uniforms.layers.value))
  assert(p.head.scale.equals(scale) && rot.equals(p.head.quaternion))
  assert.equal(blooms.length, 1)
  for (let i = 1; i < 150; i++) bed.update(1 + i / 72)
  assert.equal(p.open, true)
  assert.equal(p.stem.material.uniforms.layers.value.y, 1)
  assert(p.flow.rate < 0.001 && Math.abs(p.flow.flex) < 0.001)
  bed.update(8)
  assert.equal(bed.list.length, 0)
  bed.dispose()
})

test('停留换花借用花冠并按时移除，中途断连不触发环境演出', () => {
  const { bed, scene, blooms } = fixture()
  const p = bed.begin(root, 0)
  for (let i = 1; i <= 140; i++) {
    bed.pull(p, reach(Math.min(i / 60, 1)), i / 60)
    bed.update(i / 60)
  }
  assert.equal(p.head.geometry, kit.G04.body)
  assert.equal(p.sheath.geometry, kit.B05.body)
  assert.equal(p.sheath.parent, p.root)
  bed.update(2.6)
  assert.equal(p.sheath.parent, null)
  assert.equal(bed.finish(p, 2.6, true), false)
  bed.update(3.2)
  assert.equal(blooms.length, 0)
  assert.equal(scene.children.length, 0)
  bed.dispose()
})

test('仅射线补纵深，真实手势不偏移且两种花头均锚定指针', () => {
  const { bed } = fixture()
  for (const ray of [false, true]) {
    const p = bed.begin(root, 0)
    if (ray) p.rayDepth = new T.Vector3(0, 0, 1)
    bed.pull(p, reach(1.63), 0.4)
    bed.update(0.4)
    const depth = Math.max(...p.path.points.map((v) => Math.abs(v.z)))
    if (ray) assert(depth > 0.05 && depth < 0.12)
    else assert.equal(depth, 0)
    assert(p.head.position.clone().add(root).distanceTo(reach(1.63)) < 1e-6)
    assert.equal(p.stroke.analyze().spiral, false)
    bed.finish(p, 0.4, true)
  }
  bed.dispose()
})

test('不同帧率下的弹性、音量包络与花冠进度接近', () => {
  const samples = [30, 72, 120].map((hz) => {
    const g = new Growth()
    g.start(0)
    const v = new T.Vector4()
    for (let i = 1; i <= hz; i++) {
      g.advance(i / hz, i / hz, 1 / hz)
      g.pose(v, 1 / hz, 0)
    }
    assert(g.flex > 0 && g.rate > 0.9)
    assert(g.age < limits.petalTime)
    return [g.flex, g.rate, ...v.toArray()]
  })
  for (const [j, x] of samples[0].entries()) for (const s of samples) assert(Math.abs(s[j] - x) < 0.035)
})

test('两个起笔范围区分金种子、池面和空中', async () => {
  const { startPoint } = await import('../src/interaction/controls.js')
  const eye = new T.Vector3(0, 1.55, 4.65)
  const ray = (q) => new T.Ray(eye, q.clone().sub(eye).normalize())
  for (const mode of ['seed', 'free']) {
    assert(startPoint(ray(root), root, mode).point.equals(root))
    const water = startPoint(ray(new T.Vector3(1, 0, 1)), root, mode)
    const sky = startPoint(ray(new T.Vector3(-1, 5, 2)), root, mode)
    if (mode === 'seed') {
      assert.equal(sky, undefined)
      assert.equal(water, undefined)
    } else {
      assert.equal(water.point.y, 0.196)
      assert.equal(sky.air, true)
      assert(Math.abs(sky.point.distanceTo(eye) - 2.45) < 1e-6)
    }
  }
})

test('两株根部固定，长按不启动倒计时，每株从松手独立计算 2.5 秒', () => {
  const { bed, blooms, scene } = fixture()
  const p = bed.begin(root, 0)
  bed.pull(p, reach(0.74), 0.35)
  bed.update(0.35)
  bed.update(5)
  assert.equal(p.phase, 'pull')
  assert.equal(blooms.length, 0)
  bed.finish(p, 5)
  const tip = p.head.position.clone()
  const other = bed.begin(root, 5.2)
  bed.pull(other, reach(0.91), 5.55)
  bed.update(5.55)
  bed.finish(other, 5.6)
  bed.update(7.49)
  assert(p.root.position.equals(root) && p.head.position.equals(tip))
  assert.equal(p.phase, 'bloom')
  bed.update(7.5)
  assert.equal(p.phase, 'close')
  bed.update(7.92)
  assert(p.visibleLength < p.path.length && p.visibleLength > 0)
  assert.equal(other.phase, 'bloom')
  assert(p.root.position.equals(root) && other.root.position.equals(root))
  bed.update(8.35)
  assert.equal(bed.list.length, 1)
  assert.equal(other.phase, 'close')
  bed.update(9)
  assert.equal(blooms.length, 2)
  assert.equal(scene.children.length, 0)
  bed.dispose()
})

test('快速连种保留上限，简化网格回卷不留重影', () => {
  const { bed, scene } = fixture()
  for (let i = 0; i < 17; i++) {
    const p = bed.begin(root, 0)
    bed.pull(p, reach(0.9), 0.1)
    bed.finish(p, 0.11)
  }
  assert.equal(bed.list.length, limits.plants)
  const first = bed.list[0]
  assert(first.simple && !first.stem.visible)
  bed.update(2.97)
  assert(first.stem.visible)
  assert(first.leaves.geometry.drawRange.count < first.leaves.geometry.index.count)
  bed.update(3.6)
  assert.equal(bed.list.length, 0)
  assert.equal(scene.children.length, 0)
  bed.dispose()
})
