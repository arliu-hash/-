import * as T from 'three'
import { visibleInstances } from '../scene/visibility.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// The GLB is the closed, editable asset. Draw only the outer face of each
// Forma sheet, with a two-sided material. Retain source-space coordinates for ink.
export function flatten(root, only) {
  const positions = [],
    colors = [],
    indices = []
  root.updateMatrixWorld(true)
  const v = new T.Vector3()
  root.traverse((o) => {
    if (!o.isMesh || (only && !only(o))) return
    const g = o.geometry,
      ix = g.index.array,
      n = Number(o.name.match(/^Panel(\d+)_/)[1])
    if (12 * n > ix.length) throw Error('Forma panel grid changed: ' + o.name)
    const dye = o.material.color.clone().convertLinearToSRGB()
    const lut = new Map()
    const addIndex = (id) => {
      if (!lut.has(id)) {
        v.fromBufferAttribute(g.attributes.position, id).applyMatrix4(o.matrixWorld)
        lut.set(id, positions.length / 3)
        positions.push(...v)
        colors.push(dye.r, dye.g, dye.b)
      }
      indices.push(lut.get(id))
    }
    for (let j = 0; j < (n ? 12 * n : ix.length); j++) if (!n || j % 12 < 6) addIndex(ix[j])
    if (!only) {
      g.dispose()
      o.material.dispose()
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('dye', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeBoundingSphere()
  return g
}
export function addForm(kit, id, root) {
  if (id === 'Dawn') kit.Petal = flatten(root, (o) => o.name === 'Panel8_0')
  kit[id] = flatten(root)
}
export async function loadScenery() {
  const loader = new GLTFLoader()
  const files = import.meta.glob('./*.glb', { query: '?url&inline', import: 'default', eager: true })
  const kit = {}
  await Promise.all(
    Object.entries(files).map(async ([key, url]) => {
      const id = key.slice(2, -4)
      const root = (await loader.loadAsync(url)).scene
      addForm(kit, id, root)
    }),
  )
  return kit
}

// All plantings use a single material and draw. Keep contiguous index spans so
// hiding a bed or reducing headset detail never requires another vertex upload.
export function arrangements(models, material) {
  const placed = [],
    local = [],
    tint = [],
    anchors = [],
    styles = [],
    indices = [],
    groups = []
  const v = new T.Vector3(),
    q = new T.Quaternion(),
    rot = new T.Euler()
  function place(id, x, y, z, yaw = 0, scale = 1, variant = 0, link = 0, lod = 0) {
    const g = models[id],
      { position, dye } = g.attributes,
      base = placed.length / 3
    const type = ['Shield', 'Dawn', 'CascadeVine', 'Torch', 'Silk', 'Chime'].indexOf(id)
    const first = indices.length
    q.setFromEuler(rot.set(0, yaw, 0))
    const phase = x * 12.41 + z * 3.71 + y * 0.49 + scale
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      local.push(...v)
      v.multiplyScalar(scale).applyQuaternion(q)
      placed.push(...v)
      anchors.push(x, y, z)
      styles.push(type, variant, phase, link)
      tint.push(dye.getX(i), dye.getY(i), dye.getZ(i))
    }
    for (const i of g.index.array) indices.push(base + i)
    const sphere = g.boundingSphere.clone()
    sphere.center
      .multiplyScalar(scale)
      .applyQuaternion(q)
      .add(v.set(x, y, z))
    sphere.radius = sphere.radius * scale + 0.31
    groups.push({ first, end: indices.length, sphere, lod, link })
  }
  function build() {
    const geo = new T.BufferGeometry()
    for (const [name, a, size] of [
      ['position', placed, 3],
      ['source', local, 3],
      ['anchor', anchors, 3],
      ['info', styles, 4],
      ['dye', tint, 3],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(a, size))
    geo.setIndex(indices)
    const all = geo.index.array.slice()
    geo.index.setUsage(T.DynamicDrawUsage)
    const obj = new T.Mesh(geo, material)
    obj.name = 'Garden_Weaving'
    obj.frustumCulled = false
    const visibility = visibleInstances()
    const previous = []
    const cull = (camera, xr) => {
      visibility.set(camera, xr)
      let offset = 0,
        slot = 0,
        dirty = false
      for (const block of groups) {
        const { first, end, sphere, lod, link } = block
        if (!link && !visibility.sees(sphere)) continue
        if (xr && lod && (lod === 2 || (!link && visibility.eye.distanceToSquared(sphere.center) > 30)))
          continue
        if (previous[slot] !== first || dirty) {
          dirty = true
          geo.index.array.set(all.subarray(first, end), offset)
          previous[slot] = first
        }
        offset += end - first
        slot++
      }
      previous.length = slot
      geo.setDrawRange(0, offset)
      if (dirty) geo.index.needsUpdate = true
    }
    return { obj, cull }
  }
  return { place, build }
}
