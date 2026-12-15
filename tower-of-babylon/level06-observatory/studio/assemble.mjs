// Assembly only. Geometry always comes from a validated Forma export.
import fs from 'node:fs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import validator from 'gltf-validator'
const report = JSON.parse(fs.readFileSync('docs/forma-report.json')),
  kit = {}
const stone = new T.MeshStandardMaterial({ name: 'Mineral', vertexColors: true, roughness: 0.79 })
const gold = new T.MeshStandardMaterial({
  name: 'Metal',
  vertexColors: true,
  roughness: 0.35,
  metalness: 0.39,
})
for (const id of Object.keys(report)) {
  let raw = fs.readFileSync('src/models/' + id + '.glb'),
    src = (await new GLTFLoader().parseAsync(Uint8Array.from(raw).buffer, '')).scene
  src.updateMatrixWorld()
  const bins = {},
    root = new T.Group()
  src.traverse((o) => {
    if (!o.isMesh) return
    let slot = o.parent.name
    if (
      ![
        'Rod',
        'LastPier',
        'Flag',
        'Optic',
        'Flame',
        'Globe',
        'Tower',
        'Town',
        'Echo',
        'Dust',
        'Drop',
        'Bob',
        'Arm',
        'Left',
        'Right',
        'Gnomon',
        'Inlay',
        'Relief',
        'Lamassu',
        'Road',
        'Track',
        'Bead',
        'Rim',
        'Columns',
      ].includes(slot)
    )
      slot = 'Body'
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld)
    if (!g.attributes.normal) g.computeVertexNormals()
    let col = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < col.length; i += 3) o.material.color.toArray(col, i)
    g.setAttribute('color', new T.BufferAttribute(col, 3))
    const key = slot + (o.material.metalness > 0.1 ? '_Metal' : '_Mineral')
    ;(bins[key] ??= []).push(g)
  })
  let count = 0
  for (const [key, gs] of Object.entries(bins)) {
    let g = mergeGeometries(gs)
    let o = new T.Mesh(g, key.endsWith('Metal') ? gold : stone)
    o.name = id + '_' + key
    o.userData.source = id + '.forma'
    root.add(o)
    count += g.index.count / 3
  }
  report[id].expanded = count
  kit[id] = root
}
const rad = Math.PI / 180,
  sin = (a) => Math.sin(rad * a),
  cos = (a) => Math.cos(rad * a)
const counter = {}
function put(parent, id, x = 0, y = 0, z = 0, az = 0, tilt = 0, bank = 0, scale = 1, label) {
  let root = kit[id]?.clone() || new T.Group()
  counter[id] = (counter[id] || 0) + 1
  root.name = label || id + '_' + String(counter[id]).padStart(2, '0')
  root.position.set(x, z, -y)
  root.rotation.set(tilt * rad, az * rad, -bank * rad, 'YXZ')
  root.scale.setScalar(scale)
  parent.add(root)
  return root
}
const main = new T.Scene(),
  district = put(main, 'VI', 0, 0, 0, 0, 0, 0, 1, 'Observatory')
const court = put(district, 'Court'),
  gate = put(district, 'Gate', 0, -13.32),
  sky = put(main, 'Sky'),
  walk = put(district, 'Ascent')
put(court, 'A05')
put(court, 'A06')
put(court, 'Gallery')
for (const a of [0, 120, 240]) put(court, 'A08', 6 * sin(a), -6 * cos(a), 0, a)
for (let a of [30, 60, 90, 120, 210, 240, 270, 300]) {
  const bay = put(court, 'A04', 13.5 * sin(a), -13.5 * cos(a), 0, a)
  if (a !== 300) bay.remove(...bay.children.filter((x) => x.name.includes('LastPier')))
}
for (const a of [150, 210]) {
  let pier = put(court, 'A09', 13.5 * sin(a), -13.5 * cos(a), 0, a)
  if (a === 210) {
    pier.scale.x = -1
    const next = court.children.find((o) => o.name === 'A04_05')
    next.remove(...next.children.filter((o) => o.name.includes('Columns')))
    put(court, 'A03', 13.5 * sin(225), -13.5 * cos(225), 0, 225)
  }
}
for (const s of [-1, 1]) {
  put(court, 'A10', s * 16.4, 16.3, s > 0 ? 11 : 10, 26 * s)
  for (let i = 0; i < 4; i++)
    put(
      court,
      'A12',
      s * (9.9 - i * 1.35),
      9 + i * 0.89,
      4.63 + i * 0.39 + sin(i * 141),
      i * 27,
      i * 17,
      i * 19,
      0.81 - i * 0.09,
    )
}
put(gate, 'A02')
for (const k of [-1, 1]) {
  for (const side of [-1, 1]) {
    put(gate, 'D08', k * 2.8, side * 0.693, 2.29, side > 0 ? 180 : 0).scale.x = k * side
    put(gate, 'D11', k * 1.92, side * 0.8, 1.52, side > 0 ? 180 : 0)
  }
  put(gate, 'D12', k * 3.58, 0.79, 5.9, 0, 0, 0, 0.87).scale.x = k * 0.87
}
for (let i = 1; i <= 5; i++) {
  const a = (-i * 6 * 0.34) / 18 / rad
  put(walk, 'A01', -18 + 16.4 * cos(a), 16.4 * sin(a) - 14, -0.9 * i, a)
}
// The alternative exit C12 remains in the kit for portal integration.
{
  const a = -14
  const nook = put(court, 'Library', 12.14 * sin(a), -12.14 * cos(a), 0, a + 180)
  put(nook, 'D06')
  put(nook, 'D03', -0.65, 0.095, 0.905, -12, 12)
  put(nook, 'D04', -0.11, 0, 0.91, 7)
  put(nook, 'D05', -0.07, 0.086, 0.93, -16)
  put(nook, 'D09', 0.66, -0.057, 0.905, 14)
  put(nook, 'D10', 1.27, 0, 0)
  put(nook, 'D01', 0.51, 0.148, 1.222, -14, 0, 0, 0.97)
}
put(court, 'D02', -7.6, 9.6, 0.9)
put(court, 'D06', -7.6, 9.6, 0, 36)
for (const s of [-1, 1]) put(court, 'D07', s * 3.55, -12.46, 5.22)
const machine = put(district, 'Mechanism')
put(machine, 'B01')
for (const s of [-1, 1]) {
  let fork = put(machine, 'Fork', s * 2.3, 0, 0.54, s < 0 ? 180 : 0)
  put(fork, 'B02')
  put(fork, 'B11', 0.907, 0, 2.96, 0, 0, 90)
  const stub = put(fork, 'B04', 0.75, 0, 2.96)
  const rod = stub.children.find((m) => m.name.includes('_Rod'))
  // Normalize the telescopic pivot at the housing edge x=-.29, retract on the reveal pose.
  rod.geometry = rod.geometry.clone().translate(0.29, 0, 0)
  rod.position.x = -0.29
  rod.scale.x = 0.13
  put(fork, 'B09', 1.029, 0, 2.96, 0, 0, 90, 1, 'Wheel' + (s > 0 ? 'R' : 'L'))
  put(fork, 'B10', 1.029, 0, 2.56, 0, 0, 90, 1, 'Pinion' + (s > 0 ? 'R' : 'L')).rotateY(15 * rad)
  put(fork, 'B12', 1.094, 0, 2.96, 0, 0, 90)
}
// Hoop children spin about their own local Y axis. Azimuth and tilt stay fixed.
function orbit(id, name, az, tilt) {
  const mount = put(machine, 'Axis', 0, 0, 3.5, az, tilt)
  return put(mount, id, 0, 0, 0, 0, 0, 0, 1, name)
}
orbit('B03', 'Meridian', 0, 76)
const sun = orbit('B05', 'Sun', -11, 39)
put(sun, 'B14', -1.13, 1.654, 0.053, 7, -39, 0, 1.34)
const moon = orbit('B06', 'Moon', 7, -39)
put(moon, 'B15', 1.239, -1.25, 0, 0, 0, 0, 1.28)
const stars = orbit('B07', 'Stars', -66, 86)
for (let j = 0; j < 24; j++) put(stars, 'B13', 0, 0, 0, j * 15)
for (let j = 0; j < 4; j++) {
  const a = 7.5 + j * 90
  put(stars, 'B16', 2.57 * sin(a), -2.57 * cos(a), 0, a)
}
orbit('B08', 'Index', 32, 63)
put(machine, 'C11', 0, 0, 3.5, 0, 0, 0, 1, 'Microcosm')
// A separate sky file keeps framing and bounding boxes of the playable geometry useful.
put(sky, 'C02', 38, 48, 26, 0, 0, 0, 14)
put(sky, 'C01', -47, -27, 16, 123, 0, 0, 5)
put(sky, 'C03', -38, 32, 22, 0, -15, -12, 4.3)
put(sky, 'C10', -38, 32, 22, 12, 0, -21, 0.85)
put(sky, 'C09', -19, 39, 21, 0, 0, 0, 2)
for (let i = 0; i < 5; i++) {
  let a = i * 72 + 14
  put(sky, 'A11', 36 * sin(a), -36 * cos(a), -7 + 5 * sin(72 * i), a, 0, 0, 0.55 + 0.32 * cos(a))
  put(sky, 'C04', 25 * sin(a + 8), -25 * cos(a + 8), 6 + 6 * cos(79 * i), a, 0, i * 31)
}
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const manifest = {}
async function exportGLB(file, root) {
  const out = await new GLTFExporter().parseAsync(root, { binary: true, trs: true })
  const result = await validator.validateBytes(new Uint8Array(out))
  let triangles = 0,
    nodes = 0
  root.traverseVisible((o) => {
    if (o.isMesh) {
      triangles += o.geometry.index.count / 3
      nodes++
    }
  })
  console.log(file, triangles, nodes, out.byteLength, result.issues.numErrors, result.issues.numWarnings)
  if (result.issues.numErrors) throw Error(JSON.stringify(result.issues.messages.slice(0, 2)))
  fs.writeFileSync('models/' + file + '.glb', new Uint8Array(out))
  manifest[file] = {
    triangles,
    nodes,
    bytes: out.byteLength,
    errors: result.issues.numErrors,
    warnings: result.issues.numWarnings,
  }
}
await exportGLB('Observatory', district)
await exportGLB('Armillary', machine)
const portal = gate.clone()
portal.position.set(0, 0, 0)
await exportGLB('Portal', portal)
const approach = district.clone()
approach.traverse((o) => {
  if (['Index', 'Microcosm'].includes(o.name)) o.visible = false
  if (o.name.includes('B04_Rod')) o.scale.x = 1
})
await exportGLB('Arrival', approach)
await exportGLB('Sky', sky)
await exportGLB('Babylon-VI', main)
fs.writeFileSync('docs/assembly.json', JSON.stringify(manifest, null, 2))
fs.writeFileSync('docs/forma-report.json', JSON.stringify(report, null, 2))
