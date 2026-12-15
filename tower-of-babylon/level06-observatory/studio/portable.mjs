import fs from 'node:fs'
const html = fs
  .readFileSync('dist/index.html', 'utf8')
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">' +
      fs.readFileSync('dist/' + file, 'utf8').replaceAll('</script', '<\\/script') +
      '</script>',
  )
fs.writeFileSync('Observatory.html', html)
fs.copyFileSync('node_modules/three/LICENSE', 'docs/Three-LICENSE.txt')
