import { terraceHeight } from '../../config/garden.js'
import * as T from 'three'
import { combine, matrix, place } from '../models/pack.js'
import { random } from './geometry.js'
import { visibleInstances } from './visibility.js'
const { sin, cos, PI } = Math
// 以模型轴心摆放。每组使用真正的 GLB。导出时以相同布置还原成独立节点。
export function assemble(scene, mat, kit, { editable = false } = {}) {
  const stock = {},
    rand = random(417),
    jobs = []
  function emit(id, slot, material, world, parent = scene, title = id) {
    const geometry = kit[id][slot]
    if (editable || parent !== scene) {
      const obj = new T.Mesh(geometry, material)
      obj.name = title + '_' + slot
      world.decompose(obj.position, obj.quaternion, obj.scale)
      parent.add(obj)
      return obj
    }
    const key = title + '_' + slot
    ;(stock[key] ??= { geometry, material, worlds: [] }).worlds.push(world)
  }
  function put(id, x = 0, y = 0, z = 0, a = 0, s = 1, rx = 0, rz = 0, parent = scene) {
    const world = matrix(x, y, z, a, s, rx, rz)
    for (const slot of Object.keys(kit[id])) {
      if (slot === 'Slider' || slot === 'Wheel') {
        const pivot = new T.Group()
        scene.add(pivot)
        pivot.name = id + '_' + slot
        world.decompose(pivot.position, pivot.quaternion, pivot.scale)
        emit(id, slot, mat.stone, matrix(), pivot)
        jobs.push((t, b) => {
          if (slot === 'Wheel') pivot.rotation.y = a + b * PI * 2
          else pivot.position.y = y + b * 0.18
        })
      } else {
        const material =
          slot === 'water' || id === 'Cascade'
            ? mat.water
            : id === 'B01'
              ? mat.hero
              : id === 'P01' || id === 'P04'
                ? mat.light
                : id === 'Flora' || id === 'Bud'
                  ? mat.seasonal
                  : mat.stone
        emit(id, slot, material, world, parent)
      }
    }
  }
  function group(name, x, y, z) {
    const g = new T.Group()
    g.name = name
    g.position.set(x, y, z)
    scene.add(g)
    return g
  }
  put('Court')
  put('W01', 0, 0, 1.15)
  put('P02', 0, 0.174, 2.38)
  for (const a of [PI / 2, -PI / 2, PI]) {
    for (let j = 0; j < 6; j++) {
      const r = 3.2 + j * 1.66
      if ((r < 11.9 && a !== PI) || (a === PI && j < 4)) put('W02', r * sin(a), 0, 1.15 + r * cos(a), a)
    }
    if (a !== PI) put('W03', 3.65 * sin(a), 0.219, 1.15, a)
  }
  const seed = group('Seed', 0, 0.78, 2.38)
  put('P01', 0, 0, 0, 0, 1, 0, 0, seed)
  // Two young leaves unroll before the first pull, sharing the authored B04 leaf.
  const sprout = new T.Group()
  if (!editable) {
    seed.add(sprout)
    sprout.name = 'Seedling'
    sprout.position.y = 0.15
    put('B04', 0, 0, 0, 0.64, 0.56, 0.26, 0.64, sprout)
    put('B04', 0, 0.014, 0, 3.87, 0.47, -0.26, 0.45, sprout)
  }
  const orbit = group('Astrolabe', 0, 0.78, 2.38)
  put('P04', 0, 0, 0, 0, 0.88, 0, 0, orbit)
  const mother = group('Corolla', -3.09, 4.81, -4.57)
  put('B01', 0, 0, 0, 0, 1, 0, 0, mother)
  put('B02', 0, 0, 0, 0, 1, 0, 0, mother)
  const ring = group('Orrery', -3.09, 4.1, -4.57)
  put('B03', 0, 0, 0, 0, 1, 0, 0, ring)
  // 两座日轮门及外梯
  put('A01', 0, 0, 7.7, PI)
  put('A01', 0, 0, -9.65)
  put('Ziggurat', 6, -2.7, -37, -0.38, 1.03)
  const exit = []
  for (const sign of [-1, 1]) {
    const g = group('Curtain', sign * 0.52, 3.23, -8.84)
    put('Ivy', 0, 0, 0, 0, [2, 1.07, 1], 0, 0, g)
    exit.push(g)
    for (let j = 0; j < 3; j++) {
      put('B08', sign * (0.05 + 0.23 * Math.sin(j * 4)), -0.51 - 0.77 * j, 0.096, 0, 1.44, 1.15, 0, g)
      put('B08', sign * (1.55 + 0.101 * Math.cos(j * 3)), 1.99 + 0.54 * j, -8.721, 0, 1.5, 1.32)
    }
    put('Ivy', sign * 1.55, 3.64, -8.84, 0.26, 0.88)
    put('Ivy', sign * 1.52, 3.48, 6.84, 0.1, 0.88)
  }
  const gate = group('Stairs', 0, 0, 0)
  put('Bridge', 0, 0.012, 10.02, 0, 1, 0, 0, gate)
  put('Bridge', 0, 0.012, 15.02, 0, 1, 0, 0, gate)
  for (let i = 0; i < 2; i++) {
    put('A05', -10.78 + 3.92 * i, -1.96 + 0.98 * i, 15.38, -PI / 2, 1, 0, 0, gate)
  }
  put('A02', 0, 0, 10, 0, 1, 0, 0, gate)
  for (const sign of [-1, 1]) put('A02', 10.1 * sign, 0, 0, PI / 2)
  // 水道向远方退入云层，避免包围玩家形成封闭的体育场。
  for (const [x, y, z, a, n, s] of [
    [-22, -7.15, -2, 0.85, 7, 1],
    [26, -12.1, -30, -0.56, 5, 1.1],
    [-19, -10, 27, 0, 5, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const X = x + 5.4 * i * cos(a) * s,
        Z = z - 5.4 * i * sin(a) * s,
        Y = y + 12.83 * s
      put('A09', X, y, Z, a, s)
      if (i % 3 !== 1) put('Cascade', X + 0.84 * sin(a), Y, Z + 0.84 * cos(a), a, [1.7, 1.8, 1])
      for (let j = 0; j < 2; j++)
        put(
          'Spire',
          X + (0.42 + j * 0.42) * cos(a),
          Y,
          Z - (0.42 + j * 0.42) * sin(a),
          a,
          0.53 + 0.75 * rand(),
        )
    }
  }
  for (const [x, y, z, s] of [
    [4.4, 6.53, -14, 0.56],
    [0.67, 7.11, -22, 0.48],
    [22, 9, -21, 1.35],
    [7, 7, -32, 0.72],
    [-10, 6, -27, 1.12],
    [-6, 4.6, -23, 0.62],
    [-27, 10, 7, 1.4],
    [25, 7, 11, 0.86],
    [9, 5, 27, 1.42],
    [-7, 8, 20, 0.75],
  ]) {
    put('A10', x, y, z, 0, s)
    put('Cascade', x, y, z + 2.93 * s, 0, [s, s * 1.15, s])
  }
  const half = (PI / 2 - 0.48) / 4
  for (let i = 0; i < 4; i++) {
    const angle = PI / 4 + (i * PI) / 2
    for (const a of [angle - half, angle + half])
      for (let j = 0; j < 3; j++) {
        if (j >= terraceHeight(i, Number(a > angle))) continue
        put('A0' + (6 + j), 0, 0, 0, a)
        const R = 6.6 + 2.35 * j,
          H = 0.48 + 1.32 * j
        const sow = (key, q, r, s, h = 0) => put(key, r * sin(q), H + h, r * cos(q), rand() * 6.28, s)
        for (let k = 0; k < 4; k++) {
          const q = a + (k - 1.5) * 0.128
          sow('Bush', q, R + 0.65, 1.02 + rand() * 0.39)
          if (j === 2 || (k === 1 && j === 1)) sow('Spire', q, R + 1.48, 0.59 + rand() * 1.61)
          if (k % 2 === 1) sow('Flora', q, R + 0.57, 1.24 + rand() * 1.15, 0.52)
        }
        if (j === 0) {
          const q = a - 0.04
          put('Bud', (R + 0.46) * sin(q), H + 0.56, (R + 0.46) * cos(q), q + PI, 1.34, 0.94)
          sow('Fan', a + 0.16, R + 1.46, i === 0 ? 1.54 : 2.93)
          sow('Fan', a - 0.13, R + 1.32, i === 0 ? 0.84 : 1.95)
        }
      }
  }
  for (const [x, y, z, a, s] of [
    [-3.67, 0.48, -5.96, 0.1, 1.06],
    [3.73, 0.48, -5.94, 1, 0.88],
    [-3.4, 0, 5.2, 0, 0.97],
  ]) {
    put('P03', x, y, z, a, s)
    put('Fan', x, y + 0.82 * s, z, a, 0.82 * s)
  }
  put('G02', -6.2, 0.48, -4.41, 0, 1.53)
  put('G05', 5.36, 0.48, -4.61, -0.55, 1.4)
  put('G03', -4.74, 0.48, 5.23, 0.2, 1.1)
  put('G01', 6.38, 0.48, 4.68, PI, 1.35)
  for (const [x, z] of [
    [-2.22, -8.8],
    [2.23, -8.72],
    [-2.12, 6.71],
    [2.16, 6.68],
  ])
    put('Fan', x, 0, z, 1, 1.67)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + 0.4,
      r = 0.92 + rand()
    put('B10', sin(a) * r, 0.194, 1.15 + cos(a) * r, a, [0.134, 0.024, 0.124])
  }
  // Fuse only children that always share material and pivot. Keep the source
  // meshes separate for the editable assembly and the gallery.
  if (!editable) {
    for (const root of [...exit, sprout]) {
      if (!root.children.every((m) => m.isMesh && m.material === mat.stone)) continue
      const pieces = root.children.map((m) => {
        m.updateMatrix()
        return place(m.geometry, m.matrix)
      })
      const detail = new T.Mesh(combine(pieces), mat.stone)
      detail.name = root.name + '_inlay'
      root.clear()
      root.add(detail)
      pieces.forEach((g) => g.dispose())
    }
  }
  const batches = []
  for (const [name, b] of Object.entries(stock)) {
    const mesh = new T.InstancedMesh(b.geometry, b.material, b.worlds.length)
    mesh.name = name
    b.worlds.forEach((m, i) => mesh.setMatrixAt(i, m))
    scene.add(mesh)
    if (b.worlds.length > 1) {
      mesh.computeBoundingSphere()
      const bounds = b.worlds.map((m) => mesh.geometry.boundingSphere.clone().applyMatrix4(m))
      batches.push({ mesh, bounds, worlds: b.worlds, indices: b.worlds.map((_, i) => i) })
    }
  }
  const visibility = visibleInstances()
  function cull(camera, xr) {
    visibility.set(camera, xr)
    for (const { mesh, bounds, worlds, indices } of batches) {
      let n = 0,
        dirty = false
      for (let i = 0; i < bounds.length; i++) {
        if (!visibility.sees(bounds[i])) continue
        if (indices[n] !== i) {
          mesh.setMatrixAt(n, worlds[i])
          indices[n] = i
          dirty = true
        }
        n++
      }
      mesh.count = n
      if (dirty) mesh.instanceMatrix.needsUpdate = true
    }
  }
  function animate(t, s) {
    const x = T.MathUtils.smoothstep(s, 0.075, 0.79),
      y = T.MathUtils.smoothstep(s, 0.66, 0.995)
    mother.rotation.set(-0.064 - 0.055 * x, 0.034 * t, 0.018, 'ZXY')
    mother.position.y = 4.85 + 0.075 * sin(0.69 * t) + 0.16 * x
    mother.scale.set(1.39 + 0.15 * x, 1.02 + 0.057 * x, 1.39 + 0.15 * x)
    ring.position.y = mother.position.y - 0.78
    ring.rotation.set(0.048 + 0.076 * sin(0.36 * t), t * 0.122, 0.047, 'ZXY')
    ring.scale.setScalar(1.18 + 0.16 * x)
    const focus = mat.light.uniforms?.attention?.value || 0
    sprout.visible = focus > 0.015
    sprout.scale.setScalar(0.03 + focus * (0.99 + 0.05 * sin(t * 3)))
    sprout.rotation.y = -0.35 + 0.23 * sin(t * 1.92)
    orbit.position.copy(seed.position)
    orbit.rotation.z = -0.35 * t
    orbit.rotation.y = scene.userData.orbitAngle || 0
    orbit.visible = seed.visible
    exit.forEach((p, i) => {
      p.position.x = (i ? 1 : -1) * (0.45 + 1.08 * y)
      p.scale.y = 1 - 0.66 * y
    })
    jobs.forEach((fn) => fn(t, T.MathUtils.smoothstep(s, 0.013, 0.27)))
  }
  animate(0, 0)
  return { animate, seed, gate, cull }
}
