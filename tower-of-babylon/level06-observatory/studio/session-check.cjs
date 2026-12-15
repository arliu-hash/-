const { chromium } = require(process.env.PW_LIB || 'playwright')
;(async () => {
  const { build } = await import('vite')
  const result = await build({
    logLevel: 'error',
    build: { write: false, lib: { entry: 'studio/session-check.js', name: 'checks', formats: ['iife'] } },
  })
  const browser = await chromium.launch({
    executablePath: process.env.PW_EXE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage()
    let errors = 0
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 1100))
        errors++
      }
    })
    await p.addScriptTag({ content: (result[0] ?? result).output[0].code })
    console.log(await p.evaluate(() => checkSession()))
    if (errors) throw Error('WebGL errors')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
