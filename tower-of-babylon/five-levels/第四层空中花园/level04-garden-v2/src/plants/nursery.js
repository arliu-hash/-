import * as T from 'three'
import { V } from '../scene/geometry.js'
import { Stroke } from './stroke.js'
import { pigment } from '../shaders/print.js'
import { limits } from '../../config/garden.js'
import { Growth } from '../motion/growth.js'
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
  // 闭环也保留玩家松手的端点，不把花冠挪到圆弧顶端。
  if (p.phase === 'bloom') p.flowerAt = p.path.points.at(-1)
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
  const interval =
    simple || p.far ? Math.max(0.21, span / (p.far && simple ? 3 : simple ? 4 : 5)) : 0.181
  const count = Math.min(
    p.far && simple ? 2 : simple ? 3 : p.far ? 4 : 10,
    Math.floor((span + 0.02) / interval),
  )
  for (let i = 0; i < count; i++) {
    const d = base + (i + 0.73) * interval
    threshold = d - 0.02
    const k = Math.min(stroke.points.length - 1, Math.round((d - base) / stroke.step))
    const r = stroke.fast.has(k),
      // Alternate around the growing axis with a small phyllotactic drift.
      angle =
        Math.atan2(p.facing.x, p.facing.z) + Math.PI * i + 0.64 * Math.sin(i * 2.39996 + p.phaseOffset)
    const point = at(path, d),
      // Keep the sleeve and the resident's face readable behind the first leaves.
      size =
        (0.79 - 0.35 * Math.min(1, (d - base) / 1.9)) *
        (0.94 + 0.12 * Math.cos(i * 7)) *
        (p.contact?.kind === 'person' ? 0.68 + 0.32 * smooth(d, 0.29, 0.94) : 1)
    // Present broad blades to the light. Fast movements add a finer, opposing frond.
    push(
      'B04',
      point,
      angle,
      size * (r ? 0.84 : 1),
      i % 2 ? -0.92 : 0.86,
      0.14 + 0.24 * Math.cos(i * 3.8),
    )
    if (r && !simple && !p.far && i % 2 === 0) push('B09', point, angle + 2.68, size * 0.86, -0.18, 0.15)
    if (shape.loop !== null && k >= shape.loop && (!simple || i % 2 === 0))
      push('B08', point, angle, 0.89, 0.75)
    else if (shape.spiral && i % 2 === 0 && !simple && !p.far) push('B07', point, angle + 0.55, 1.22)
  }
  for (const k of stroke.buds) {
    if (k >= stroke.points.length - 4) continue
    threshold = base + (span * k) / (stroke.points.length - 1)
    // Keep pause buds on older strokes without using the full first-person mesh.
    const smallBud = p.far || (simple && kit.Flora)
    push(
      smallBud ? 'Flora' : 'Bud',
      at(path, base + (span * k) / (stroke.points.length - 1)),
      Math.atan2(p.facing.x, p.facing.z),
      smallBud ? 1.8 : 1.31,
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
// Bind the final Forma corolla while the player is still drawing. Changing
// the shader pose keeps the same mesh, pivot and animation on pointer-up.
function corolla(p) {
  return p.simple ? 'Bud' : p.budAtEnd ? 'G04' : p.shape.spiral ? 'B06' : 'B05'
}
// If a pause or a turn changes the species, the new layer opens inside the
// previous one. The transient whorl borrows its geometry and material.
function changeHead(p, geometry, t) {
  if (geometry === p.head.geometry) return
  if (p.head.visible && p.flow.age > 0.12) {
    p.sheath ??= new T.Mesh(p.head.geometry, p.head.material)
    p.sheath.geometry = p.head.geometry
    p.sheath.scale.copy(p.head.scale)
    p.sheathSize = p.head.scale.x
    p.swapAt = t
    if (!p.sheath.parent) p.root.add(p.sheath)
  }
  p.head.geometry = geometry
  p.head.visible = geometry !== p.empty
}
function blendWhorls(p, t) {
  if (!p.sheath?.parent) return
  const k = smooth(t - p.swapAt, 0, 0.36)
  if (k === 1 || p.simple || p.phase === 'close') {
    p.sheath.removeFromParent()
    return
  }
  p.sheath.position.copy(p.head.position)
  p.sheath.quaternion.copy(p.head.quaternion)
  p.sheath.scale.setScalar(p.sheathSize * (1 - k))
  p.head.scale.multiplyScalar(0.08 + 0.92 * Math.sqrt(k))
}
function radius(p) {
  return p.budAtEnd
    ? 0.59
    : p.shape.loop !== null
      ? 0.192
      : Math.min(0.468, 0.19 + 0.168 * p.stroke.length)
}
function settle(p) {
  if (p.nearLeaves && p.nearLeaves !== p.leaves.geometry) p.nearLeaves.dispose()
  if (p.farLeaves && p.farLeaves !== p.leaves.geometry) p.farLeaves.dispose()
  p.far = p.nearLeaves = p.farLeaves = null
  refresh(p)
  p.visibleLength = p.path.length
  bend(p)
  decorate(p)
  const type = corolla(p)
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
  p.radius = radius(p)
  p.ring.position.copy(p.flowerAt).addScaledVector(p.facing, p.radius * 0.53)
  p.ring.visible = !!p.kit.Ring && !p.shape.spiral && !p.simple
  if (p.ring.visible) p.ring.scale.setScalar(0)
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
  function begin(point, t, facing = V(0, 0, 1), contact) {
    if (list.length >= limits.plants) {
      const old = list.find((q) => q.phase !== 'pull')
      if (!old) return null
      remove(old)
    }
    const fromSeed = contact
      ? contact.kind === 'seed'
      : Math.abs(point.z - 2.38) < 0.01 && Math.abs(point.x) < 0.01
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
    root.userData.surface = contact?.kind || (fromSeed ? 'seed' : 'ground')
    if (contact?.actor) root.userData.actor = contact.actor
    root.add(stem, leaves, head, ring)
    scene.add(root)
    ring.visible = leaves.visible = false
    head.visible = !!kit.Bud
    petals.uniforms.layers.value.setScalar(0.07)
    const p = {
      kit,
      empty,
      fromSeed,
      contact,
      plantedAt: t,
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
      flow: new Growth(),
      visibleLength: 0,
      dirty: true,
      heldAt: -1,
      scale: 0.34,
      finalRotation: new T.Quaternion(),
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
        !p.stroke.air &&
        p.stroke.last.x === q.x &&
        p.stroke.last.z === q.z &&
        q.y <= p.stroke.points[0].y &&
        p.stroke.last.y === p.stroke.points[0].y
      )
    p.stroke.push(q, t)
    const bud = p.stroke.buds.length > before
    if (bud) p.heldAt = t
    if (bud || p.stroke.length + 1e-6 >= limits.unfurl) p.flow.start(t)
    p.dirty ||= changed || bud
    return bud
  }
  function retract(p, time, duration) {
    p.phase = 'close'
    p.closeAt = time
    p.duration = duration
    p.lastPose = p.head.material.uniforms.layers.value.clone()
    p.lastSize = p.head.scale.x
    p.lastRing = p.ring.visible ? p.ring.scale.x : 0
    p.releaseLength = p.visibleLength
    // 低细节植株把茎合并到了叶簇末尾。回收时只画原来的活动茎。
    if (p.simple) {
      const g = p.leaves.geometry
      g.setDrawRange(0, g.index.count - p.stem.geometry.drawRange.count)
      p.stem.visible = true
    }
  }
  function finish(p, t, cancel = false) {
    if (p.phase !== 'pull') return false
    p.birth = t
    if (cancel || !p.stroke.valid) {
      retract(p, t, 0.43)
      return false
    }
    p.phase = 'bloom'
    p.flow.start(t)
    p.finalRotation.setFromUnitVectors(up, p.facing)
    p.initialRotation = p.head.quaternion.clone()
    p.initialScale = p.scale
    settle(p)
    for (const old of list.filter((q) => q.phase === 'bloom' && !q.simple).slice(0, -3)) {
      old.simple = true
      settle(old)
    }
    onBloom(p.flowerAt.clone().add(p.root.position), p.shape, p.contact)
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
      if (p.phase === 'bloom' && age >= limits.linger) {
        retract(p, p.birth + limits.linger, limits.rewind)
      }
      const flow = p.flow,
        growth = p.stem.material.uniforms.layers.value
      const pulling = p.phase === 'pull'
      const hold =
        p.heldAt >= 0 && p.stroke.buds.at(-1) >= p.stroke.points.length - 4
          ? ease((t - p.heldAt) / 0.52)
          : 0
      if (p.phase !== 'close') {
        flow.advance(p.stroke.length, t, dt)
        if (!p.open) {
          flow.pose(p.head.material.uniforms.layers.value, dt, hold)
          p.open = flow.age >= limits.petalTime
        }
        // x is extension speed. y carries the delayed growth wave from the calyx.
        p.head.material.uniforms.flex.value = flow.flex
        p.stem.material.uniforms.flex.value = flow.flex
        growth.y = flow.started === null ? 0 : smooth(flow.age, 0, limits.leafTime)
        if (!pulling) growth.x = p.path.length + Math.min(0.2, age)
      }
      if (p.phase === 'close') {
        const progress = (t - p.closeAt) / p.duration
        if (progress >= 1) {
          remove(p)
          continue
        }
        // 先收拢花瓣和花环，再按弧长倒放茎秆。叶片沿用生长时的叶基阈值。
        const fold = smooth(progress, 0, 0.54)
        const k = 1 - smooth(progress, 0.08, 1)
        p.head.material.uniforms.layers.value.copy(p.lastPose).multiplyScalar(1 - fold)
        p.ring.scale.setScalar(p.lastRing * (1 - fold))
        p.head.scale.setScalar(p.lastSize * (1 - 0.67 * fold) * Math.sqrt(k))
        p.visibleLength = p.releaseLength * k
        growth.x = (p.releaseLength + 0.2) * (1 - smooth(progress, 0, 0.95))
        bend(p)
        at(p.path, p.visibleLength, p.head.position)
      } else if (p.phase === 'pull') {
        if (p.dirty || !p.follow || p.follow.distanceToSquared(p.path.points.at(-1)) > 1e-7) {
          refresh(p)
          followTip(p, dt)
          p.visibleLength = p.limit
          bend(p)
          p.head.position.copy(p.path.points.at(-1))
        }
        // The bloom follows the input on this frame. Only leaves and tilt have inertia.
        const type = corolla(p)
        changeHead(p, p.kit[type]?.body || p.kit.Bud?.body || p.empty, t)
        p.leafReveal ??= 0
        p.leafReveal += (p.limit - p.leafReveal) * (1 - Math.exp(-15 * dt))
        growth.x = Math.max(p.limit - 0.105, p.leafReveal)
        const unfold = smooth(flow.age, 0, 1.38)
        const k = 0.36 + 0.34 * smooth(p.stroke.length, 0, 1.1)
        p.scale = T.MathUtils.damp(
          p.scale,
          T.MathUtils.lerp(k, radius(p) / 0.32, Math.max(unfold, hold)),
          13,
          dt,
        )
        p.head.scale.setScalar(p.scale)
        const tangent = p.head.position.clone().sub(p.path.points.at(-2)).normalize()
        const aim = p.facing
          .clone()
          .lerp(up, 0.29 * (1 - unfold))
          .addScaledVector(tangent, 0.57 - 0.44 * unfold)
          .normalize()
        p.head.quaternion.slerp(new T.Quaternion().setFromUnitVectors(up, aim), 1 - Math.exp(-21 * dt))
        if (p.leafStep !== Math.floor(p.visibleLength / 0.08) || p.prevBuds !== p.stroke.buds.length) {
          p.leafStep = Math.floor(p.visibleLength / 0.08)
          p.prevBuds = p.stroke.buds.length
          decorate(p)
        }
      } else {
        const curve = ease(age / 1.7),
          bounce = 1 + 0.22 * Math.sin(age * 7.5) * Math.exp(-age * 3.2) * Math.min(1, age * 6)
        p.head.scale.setScalar(T.MathUtils.lerp(p.initialScale, p.radius / 0.32, curve) * bounce)
        p.head.quaternion.slerpQuaternions(p.initialRotation, p.finalRotation, smooth(age, 0, 0.52))
        p.ring.scale.setScalar((p.radius / 0.32) * smooth(age, 0.04, 0.74) * smooth(flow.age, 0.42, 1.4))
        p.ring.quaternion.copy(p.head.quaternion)
        p.ring.rotateX(1.19 + 0.58 * Math.sin(t * 1.41 + p.phaseOffset))
      }
      blendWhorls(p, t)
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
