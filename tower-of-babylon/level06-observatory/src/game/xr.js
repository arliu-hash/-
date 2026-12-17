import { instruments } from './instruments.js'
import { trackArc } from './arc.js'
import * as T from 'three'
import { ground } from './travel.js'
import { clamp } from './mechanism.js'

// Both controllers are independent. Grip teleports only to validated floor points.
// A nearby hand wins over its ray. At grazing angles the projected tangent can
// vanish, so fall back to horizontal scrubbing for the duration of that grab.
export function hands({ renderer, rig, camera, nav, world, m, sound, hover, travel }) {
  const slots = []
  let mounted = false
  const consoleDials = instruments(rig, camera, m)
  const temp = new T.Vector3(),
    vec = new T.Vector3(),
    quaternion = new T.Quaternion()
  const abort = []
  let elapsed = 0
  function pulse(s, amount = 0.4, ms = 24) {
    const pad = s.source?.gamepad
    const motor = pad?.hapticActuators?.[0] ?? pad?.vibrationActuator
    try {
      motor?.pulse?.(amount, ms)?.catch(() => {})
    } catch {}
  }
  function bind(controller, event, action) {
    controller.addEventListener(event, action)
    abort.push(() => controller.removeEventListener(event, action))
  }
  for (let i = 0; i < 2; i++) {
    const ray = new T.Ray(),
      c = renderer.xr.getController(i),
      grip = renderer.xr.getControllerGrip(i)
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, -1)]),
      new T.LineBasicMaterial({ color: 0xffcc74, transparent: true, opacity: 0.56 }),
    )
    const bead = new T.Mesh(new T.SphereGeometry(0.022, 8, 6), new T.MeshBasicMaterial({ color: 0xffdc86 }))
    line.visible = bead.visible = false
    c.add(line, bead)
    const s = { ray, c, grip, line, bead, source: null, active: null, held: null, latched: false }
    slots.push(s)
    bind(c, 'connected', (e) => {
      s.source = e.data
    })
    bind(c, 'disconnected', () => {
      release(s, true)
      s.source = null
      s.held = null
    })
    bind(c, 'selectstart', () => {
      if (!mounted || !renderer.xr.isPresenting || s.active || !s.source) return
      sound.start()
      sample(s)
      const hit = s.hit
      if (hit && m.grab(hit.i, c)) {
        const tangent = hit.dial ? new T.Vector3(1, 0, 0).applyQuaternion(rig.quaternion) : world.tangent(hit)
        if (!hit.touch) {
          tangent.addScaledVector(ray.direction, -tangent.dot(ray.direction))
          if (tangent.length() < 0.26) tangent.set(1, 0, 0).applyQuaternion(c.getWorldQuaternion(quaternion))
          tangent.normalize()
        }
        const arc =
          hit.touch || hit.dial
            ? null
            : trackArc(world.center, world.orbit[hit.i].base, m.items[hit.i].radius, ray)
        s.active = { ...hit, tangent, arc, prev: position(s, hit, new T.Vector3()), last: elapsed }
        pulse(s)
      } else if (!hit && s.inspect) travel(nav.place === 'near' ? 'bridge' : 'near')
      else if (!hit && nav.exterior && s.gate) travel('bridge')
    })
    bind(c, 'selectend', () => release(s, false))
    bind(c, 'squeezestart', () => {
      if (mounted && !s.active) s.held = true
    })
    bind(c, 'squeezeend', () => {
      if (s.held && s.floor && !s.active) {
        nav.teleport(s.floor.x, s.floor.z)
        pulse(s)
      }
      s.held = false
    })
  }
  function position(s, a, out) {
    return a.touch ? s.grip.getWorldPosition(out) : s.ray.at(a.depth, out)
  }
  function release(s, brake) {
    if (!s.active) return
    const i = s.active.i
    m.release(i, s.c, brake)
    if (m.items[i].locked) pulse(s, 0.65, 58)
    s.active = null
  }
  function sample(s) {
    const { ray, c, grip } = s
    c.getWorldPosition(ray.origin)
    ray.direction.set(0, 0, -1).applyQuaternion(c.getWorldQuaternion(quaternion))
    const hand = grip.visible ? grip.getWorldPosition(temp) : null
    const dial = consoleDials.hit(ray, hand)
    const touch = hand ? world.near(hand) : null
    s.hit = dial ?? (touch ? { ...touch, touch: true } : world.hit(ray, 0.19))
    s.inspect = m.win && m.age > 2.9 && ray.distanceSqToPoint(world.center) < 0.8 ** 2
    s.gate =
      nav.exterior &&
      ray.direction.z < -0.05 &&
      Math.abs(ray.at((13.32 - ray.origin.z) / ray.direction.z, temp).x) < 1.65
    s.floor = null
    if (s.held && ray.direction.y < -0.09) {
      for (let d = 0.25; d < 16; d += 0.07) {
        ray.at(d, temp)
        const y = ground(temp.x, temp.z)
        if (y !== null && Math.abs(temp.y - y) < 0.07) {
          s.floor = { x: temp.x, z: temp.z, d }
          break
        }
      }
    }
  }
  function update(dt) {
    elapsed += dt
    consoleDials.update(nav.exterior, hover)
    for (const s of slots) {
      if (!s.c.visible || !s.source) {
        release(s, true)
        s.line.visible = s.bead.visible = false
        continue
      }
      sample(s)
      const a = s.active,
        hit = a || s.hit
      if (hit) hover.add(hit.i)
      if (a) {
        const now = position(s, a, vec)
        const d = temp.subVectors(now, a.prev).dot(a.tangent) / (a.dial ? 0.092 : a.touch ? 0.54 : 1.65)
        const prev = m.items[a.i].near
        m.move(a.i, s.c, clamp(a.arc ? a.arc(s.ray, d) : d, -0.45, 0.45), elapsed - a.last)
        if (!prev && m.items[a.i].near) pulse(s, 0.54, 36)
        a.prev.copy(now)
        a.last = elapsed
      }
      s.line.visible = !hit?.touch
      s.bead.visible = true
      s.line.scale.z = s.held
        ? (s.floor?.d ?? 2)
        : (hit?.depth ?? (s.inspect ? s.ray.origin.distanceTo(world.center) - 0.7 : 2.25))
      s.bead.position.z = hit?.touch ? -0.037 : -s.line.scale.z
      s.bead.scale.setScalar(s.held ? 3 : hit?.dial ? 0.42 : hit ? 1.85 : 1)
      s.bead.material.color.setHex(s.held ? (s.floor ? 0x83ffe4 : 0xf18674) : hit ? 0xffedb0 : 0xffffff)
      const axes = s.source.gamepad?.axes
      if (!axes || a) continue
      const x = axes.at(-2) || 0,
        y = axes.at(-1) || 0
      if (Math.max(Math.abs(x), Math.abs(y)) < 0.32) s.latched = false
      if (!s.latched && Math.max(Math.abs(x), Math.abs(y)) > 0.75) {
        s.latched = true
        if (Math.abs(x) > Math.abs(y)) nav.turn((-Math.sign(x) * Math.PI) / 6, 0)
        else travel(y < 0 ? (nav.exterior ? 'bridge' : 'near') : nav.place === 'near' ? 'bridge' : 'stair')
      }
    }
  }
  function clear() {
    consoleDials.reset()
    for (const s of slots) {
      release(s, true)
      s.held = false
      s.line.visible = s.bead.visible = false
    }
  }
  return {
    mount() {
      if (mounted) return
      mounted = true
      slots.forEach((s, i) => {
        s.parent = s.c.parent
        s.gripParent = s.grip.parent
        s.source ??= renderer.xr.getSession?.()?.inputSources?.[i]
        rig.add(s.c, s.grip)
      })
    },
    unmount() {
      if (!mounted) return
      mounted = false
      clear()
      for (const s of slots) {
        s.c.removeFromParent()
        s.grip.removeFromParent()
        s.parent?.add(s.c)
        s.gripParent?.add(s.grip)
      }
    },
    update,
    clear,
    dispose() {
      this.unmount()
      consoleDials.dispose()
      abort.forEach((fn) => fn())
      for (const s of slots)
        for (const obj of [s.line, s.bead]) {
          obj.removeFromParent()
          obj.geometry.dispose()
          obj.material.dispose()
        }
    },
  }
}
