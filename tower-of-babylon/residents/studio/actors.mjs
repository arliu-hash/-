// Keep exact sRGB palette and hand-authored lighting normals while simplifying silhouettes.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const get = createRequire(import.meta.url)
const lib = resolve(existsSync('node_modules/three') ? 'node_modules' : '../level04-garden-v2/node_modules')
const load = (p) => import(pathToFileURL(resolve(lib, 'three', p)))
const T = await load('build/three.module.js')
const { MeshoptSimplifier: opt } = await load('examples/jsm/libs/meshopt_simplifier.module.js')
const { GLTFLoader } = await load('examples/jsm/loaders/GLTFLoader.js')
const { GLTFExporter } = await load('examples/jsm/exporters/GLTFExporter.js')
const { mergeGeometries } = await load('examples/jsm/utils/BufferGeometryUtils.js')
const validator = get(resolve(lib, 'gltf-validator'))
await opt.ready
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const palette = new T.MeshStandardMaterial({
  name: 'Field pigment',
  vertexColors: true,
  roughness: 0.78,
  metalness: 0,
})
const scene = new T.Scene(),
  stats = {}
function simplify(mesh) {
  const g = mesh.geometry,
    { position, normal, color } = g.attributes,
    ids = g.index.array
  const pct = /Portrait|Dove|Head|FoldedHands/.test(mesh.name) ? 0.51 : 0.29
  const [indices] = opt.simplifyWithAttributes(
    ids,
    position.array,
    3,
    normal.array,
    3,
    [0.002, 0.002, 0.002],
    null,
    3 * Math.round((pct * ids.length) / 3),
    0.011,
    ['Permissive'],
  )
  const [map, n] = opt.compactMesh(indices)
  const geo = new T.BufferGeometry()
  geo.setIndex(new T.BufferAttribute(indices, 1))
  for (const [key, attr] of Object.entries({ position, normal, color })) {
    const l = attr.itemSize
    const dst = new attr.array.constructor(l * n)
    for (let i = 0; i < map.length; i++)
      if (map[i] < n) dst.set(attr.array.subarray(i * l, i * l + l), map[i] * l)
    geo.setAttribute(key, new T.BufferAttribute(dst, l, attr.normalized))
  }
  return geo
}

// Joint coordinates in centimetres, observed on the actual Forma editions. +Z faces the viewer.
// The costumes are in a working pose. Keep the props in the correct palm space at bind time.
const jointSets = {
  Cultivator: [
    [
      [-17, 136, 0],
      [-22, 104, 0],
      [-23, 81, 5],
    ],
    [
      [17, 136, 0],
      [22, 104, 0],
      [23, 81, 5],
    ],
  ],
  AnimalKeeper: [
    [
      [-17, 134, 0],
      [-21, 99, 3],
      [-9, 98, 19],
    ],
    [
      [17, 134, 0],
      [21, 99, 3],
      [9, 98, 19],
    ],
  ],
  WaterTender: [
    [
      [-17, 136, 0],
      [-22, 104, 0],
      [-23, 77, 4],
    ],
    [
      [17, 136, 0],
      [22, 104, 0],
      [22, 81, 7],
    ],
  ],
  WaderKeeper: [
    [
      [-17, 134, 0],
      [-20, 98, 12],
      [-7, 115, 21],
    ],
    [
      [17, 134, 0],
      [20, 98, 12],
      [7, 115, 21],
    ],
  ],
  Artisan: [
    [
      [-13, 137, 12],
      [-28, 117, 16],
      [-9, 106, 20],
    ],
    [
      [12, 137, -11],
      [20, 117, -10],
      [29, 141, -7],
    ],
  ],
  Mason: [
    [
      [-20, 134, -1],
      [-30, 108, 13],
      [-37, 86, 25],
    ],
    [
      [20, 134, -1],
      [30, 108, 2],
      [37, 86, 5],
    ],
  ],
  Surveyor: [
    [
      [-13, 146, -12],
      [-14, 115, -15],
      [-28, 132, -6],
    ],
    [
      [13, 146, 12],
      [14, 115, 15],
      [-14, 128, 21],
    ],
  ],
}
const V = (...p) => new T.Vector3(...p),
  s = T.MathUtils.smoothstep,
  rad = Math.PI / 180
function rig(id) {
  const bones = [],
    names = {},
    pivots = {}
  function joint(name, par, ...pos) {
    const b = new T.Bone()
    b.name = id + '_' + name
    names[name] = bones.length
    const pivot = (pivots[name] = V(...pos).multiplyScalar(0.01))
    b.position.copy(pivot)
    if (par) {
      b.position.sub(pivots[par])
      bones[names[par]].add(b)
    }
    bones.push(b)
  }
  joint('Root', null, 0, 0, 0)
  const arms = jointSets[id]
  if (arms) {
    joint('Pelvis', 'Root', 0, 91, 0)
    joint('Spine', 'Pelvis', 0, 100, 0)
    joint('Chest', 'Spine', 0, 127, 0)
    joint('Neck', 'Chest', id === 'Surveyor' ? -6 : 0, 148, 0)
    joint('Head', 'Neck', id === 'Surveyor' ? -11 : 0, 156, 0)
    for (let i = 0; i < 2; i++) {
      let sign = i ? 1 : -1,
        side = i ? 'L' : 'R',
        [a, b, c] = arms[i]
      joint('Upper' + side, 'Chest', ...a)
      joint('Elbow' + side, 'Upper' + side, ...b)
      joint('Hand' + side, 'Elbow' + side, ...c)
      joint('Thigh' + side, 'Pelvis', sign * 9, 89, 0)
      joint('Knee' + side, 'Thigh' + side, sign * (id === 'Mason' ? 18 : 10), 47, 0)
      joint('Foot' + side, 'Knee' + side, sign * (id === 'Mason' ? 22 : 11), 9, 0)
    }
    if (id === 'AnimalKeeper') {
      joint('Tray', 'Spine', 0, 99, 8)
      joint('Dove', 'Tray', 0, 104, 21)
      joint('Bill', 'Dove', -3, 113, 21)
    }
    if (id === 'WaderKeeper') joint('Prayer', 'Chest', 0, 100, 9)
    if (id === 'Artisan') joint('Caliper', 'Chest', -17, 134, -6)
    if (id === 'Mason') joint('Gantry', 'Chest', -33, 139, 15)
  } else if (id === 'Walker') {
    joint('Shell', 'Root', 0, 118, 0)
    joint('Visor', 'Shell', -32, 125, 0)
    joint('Heron', 'Shell', 11, 150, 0)
  } else {
    joint('Body', 'Root', 0, id === 'Kid' ? 17 : 23, 0)
    joint('Neck', 'Body', id === 'Kid' ? -8 : -6, id === 'Kid' ? 22 : 29, 0)
    joint(
      'Head',
      'Neck',
      id === 'Kid' ? -12 : id === 'Grazing' ? -16 : -6,
      id === 'Kid' ? 29 : id === 'Grazing' ? 21 : 39,
      0,
    )
  }
  function classify(g, x, y, z) {
    const side = x < 0 ? 'R' : 'L',
      a = Math.abs(x)
    if (id === 'Walker') {
      if (g.includes('Leg')) return 'Root'
      return { Sensor: 'Visor', PerchedBird: 'Heron' }[g] || 'Shell'
    }
    if (!arms) {
      if (id === 'Kid' && g === 'GoatHead') return 'Head'
      const j = id === 'Kid' ? 24 : 31
      if (id === 'Grazing' && x < -7) return ['Neck', 'Head', s(-x, 9, 15)]
      if (y < j - 4) return ['Root', 'Body', s(y, j - 11, j - 4)]
      if (y < j + 3) return ['Body', 'Neck', s(y, j - 3, j + 3)]
      return ['Neck', 'Head', s(y, j + 3, j + 8)]
    }
    if (/Portrait|FanCap|Headdress|Porcelain/.test(g)) return y < 149 ? 'Neck' : 'Head'
    if (/Winding|Veil|PetalHood|EarBalance/.test(g)) return ['Chest', 'Head', s(y, 126, 153)]
    if (g === 'RushBasket' || g === 'Probe') return 'HandL'
    if (g === 'HandHoe') return 'HandR'
    if (g === 'Dove') return y < 111 ? 'Dove' : ['Dove', 'Bill', s(y, 111, 115)]
    if (g === 'Offering') return a < 16 || z > 13 ? 'Tray' : ['Elbow' + side, 'Tray', s(z, 1, 13)]
    if (g === 'FoldedHands') return 'Prayer'
    if (g === 'Sleeves' && z > 7) return ['Upper' + side, 'Prayer', s(z, 7, 18)]
    if (g === 'Tools') {
      if (id === 'Mason')
        return x < 0 && y > 64 && y < 97 && z > 22
          ? 'HandR'
          : x > 18 && y < 92
            ? 'HandL'
            : x < -22
              ? 'Gantry'
              : 'Chest'
      if (id === 'Artisan') return y > 125 ? 'HandL' : 'Spine'
      return z > 14 && x > -39 ? 'HandL' : 'HandR'
    }
    if (g === 'Equipment' && id === 'Artisan' && x < -19) return ['Chest', 'Caliper', s(-x, 19, 27)]
    if (/WaterEwer|ReedKit|FeedPouch|Satchels/.test(g) || (g === 'Equipment' && id === 'Surveyor'))
      return 'Spine'
    if (g === 'Equipment') return 'Chest'
    if (/Foot|Breeches/.test(g) || (y < 81 && (g === 'Figure' || g === 'Garments' || g === 'Train'))) {
      if (y < 24) return ['Foot' + side, 'Knee' + side, s(y, 9, 24)]
      return ['Knee' + side, 'Thigh' + side, s(y, 40, 54)]
    }
    if (g === 'Figure' && y >= 150) return ['Neck', 'Head', s(y, 150, 159)]
    // Weight bent elbows by projection onto both bones, rather than a horizontal cut.
    const armSide =
      id === 'Surveyor' || id === 'Artisan'
        ? z > 1
          ? id === 'Artisan'
            ? 'R'
            : 'L'
          : id === 'Artisan'
            ? 'L'
            : 'R'
        : side
    if (
      g === 'Arm' ||
      (g === 'Figure' && (a > 16 || z > 15 || z < -13 || (id === 'Artisan' && z > 12 && y < 120))) ||
      (g === 'Garments' &&
        ((id === 'Surveyor' && y > 107 && y < 146 && (a > 17 || z > 16 || z < -16)) ||
          (id === 'Mason' && y > 120 && a > 24)))
    ) {
      const w = V(x, y, z),
        [A, B, C] = arms[armSide === 'R' ? 0 : 1].map((p) => V(...p))
      const d = (a, b, p) => new T.Line3(a, b).closestPointToPoint(p, true, V()).distanceTo(p)
      const u = d(A, B, w),
        v = d(B, C, w),
        k = 'Upper' + armSide,
        m = 'Elbow' + armSide,
        h = 'Hand' + armSide
      if (u < v && w.distanceTo(A) < 14) return ['Chest', k, s(w.distanceTo(A), 1, 14)]
      if (w.distanceTo(C) < 12 || (v < u && w.clone().sub(C).dot(C.clone().sub(B)) >= 0))
        return [m, h, 1 - s(w.distanceTo(C), 2, 12)]
      return [k, m, s(u - v, -7, 7)]
    }
    if (y < 101) return ['Pelvis', 'Spine', s(y, 84, 101)]
    if (y > 144) return ['Chest', 'Neck', s(y, 144, 156)]
    return ['Spine', 'Chest', s(y, 108, 134)]
  }
  function skin(mesh) {
    const geo = simplify(mesh),
      attr = geo.attributes.position,
      tag = mesh.name.split('_')[1]
    const ids = new Uint16Array(attr.count * 4),
      weights = new Float32Array(attr.count * 4)
    // Assign every rigid shell of a tool to one joint, including the stylus and rule.
    const components = new Map(),
      refs = new Map()
    if (tag === 'Tools') {
      const root = (i) => (refs.has(i) ? (refs.set(i, root(refs.get(i))), refs.get(i)) : i)
      const idx = geo.index.array
      for (let j = 0; j < idx.length; j += 3) {
        const a = root(idx[j])
        for (const k of [1, 2]) {
          const other = root(idx[j + k])
          if (a !== other) refs.set(other, a)
        }
      }
      for (let i = 0; i < attr.count; i++) {
        const key = root(i)
        if (!components.has(key)) components.set(key, { sum: V(), count: 0 })
        const r = components.get(key)
        r.sum.add(V().fromBufferAttribute(attr, i))
        r.count++
      }
      for (const r of components.values()) r.sum.multiplyScalar(100 / r.count)
    }
    for (let i = 0; i < attr.count; i++) {
      const r =
        tag === 'Tools'
          ? classify(tag, ...components.get(refs.get(i) ?? i).sum)
          : classify(tag, attr.getX(i) * 100, attr.getY(i) * 100, attr.getZ(i) * 100)
      const [a, b, t] = typeof r === 'string' ? [r, null, 0] : r
      if (names[a] == null || (t && names[b] == null)) throw Error(id + ': ' + r)
      ids[i * 4] = t === 1 ? names[b] : names[a]
      weights[i * 4] = t === 1 ? 1 : 1 - t
      if (t > 0 && t < 1) {
        ids[4 * i + 1] = names[b]
        weights[4 * i + 1] = t
      }
    }
    return geo
      .setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
      .setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  }
  return { bones, names, skin }
}

// Periodic curves with separate beats for working, looking up, and resuming a task.
function clip(id, react) {
  const tracks = [],
    human = jointSets[id],
    duration = react
      ? 2.55
      : {
          Cultivator: 5.3,
          AnimalKeeper: 6.2,
          WaterTender: 5.8,
          WaderKeeper: 7.4,
          Artisan: 4.6,
          Mason: 6.7,
          Surveyor: 5.2,
        }[id] || 3.9
  const keys = {}
  for (let k = 0; k <= 40; k++) {
    const u = k / 40,
      phase = u * 2 * Math.PI
    const beat = (freq = 1, offset = 0) => Math.sin(phase * freq + offset)
    const lift = (a, b) => s(u, a, b)
    const r = react ? lift(0, 0.27) * (1 - lift(0.63, 1)) : 0,
      w = (1 - Math.cos(phase)) * 0.5 * (1 - r)
    const tap = (1 - Math.cos(phase * 2)) * 0.5 * (1 - r),
      breath = beat(1, 0.13)
    const turn = (bone, x, y = 0, z = 0) => {
      ;(keys[bone] ??= []).push(
        ...new T.Quaternion().setFromEuler(new T.Euler(x * rad, y * rad, z * rad, 'YXZ')).toArray(),
      )
    }
    if (human) {
      const look = { Artisan: -30, Mason: -25, Surveyor: 45 }[id] || 14
      turn(
        'Spine',
        0.64 * breath + (id === 'Cultivator' ? 5 * w : id === 'WaterTender' ? 1.7 * w : 0),
        1.5 * beat() - look * 0.21 * r,
        0.7 * beat(1, 0.7),
      )
      turn('Chest', 0.95 * breath - 2 * r, 1.4 * beat(1, 0.7) + look * 0.4 * r, -0.7 * beat(1, 0.7))
      turn('Neck', 1.8 * w - 3 * r, look * 0.24 * r)
      const pitch = { Cultivator: 12, AnimalKeeper: 8, WaterTender: 13, WaderKeeper: 7 }[id]
      if (pitch)
        turn(
          'Head',
          pitch * w - 10 * r + 1.4 * beat(2),
          6 * beat(1, 0.5) + look * 0.69 * r,
          2.4 * beat(1, 0.9),
        )
      else
        turn(
          'Head',
          id === 'Mason' ? -2 : 2 * w,
          5 * beat() + look * 0.66 * r,
          (id === 'Artisan' ? -7 : 7) * w + (id === 'Artisan' ? 9 : -12) * r + 1.6 * beat(2),
        )
    }
    switch (id) {
      case 'Cultivator':
        turn('UpperR', -12 * w - 7 * tap, -5 * w, -3 * w)
        turn('ElbowR', -25 * w - 12 * tap - 13 * r, 4 * beat(1), -4 * w)
        turn('HandR', 23 * tap, 8 * beat(2))
        turn('UpperL', 3 * beat(), 0, 2 * w)
        turn('ElbowL', -5 * w - 2 * r)
        turn('HandL', 3 * w)
        break
      case 'AnimalKeeper':
        turn('Tray', -3 * w - 9 * r, 3 * beat())
        turn('ElbowL', -2 * w - 5 * r)
        turn('ElbowR', -2 * w - 5 * r)
        turn('Dove', 0, 9 * beat(1, 0.4), 10 * tap - 8 * r)
        turn('Bill', 5 * beat(2), 18 * beat(2, 0.8), 18 * tap - 7 * r)
        break
      case 'WaterTender':
        turn('UpperR', -9 * w, 0, -3 * w)
        turn('ElbowR', -35 * w - 17 * r, 8 * w, 14 * w)
        turn('HandR', 6 * beat(), 12 * w)
        turn('UpperL', -4 * tap, 0, 2 * w)
        turn('ElbowL', -6 * tap - 2 * r, 0, 2 * w)
        turn('HandL', 5 * tap, 0, -2 * w)
        break
      case 'WaderKeeper':
        turn('Prayer', -7 * w - 14 * r, 5 * beat(), 3 * tap)
        turn('UpperR', -4 * w - 6 * r)
        turn('UpperL', -4 * w - 6 * r)
        break
      case 'Artisan':
        turn('Caliper', 3 * beat(), 7 * beat(2), 8 * beat(1, 0.7))
        turn('ElbowL', 6 * beat(), 4 * tap, 14 * w - 12 * r)
        turn('HandL', 5 * beat(2), 14 * tap, 8 * beat())
        turn('ElbowR', -4 * beat())
        break
      case 'Mason':
        turn('Gantry', 3 * beat(), 1.5 * beat(2), 1.3 * w)
        turn('UpperL', 6 * tap, 0, 4 * tap)
        turn('ElbowL', 22 * tap + 8 * w, 3 * w, 8 * tap)
        turn('HandL', -9 * tap)
        turn('ElbowR', -9 * w, 3 * beat())
        break
      case 'Surveyor':
        turn('ElbowL', 1.8 * beat(2), 2 * beat(3), 2 * beat(2) + 4 * r)
        turn('HandL', 2 * beat(2), 6 * beat(4), 6 * beat(3) + 9 * r)
        turn('ElbowR', 1 * beat(), 2 * beat(), 1.2 * w)
        break
      case 'Walker':
        turn('Shell', 1.6 * beat(), 1.5 * beat(2), 1.7 * beat())
        turn('Visor', 0, 18 * beat() - 12 * r, 8 * tap)
        turn('Heron', 4 * beat(), 11 * beat(1, 0.9) - 24 * r, 4 * beat(2) - 6 * r)
        break
      default:
        turn('Body', 1.8 * beat(), 1.9 * beat(), 2 * beat(2))
        turn(
          'Neck',
          5 * beat(),
          6 * beat(2),
          (id === 'Grazing' ? -14 : id === 'Kid' ? 19 : 9) * w - 14 * r,
        )
        turn('Head', 6 * beat(2), 18 * beat(1, 0.4), (id === 'Grazing' ? -3 : 12) * tap - 9 * r)
        break
    }
  }
  for (const [name, v] of Object.entries(keys))
    tracks.push(
      new T.QuaternionKeyframeTrack(
        id + '_' + name + '.quaternion',
        Array.from({ length: 41 }, (_, i) => (i * duration) / 40),
        v,
      ),
    )
  return new T.AnimationClip(react ? 'Respond' : 'Work', duration, tracks)
}
const lods = {}
for (const f of readdirSync('rigs/sources')
  .filter((p) => p.endsWith('.glb'))
  .sort()) {
  const id = f.replace(/\.glb$|-VR|^\d+-|-/g, '').replace('VR', '')
  const path =
    (jointSets[id] && /Artisan|Mason|Surveyor/.test(id) ? '../level06-observatory' : '../level04-garden-v2') +
    '/src/life/' +
    id +
    '.glb'
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('rigs/sources/' + f)).buffer,
    '',
  )
  const { skin, bones } = rig(id),
    pieces = []
  scene.updateMatrixWorld(true)
  scene.traverse((m) => {
    if (m.isMesh) {
      m.geometry.applyMatrix4(m.matrixWorld)
      pieces.push(skin(m))
    }
  })
  const model = new T.SkinnedMesh(mergeGeometries(pieces), palette)
  model.name = id
  model.add(bones[0])
  model.updateMatrixWorld(true)
  model.bind(new T.Skeleton(bones))
  const clips = [clip(id, false), clip(id, true)]
  const bytes = new Uint8Array(
    await new GLTFExporter().parseAsync(model, { binary: true, trs: true, animations: clips }),
  )
  const { info, issues } = await validator.validateBytes(bytes)
  if (issues.numErrors || issues.numWarnings) console.log(issues.messages.slice(0, 2))
  if (issues.numErrors) throw Error(f)
  const loaded = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const obj = loaded.scene.getObjectByName(id),
    mixer = new T.AnimationMixer(loaded.scene)
  // Bake an alternate index stream. The far edition reuses all vertex, skin and morph data.
  const geo = obj.geometry,
    attr = geo.attributes.position
  const [light] = opt.simplifyWithAttributes(
    geo.index.array,
    attr.array,
    3,
    geo.attributes.normal.array,
    3,
    [0.002, 0.002, 0.002],
    null,
    3 * Math.floor((geo.index.count * 0.415) / 3),
    0.016,
    ['Permissive'],
  )
  const dir = path.slice(0, path.lastIndexOf('/'))
  if (attr.count > 65535 || Math.max(...light) >= attr.count) throw Error('Invalid far skin')
  ;(lods[dir] ??= {})[id] = Buffer.from(new Uint16Array(light).buffer).toString('base64')
  const sample = (t) => {
    mixer.setTime(t)
    loaded.scene.updateMatrixWorld(true)
    return Array.from({ length: attr.count }, (_, i) => obj.getVertexPosition(i, V()))
  }
  const motions = loaded.animations.map((a) => {
    mixer.stopAllAction()
    mixer.clipAction(a).play()
    const initial = sample(0),
      extent = (t) =>
        sample(t).reduce(
          (out, p, i) => {
            let d = p.distanceTo(initial[i]) * 100
            out.max = Math.max(out.max, d)
            if (
              attr.getY(i) < 0.055 &&
              !(id === 'Grazing' && attr.getX(i) < -0.14) &&
              !(id === 'WaterTender' && attr.getX(i) > 0.19)
            )
              out.foot = Math.max(out.foot, d)
            return out
          },
          { max: 0, foot: 0 },
        )
    let results = [0.23, 0.44, 0.64, 0.82].map((t) => extent(a.duration * t))
    let max = Math.max(...results.map((r) => r.max)),
      foot = Math.max(...results.map((r) => r.foot))
    if (!(max > 0.15 && max < 75 && foot < 0.15 && extent(a.duration - 0.00001).max < 0.1))
      throw Error([id, a.name, max, foot])
    return {
      clip: a.name,
      seconds: +a.duration.toFixed(2),
      tracks: a.tracks.length,
      maxCm: +max.toFixed(3),
      footDriftCm: +foot.toFixed(4),
    }
  })
  stats[id] = {
    farTriangles: light.length / 3,
    triangles: info.totalTriangleCount,
    bones: bones.length,
    errors: issues.numErrors,
    warnings: issues.numWarnings,
    motions,
  }
  console.log(
    id,
    stats[id].triangles,
    motions.map((m) => m.maxCm),
  )
  writeFileSync(path, bytes)
}
for (const [dir, data] of Object.entries(lods))
  writeFileSync(dir + '/distance.json', JSON.stringify(data))
writeFileSync('checks/rigs.json', JSON.stringify(stats, null, 2))
