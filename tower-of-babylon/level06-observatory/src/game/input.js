import { trackArc } from './arc.js'
import * as T from 'three'
import { clamp } from './mechanism.js'

export function desktop({ canvas, camera, m, world, nav, sound, hover, travel, deck }) {
  const raycaster = new T.Raycaster(),
    cursor = new T.Vector2()
  const keys = new Set(),
    pointers = new Map()
  let selected = -1,
    over = -1,
    lastTouch = -1000,
    tapPoint = null
  const abort = new AbortController()
  function on(el, name, fn, options = {}) {
    el.addEventListener(name, fn, { ...options, signal: abort.signal })
  }
  function project(e) {
    const b = canvas.getBoundingClientRect()
    cursor.set(((e.clientX - b.left) * 2) / b.width - 1, 1 - ((e.clientY - b.top) * 2) / b.height)
    raycaster.setFromCamera(cursor, camera)
  }
  function aim(e) {
    project(e)
    const r = raycaster.ray
    const inspect = m.win && m.age > 2.9 && r.distanceSqToPoint(world.center) < 0.74 ** 2
    const gate =
      r.direction.z < -0.01 &&
      nav.exterior &&
      Math.abs(r.at((13.32 - r.origin.z) / r.direction.z, new T.Vector3()).x) < 1.67
    const hit = gate ? null : world.hit(r, e.pointerType === 'touch' ? 0.25 : 0.122)
    return { hit, inspect, gate }
  }
  function focus(i) {
    over = i
    canvas.style.cursor = i >= 0 ? 'grab' : 'default'
  }
  function down(e) {
    if (e.button !== 0 && e.button !== 2) return
    sound.start()
    const el = e.currentTarget
    const dial = el !== canvas
    if (dial && nav.exterior) return
    const { hit, inspect, gate } = dial ? { hit: { i: +el.dataset.wheel } } : aim(e)
    const i = hit && e.button === 0 ? hit.i : -1
    const id = e.pointerId
    const p = { el, i, x: e.clientX, y: e.clientY, t: e.timeStamp, length: 0, dial, inspect, gate }
    if (i !== -1) {
      if (!m.grab(i, id)) return
      selected = i
      p.axis = new T.Vector2(1, 0)
      if (!dial) {
        p.arc = trackArc(world.center, world.orbit[i].base, m.items[i].radius, raycaster.ray)
        const tangent = world
          .tangent(hit)
          .applyQuaternion(camera.getWorldQuaternion(new T.Quaternion()).invert())
        p.axis.set(tangent.x, -tangent.y)
        if (p.axis.length() < 0.26) p.axis.set(1, 0)
        else p.axis.normalize()
      }
      canvas.style.cursor = 'grabbing'
    } else if (pointers.size) return
    pointers.set(id, p)
    el.setPointerCapture(id)
    if (!dial) e.preventDefault()
  }
  function move(e) {
    const p = pointers.get(e.pointerId)
    if (!p) {
      if (e.currentTarget === canvas && e.pointerType !== 'touch' && !pointers.size) {
        const a = aim(e)
        focus(a.hit?.i ?? -1)
        if (!a.hit && (a.inspect || a.gate)) canvas.style.cursor = 'pointer'
      }
      return
    }
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.length += Math.hypot(dx, dy)
    const scale = clamp(Math.min(canvas.clientHeight, canvas.clientWidth) * 0.176, 77, 205)
    if (p.i !== -1) {
      let delta =
        (dx * p.axis.x + dy * p.axis.y) / (p.dial ? Math.min(scale, 0.127 * canvas.clientWidth, 115) : scale)
      if (p.arc) {
        project(e)
        delta = p.arc(raycaster.ray, delta)
      }
      m.move(p.i, e.pointerId, delta, (e.timeStamp - p.t) / 1000)
    } else if (p.length > 3) {
      nav.turn(-dx * 0.0038, -dy * 0.0038)
      focus(-1)
    }
    Object.assign(p, { x: e.clientX, y: e.clientY, t: e.timeStamp })
  }
  function pulse(i) {
    selected = i
    const h = m.items[i]
    if (!m.win && h.locked) return
    m.nudge(i, m.win ? 0.38 : clamp(-h.offset, -0.44, 0.44))
  }
  function finish(e) {
    const p = pointers.get(e.pointerId)
    if (!p) return
    pointers.delete(e.pointerId)
    const tap = e.type === 'pointerup' && p.length <= 4
    if (p.i !== -1) {
      m.release(p.i, e.pointerId, e.type !== 'pointerup' || e.timeStamp - p.t > 105 || tap)
      if (tap && (p.dial || !m.items[p.i].locked)) pulse(p.i)
    } else if (tap && p.gate) travel('bridge')
    else if (tap && p.inspect) travel(nav.place === 'lens' ? 'bridge' : 'lens')
    else if (tap && nav.place !== 'lens') {
      if (
        tapPoint &&
        e.timeStamp - tapPoint.time < 420 &&
        Math.hypot(p.x - tapPoint.x, p.y - tapPoint.y) < 33
      ) {
        aim(e)
        const { ray } = raycaster
        if (ray.direction.y < -0.04) {
          const point = ray.at(-ray.origin.y / ray.direction.y, new T.Vector3())
          if (nav.teleport(point.x, point.z)) sound.play('portal')
        }
        tapPoint = null
      } else tapPoint = { time: e.timeStamp, x: p.x, y: p.y }
    }
    focus(-1)
    if (e.pointerType === 'touch') lastTouch = performance.now()
  }
  for (const el of [canvas, ...(deck?.querySelectorAll('[data-wheel]') ?? [])]) {
    on(el, 'pointerdown', down)
    on(el, 'pointermove', move)
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) on(el, event, finish)
    on(el, 'pointerleave', () => {
      if (!pointers.size) focus(-1)
    })
    if (el !== canvas) {
      on(el, 'pointerenter', () => focus(+el.dataset.wheel))
      on(el, 'click', (e) => {
        if (!e.detail && performance.now() - lastTouch > 350) {
          sound.start()
          pulse(+el.dataset.wheel)
        }
      })
    }
  }
  on(canvas, 'contextmenu', (e) => e.preventDefault())
  on(
    canvas,
    'wheel',
    (e) => {
      e.preventDefault()
      nav.zoom(Math.sign(e.deltaY) * 2.6)
    },
    { passive: false },
  )
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
    const key = e.code
    if (!/^(Key[WASDF]|Digit[123]|Arrow(Left|Right)|Space)$/.test(key)) return
    if (key === 'Space' && e.target.closest?.('button')) return
    e.preventDefault()
    sound.start()
    if (key === 'KeyF' && !e.repeat) {
      travel(nav.exterior ? 'bridge' : m.win && nav.place !== 'lens' ? 'lens' : 'bridge')
      return
    }
    if (nav.exterior && key.startsWith('Digit')) return
    if (key.startsWith('Digit')) {
      selected = +key.slice(-1) - 1
      focus(-1)
    }
    if (key === 'Space' && !nav.exterior && !e.repeat) pulse(selected === -1 ? 0 : selected)
    if (key.startsWith('Arrow') && selected === -1) selected = 0
    keys.add(key)
  })
  on(window, 'keyup', (e) => keys.delete(e.code))
  function clear() {
    for (const [id, p] of pointers) {
      if (p.i >= 0) m.release(p.i, id, true)
      if (p.el.hasPointerCapture(id)) p.el.releasePointerCapture(id)
    }
    tapPoint = null
    pointers.clear()
    keys.clear()
    focus(-1)
    selected = -1
    for (const h of m.items) if (h.owner === 'keyboard') m.release(h.i, 'keyboard', true)
  }
  on(window, 'blur', clear)
  function update(dt) {
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
    nav.walk(axis('KeyD', 'KeyA'), axis('KeyW', 'KeyS'), dt)
    const direction = axis('ArrowRight', 'ArrowLeft')
    for (const h of m.items) {
      if (!nav.exterior && h.i === selected && direction) {
        if (h.owner === null) m.grab(h.i, 'keyboard')
        m.move(h.i, 'keyboard', direction * dt * 1.42, dt)
      } else if (h.owner === 'keyboard') m.release(h.i, 'keyboard', true)
    }
    if (!nav.exterior && over >= 0) hover.add(over)
    if (!nav.exterior && selected >= 0 && over === -1 && !m.items[selected].locked) hover.add(selected)
  }
  return {
    update,
    clear,
    dispose() {
      clear()
      abort.abort()
    },
  }
}
