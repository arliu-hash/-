import { rosette } from './rosette.js'
import { occupied } from '../life/sites.js'
import * as T from 'three'
import { V } from '../scene/geometry.js'
import { north, south, pond, limits, terraceHeight } from '../../config/garden.js'

const up = V(0, 1, 0)
function pulse(c, strength = 0.28) {
  const pad = c.source?.gamepad
  try {
    pad?.hapticActuators?.[0]?.pulse(strength, 48)?.catch(() => {})
  } catch {}
}
// 用规则梯田的解析表面取代每帧对整个场景的网格求交。
export function plantingPoint(ray, seed) {
  const target = V()
  if (ray.distanceToPoint(seed) < 0.34 && ray.origin.distanceTo(seed) < 8) return seed.clone()
  for (let i = 2; i >= -1; i--) {
    const h = i < 0 ? 0 : 0.48 + 1.32 * i
    if (!ray.intersectPlane(new T.Plane(up, -h), target)) continue
    const r = Math.hypot(target.x, target.z)
    if (ray.origin.distanceTo(target) > 13) continue
    const theta = ((Math.atan2(target.z, target.x) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)
    const azimuth = (Math.atan2(target.x, target.z) + 2 * Math.PI) % (2 * Math.PI)
    const height = terraceHeight(
      Math.floor(azimuth / (Math.PI / 2)),
      Number(azimuth % (Math.PI / 2) > Math.PI / 4),
    )
    const inBed = theta > 0.24 && theta < Math.PI / 2 - 0.24
    if (i >= 0) {
      if (i < height && inBed && r >= 6.6 + 2.35 * i && r <= 8.92 + 2.35 * i) return target
    } else if (r < limits.radius && !(r > 6.6 && inBed)) {
      if (Math.hypot(target.x, target.z - pond.z) < pond.r + 0.25) target.y = 0.196
      if (!occupied(target.x, target.z, 0.08)) return target
    }
  }
}
export function inputs({
  renderer,
  camera,
  scene,
  rig,
  seed,
  plants,
  sound,
  portal,
  exterior,
  time,
  active,
  u,
}) {
  const el = renderer.domElement,
    keys = new Set(),
    abort = new AbortController(),
    signal = abort.signal
  const listen = (node, event, fn) => node.addEventListener(event, fn, { signal })
  let mouseId = null,
    looking = null,
    lastSnap = -1,
    locked = false
  const mouse = { ray: new T.Ray(), compass: rosette(scene) },
    hands = []
  function cancel(c, invalid = false) {
    if (!c.p) return
    if (plants.finish(c.p, time(), invalid)) pulse(c, 0.72)
    c.p = null
    c.compass.hide()
  }
  function pick(c) {
    if (exterior()) return
    if (c.grip?.visible) {
      const p = c.grip.getWorldPosition(V())
      if (p.distanceTo(seed.position) < 0.38) return seed.position.clone()
    }
    return plantingPoint(c.ray, seed.position)
  }
  function start(c) {
    sound.unlock()
    if (exterior()) {
      portal('garden')
      return true
    }
    const p = pick(c)
    if (!p || c.p) return false
    if (p.distanceTo(seed.position) < 0.01 && plants.list.some((q) => q.phase === 'pull' && q.fromSeed))
      return false
    const normal = c.ray.origin.clone().sub(p)
    normal.y = 0
    if (normal.length() < 0.06) normal.set(0, 0, 1)
    normal.normalize()
    c.plane = new T.Plane().setFromNormalAndCoplanarPoint(normal, p)
    c.start = c.ray.intersectPlane(c.plane, V()) || p.clone()
    c.offset = c.start.clone().sub(p)
    c.catchUp = 0
    c.near = c.grip?.visible && c.grip.getWorldPosition(V()).distanceTo(p) < 0.4
    c.origin = c.near ? c.grip.getWorldPosition(V()) : null
    c.p = plants.begin(p, time(), normal)
    if (!c.p) return false
    c.note = 0
    sound.note(293)
    pulse(c)
    return true
  }
  function drag(c) {
    if (!c.p) return
    const q = V()
    if (c.near) {
      if (!c.grip.visible) return cancel(c, true)
      c.grip.getWorldPosition(q).sub(c.origin)
    } else {
      if (!c.ray.intersectPlane(c.plane, q)) return
      q.sub(c.start)
      // Ease out the pick radius only once, even if the stroke subsequently loops back.
      c.catchUp = Math.max(c.catchUp, T.MathUtils.smoothstep(q.length(), 0.014, 0.23))
      q.addScaledVector(c.offset, c.catchUp)
    }
    q.clampLength(0, 3.25).add(c.p.stroke.points[0])
    if (plants.pull(c.p, q, time())) {
      sound.note(988)
      pulse(c)
    }
    const n = Math.floor(c.p.stroke.length / 0.3)
    if (n > c.note) {
      c.note = n
      sound.note([330, 392, 440, 494, 587, 659, 784][n % 7], 0, 0.55, 0.095)
    }
  }
  function rayFromMouse(e) {
    mouse.pointer = { clientX: e.clientX, clientY: e.clientY }
    const rect = el.getBoundingClientRect()
    mouse.ray.origin.copy(camera.getWorldPosition(V()))
    mouse.ray.direction
      .set(
        (2 * (e.clientX - rect.x)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.y)) / rect.height,
        0.5,
      )
      .unproject(camera)
      .sub(mouse.ray.origin)
      .normalize()
  }
  listen(el, 'contextmenu', (e) => e.preventDefault())
  listen(el, 'pointerdown', (e) => {
    if (!active() || renderer.xr.isPresenting || mouseId !== null) return
    mouseId = e.pointerId
    if (e.isTrusted) el.setPointerCapture(mouseId)
    rayFromMouse(e)
    if (e.button !== 0 || !start(mouse)) looking = { x: e.clientX, y: e.clientY }
  })
  listen(el, 'pointermove', (e) => {
    if (!active() || renderer.xr.isPresenting || (mouseId !== null && mouseId !== e.pointerId)) return
    rayFromMouse(e)
    if (looking) {
      rig.rotation.y -= (e.clientX - looking.x) * 0.004
      camera.rotation.x = T.MathUtils.clamp(
        camera.rotation.x - (e.clientY - looking.y) * 0.004,
        -1.38,
        1.38,
      )
      looking = { x: e.clientX, y: e.clientY }
    } else if (mouse.p) {
      const samples = e.getCoalescedEvents?.() || []
      for (const sample of samples) {
        rayFromMouse(sample)
        drag(mouse)
      }
      rayFromMouse(e)
      drag(mouse)
    }
  })
  function upMouse(e) {
    if (mouseId !== e.pointerId) return
    if (e.type === 'pointerup' && mouse.p) {
      rayFromMouse(e)
      drag(mouse)
    }
    cancel(mouse, e.type !== 'pointerup')
    mouseId = null
    looking = null
    if (e.pointerType === 'touch' || e.type !== 'pointerup') clearHover()
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(el, event, upMouse)
  function clearHover() {
    mouse.pointer = null
    mouse.compass.hide()
    if (el.style) el.style.cursor = ''
  }
  listen(el, 'pointerleave', () => {
    if (mouseId === null) clearHover()
  })
  listen(window, 'keydown', (e) => {
    if (
      !active() ||
      document.querySelector('dialog[open]') ||
      e.target.closest?.('input,textarea,button,[contenteditable=true]')
    )
      return
    keys.add(e.code)
    if (e.code === 'Space') {
      e.preventDefault()
      portal('garden')
    }
  })
  listen(window, 'keyup', (e) => keys.delete(e.code))
  function reset() {
    for (const c of [mouse, ...hands]) {
      cancel(c, true)
      c.compass.hide()
      c.warm = false
    }
    clearHover()
    u.attention.value = 0
    keys.clear()
    mouseId = looking = null
  }
  listen(window, 'blur', reset)
  const bindings = []
  function on(node, key, fn) {
    node.addEventListener(key, fn)
    bindings.push(() => node.removeEventListener(key, fn))
  }
  for (let i = 0; i < 2; i++) {
    const controller = renderer.xr.getController(i),
      grip = renderer.xr.getControllerGrip(i)
    const dot = new T.Mesh(
      new T.SphereGeometry(0.018, 8, 6),
      new T.MeshBasicMaterial({ color: 0xffc948, depthTest: false }),
    )
    dot.renderOrder = 20
    dot.visible = false
    scene.add(dot)
    const c = { ray: new T.Ray(), grip, controller, dot, compass: rosette(scene) }
    c.aim = () => {
      controller.updateWorldMatrix(true, false)
      c.ray.origin.setFromMatrixPosition(controller.matrixWorld)
      c.ray.direction.set(0, 0, -1).transformDirection(controller.matrixWorld)
    }
    on(controller, 'connected', (e) => {
      c.source = e.data
    })
    on(controller, 'disconnected', () => {
      cancel(c, true)
      c.compass.hide()
      c.warm = false
      c.source = null
      c.dot.visible = false
    })
    on(controller, 'selectstart', () => {
      if (active() && controller.visible) {
        c.aim()
        start(c)
      }
    })
    on(controller, 'selectend', () => {
      if (!c.p) return
      if (controller.visible) {
        c.aim()
        drag(c)
      }
      cancel(c, !controller.visible)
    })
    hands.push(c)
  }
  function attach() {
    for (const c of hands) {
      c.previous = [c.controller.parent, c.grip.parent]
      rig.add(c.controller, c.grip)
    }
  }
  function detach() {
    reset()
    for (const c of hands) {
      c.dot.visible = false
      if (!c.previous) continue
      rig.remove(c.controller, c.grip)
      c.previous[0]?.add(c.controller)
      c.previous[1]?.add(c.grip)
      c.previous = null
    }
  }
  on(renderer.xr, 'sessionend', () => {
    reset()
    hands.forEach((c) => (c.dot.visible = false))
  })
  on(renderer.xr, 'sessionstart', reset)
  function move(x, z, dt) {
    const input = V(x, 0, z).clampLength(0, 1)
    const forward = camera.getWorldDirection(V())
    forward.y = 0
    forward.normalize()
    const step = forward
      .clone()
      .cross(up)
      .multiplyScalar(input.x)
      .addScaledVector(forward, -input.z)
      .multiplyScalar(dt * 1.85)
    const p = rig.position.clone().add(step)
    const head = camera.getWorldPosition(V()).add(step)
    if (exterior()) {
      if (head.z < south + 0.15 && Math.abs(head.x) < 2.1) return portal('garden')
      p.x = T.MathUtils.clamp(
        p.x,
        (p.z < 13.94 || p.z > 16.8) && rig.position.x >= -2.76 ? -2.76 : -10.53,
        2.7,
      )
      p.z = T.MathUtils.clamp(p.z, p.x < -2.76 ? 13.94 : 7.88, p.x < -2.76 ? 16.8 : 17.16)
      p.y = Math.min(0, (p.x + 2.94) * 0.25)
    } else {
      if (head.z > south && Math.abs(head.x) < 2.1) return portal('stairs')
      if (head.z < north && Math.abs(head.x) < 1.48 && u.season.value >= 0.96) return portal('next')
      const rad = Math.hypot(p.x, p.z)
      const angle = Math.atan2(Math.abs(p.z), Math.abs(p.x))
      if (
        rad > limits.radius ||
        (rad > 6.4 && angle > 0.2 && angle < 1.37) ||
        p.z > south - 0.05 ||
        p.z < north + 0.12
      ) {
        if (
          !(p.z > south - 0.05 && Math.abs(p.x) < 2.1) &&
          !(p.z < north + 0.12 && Math.abs(p.x) < 1.48 && u.season.value >= 0.96)
        )
          return
      }
      const d = Math.hypot(p.x, p.z - pond.z)
      if (d < 2.48) {
        p.x *= 2.48 / Math.max(0.001, d)
        p.z = pond.z + ((p.z - pond.z) * 2.48) / Math.max(0.001, d)
      }
    }
    if (!exterior() && occupied(p.x, p.z)) return
    rig.position.copy(p)
  }
  function update(dt) {
    let x = Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
      z = Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
    let hover = false,
      home = false
    if (renderer.xr.isPresenting) {
      for (const c of hands) {
        c.dot.visible = false
        if (!c.controller.visible || !c.source) {
          c.compass.hide()
          c.warm = false
          if (c.p) cancel(c, true)
          continue
        }
        c.aim()
        const p = pick(c)
        if (c.p) drag(c)
        else if (p) {
          c.dot.visible = true
          c.dot.position.copy(p)
          if (p.distanceTo(seed.position) < 0.05) c.dot.position.lerp(c.ray.origin, 0.065)
        }
        const warm = !c.p && p?.distanceTo(seed.position) < 0.05
        if (c.p || warm) c.dot.visible = false
        c.compass.show(c.p?.stroke.last || p, warm, c.p?.stroke, time())
        if (warm && !c.warm) pulse(c, 0.14)
        c.warm = warm
        hover ||= warm
        const pad = c.source.gamepad,
          a = pad?.axes
        if (!a) continue
        const h = a.at(-2) || 0,
          v = a.at(-1) || 0
        if (c.source.handedness === 'left') {
          x = Math.abs(h) > 0.18 ? h : 0
          z = Math.abs(v) > 0.18 ? v : 0
        } else if (Math.abs(h) > 0.68 && time() - lastSnap > 0.38) {
          rig.rotation.y -= (Math.sign(h) * Math.PI) / 6
          lastSnap = time()
        }
        home ||= !!pad.buttons[4]?.pressed
      }
      if (home && !locked) portal('garden')
      locked = home
    } else {
      if (mouse.pointer) rayFromMouse(mouse.pointer)
      if (mouse.p) drag(mouse)
      const p = mouse.pointer && !looking && !mouse.p && pick(mouse)
      hover = p?.distanceTo?.(seed.position) < 0.05
      mouse.compass.show(mouse.p?.stroke.last || p, hover, mouse.p?.stroke, time())
      if (el.style)
        el.style.cursor = mouseId !== null ? 'grabbing' : hover ? 'pointer' : p ? 'crosshair' : ''
    }
    u.attention.value += ((hover ? 1 : 0) - u.attention.value) * (1 - Math.exp(-dt * 12))
    if (!mouse.p && !hands.some((h) => h.p)) move(x, z, dt)
  }
  return {
    attach,
    detach,
    reset,
    update,
    destroy() {
      detach()
      for (const c of [mouse, ...hands]) c.compass.dispose()
      abort.abort()
      bindings.forEach((fn) => fn())
    },
  }
}
