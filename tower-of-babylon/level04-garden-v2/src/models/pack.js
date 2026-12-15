import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const v = () => new T.Vector3()
export function combine(gs) {
  if (!gs.length) return new T.BufferGeometry()
  const g = mergeGeometries(gs)
  if (!g) throw Error('Forma attribute mismatch')
  return g
}
// 只从 Forma 导出的节点取顶点。保留材质类别、花层、风权重、卷曲姿态和叶脉坐标。
export function prepareModel(root, id, mobile = true) {
  root.updateMatrixWorld(true)
  const sets = {}
  root.traverse((m) => {
    if (!m.isMesh) return
    const group = m.parent.name,
      name = m.name.split('_')[0],
      mat = m.material.name
    // 原始 GLB 与静态总成保留封闭薄壳。移动端在双面材质下只画花瓣的一层曲面。
    if (
      mobile &&
      ((group === 'Veins' && id === 'B01') ||
        (id === 'B02' && name === 'Tip') ||
        (id === 'P01' && name === 'Heart'))
    )
      return
    const magnolia = mobile && id === 'G04'
    if (magnolia && ['Leaves', 'Stem', 'Veins'].includes(group)) return
    let slot = group === 'Pool' ? 'water' : ['Wheel', 'Slider'].includes(group) ? group : 'body'
    const petal = /^Corolla_/.test(group),
      mother = id === 'B01',
      leaf = group === 'Leaves'
    const layer = petal ? Number(group.at(-1)) : group === 'Nectar' ? 3 : 0
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld)
    if (magnolia) {
      // G04 的展示姿态用茎顶作枢轴。移除整株偏移，转回花柄的局部坐标。
      g.translate(0, -0.611, 0)
        .rotateX((-26 * Math.PI) / 180)
        .scale(0.415, 0.415, 0.415)
    }
    const sheetCells = {
      Petal: 78,
      Ray: id === 'Bud' ? 8 : id === 'G04' ? 36 : id === 'B10' ? 66 : 28,
      Palm: 12,
      Blade: id === 'B04' || id === 'G01' || id === 'G04' ? 14 : 6,
      Flute: 15,
      Lobe: 8,
      Husk: 65,
    }[name]
    if (mobile && sheetCells && id !== 'A01' && g.index.count > sheetCells * 12) {
      const indices = []
      for (let k = 0; k < sheetCells; k++) indices.push(...g.index.array.subarray(12 * k, 12 * k + 6))
      g.setIndex(indices)
    }
    for (const key of Object.keys(g.attributes)) if (key !== 'position') g.deleteAttribute(key)
    const a = g.attributes.position,
      c = m.material.color.clone().convertLinearToSRGB()
    const rest = [],
      rgb = [],
      motion = [],
      ink = []
    const cat = petal
      ? 4
      : leaf
        ? 5
        : /stone|cream|pinkstone/.test(mat)
          ? 1
          : /gold|honey|lemon|metal/.test(mat)
            ? 2
            : /blue|navy|tile/.test(mat)
              ? 3
              : 0
    const p = v(),
      axis = v(),
      q = v()
    let maxR = 0.001
    const dynamic = magnolia || ['B01', 'B05', 'B06', 'Bud'].includes(id)
    const tracedLeaf = name === 'Palm' || (name === 'Blade' && id === 'B04')
    if ((petal && dynamic) || tracedLeaf) {
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a, i)
        const r = Math.hypot(p.x, p.z)
        if (r > maxR) {
          maxR = r
          axis.copy(p).setY(0).normalize()
        }
      }
    }
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i)
      const r = Math.hypot(p.x, p.z),
        k = Math.min(1, r / maxR)
      let factor = 1,
        tint = 0,
        side = 0
      q.copy(p)
      if (petal && dynamic) {
        const squeeze = 0.1 + 0.46 * (1 - k)
        q.set(p.x * squeeze, mother ? -r * 0.64 : r * 0.94, p.z * squeeze)
        factor = 0.71 + 0.36 * k
        tint = 0.16 * k * k
        side = (p.x * axis.z - p.z * axis.x) / maxR
      } else if (group === 'Nectar' && dynamic) q.multiplyScalar(mother ? 0.8 : 0.34)
      else if (group === 'Veins' && mother)
        q.set(
          p.x * (0.56 - 0.46 * Math.min(1, r / 3)),
          -r * 0.94,
          p.z * (0.56 - 0.46 * Math.min(1, r / 3)),
        )
      else if (id === 'Flora') {
        q.multiplyScalar(0.16)
        q.y += r * 0.4
      } else if (leaf || id === 'Bush' || id === 'Spire')
        factor = 0.8 + 0.3 * Math.min(1, Math.abs(p.y) * 1.7)
      if (tracedLeaf) side = (p.x * axis.z - p.z * axis.x) / maxR
      rgb.push(
        Math.min(1, c.r * (0.76 + 0.24 * factor) + tint * 0.36),
        Math.min(1, c.g * factor + tint * 0.45),
        Math.min(1, c.b * factor + tint),
      )
      rest.push(...q)
      motion.push(
        /^(Ivy|Fan|Bush|Spire|Flora|G0\d)$/.test(id) ? 0.028 * Math.min(1, Math.abs(p.y) * 1.3) : 0,
        layer,
      )
      ink.push(cat, k, side)
    }
    for (const [key, arr, size] of [
      ['pigment', rgb, 3],
      ['rest', rest, 3],
      ['motion', motion, 2],
      ['detail', ink, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, size))
    ;(sets[slot] ??= []).push(g)
    m.geometry.dispose()
    m.material.dispose()
  })
  return Object.fromEntries(Object.entries(sets).map(([slot, gs]) => [slot, combine(gs)]))
}
export function place(g, mat) {
  const out = g.clone().applyMatrix4(mat)
  out.attributes.rest.applyMatrix4(mat)
  return out
}
export function matrix(x = 0, y = 0, z = 0, angle = 0, s = 1, rx = 0, rz = 0) {
  return new T.Matrix4().compose(
    v().set(x, y, z),
    new T.Quaternion().setFromEuler(new T.Euler(rx, angle, rz, 'YXZ')),
    Array.isArray(s) ? v().fromArray(s) : v().setScalar(s),
  )
}
