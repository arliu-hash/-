import { build } from '../../level04-garden-v2/node_modules/esbuild/lib/main.js'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
const data = {}
for (const name of ['../level04-garden-v2', '../level06-observatory']) {
  const root = name + '/src/life/'
  for (const f of readdirSync(root).filter((s) => s.endsWith('.glb')))
    data[f.slice(0, -4)] = readFileSync(root + f).toString('base64')
}
const out = await build({
  entryPoints: ['studio/board.js'],
  format: 'esm',
  bundle: true,
  minify: true,
  write: false,
  nodePaths: [resolve('../level04-garden-v2/node_modules')],
  define: { ASSET_BYTES: JSON.stringify(data) },
})
writeFileSync(
  'Actors.html',
  readFileSync('studio/board.html', 'utf8').replace('/*APP*/', () =>
    out.outputFiles[0].text.replaceAll('</script', '<\\/script'),
  ),
)
