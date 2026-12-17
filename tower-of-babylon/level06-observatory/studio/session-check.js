// Isolated test scene. Exercise the controller path and the XR shader variant
// without claiming to emulate optical tracking or a headset's GPU.
import * as T from 'three'
import { createObservatory } from '../src/game/level.js'

window.checkSession = async () => {
  const renderer = new T.WebGLRenderer({ antialias: true })
  document.body.appendChild(renderer.domElement)
  document.body.style.margin = '0'
  renderer.setSize(960, 810)
  const cam = new T.PerspectiveCamera(80, 960 / 810, 0.1, 200),
    host = new T.Group()
  const c = renderer.xr.getController(0),
    g = renderer.xr.getControllerGrip(0)
  host.add(cam, c, g)
  const level = createObservatory({ renderer, camera: cam })
  await Promise.all([level.load(), level.load()])
  const check = (ok, msg) => {
    if (!ok) throw Error(msg)
  }
  const frames = (n) => {
    for (let i = 0; i < n; i++) level.update(1 / 72)
  }
  const render = () => {
    frames(1)
    level.draw()
  }
  const results = []
  for (const y of [1.16, 1.69]) {
    renderer.xr.isPresenting = true
    level.enter()
    level.restart()
    cam.position.set(0, y, 0)
    cam.rotation.set(-0.17, 0, 0)
    cam.fov = 80
    cam.updateProjectionMatrix()
    c.visible = g.visible = true
    c.dispatchEvent({ type: 'connected', data: { gamepad: { axes: [0, 0, 0, 0] } } })
    frames(5)
    for (let i = 0; i < 3; i++) {
      g.position.set((i - 1) * 0.185, y - 0.3, -0.49)
      c.position.copy(g.position)
      // The XR runtime normally supplies these matrices directly.
      g.updateMatrix()
      c.updateMatrix()
      c.dispatchEvent({ type: 'selectstart' })
      check(level.m.items[i].owner === c, 'near controller missed ' + i)
      for (let j = 0; j < 17; j++) {
        g.position.x += (0.092 * [1.22, -1.57, 2.09][i]) / 17
        g.updateMatrix()
        frames(1)
      }
      c.dispatchEvent({ type: 'selectend' })
      frames(12)
      check(level.m.items[i].locked, 'seat, ring did not lock ' + i)
    }
    frames(240)
    render()
    check(level.m.win, 'reveal')
    results.push({
      height: y,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
    })
    level.exit()
    check(cam.parent === host && c.parent === host && g.parent === host, 'host ownership')
  }
  renderer.xr.isPresenting = false
  for (let i = 0; i < 12; i++) {
    level.enter()
    level.travel('stair')
    level.travel('bridge')
    frames(209)
    render()
    check(level.m.win, 'progress lost')
    level.exit()
  }
  level.dispose()
  level.dispose()
  results.push({ ...renderer.info.memory })
  check(renderer.info.memory.geometries === 0 && renderer.info.memory.textures === 0, 'memory leak')
  renderer.dispose()
  return results
}
