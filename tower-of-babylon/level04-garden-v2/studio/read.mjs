import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
import { prepareModel } from '../src/models/pack.js'
export async function readKit(mobile = false, record = true) {
  const kit = {},
    report = JSON.parse(fs.readFileSync('docs/forma-report.json'))
  for (const id in report) {
    const glb = await new GLTFLoader().parseAsync(
      Uint8Array.from(fs.readFileSync('src/models/' + id + '.glb')).buffer,
      '',
    )
    kit[id] = prepareModel(glb.scene, id, mobile)
    report[id][mobile ? 'runtimeTriangles' : 'expandedTriangles'] = Object.values(kit[id]).reduce(
      (a, g) => a + g.index.count / 3,
      0,
    )
  }
  if (record) fs.writeFileSync('docs/forma-report.json', JSON.stringify(report, null, 2))
  return kit
}
