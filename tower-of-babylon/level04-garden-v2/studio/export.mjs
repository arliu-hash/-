// 相同布局下导出完整厚度、可单独变换的模型实例。动画、描线和水波保留在试玩版。
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFileSync, readFileSync } from 'node:fs'
import validator from 'gltf-validator'
import { assemble } from '../src/scene/garden.js'
import { readKit } from './read.mjs'
const scene = new T.Scene()
scene.name = 'IV_Hanging_Garden'
const kit = await readKit()
const paint = new T.MeshStandardMaterial({
  name: 'Ivory and gold',
  vertexColors: true,
  roughness: 0.81,
  side: T.DoubleSide,
})
const water = new T.MeshStandardMaterial({
  name: 'Turquoise water',
  vertexColors: true,
  metalness: 0.14,
  roughness: 0.21,
  side: T.DoubleSide,
})
const { animate } = assemble(
  scene,
  { stone: paint, water, hero: paint, seasonal: paint, light: paint },
  kit,
  { editable: true },
)
animate(0, 1)
const counts = {},
  seen = new Set(),
  tmp = new T.Color()
let triangles = 0,
  instances = 0
scene.traverse((m) => {
  if (!m.isMesh) return
  const g = m.geometry
  const id = m.name.split('_')[0]
  counts[m.name] = (counts[m.name] || 0) + 1
  m.userData.source = id + '.forma'
  m.name += '_' + String(counts[m.name]).padStart(3, '0')
  instances++
  triangles += g.index.count / 3
  if (seen.has(g)) return
  seen.add(g)
  const c = g.attributes.pigment
  for (let j = 0; j < c.count; j++) {
    tmp.fromBufferAttribute(c, j).convertSRGBToLinear()
    c.setXYZ(j, Math.min(1, tmp.r), Math.min(1, tmp.g), Math.min(1, tmp.b))
  }
  g.setAttribute('color', c)
  for (const key of ['rest', 'pigment', 'motion', 'detail']) g.deleteAttribute(key)
  g.computeVertexNormals()
})
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const out = await new GLTFExporter().parseAsync(scene, { binary: true, trs: true })
const report = await validator.validateBytes(new Uint8Array(out))
console.log(
  'Full garden',
  instances,
  'nodes',
  triangles,
  'expanded triangles',
  out.byteLength,
  'bytes',
  report.issues.numErrors,
  'errors',
  report.issues.numWarnings,
  'warnings',
  report.issues.messages.slice(0, 2),
)
if (report.issues.numErrors) throw Error('Invalid GLB')
writeFileSync('models/HangingGarden-V2.glb', new Uint8Array(out))
await readKit(true)
const meta = JSON.parse(readFileSync('docs/base-manifest.json'))
const reportById = JSON.parse(readFileSync('docs/forma-report.json'))
const titles = {
  Bridge: '外梯平台',
  Bud: '远景花冠',
  Bush: '梯田叶丛',
  Cascade: '浮岛飞瀑',
  Court: '水庭铺装',
  Fan: '巨型折扇叶',
  Flora: '梯田花簇',
  Ivy: '垂挂花藤',
  Ring: '日轮花蕊环',
  Spire: '塔柏',
  Ziggurat: '云后神庙',
}
const list = {}
for (const [id, r] of Object.entries(reportById)) {
  list[id] = {
    title: meta[id]?.title || titles[id],
    file: 'src/models/' + id + '.glb',
    source: 'models/' + id + '.forma',
    parts: r.parts,
    triangles: r.expandedTriangles,
    runtimeTriangles: r.runtimeTriangles,
    bytes: r.bytes,
    sha256: r.sha256,
  }
}
writeFileSync('docs/assets.json', JSON.stringify(list, null, 2))
writeFileSync(
  'docs/scene.json',
  JSON.stringify(
    {
      file: 'models/HangingGarden-V2.glb',
      instances,
      triangles,
      counts,
      errors: report.issues.numErrors,
      warnings: report.issues.numWarnings,
    },
    null,
    2,
  ),
)
