// All angles are unwrapped radians. Positive angles turn about the hoop's own Y.
export const TAU = Math.PI * 2
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x))
export function smooth(x) {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export const rings = [
  { name: 'Sun', title: '日环', radius: 2.08, target: 1.22, mark: Math.atan2(-1.13, -1.654), note: 293.66 },
  { name: 'Moon', title: '月环', radius: 1.76, target: -1.57, mark: Math.atan2(1.239, 1.25), note: 369.99 },
  { name: 'Stars', title: '星环', radius: 2.5, target: 2.09, mark: Math.PI / 24, note: 440 },
]
export const tolerance = 0.235
export function mechanism(signal = () => {}) {
  const m = {
    time: 0,
    win: false,
    age: 0,
    items: rings.map((def, i) => ({ ...def, i })),
    reset,
    grab,
    move,
    release,
    drop,
    step,
    nudge,
  }
  function reset() {
    Object.assign(m, { time: 0, win: false, age: 0 })
    for (const h of m.items)
      Object.assign(h, {
        angle: 0,
        speed: 0,
        owner: null,
        still: 0,
        locked: false,
        near: false,
        offset: -h.target,
        flash: 0,
        tilt: 0,
      })
  }
  function grab(i, owner) {
    const h = m.items[i]
    if (!h || h.owner !== null || (m.win && m.age < 2.9)) return false
    h.owner = owner
    h.speed = 0
    h.still = 0
    signal('grab', h)
    return true
  }
  function rotate(h, d) {
    const old = h.angle,
      near = h.near
    h.angle += d
    h.offset = wrap(h.angle - h.target)
    h.near = Math.abs(h.offset) < tolerance
    if (h.near && !near && !m.win) signal('near', h)
    else if (Math.floor((h.angle * 24) / TAU) !== Math.floor((old * 24) / TAU)) signal('tick', h)
  }
  function move(i, owner, d, elapsed) {
    const h = m.items[i]
    if (owner === null || h.owner !== owner || !Number.isFinite(d) || Math.abs(d) < 0.00015) return
    if (h.locked) {
      if (Math.abs(d) < 0.002) return
      h.locked = false
    }
    const dt = clamp(elapsed, 0.008, 0.16)
    h.speed += (clamp(d / dt, -11, 11) - h.speed) * (1 - Math.exp(-dt * 21))
    h.still = 0
    rotate(h, d)
  }
  function release(i, owner, brake = false) {
    const h = m.items[i]
    if (!h || owner === null || h.owner !== owner) return
    if (brake || h.still > 0.105 || Math.abs(h.speed) < 0.42 || (!m.win && h.near)) h.speed = 0
    h.owner = null
    if (!m.win && h.near && !h.locked) lock(h)
  }
  function drop() {
    for (const h of m.items) release(h.i, h.owner, true)
  }
  function nudge(i, d) {
    if (!grab(i, 'key')) return
    move(i, 'key', d, 0.1)
    release(i, 'key', true)
  }
  function lock(h) {
    h.locked = true
    h.flash = 1
    h.speed = 0
    signal('lock', h)
  }
  function step(dt) {
    m.time += dt
    if (m.win) m.age += dt
    for (const h of m.items) {
      h.still += dt
      h.flash = Math.max(0, h.flash - dt * 1.15)
      if (h.owner === null) {
        if (h.locked) {
          const diff = Math.abs(h.offset) < 0.0008 ? h.offset : h.offset * (1 - Math.exp(-14 * dt))
          h.angle -= diff
          h.offset -= diff
        } else if (h.speed) {
          // Integrate exponential drag analytically so 72 and 120 Hz give the same throw.
          const drag = 2.65,
            k = Math.exp(-dt * drag)
          rotate(h, (h.speed * (1 - k)) / drag)
          h.speed *= k
          if (Math.abs(h.speed) < 0.025) h.speed = 0
          if (!m.win && h.near && Math.abs(h.speed) < 3.4) lock(h)
        }
      } else if (h.still > 0.105) h.speed = 0
      const pose = m.win ? 1 : h.locked ? 0.5 : 0
      h.tilt += (pose - h.tilt) * (1 - Math.exp(-dt * (m.win ? 2.5 : 4)))
    }
    if (!m.win && m.items.every((h) => h.locked && h.owner === null && Math.abs(h.offset) < 0.025)) {
      m.win = true
      m.age = 0
      signal('reveal')
    }
  }
  reset()
  return m
}
