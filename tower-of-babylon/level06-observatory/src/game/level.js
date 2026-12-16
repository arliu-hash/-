import { residents } from '../life/people.js'
import * as T from 'three'
import { palette } from './shaders.js'
import { inkPass } from '../ink.js'
import { buildWorld } from './world.js'
import { mechanism } from './mechanism.js'
import { traveler } from './travel.js'
import { desktop } from './input.js'
import { hands } from './xr.js'
import { chimes } from './sound.js'

// Host owns the animation loop, renderer and XR session. The level owns only
// its scene, event subscriptions and buffers. dt is measured in seconds.
export function createObservatory({ renderer, camera, deck, onPortal = () => {}, onEvent = () => {} }) {
  const scene = new T.Scene(),
    rig = new T.Group()
  const u = palette(),
    ink = inkPass(renderer, u),
    sound = chimes()
  const hover = new Set(),
    eye = new T.Vector3()
  let crew
  const m = mechanism((type, h) => {
    sound.play(type, h)
    if (['grab', 'lock', 'reveal'].includes(type)) crew?.react(type === 'reveal')
    onEvent(type, h?.i)
  })
  const nav = traveler(rig, camera, (where) => {
    sound.play('portal')
    onPortal(where)
  })
  let active = false,
    disposed = false,
    loading,
    world,
    controls,
    xr,
    saved,
    immersive = false,
    paused = false
  scene.add(rig)
  function load() {
    if (disposed) throw Error('第六层已释放')
    return (loading ??= buildWorld(renderer, scene, u, m).then(async (w) => {
      if (!disposed) crew = await residents(scene, u)
      world = w
      if (disposed) recycle()
      else world.animate(0, hover, false)
    }))
  }
  function enter(start = 'bridge') {
    if (!world || disposed) throw Error('请先等待 load() 完成')
    if (active) return
    active = true
    saved = {
      parent: camera.parent,
      p: camera.position.clone(),
      q: camera.quaternion.clone(),
      near: camera.near,
      far: camera.far,
      fov: camera.fov,
    }
    rig.add(camera)
    camera.near = 0.085
    camera.far = 164
    camera.updateProjectionMatrix()
    const deps = {
      renderer,
      rig,
      world,
      camera,
      canvas: renderer.domElement,
      deck,
      nav,
      sound,
      m,
      hover,
      travel,
    }
    controls = desktop(deps)
    xr = hands(deps)
    immersive = renderer.xr.isPresenting
    if (immersive) xr.mount()
    rig.visible = true
    nav.setXR(immersive)
    nav.jump(start)
    paused = false
  }
  function cancel() {
    controls?.clear()
    xr?.clear()
    m.drop()
    hover.clear()
  }
  function travel(place) {
    cancel()
    nav.go(place)
    onEvent('travel', place)
  }
  function restart() {
    cancel()
    m.reset()
    u.night.value = 0
    nav.jump('bridge')
  }
  function update(seconds) {
    if (!active || paused) return
    const dt = Math.min(Math.max(seconds, 0), 0.1)
    if (immersive !== renderer.xr.isPresenting) {
      cancel()
      immersive = renderer.xr.isPresenting
      nav.setXR(immersive)
      if (immersive) xr.mount()
      else xr.unmount()
    }
    hover.clear()
    nav.advance(dt)
    u.stereo.value = Number(immersive)
    if (immersive) xr.update(dt)
    else controls.update(dt)
    m.step(dt)
    world.animate(dt, hover, immersive)
    crew.update(dt, camera.getWorldPosition(eye), nav.exterior, m.items)
  }
  function draw() {
    if (active) ink.draw(scene, camera)
  }
  function pause(value) {
    paused = value
    if (value) {
      cancel()
      sound.pause()
    }
  }
  function exit() {
    if (!active) return
    cancel()
    active = false
    controls.dispose()
    xr.dispose()
    controls = xr = null
    camera.removeFromParent()
    saved.parent?.add(camera)
    camera.position.copy(saved.p)
    camera.quaternion.copy(saved.q)
    camera.near = saved.near
    camera.far = saved.far
    camera.fov = saved.fov
    camera.updateProjectionMatrix()
    sound.pause()
  }
  function recycle() {
    crew?.dispose()
    const materials = new Set(),
      geometries = new Set()
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry)
      if (o.material) materials.add(o.material)
    })
    for (const item of [...materials, ...geometries]) item.dispose()
    scene.clear()
    world?.shadow.dispose()
  }
  function dispose() {
    if (disposed) return
    exit()
    disposed = true
    ink.dispose()
    sound.dispose()
    if (world) recycle()
  }
  return {
    scene,
    load,
    enter,
    exit,
    dispose,
    update,
    draw,
    pause,
    cancel,
    restart,
    travel,
    nav,
    sound,
    m,
    hover,
    get paused() {
      return paused
    },
    get active() {
      return active
    },
  }
}
