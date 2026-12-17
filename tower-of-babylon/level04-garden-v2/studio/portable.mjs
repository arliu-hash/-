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
  if (name === 'index.html') {
    // Each offline entry contains the whole game. No server or query string required.
    if (!html.includes('data-planting="free"')) throw Error('Missing default planting mode')
    writeFileSync('portable/B-Free.html', html)
    writeFileSync(
      'portable/A-Seed.html',
      html
        .replace('data-planting="free"', 'data-planting="seed"')
        .replace(
          '在花园里按住任意一点拖动。试试让花破土而出，在水里荡开涟漪，或从居民的衣袖上长出来。',
          '按住金色种子向上拖动。',
        ),
    )
  }
}
copyFileSync('public/assets/Fell-OFL.txt', 'portable/Fell-OFL.txt')
copyFileSync('node_modules/three/LICENSE', 'portable/Three-LICENSE.txt')

copyFileSync('public/assets/ProjectFlowerbed-LICENSE.txt', 'portable/ProjectFlowerbed-LICENSE.txt')
