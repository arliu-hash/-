import { random } from '../scene/geometry.js'
import { terraceHeight, pond } from '../../config/garden.js'
const { sin, cos, PI } = Math
const tau = PI * 2
// Coordinates are in the same court as garden.js, in metres. The last options
// select dye, parent (world, crown, orbit) and optional secondary detail.
export function dress(place) {
  const rand = random(2640)
  for (const [a, r, k, col] of [
    [-0.39, 1.74, 0.85, 0],
    [1.64, 1.68, 0.86, 1],
    [-1.71, 1.53, 1, 2],
    [2.62, 1.56, 1.15, 0],
    [-2.62, 1.81, 0.72, 1],
    [0.96, 1.83, 0.68, 2],
  ]) {
    const x = r * sin(a),
      z = pond.z + r * cos(a)
    place('Shield', x, 0.198, z, -a + 0.6, k, col)
    place(
      'Shield',
      x - 0.28 * k * cos(a) - 0.18 * sin(a),
      0.205,
      z + 0.28 * k * sin(a) - 0.18 * cos(a),
      a + 2,
      k * 0.73,
      col + 1,
    )
    place('Dawn', x, 0.207, z, a, 1.04 * k, col)
    if (k > 0.8)
      place(
        'Dawn',
        x - 0.28 * k * cos(a) - 0.18 * sin(a),
        0.21,
        z + 0.28 * k * sin(a) - 0.18 * cos(a),
        -a,
        0.47 * k,
        col + 1,
        0,
        1,
      )
  }
  // The leaf sprays grow from the same terminal points as the ten Forma taproots.
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10 + 0.44 + 0.072 * sin(17)
    place(
      'Torch',
      2.075 * cos(a),
      1.605 + 0.464 * cos(2 * j) + 0.124 * sin(10 + j),
      -2.075 * sin(a),
      j,
      1.02 + 0.43 * rand(),
      j % 3,
      1,
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    place(
      'Chime',
      3.375 * cos(a),
      0,
      3.375 * sin(a),
      a,
      i % 3 === 1 ? 0.92 : 0.52 + 0.14 * rand(),
      0,
      2,
      i % 3 ? 1 : 0,
    )
  }
  // Side arcades. The centreline of the passage stays above head height.
  for (const [x, z, yaw] of [
    [-10.1, 0, PI / 2],
    [10.1, 0, -PI / 2],
    [0, 10, PI],
  ]) {
    for (const sign of [-1, 1]) {
      const bx = x + 1.68 * sin(yaw) + sign * 1.56 * cos(yaw)
      const bz = z + 1.68 * cos(yaw) - sign * 1.56 * sin(yaw)
      place('Silk', bx + 0.045 * sin(yaw), 3.04, bz + 0.045 * cos(yaw), yaw, 0.91, sign > 0 ? 1 : 0)
      for (let i = 0; i < 3; i++) {
        const t = sign * (1.43 - i * 0.33)
        place(
          'CascadeVine',
          x + 1.737 * sin(yaw) + t * cos(yaw),
          2.75 + Math.sqrt(1.77 ** 2 - t * t),
          z + 1.737 * cos(yaw) - t * sin(yaw),
          yaw + rand(),
          0.52 + 0.28 * rand(),
          i,
          0,
          i === 1 ? 0 : 1,
        )
      }
    }
  }
  for (const [z, sign] of [
    [7.7, -1],
    [-9.65, 1],
  ]) {
    for (const d of [-1, 1]) {
      place('Silk', 1.89 * d, 3.24, z + 0.85 * sign, 0, 0.865, 1)
      place('CascadeVine', d * 2.19, 4.59, z + 0.74 * sign, d, 0.87, 0)
      place('CascadeVine', d * 1.72, 4.46, z + 0.74 * sign, d + 1, 0.54, 1, 0, 1)
    }
  }
  // Ends of the aqueduct carry runners over the stone lip.
  for (const [x, y, z, a, n, s] of [
    [-22, -7.15, -2, 0.85, 7, 1],
    [26, -12.1, -30, -0.56, 5, 1.1],
    [-19, -10, 27, 0, 5, 1],
  ]) {
    for (let i = 0; i < n; i++) {
      const k = (i % 2 === 0 ? -1 : 1) * 1.82 + 5.4 * i
      place(
        'CascadeVine',
        x + (k * cos(a) + 0.867 * sin(a)) * s,
        y + 12.91 * s,
        z + (0.867 * cos(a) - k * sin(a)) * s,
        a,
        0.96 + rand() * 0.87,
        i % 3,
        0,
        i % 2 ? 2 : 1,
      )
    }
  }
  // Group in drifts along the two lips of each bed, never a uniform garden grid.
  for (let i = 0; i < 4; i++)
    for (let half = 0; half < 2; half++) {
      const a = PI / 4 + (i * PI) / 2 + ((half ? 1 : -1) * (PI / 2 - 0.48)) / 4
      for (let j = 0; j < terraceHeight(i, half); j++) {
        const r = 6.6 + 2.35 * j,
          h = 0.48 + j * 1.32
        for (let k = 0; k < 5; k++) {
          const q = a + (k < 3 ? -0.146 : 0.117) + 0.054 * (k % 3) + 0.017 * rand()
          const radius = r + 0.178 + rand() * 0.18
          place(
            'Torch',
            radius * sin(q),
            h,
            radius * cos(q),
            k + rand(),
            0.59 + rand() * 0.79,
            (i + j + half) % 3,
            0,
            k === 1 || k === 3 ? 0 : 1,
          )
        }
        if (j > 0) {
          const q = a + 0.026
          place(
            'CascadeVine',
            (r - 0.083) * sin(q),
            h + 0.018,
            (r - 0.083) * cos(q),
            a + 1,
            0.72 + rand() * 0.31,
            i % 2,
            0,
            1,
          )
        }
      }
    }
  // Propagator's pots, the keeper's perch, a flower rack and the sluice.
  for (const [x, z, y, k] of [
    [-4.04, 0.21, 0.344, 0.41],
    [-3.92, 0.26, 0.344, 0.4],
    [-3.78, 0.22, 0.344, 0.34],
    [-3.7, 2.94, 1.68, 0.41],
    [2.21, -3.04, 1.014, 0.49],
    [3.065, 0.09, 0, 0.42],
    [3.129, 0.13, 0, 0.38],
  ]) {
    place('Torch', x, y, z, rand() * 6, k, Math.floor(rand() * 3))
  }
  for (const [x, z, h, k] of [
    [-4.7, -0.22, 2.13, 0.43],
    [-4.74, -0.54, 2.05, 0.32],
    [-5.34, -0.27, 2.21, 0.62],
  ]) {
    place('Chime', x, h, z, 0, k)
  }
}
