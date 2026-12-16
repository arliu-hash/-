const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
async function open() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, offline: true })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 2000))
    }
  })
  async function load(l) {
    await page.goto(
      pathToFileURL(
        l === 4 ? '../level04-garden-v2/portable/index.html' : '../level06-observatory/Play-VI.html',
      ).href + '?review=1',
    )
    await page.waitForFunction((n) => (n === 4 ? !!window.garden : !!window.reviewVI), l, {
      timeout: 18000,
    })
    await page.waitForTimeout(530)
  }
  const shot = async (name) =>
    page.screenshot({ path: 'previews/' + name + '.jpg', type: 'jpeg', quality: 93, timeout: 20000 })
  return { page, browser, errors, load, shot }
}
module.exports = { open }
if (require.main === module)
  (async () => {
    let { page, browser, errors, load, shot } = await open()
    try {
      for (let n of [4, 6]) {
        await load(n)
        await shot('L' + n)
        console.log(
          n,
          await page.evaluate(() => {
            let g = window.garden || window.reviewVI,
              l = g.level || g.game,
              r = g.renderer,
              sites = l.scene.getObjectByName('Residents')
            return {
              calls: r.info.render.calls,
              tris: r.info.render.triangles,
              npcs: sites.children.length,
            }
          }),
        )
      }
      if (errors.length) throw Error('Runtime check failed')
    } finally {
      await browser.close()
    }
  })()
