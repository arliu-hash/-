// Adapted from Meta ProjectFlowerbed, src/gardening/plant-system.ts (MIT).
// Copyright (c) 2026 Meta Platforms, Inc. and affiliates. See public/assets/ProjectFlowerbed-LICENSE.txt.
export function pdStep(springs, i, frequency, damping, dt) {
  const x = springs.value[i]
  const v = springs.speed[i]
  const ks = 36 * frequency * frequency
  const kd = 9 * frequency * damping
  const s = 1 / (1 + kd * dt + ks * dt * dt)
  const accel = ks * s * (springs.target[i] - x) + (kd + ks * dt) * s * (0 - v)
  const nv = v + accel * dt
  springs.speed[i] = nv
  springs.value[i] = x + nv * dt
}
// 与花冠从外层到花心的四层独立影响值一一对应。
export function openPetals() {
  const s = { value: [0, 0, 0, 0], speed: [0, 0, 0, 0], target: [1, 1, 1, 1] }
  return {
    s,
    tick(dt, age) {
      for (let i = 0; i < 4; i++) {
        const t = age - [0, 0.09, 0.18, 0.31][i]
        if (t <= 0) continue
        const n = Math.max(1, Math.ceil(dt * 120)),
          h = dt / n
        for (let j = 0; j < n; j++) pdStep(s, i, 1.62 + 0.16 * i, t < 0.45 ? 0.83 : 1.28, h)
      }
      return s.value
    },
  }
}
