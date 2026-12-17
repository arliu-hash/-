import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import validator from '../../level04-garden-v2/node_modules/gltf-validator/index.js'
import assert from 'node:assert/strict'
const result = {}
let skinCount = 0,
  clips = 0
for (let dir of ['../level04-garden-v2', '../level06-observatory']) {
  const root = dir + '/src/life/'
  const { sites } = await import('../' + root + 'sites.js')
  for (const f of readdirSync(root).filter((s) => s.endsWith('.glb'))) {
    const data = readFileSync(root + f)
    const glb = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    const { info, issues } = await validator.validateBytes(new Uint8Array(data))
    assert.equal(issues.numErrors, 0, f)
    assert.equal(issues.numWarnings, 0, f)
    assert.ok(
      sites.some((s) => s[0] === f.slice(0, -4)),
      f + ' missing from level',
    )
    if (glb.skins) {
      assert.equal(glb.skins.length, 1)
      assert.deepEqual(
        glb.animations.map((a) => a.name),
        ['Work', 'Respond'],
      )
      skinCount++
      clips += glb.animations.length
    }
    result[f] = {
      triangles: info.totalTriangleCount,
      errors: issues.numErrors,
      warnings: issues.numWarnings,
      bytes: data.length,
    }
  }
}
assert.equal(skinCount, 11)
assert.equal(clips, 22)
assert.equal(Object.keys(result).length, 23)
writeFileSync('checks/glb.json', JSON.stringify(result, null, 2))
console.log('Verified', Object.keys(result).length, 'GLBs,', skinCount, 'skins,', clips, 'clips')
