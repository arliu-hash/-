import { MeshoptSimplifier as meshopt } from 'three/addons/libs/meshopt_simplifier.module.js'

// Preserve the editable GLB and gallery. The game uses reduced draw indices,
// with boundaries protected by the original pigment. Never decimate posed skins.
const budgets = {
  A01: 0.39,
  A02: 0.68,
  A09: 0.75,
  A10: 0.74,
  // Keep the hanging pollen filaments and the ten taproots at full resolution.
  B03: 0.52,
  Court: 0.34,
  P01: 0.72,
  P02: 0.39,
  P03: 0.36,
  P04: 0.45,
  W01: 0.61,
  Ivy: 0.65,
  Fan: 0.71,
  Bush: 0.73,
  G01: 0.61,
  G02: 0.66,
  G03: 0.78,
  G05: 0.74,
  Spire: 0.73,
  Ring: 0.54,
}
export async function gameGeometry(kit) {
  if (!meshopt.supported) return
  await meshopt.ready
  for (const [key, fraction] of Object.entries(budgets)) {
    const g = kit[key].body
    const { position, pigment } = g.attributes
    const [indices] = meshopt.simplifyWithAttributes(
      g.index.array,
      position.array,
      3,
      pigment.array,
      3,
      [0.28, 0.28, 0.28],
      null,
      3 * Math.ceil((fraction * g.index.count) / 3),
      key === 'Court' || key === 'W01' ? 0.0025 : 0.009,
      ['Permissive'],
    )
    g.setIndex(Array.from(indices))
  }
}

// Bake two index spans for static furniture and distant planting. Changing
// presentation mode only adjusts the span. No rebuild on XR session start,
// and no changes to meshes used by the controllers for direct picking.
const headset = {
  Stonework: 0.53,
  Bush_body: 0.55,
  Fan_body: 0.62,
  A06_body: 0.58,
  A07_body: 0.58,
  A08_body: 0.58,
  A02_body: 0.7,
  A10_body: 0.62,
  P03_body: 0.61,
  G01_body: 0.58,
  G02_body: 0.62,
  G03_body: 0.62,
  G05_body: 0.61,
  B10_body: 0.55,
}
export function headsetDetail(scene) {
  const layers = []
  const seen = new Set()
  if (meshopt.supported) {
    scene.traverse((obj) => {
      const ratio = headset[obj.name]
      if (!obj.isMesh || !ratio || obj.isSkinnedMesh) return
      const g = obj.geometry
      if (seen.has(g)) return
      seen.add(g)
      const { position, pigment, color } = g.attributes
      const dye = pigment || color
      const rgb = new Float32Array(3 * position.count)
      for (let i = 0; i < position.count; i++) {
        rgb[3 * i] = dye.getX(i)
        rgb[3 * i + 1] = dye.getY(i)
        rgb[3 * i + 2] = dye.getZ(i)
      }
      const full = g.index.array
      const [small] = meshopt.simplifyWithAttributes(
        full,
        position.array,
        3,
        rgb,
        3,
        [0.26, 0.26, 0.26],
        null,
        3 * Math.ceil((ratio * full.length) / 3),
        obj.name === 'Stonework' ? 0.006 : ['Bush_body', 'Fan_body'].includes(obj.name) ? 0.041 : 0.018,
        ['Permissive'],
      )
      if (!small.length || small.length >= full.length) return
      const both = new full.constructor(full.length + small.length)
      both.set(full)
      both.set(small, full.length)
      g.dispose()
      g.setIndex(new g.index.constructor(both, 1))
      g.setDrawRange(0, full.length)
      layers.push([g, full.length, small.length])
    })
  }
  let using = false
  return (active) => {
    if (!!active === using) return
    using = !!active
    for (const [g, full, reduced] of layers) g.setDrawRange(using ? full : 0, using ? reduced : full)
  }
}
