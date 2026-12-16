import * as T from 'three'
import { V } from '../scene/geometry.js'

// 参照《花开》作品 08129 的锚点和曲线标架。等长采样后按弧长推进，
// 因此急转弯不会沿两次输入之间的弦切过去，叶片也不会绕竖直方向翻转。
export function pathFor(p) {
  const st = p.stroke,
    origin = st.points[0]
  const nodes = st.points.map((v) => v.clone().sub(origin))
  const end = st.last.clone().sub(origin)
  if (end.distanceTo(nodes.at(-1)) > 0.005 || nodes.length === 1) nodes.push(end)
  else nodes.at(-1).copy(end)
  if (nodes[0].distanceToSquared(nodes[1]) < 1e-7) nodes[1].y = 0.004
  // Relax only interior knots. Preserve the root, tip, and intentional pauses.
  const fixed = new Set(st.buds)
  for (let pass = 0; pass < 2; pass++) {
    const raw = nodes.map((v) => v.clone())
    for (let i = 1; i < nodes.length - 1; i++) {
      if (fixed.has(i)) continue
      nodes[i]
        .multiplyScalar(0.56)
        .addScaledVector(raw[i - 1], 0.22)
        .addScaledVector(raw[i + 1], 0.22)
    }
  }
  if (p.shape.loop !== null && p.phase === 'bloom') nodes.at(-1).copy(nodes[p.shape.loop])
  if (p.fromSeed) nodes.unshift(V(0, 0.467 - origin.y, 0))
  let curve = new T.CatmullRomCurve3(nodes, false, 'centripetal')
  curve.arcLengthDivisions = Math.max(24, 4 * nodes.length)
  const length = curve.getLength()
  const steps = Math.max(6, Math.min(p.simple ? 22 : 68, Math.ceil(length / (p.simple ? 0.072 : 0.033))))
  const points = curve.getSpacedPoints(steps)
  points[steps].copy(nodes.at(-1))
  return { points, length, steps }
}
export function at(path, dest, out = V()) {
  const t = T.MathUtils.clamp(dest / path.length, 0, 1) * path.steps,
    i = Math.min(Math.floor(t), path.steps - 1)
  return out.copy(path.points[i]).lerp(path.points[i + 1], t - i)
}
const maxRings = 70,
  n = 6
export function stemBuffer() {
  const g = new T.BufferGeometry(),
    index = []
  for (const [name, size] of [
    ['position', 3],
    ['rest', 3],
    ['pigment', 3],
    ['motion', 2],
    ['detail', 3],
  ]) {
    const a = new T.BufferAttribute(new Float32Array(maxRings * n * size), size)
    g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
  }
  for (let i = 0; i < maxRings - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      index.push(a, b, a + n, a + n, b, b + n)
    }
  g.setIndex(index)
  g.setDrawRange(0, 0)
  return g
}
// Elastic displacement vanishes at both endpoints and only affects the fresh 30 cm.
// The authored stem remains intact for bloom, network replay and resampling.
export function followTip(p, dt) {
  const tip = p.path.points.at(-1)
  p.follow ||= tip.clone()
  const k = 1 - Math.exp(-17 * dt)
  p.follow.lerp(tip, k)
  const delta = p.follow.clone().sub(tip).clampLength(0, 0.058)
  p.follow.copy(tip).add(delta)
  const span = Math.min(0.31, p.path.length)
  for (let i = 1; i < p.path.steps; i++) {
    const d = p.path.length * (1 - i / p.path.steps)
    if (d < span) p.path.points[i].addScaledVector(delta, 0.85 * Math.sin((Math.PI * d) / span) ** 2)
  }
}
export function bend(p) {
  const { path, visibleLength: height } = p
  const g = p.stem.geometry,
    a = g.attributes
  const last = Math.min(path.steps, Math.max(1, Math.ceil((height / path.length) * path.steps)))
  const prior = V(0, 1, 0),
    axis = V(1, 0, 0),
    side = V(),
    tangent = V(),
    q = new T.Quaternion(),
    v = V()
  for (let i = 0; i <= last; i++) {
    const point = i === last ? at(path, height) : path.points[i]
    const d = i === last ? height : (i * path.length) / path.steps
    tangent.subVectors(
      i + 1 >= last ? at(path, height) : path.points[i + 1],
      path.points[Math.max(0, i - 1)],
    )
    if (tangent.lengthSq() < 1e-10) tangent.copy(prior)
    tangent.normalize()
    q.setFromUnitVectors(prior, tangent)
    axis.applyQuaternion(q).normalize()
    side.crossVectors(tangent, axis)
    prior.copy(tangent)
    const radius = 0.012 + 0.013 * (1 - d / path.length) + 0.002 * Math.sin(d * 11)
    for (let j = 0; j < n; j++) {
      const u = (j * Math.PI * 2) / n + d * 1.9
      v.copy(point)
        .addScaledVector(axis, radius * Math.cos(u))
        .addScaledVector(side, radius * Math.sin(u))
      const k = i * n + j
      a.position.setXYZ(k, ...v)
      a.rest.setXYZ(k, ...v)
      const light = 0.5 + 0.5 * Math.sin(u + 0.81)
      a.pigment.setXYZ(k, 0.16 + 0.24 * light, 0.36 + 0.21 * light, 0.24 + 0.14 * light)
      a.detail.setXYZ(k, 6, j / n, d)
    }
  }
  for (const key of ['position', 'rest', 'pigment', 'detail']) a[key].needsUpdate = true
  g.setDrawRange(0, last * n * 6)
  g.boundingSphere = new T.Sphere(V(), 4.9)
}
