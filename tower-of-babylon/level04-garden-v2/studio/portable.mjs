import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
mkdirSync('portable', { recursive: true })
const text = (src) => readFileSync('dist/' + src, 'utf8')
const font = readFileSync('public/assets/fell.ttf').toString('base64')
for (const name of ['index.html', 'gallery.html']) {
  const html = text(name)
    .replace(
      /<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,
      (_, path) =>
        '<script type="module">' + text(path).replaceAll('</script', '<\\/script') + '</script>',
    )
    .replace(
      /<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
      (_, path) =>
        '<style>' +
        text(path).replace(/url\([^)]*fell.ttf[^)]*\)/g, 'url(data:font/ttf;base64,' + font + ')') +
        '</style>',
    )
  writeFileSync('portable/' + name, html)
}
copyFileSync('public/assets/Fell-OFL.txt', 'portable/Fell-OFL.txt')
copyFileSync('node_modules/three/LICENSE', 'portable/Three-LICENSE.txt')

copyFileSync('public/assets/ProjectFlowerbed-LICENSE.txt', 'portable/ProjectFlowerbed-LICENSE.txt')
