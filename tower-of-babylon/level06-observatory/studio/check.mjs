import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import validator from 'gltf-validator'
const json = (f) => JSON.parse(fs.readFileSync('docs/' + f + '.json'))
const assets = json('names'),
  stats = json('forma-report'),
  scene = json('assembly')
const kit = {},
  all = {}
assert.equal(Object.keys(stats).length, 53)
async function read(file, stat) {
  const data = fs.readFileSync(file)
  if (stat.sha256) assert.equal(createHash('sha256').update(data).digest('hex'), stat.sha256)
  let bytes = Uint8Array.from(data)
  const val = await validator.validateBytes(bytes)
  assert.equal(val.issues.numErrors, 0, file)
  assert.equal(val.issues.numWarnings, 0, file)
  const s = (await new GLTFLoader().parseAsync(bytes.buffer, '')).scene
  s.updateMatrixWorld(true)
  let n = 0,
    t = 0
  s.traverse((o) => {
    if (o.isMesh) {
      n++
      assert(o.geometry.attributes.position.array.every(Number.isFinite))
      t += o.geometry.index.count / 3
    }
  })
  assert.equal(t, stat.expanded ?? stat.triangles, file)
  assert.equal(n, stat.parts ?? stat.nodes, file)
  return s
}
for (const key in assets) kit[key] = await read('src/models/' + key + '.glb', stats[key])
for (const key in scene) all[key] = await read('models/' + key + '.glb', scene[key])
const full = all['Babylon-VI']
assert(scene['Babylon-VI'].triangles < 150000)
assert(full.getObjectByName('Microcosm'))
assert(!all.Arrival.getObjectByName('Microcosm'))
for (const name of ['Sun', 'Moon', 'Stars', 'Meridian', 'Index']) {
  const p = full.getObjectByName(name).getWorldPosition(new T.Vector3())
  assert(p.distanceTo(new T.Vector3(0, 3.5, 0)) < 1e-4)
}
for (const s of ['L', 'R']) {
  const origin = (name) => full.getObjectByName(name + s).getWorldPosition(new T.Vector3())
  assert(Math.abs(origin('Wheel').distanceTo(origin('Pinion')) - 0.4) < 0.00001)
}
const cast = (root, from, dir, far) =>
  new T.Raycaster(new T.Vector3(...from), new T.Vector3(...dir), 0, far).intersectObject(root, true)
for (const x of [-1.4, 0, 1.4])
  for (const h of [0.12, 1.6, 2.25]) {
    assert.equal(cast(all.Portal, [x, h, 2], [0, 0, -1], 4).length, 0, 'blocked portal')
  }
assert(cast(all.Portal, [2.55, 1.6, 2], [0, 0, -1], 4).length)
for (const a of [0, 120, 240]) {
  const t = (a * Math.PI) / 180
  for (let i = 0; i <= 132; i++) {
    const r = 5.25 + i * 0.05
    const hits = cast(full, [r * Math.sin(t), 0.25, r * Math.cos(t)], [0, -1, 0], 0.3)
    assert(hits.length, 'Bridge gap at ' + a + ' / ' + r)
  }
}
console.log(
  'Checked 53 modules, 6 assemblies, portal aperture, 5 common centres, 2 gear pairs and 399 deck samples.',
)
