import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mechanism, TAU } from '../src/game/mechanism.js'
import { ground, stops, traveler } from '../src/game/travel.js'
import { trackArc } from '../src/game/arc.js'
import { hands } from '../src/game/xr.js'
function advance(m, seconds, hz = 72) {
  for (let j = 0; j < seconds * hz; j++) m.step(1 / hz)
}

test('coasting, braking, same angular distance at different frame rates', () => {
  const results = [30, 72, 120].map((hz) => {
    const m = mechanism()
    m.grab(0, 1)
    m.move(0, 1, -0.46, 0.045)
    m.release(0, 1)
    advance(m, 1, hz)
    assert.ok(m.items[0].angle < -1.8)
    return m.items[0].angle
  })
  assert.ok(Math.max(...results) - Math.min(...results) < 1e-6)
  const m = mechanism()
  m.grab(2, 0)
  m.move(2, 0, 0.68, 0.061)
  advance(m, 0.2)
  m.release(2, 0)
  advance(m, 1)
  assert.equal(m.items[2].angle, 0.68)
})

test('snaps modulo 2π, reveals once only on release, allows post-reveal manipulation and restart', () => {
  let count = 0
  const m = mechanism((e) => {
    if (e === 'reveal') count++
  })
  for (const h of m.items) {
    m.grab(h.i, 1)
    m.move(h.i, 1, h.target - TAU + 0.09, 0.4)
    if (h.i !== 2) m.release(h.i, 1)
  }
  advance(m, 0.5)
  assert.equal(count, 0)
  m.release(2, 1)
  advance(m, 0.5)
  assert.equal(count, 1)
  assert.ok(!m.grab(2, 1))
  advance(m, 3)
  assert.ok(m.grab(2, 1))
  m.move(2, 1, 0.91, 0.3)
  m.release(2, 1)
  advance(m, 30)
  assert.equal(count, 1)
  assert.ok(m.win)
  m.reset()
  assert.ok(!m.win && m.items.every((h) => !h.locked && !h.owner && !h.speed && !h.angle))
})

test('two full circular drags cross the seam, straight and grazing rays use fallback', () => {
  const center = new T.Vector3(1, 3, 2),
    q = new T.Quaternion().setFromEuler(new T.Euler(1.28, -0.2, 0.5))
  const eye = new T.Vector3(0, 1, 10)
  const ray = (a) =>
    new T.Ray(
      eye,
      new T.Vector3(Math.sin(a), 0, Math.cos(a)).applyQuaternion(q).add(center).sub(eye).normalize(),
    )
  const arc = trackArc(center, q, 1, ray(0))
  let sum = 0
  for (let j = 1; j <= 180; j++) sum += arc(ray((j * TAU) / 90), 0)
  assert.ok(Math.abs(sum - 2 * TAU) < 1e-6)
  const flat = new T.Ray(eye, new T.Vector3(1, 0, 0))
  assert.equal(arc(flat, 0.5), 0.5)
})

test('bridge margins, perimeter gaps, thirty stairs, continuous crossing and portal events', () => {
  for (const [x, z] of Object.values(stops)) assert.notEqual(ground(x, z), null)
  for (const a of [0, TAU / 3, -TAU / 3])
    for (let i = 0; i <= 120; i++) {
      const d = 5 + (i * 7) / 120
      assert.notEqual(ground(d * Math.sin(a), d * Math.cos(a)), null)
    }
  for (let i = 0; i < 30; i++) {
    const a = ((i + 0.25) * 0.34) / 18
    assert.ok(Math.abs(ground(-18 + 18 * Math.cos(a), 14 + 18 * Math.sin(a)) + (i + 0.25) * 0.15) < 1e-6)
  }
  for (const [x, z] of [
    [0, 0],
    [2, 8],
    [14.5, 0],
    [0, 25],
    [0, -7],
  ])
    assert.equal(ground(x, z), null)
  const rig = new T.Group(),
    cam = new T.PerspectiveCamera(),
    portals = []
  rig.add(cam)
  const nav = traveler(rig, cam, (where) => portals.push(where))
  nav.jump('stair')
  for (let i = 0; i < 250; i++) nav.walk(0, 1, 1 / 72)
  assert.deepEqual(portals, ['exterior', 'observatory'])
  assert.ok(rig.position.z < 12.4)
  nav.jump('bridge')
  for (let i = 0; i < 200; i++) nav.walk(1, 0, 1 / 72)
  assert.ok(Math.abs(rig.position.x) < 0.86)
})

test('simulated XR controllers own independent hoops, haptics, tracking loss and unmount', () => {
  const pointers = [new T.Group(), new T.Group()],
    grips = [new T.Group(), new T.Group()]
  const rig = new T.Group(),
    m = mechanism(),
    pulses = []
  const xr = { isPresenting: true, getController: (i) => pointers[i], getControllerGrip: (i) => grips[i] }
  const world = {
    center: new T.Vector3(0, 3.5, 0),
    near: (p) => ({ i: p.x < 0 ? 0 : 1, a: 0, depth: 0 }),
    tangent: () => new T.Vector3(1, 0, 0),
  }
  const handler = hands({
    renderer: { xr },
    rig,
    camera: new T.PerspectiveCamera(),
    nav: { exterior: false },
    world,
    m,
    sound: { start() {} },
    hover: new Set(),
    travel: () => {},
  })
  handler.mount()
  grips[0].position.x = grips[1].position.x = -1
  for (const controller of pointers) {
    controller.dispatchEvent({
      type: 'connected',
      data: { gamepad: { axes: [], hapticActuators: [{ pulse: (value) => pulses.push(value) }] } },
    })
    controller.dispatchEvent({ type: 'selectstart' })
  }
  assert.equal(m.items[0].owner, pointers[0])
  grips[1].position.x = 1
  pointers[1].dispatchEvent({ type: 'selectstart' })
  assert.equal(m.items[1].owner, pointers[1])
  for (let i = 0; i < 8; i++) {
    grips[0].position.x += (0.54 * 1.22) / 8
    grips[1].position.x -= (0.54 * 1.57) / 8
    handler.update(1 / 72)
    m.step(1 / 72)
  }
  pointers[0].dispatchEvent({ type: 'selectend' })
  pointers[1].dispatchEvent({ type: 'disconnected' })
  assert.ok(m.items[0].locked && m.items[1].locked)
  assert.ok(m.items.every((h) => h.owner === null))
  assert.ok(pulses.length >= 4)
  handler.dispose()
  assert.equal(rig.children.length, 0)
  for (const c of pointers) assert.equal(c.children.length, 0)
})
