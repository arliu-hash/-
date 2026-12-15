import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import validator from 'gltf-validator'
import { createHash } from 'node:crypto'
const stats = {},
  errors = []
for (const name of fs
  .readdirSync('models')
  .filter((x) => x.endsWith('.forma'))
  .sort()) {
  const key = name.replace('.forma', ''),
    out = 'src/models/' + key + '.glb'
  const input = fs.readFileSync('models/' + name)
  const r = spawnSync(
    process.execPath,
    ['node_modules/forma-3d/bin/forma.mjs', 'eval', '--scene', '--strict', '--out', out],
    { encoding: 'utf8', input, maxBuffer: 50000000 },
  )
  if (r.status !== 0) {
    console.log('FAIL', key, r.stderr.slice(0, 230), r.stdout.slice(0, 70))
    errors.push(key)
    continue
  }
  const bytes = fs.readFileSync(out),
    check = await validator.validateBytes(new Uint8Array(bytes))
  const parts = (r.stdout.match(/WT=ok NM=0/g) || []).length
  stats[key] = {
    parts,
    tris: check.info.totalTriangleCount,
    bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    errors: check.issues.numErrors,
    warnings: check.issues.numWarnings,
  }
  console.log(
    key,
    parts,
    check.info.totalTriangleCount,
    check.issues.numErrors,
    check.issues.numWarnings,
  )
  if (check.issues.numErrors || !parts) errors.push(key)
}
fs.writeFileSync('docs/forma-report.json', JSON.stringify(stats, null, 2))
if (errors.length) throw Error(errors.join())
