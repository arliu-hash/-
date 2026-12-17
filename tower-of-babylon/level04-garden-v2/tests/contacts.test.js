import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { contactPicker } from '../src/interaction/surfaces.js'
import { contactEffects } from '../src/effects/contact.js'
import { printStyle } from '../src/shaders/print.js'
import { nursery } from '../src/plants/nursery.js'
import { limits } from '../config/garden.js'
import { V } from '../src/scene/geometry.js'

const away = V(-17, 1, 0)
function floor(scene, name, width, y) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, width).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial(),
  )
  mesh.name = name
  mesh.position.y = y
  scene.add(mesh)
  return mesh
}

test('池面和地面按最近三角形区分，隐藏的水面与空中笔画不挡射线', () => {
  const scene = new T.Scene()
  floor(scene, 'Court_body', 8, 0)
  const water = floor(scene, 'W01_water', 3, 0.193)
  floor(scene, 'Drawn_2', 4, 1.3)
  const pick = contactPicker(scene)
  const hit = (x) => pick(new T.Ray(V(x, 2, 0), V(0, -1, 0)), away)
  assert.equal(hit(0).kind, 'water')
  assert.ok(Math.abs(hit(0).point.y - 0.193) < 1e-6)
  assert.equal(hit(1.51).kind, 'ground')
  assert.equal(hit(5).kind, 'air')
  water.visible = false
  assert.equal(hit(0).kind, 'ground')
  assert.equal(pick(new T.Ray(V(0, 2, 0), V(0, -1, 0)), V(0, 1, 0)).kind, 'seed')
})

function sleeve(scene) {
  const residents = new T.Group()
  residents.name = 'Residents'
  scene.add(residents)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 2, 0], 3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4))
  const mesh = new T.SkinnedMesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  mesh.name = 'Cultivator'
  const base = new T.Bone(),
    tip = new T.Bone()
  base.add(tip)
  mesh.add(base)
  residents.add(mesh)
  mesh.bind(new T.Skeleton([base, tip]))
  return { mesh, tip }
}

test('衣袖只带动花根。骨骼形变和 LOD 切换均不拖走花头', () => {
  const scene = new T.Scene()
  const { mesh, tip } = sleeve(scene)
  floor(scene, 'Court_body', 9, 0)
  const hit = contactPicker(scene)(new T.Ray(V(0, 1.5, 2), V(0, -0.5, -2).normalize()), away)
  assert.equal(hit.kind, 'person')
  assert.equal(hit.actor, mesh.name)
  assert.ok(hit.track(V()).distanceTo(V(0, 1, 0)) < 1e-6)
  const u = printStyle(),
    fx = contactEffects(scene, u),
    bed = nursery(scene, u, () => {}, {})
  const p = bed.begin(hit.point, 0, V(0, 0, 1), hit)
  bed.pull(p, V(0.7, 1.3, 1), 0.24)
  bed.update(0.24)
  bed.finish(p, 0.24)
  const end = p.head.position.clone()
  const advance = (t) => {
    bed.update(t)
    fx.update(t, bed.list)
  }
  mesh.geometry = mesh.geometry.clone()
  tip.position.x = 0.2
  advance(0.59)
  assert.ok(Math.abs(u.clothMark.value[0].x - 0.1) < 1e-6)
  assert.ok(Math.abs(p.stem.material.uniforms.attachment.value.x - 0.1) < 1e-6)
  assert.equal(u.clothN.value, 1)
  assert.equal(u.groundN.value, 0)
  assert.ok(end.equals(p.head.position))
  advance(0.24 + limits.linger + limits.rewind - 0.01)
  assert.ok(p.head.position.distanceTo(V(0.1, 0, 0)) < 0.01)
  advance(4)
  assert.equal(u.clothN.value, 0)
  assert.equal(scene.getObjectByName('Contact_Pieces').count, 0)
})

test('连续种植共用一个碎屑批次，回收各自的水波和地裂', () => {
  const scene = new T.Scene(),
    u = printStyle(),
    fx = contactEffects(scene, u),
    bed = nursery(scene, u, () => {}, {})
  const advance = (t) => {
    bed.update(t)
    fx.update(t, bed.list)
  }
  const plants = []
  for (let i = 0; i < limits.plants; i++) {
    const origin = V(i * 0.1, i % 2 ? 0.193 : 0, 1)
    const p = bed.begin(origin, 0, V(0, 0, 1), { kind: i % 2 ? 'water' : 'ground' })
    bed.pull(p, origin.clone().add(V(0.4, 0.4, 0)), 0.2)
    plants.push(p)
  }
  advance(0.2)
  const batch = scene.getObjectByName('Contact_Pieces')
  assert.ok(batch.count > 0 && batch.count <= batch.instanceMatrix.count)
  assert.equal(u.groundN.value + u.waterN.value, limits.plants)
  assert.ok(Math.abs(u.waterMark.value[0].x - 0.1) < 1e-6)
  for (const p of plants) if (p.contact.kind === 'ground') bed.finish(p, 0.2, true)
  advance(0.7)
  assert.equal(u.groundN.value, 0)
  assert.equal(u.waterN.value, limits.plants / 2)
  for (const p of [...bed.list]) bed.finish(p, 0.7)
  advance(0.82)
  assert.ok(Math.abs(u.waterPulse.value[0].z - 0.12) < 1e-6)
  advance(5)
  assert.equal(u.waterN.value, 0)
  assert.equal(batch.count, 0)
  assert.equal(batch.visible, false)
  assert.equal(u.waterActivity.value, 0)
})
