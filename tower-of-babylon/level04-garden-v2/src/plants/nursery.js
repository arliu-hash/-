import * as T from 'three'
import { V } from '../scene/geometry.js'
import { Stroke } from './stroke.js'
import { pigment } from '../shaders/print.js'
import { limits } from '../../config/garden.js'
import { openPetals } from '../motion/spring.js'
import { combine, matrix, place } from '../models/pack.js'
import { pathFor, at, stemBuffer, bend, followTip } from './curve.js'

const smooth = T.MathUtils.smoothstep,
  up = V(0, 1, 0)
const ease = (t) => 1 - Math.pow(1 - T.MathUtils.clamp(t, 0, 1), 3)
function refresh(p) {
  p.shape = p.stroke.analyze()
  p.path = pathFor(p)
  p.dirty = false
  p.limit = p.path.length
  p.budAtEnd = p.stroke.buds.some((i) => i >= p.stroke.points.length - 4)
  if (p.phase !== 'bloom') return
  if (p.shape.loop !== null) {
    // 落笔闭合时在圆弧顶端绽放，保留环内负空间。
    let peak = 0
    for (const point of p.path.points)
      if (point.y >= peak) {
        peak = point.y
        p.flowerAt = point
      }
  } else p.flowerAt = p.path.points.at(-1)
}
function decorate(p) {
  const { path, stroke, shape, kit, simple } = p,
    items = []
  let threshold = 0
  const push = (id, point, a, size, rx = 0, rz = 0) => {
    const tpl = kit[id]?.body
    if (!tpl) return
    const geometry = place(tpl, matrix(...point, a, size, rx, rz))
    const { rest, motion } = geometry.attributes
    // 叶基保持在同一个弧长位置。只让超过尖端的叶片从叶基展开。
    for (let i = 0; i < rest.count; i++) {
      rest.setXYZ(i, ...point)
      motion.setX(i, threshold)
    }
    items.push(geometry)
  }
  const base = p.fromSeed ? stroke.points[0].y - 0.467 : 0
  const span = Math.max(0.015, path.length - base)
  const interval = simple || p.far ? Math.max(0.21, span / (p.far && simple ? 3 : simple ? 4 : 5)) : 0.16
  const count = Math.min(
    p.far && simple ? 2 : simple ? 3 : p.far ? 4 : 10,
    Math.floor((span + 0.02) / interval),
  )
  for (let i = 0; i < count; i++) {
    const d = base + (i + 0.73) * interval,
      t = (d - base) / span
    threshold = d - 0.02
    const k = Math.round(t * (stroke.points.length - 1))
    const r = stroke.fast.has(k),
      angle = 2.39996 * i + p.phaseOffset
    const point = at(path, d),
      size = (0.79 - 0.35 * Math.min(1, (d - base) / 1.9)) * (0.94 + 0.12 * Math.cos(i * 7))
    if (r && !simple && !p.far) push('B09', point, angle, size * 0.83, -0.18, 0.15)
    else push('B04', point, angle, size, -0.12, 0.09)
    if (shape.loop !== null && k >= shape.loop && (!simple || i % 2 === 0))
      push('B08', point, angle, 0.89, 0.75)
    else if (shape.spiral && i % 2 === 0 && !simple && !p.far) push('B07', point, angle + 0.55, 1.22)
  }
  for (const k of stroke.buds) {
    if (k >= stroke.points.length - 4) continue
    threshold = base + (span * k) / (stroke.points.length - 1)
    push(
      p.far ? 'Flora' : 'Bud',
      at(path, base + (span * k) / (stroke.points.length - 1)),
      Math.atan2(p.facing.x, p.facing.z),
      p.far ? 1.8 : 1.31,
      1.06,
    )
  }
  // 成熟植株不再重写茎秆顶点。将有效的索引区间并入叶簇，少提交一次绘制。
  if (simple) {
    const stem = p.stem.geometry.clone()
    stem.setIndex(Array.from(stem.index.array.subarray(0, stem.drawRange.count)))
    items.push(stem)
    p.stem.visible = false
  }
  p.leaves.geometry.dispose()
  p.leaves.geometry = combine(items)
  p.leaves.visible = !!items.length
}
function settle(p) {
  if (p.nearLeaves && p.nearLeaves !== p.leaves.geometry) p.nearLeaves.dispose()
  if (p.farLeaves && p.farLeaves !== p.leaves.geometry) p.farLeaves.dispose()
  p.far = p.nearLeaves = p.farLeaves = null
  refresh(p)
  p.visibleLength = p.path.length
  bend(p)
  decorate(p)
  const type = p.simple ? 'Bud' : p.budAtEnd ? 'G04' : p.shape.spiral ? 'B06' : 'B05'
  p.head.geometry = p.kit[type]?.body || p.empty
  if (p.simple && p.kit[type]) {
    p.head.geometry = p.head.geometry.clone()
    p.ownGeometry = true
    const col = p.head.geometry.attributes.pigment
    for (let i = 0; i < col.count; i++) {
      const g = col.getY(i)
      if (p.budAtEnd) col.setXYZ(i, 0.98, g * 0.71, 0.49)
      else if (p.shape.spiral) col.setXYZ(i, 0.89, g * 0.63, 0.88)
      else col.setXYZ(i, 1, 0.93 * g + 0.04, 0.19 + 0.42 * col.getZ(i))
    }
  }
  p.head.visible = !!p.kit[type]
  p.head.position.copy(p.flowerAt)
  p.head.quaternion.setFromUnitVectors(up, p.facing)
  p.radius = p.budAtEnd
    ? 0.59
    : p.shape.loop !== null
      ? 0.192
      : Math.min(0.41, 0.168 + 0.145 * p.stroke.length)
  p.ring.position.copy(p.flowerAt).addScaledVector(p.facing, p.radius * 0.53)
  p.ring.visible = !!p.kit.Ring && !p.shape.spiral && !p.simple
}
export function nursery(scene, u, onBloom, kit) {
  const list = []
  let serial = 0
  function remove(p) {
    scene.remove(p.root)
    if (p.ownGeometry) p.head.geometry.dispose()
    if (p.nearLeaves && p.nearLeaves !== p.leaves.geometry) p.nearLeaves.dispose()
    if (p.farLeaves && p.farLeaves !== p.leaves.geometry) p.farLeaves.dispose()
    p.empty.dispose()
    p.stem.geometry.dispose()
    p.leaves.geometry.dispose()
    p.stem.material.dispose()
    p.head.material.dispose()
    p.ring.material.dispose()
    list.splice(list.indexOf(p), 1)
  }
  function begin(point, t, facing = V(0, 0, 1)) {
    if (list.length >= limits.plants) {
      const old = list.find((q) => q.phase !== 'pull')
      if (!old) return null
      remove(old)
    }
    const fromSeed = Math.abs(point.z - 2.38) < 0.01 && Math.abs(point.x) < 0.01
    const root = new T.Group(),
      empty = new T.BufferGeometry(),
      mat = pigment(u, 6),
      petals = pigment(u, 5)
    const stem = new T.Mesh(stemBuffer(), mat),
      leaves = new T.Mesh(new T.BufferGeometry(), mat)
    const head = new T.Mesh(kit.Bud?.body || empty, petals),
      ring = new T.Mesh(kit.Ring?.body || empty, pigment(u, 3))
    root.name = 'Drawn_' + ++serial
    root.position.copy(point)
    root.add(stem, leaves, head, ring)
    scene.add(root)
    ring.visible = leaves.visible = false
    head.visible = !!kit.Bud
    petals.uniforms.layers.value.setScalar(0.07)
    const p = {
      kit,
      empty,
      fromSeed,
      root,
      stem,
      head,
      ring,
      leaves,
      phase: 'pull',
      stroke: new Stroke(point, t),
      facing: facing.clone().setY(0.46).normalize(),
      phaseOffset: serial * 2.4,
      birth: t,
      last: t,
      spring: openPetals(),
      visibleLength: 0,
      dirty: true,
      heldAt: -1,
      scale: 0.34,
      leafStep: -1,
    }
    list.push(p)
    refresh(p)
    p.visibleLength = fromSeed ? point.y - 0.467 : 0
    head.scale.setScalar(0.3)
    return p
  }
  function pull(p, q, t) {
    const before = p.stroke.buds.length
    const changed =
      p.stroke.last.distanceToSquared(q) > 1e-9 &&
      !(
        p.stroke.last.x === q.x &&
        p.stroke.last.z === q.z &&
        q.y <= p.stroke.points[0].y &&
        p.stroke.last.y === p.stroke.points[0].y
      )
    p.stroke.push(q, t)
    const bud = p.stroke.buds.length > before
    if (bud) p.heldAt = t
    p.dirty ||= changed || bud
    return bud
  }
  function finish(p, t, cancel = false) {
    if (p.phase !== 'pull') return false
    p.birth = t
    if (cancel || !p.stroke.valid) {
      p.phase = 'close'
      p.releaseLength = p.visibleLength
      return false
    }
    p.phase = 'bloom'
    p.initialScale = p.head.scale.x
    settle(p)
    // 水盘连续种植时，把上一株沿一条低弧线送到池中，腾出抓取空间。
    if (p.fromSeed) {
      for (const old of list)
        if (old !== p && old.fromSeed && !old.drift && old.phase === 'bloom') {
          const a = old.phaseOffset
          const r = 1.16 + 0.53 * Math.abs(Math.sin(a * 1.7))
          old.drift = {
            time: t,
            dest: V(r * Math.sin(a), old.stroke.points[0].y - 0.28, 1.02 + r * Math.cos(a)),
          }
        }
    }
    for (const old of list.filter((q) => q.phase === 'bloom' && !q.simple).slice(0, -3)) {
      old.simple = true
      settle(old)
    }
    onBloom(p.flowerAt.clone().add(p.root.position), p.shape)
    return true
  }
  // 远处保留所有落笔位置。滞回区间避免玩家在阈值附近转头时重复重建。
  function distanceLOD(eye) {
    for (const p of list) {
      if (p.phase !== 'bloom') continue
      const dist = eye.distanceTo(p.root.position)
      if (p.far ? dist > 6.7 : dist < 7.6) continue
      p.far = !p.far
      if (!p.nearLeaves) p.nearLeaves = p.leaves.geometry
      if (p.far && !p.farLeaves) {
        p.leaves.geometry = new T.BufferGeometry()
        decorate(p)
        p.farLeaves = p.leaves.geometry
      }
      p.leaves.geometry = p.far ? p.farLeaves : p.nearLeaves
      p.leaves.visible = !!p.leaves.geometry.attributes.position
    }
  }
  function update(t) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i],
        age = t - p.birth,
        dt = Math.min(0.08, Math.max(0, t - p.last))
      p.last = t
      p.stem.material.uniforms.layers.value.x =
        p.phase === 'bloom' ? p.path.length + Math.min(0.2, age) : p.visibleLength
      if (p.phase === 'close') {
        if (age >= 0.43) {
          remove(p)
          continue
        }
        const k = 1 - ease(age / 0.43)
        p.visibleLength = p.releaseLength * k
        bend(p)
        at(p.path, p.visibleLength, p.head.position)
        p.head.scale.setScalar(0.35 * k)
        p.leaves.visible = false
      } else if (p.phase === 'pull') {
        if (p.dirty || !p.follow || p.follow.distanceToSquared(p.path.points.at(-1)) > 1e-7) {
          refresh(p)
          followTip(p, dt)
          p.visibleLength = p.limit
          bend(p)
          p.head.position.copy(p.path.points.at(-1))
        }
        // The bloom follows the input on this frame. Only leaves and tilt have inertia.
        const growth = p.stem.material.uniforms.layers.value
        p.leafReveal ??= 0
        p.leafReveal += (p.limit - p.leafReveal) * (1 - Math.exp(-15 * dt))
        growth.x = Math.max(p.limit - 0.105, p.leafReveal)
        const hold = p.heldAt >= 0 && p.budAtEnd ? ease((t - p.heldAt) / 0.52) : 0
        const k = 0.22 + 0.35 * smooth(p.stroke.length, 0, 1.1) + hold * 0.98
        p.head.scale.setScalar(k)
        const tangent = p.head.position.clone().sub(p.path.points.at(-2)).normalize()
        const aim = p.facing.clone().lerp(up, 0.48).addScaledVector(tangent, 0.41).normalize()
        p.head.quaternion.slerp(new T.Quaternion().setFromUnitVectors(up, aim), 1 - Math.exp(-21 * dt))
        p.head.material.uniforms.layers.value.setScalar(0.066 + hold * 0.28)
        if (p.leafStep !== Math.floor(p.visibleLength / 0.08) || p.prevBuds !== p.stroke.buds.length) {
          p.leafStep = Math.floor(p.visibleLength / 0.08)
          p.prevBuds = p.stroke.buds.length
          decorate(p)
        }
      } else {
        const curve = ease(age / 1.7),
          bounce = 1 + 0.22 * Math.sin(age * 7.5) * Math.exp(-age * 3.2) * Math.min(1, age * 6)
        if (age < 2.2 || !p.open) {
          const layers = p.spring.tick(dt, age)
          p.head.material.uniforms.layers.value.fromArray(
            layers.map((x, j) =>
              age >= 1.7 ? 1 : 0.045 + 0.955 * (x * 0.56 + ease((age - j * 0.088) / 1.7) * 0.44),
            ),
          )
          p.open = age >= 1.7
        }
        p.head.scale.setScalar(T.MathUtils.lerp(p.initialScale, p.radius / 0.32, curve) * bounce)
        p.ring.scale.setScalar((p.radius / 0.32) * smooth(age, 0.2, 1.12))
        p.ring.quaternion.copy(p.head.quaternion)
        p.ring.rotateX(1.19 + 0.58 * Math.sin(t * 1.41 + p.phaseOffset))
        const phase = p.phaseOffset,
          wave = 0.025 * Math.sin(t * 1.1 + phase) + 0.01 * Math.sin(t * 2.3 + phase * 2)
        p.root.rotation.z = wave * curve * u.wind.value * (p.shape.wavy ? 2.1 : 1)
        p.root.rotation.x = 0.014 * Math.cos(t * 0.98 + phase) * curve * u.wind.value
        if (p.drift) {
          const a = smooth(t - p.drift.time, 0, 1.34)
          p.root.position.lerpVectors(p.stroke.points[0], p.drift.dest, a)
          p.root.position.y += 0.185 * Math.sin(Math.PI * a)
        }
      }
    }
  }
  return {
    list,
    begin,
    pull,
    finish,
    update,
    distanceLOD,
    dispose() {
      for (const p of [...list]) remove(p)
    },
  }
}
