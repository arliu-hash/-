import { occupied } from '../life/sites.js'
import * as T from 'three'
import { clamp, smooth } from './mechanism.js'

// Eye-independent floor coordinates. Allow a shoulder margin on all exposed edges.
export function ground(x, z) {
  if (occupied(x, z)) return null
  const radius = Math.hypot(x, z)
  if (radius >= 3.02 && radius <= 5.77) return 0
  if (radius > 5.65 && radius < 11.32) {
    for (const [s, c] of [
      [0, 1],
      [0.8660254, -0.5],
      [-0.8660254, -0.5],
    ])
      if (x * s + z * c > 0 && Math.abs(x * c - z * s) < 0.86) return 0
  }
  if (z > 12.25 && z < 14 && Math.abs(x) < 1.4) return 0
  if (radius >= 11.24 && radius < 12.45) {
    if (Math.hypot(x + 2.93, z - 11.78) < 0.9 || Math.hypot(x + 7.6, z + 9.6) < 0.81) return null
    return 0
  }
  // Thirty treads share a continuous comfort ramp at eye level.
  if (z >= 14) {
    const a = Math.atan2(z - 14, 18 + x)
    if (a <= 0.555 && Math.abs(Math.hypot(x + 18, z - 14) - 18) < 1.24) return (-a * 18 * 0.15) / 0.34
  }
  return null
}
export const stops = {
  bridge: [0.48, 10.58, 0, 2.87, 0, 45],
  stair: [-1.45, 21.25, 0, 2.05, 13.3, 55],
  gate: [0, 5.14, 0, 2.95, 13.35, 54],
  near: [0.22, 4.7, 0, 3.38, 0, 60],
  gallery: [-10.25, -6.2, 0, 2.55, 0, 48],
  lens: [0.23, 3.7, 0, 3.37, 0, 37],
}
export function traveler(rig, camera, portal) {
  let place = 'bridge',
    pitch = 0,
    yaw = 0,
    zoom = 45,
    outside = false,
    immersive = false,
    eye = 1.69
  let glide = null
  function orient() {
    rig.rotation.y = yaw
    if (!immersive) {
      camera.rotation.set(pitch, 0, 0, 'YXZ')
      camera.position.set(0, eye, 0)
    }
    rig.updateMatrixWorld(true)
  }
  function resize() {
    if (immersive) return
    const extra =
      camera.aspect < 1.25
        ? (Math.atan((Math.tan((zoom * Math.PI) / 360) * 1.25) / camera.aspect) * 360) / Math.PI
        : zoom
    camera.fov = Math.min(106, extra)
    camera.updateProjectionMatrix()
  }
  function check() {
    const z = rig.position.z
    if ((outside && z < 13.12) || (!outside && z > 13.54)) {
      outside = !outside
      portal(outside ? 'exterior' : 'observatory')
    }
  }
  function jump(name) {
    glide = null
    place = name
    const [x, z, tx, ty, tz, f] = stops[name]
    const y = ground(x, z)
    rig.position.set(x, y, z)
    eye = name === 'lens' ? 3.62 : 1.69
    yaw = Math.atan2(x - tx, z - tz)
    pitch = Math.atan2(ty - y - eye, Math.hypot(tx - x, tz - z))
    zoom = f
    if (immersive) {
      // Only adjust the floor rig, never animate headset pitch or roll.
      const dir = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
      yaw -= Math.atan2(-dir.x, -dir.z)
    }
    orient()
    resize()
    check()
  }
  // A short guided crossing for touch and mouse only. Physical walking and
  // headset tracking always take precedence over the desktop camera.
  function go(name) {
    const from = place
    const stairs = from === 'stair' && name === 'bridge'
    const lens = (from === 'bridge' && name === 'lens') || (from === 'lens' && name === 'bridge')
    if (
      immersive ||
      !(stairs || lens) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      jump(name)
      return
    }
    glide = { from, name, age: 0, length: stairs ? 2.55 : 1.48 }
    place = 'crossing'
  }
  function advance(dt) {
    if (!glide) return
    const { from, name, length } = glide
    glide.age += dt
    if (glide.age >= length) {
      jump(name)
      return
    }
    const t = smooth(glide.age / length)
    const [x, z, tx, ty, tz, f] = stops[from].map((n, i) => T.MathUtils.lerp(n, stops[name][i], t))
    const y = ground(x, z)
    if (y === null) {
      jump(name)
      return
    }
    rig.position.set(x, y, z)
    eye = T.MathUtils.lerp(from === 'lens' ? 3.62 : 1.69, name === 'lens' ? 3.62 : 1.69, t)
    yaw = Math.atan2(x - tx, z - tz)
    pitch = Math.atan2(ty - y - eye, Math.hypot(tx - x, tz - z))
    zoom = f
    orient()
    resize()
    check()
  }
  function turn(dx, dy) {
    glide = null
    yaw += dx
    pitch = clamp(pitch + dy, -1.37, 1.35)
    place = 'free'
    orient()
  }
  function teleport(x, z) {
    const y = ground(x, z)
    if (y === null) return false
    glide = null
    rig.position.set(x, y, z)
    place = 'free'
    orient()
    check()
    return true
  }
  function walk(side, forward, dt) {
    if (!(side || forward)) return
    if (eye > 2) {
      jump('near')
      return
    }
    const length = (dt * 2.65) / Math.max(1, Math.hypot(side, forward))
    const dx = (Math.cos(yaw) * side - Math.sin(yaw) * forward) * length
    const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * length
    let { x, z } = rig.position
    if (!teleport(x + dx, z + dz) && !teleport(x + dx, z)) teleport(x, z + dz)
  }
  return {
    jump,
    go,
    advance,
    walk,
    turn,
    resize,
    teleport,
    zoom(delta) {
      zoom = clamp(zoom + delta, 24, 81)
      resize()
    },
    setXR(x) {
      immersive = x
      jump(outside ? 'stair' : 'bridge')
    },
    get exterior() {
      return outside
    },
    get place() {
      return place
    },
  }
}
