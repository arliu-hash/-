import { build } from 'vite'
import fs from 'node:fs'
import { resolve } from 'node:path'
await build({
  base: './',
  build: { outDir: 'dist-game', rollupOptions: { input: resolve('play.html') }, chunkSizeWarningLimit: 9000 },
})
const read = (f) => fs.readFileSync('dist-game/' + f, 'utf8')
const html = read('play.html')
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,
    (_, file) => '<style>' + read(file) + '</style>',
  )
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) => '<script type="module">' + read(file).replaceAll('</script', '<\\/script') + '</script>',
  )
if (html.includes('./assets/')) throw Error('External game files still referenced')
fs.writeFileSync('Play-VI.html', html)
