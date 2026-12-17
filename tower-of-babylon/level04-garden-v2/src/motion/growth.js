import { MathUtils } from 'three'
import { limits } from '../../config/garden.js'
import { openPetals, pdStep } from './spring.js'

// Three independent clocks. The palm positions the head, the distance spring
// bends the soft tissue, and elapsed time opens each whorl just once.
export class Growth {
  constructor() {
    this.distance = { target: [0], value: [0], speed: [0] }
    this.petals = openPetals()
    this.started = null
    this.rate = this.flex = this.age = this.length = 0
  }
  start(t) {
    this.started ??= t
  }
  advance(length, t, dt) {
    if (this.started !== null) this.age = Math.max(0, t - this.started)
    if (dt <= 0) return
    const s = this.distance
    // Integrate a moving target in small steps, including at 30/72/120 Hz.
    const steps = Math.ceil(dt * 120)
    for (let j = 1; j <= steps; j++) {
      s.target[0] = MathUtils.lerp(this.length, length, j / steps)
      pdStep(s, 0, 1.88, 0.82, dt / steps)
    }
    const raw = MathUtils.clamp((length - this.length) / (dt * 0.91), 0, 1)
    this.rate = MathUtils.damp(this.rate, raw, raw > this.rate ? 17 : 8, dt)
    this.length = length
    this.flex = MathUtils.clamp(s.speed[0] / 2.4, -0.54, 1)
  }
  pose(layers, dt, hold) {
    if (this.started === null) return layers.setScalar(0.048 + hold * 0.23)
    // The spring supplies the initial lift, the slower envelope turns out
    // the tips. The outer petals lead and the stamens open last.
    const lift = this.petals.tick(dt, this.age)
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.096
      const u = MathUtils.smoothstep(this.age, delay, limits.petalTime - 0.09 * (3 - i))
      const x = this.age >= limits.petalTime ? 1 : 0.048 + 0.952 * (0.185 * lift[i] + 0.815 * u)
      layers.setComponent(i, Math.max(x, 0.048 + hold * 0.23))
    }
    return layers
  }
}
