// Authoring recipes only. Each output is an independent Z-up Forma-Pipe document.
import fs from 'node:fs'
const { PI, sin, cos, sqrt } = Math,
  deg = PI / 180
const pal = {
  ivory: 'fff0d4',
  stone: 'f6d6b0',
  warm: 'eebd96',
  shade: 'cb8d79',
  clay: 'ba654e',
  wine: '87364a',
  red: 'eb6440',
  brass: 'ca8036',
  gold: 'f6b943',
  light: 'ffe293',
  bronze: '89512e',
  dark: '5a3840',
  lapis: '315390',
  deep: '182e5b',
  azure: '5783bb',
  silver: 'c4cee2',
  sea: '3ba6ae',
  sage: '619588',
  moon: 'fff1ce',
  mist: 'a699bb',
}
const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  loop = (n, f) => list(n, f)
const fmt = (x) => Number(x.toFixed(6)),
  a = (v) => '(' + v.map(fmt).join(',') + ')',
  points = (v) => '[' + v.map(a).join(',') + ']'
const m = (...v) => ' | move' + a(v),
  r = (...v) => ' | rot' + a(v),
  rz = (d) => r(0, 0, d),
  sc = (...v) => ' | scale' + a(v)
const box = (w, d, h, x = 0, y = 0, z = 0) => 'box' + a([w, d, h]) + m(x, y, z)
const ball = (R, n = 8) => 'sphere(' + fmt(R) + ',segs=' + n + ')'
const cyl = (R, h, n = 24) => 'cyl(' + fmt(R) + ',' + fmt(h) + ',segs=' + n + ')'
const ring = (R, b, h, n = 32) => 'pipe(' + [R, b, h].map(fmt) + ',segs=' + n + ')'
const lat = (p, n = 24) => 'revolve(' + points(p) + ',segs=' + n + ')'
const slab = (p, d, holes = []) =>
  'extrude2d(' +
  points(p) +
  ',' +
  fmt(-d / 2) +
  ',' +
  fmt(d / 2) +
  (holes.length ? ',holes=[' + holes.map(points) + ']' : '') +
  ')'
const face = (p, d, holes = []) => slab(p, d, holes) + r(90, 0, 0)
const arc = (R, l, h, n, x = 0, y = 0) =>
  list(n + 1, (i) => [x + R * cos((l + ((h - l) * i) / n) * deg), y + R * sin((l + ((h - l) * i) / n) * deg)])
const seg = (R, b, l, h, n = 4) => [...arc(R, l, h, n), ...arc(b, h, l, n)]
const disc = (R, n = 12, x = 0, y = 0) => arc(R, 0, 360, n, x, y).slice(0, -1)
const star = (R, n = 8, k = 0.42) =>
  list(n * 2, (i) => [sin((PI * i) / n) * R * (i % 2 ? k : 1), cos((PI * i) / n) * R * (i % 2 ? k : 1)])
const cord = (p, w, n = 5) => 'sweep(' + points(disc(w, n)) + ',' + points(p) + ')'
const sheet = (nx, ny, f, t) =>
  'sheet([' +
  list(nx, (i) => points(list(ny, (j) => f(i / (nx - 1), j / (ny - 1))))).join(',') +
  '],t=' +
  t +
  ')'
let parts = [],
  lib = {}
function put(name, c, shape, group = 'Body') {
  parts.push({ name, c, shape, group })
}
function include(id, xf = '', group = '') {
  for (const p of lib[id]) put(p.name, p.c, p.shape + xf, group || p.group)
}
function save(id) {
  lib[id] = parts
  let src = '# VI - ' + id + ' / Forma 0.4.6 / +Z up / origin in metres\nunits("m")\n'
  parts.forEach(({ name, c, shape, group }, i) => {
    let rgb = a(pal[c].match(/../g).map((x) => parseInt(x, 16) / 255))
    let metal = ['brass', 'gold', 'light', 'bronze', 'silver'].includes(c)
    src +=
      name +
      '_' +
      (i + 1) +
      ' = ' +
      shape +
      ' | mat("' +
      c +
      '",color=' +
      rgb +
      ',metallic=' +
      (metal ? 0.47 : 0) +
      ',roughness=' +
      (metal ? 0.34 : 0.77) +
      ') | group("' +
      group +
      '")\n'
  })
  fs.writeFileSync('models/' + id + '.forma', src)
  parts = []
}
// Relief alphabet. Shapes face -Y, hence both wall and circular friezes share a tooling convention.
function rosette(R, xf, c = 'gold', n = 8) {
  put('Ishtar', c, face(star(R, n), R * 0.14) + xf, 'Inlay')
}
function fan(R, xf, n = 5) {
  loop(n, (i) =>
    put(
      'Palm',
      i % 2 ? 'gold' : 'light',
      face(
        [
          [0, 0],
          [-0.21, 0.87],
          [0, 1.24],
          [0.21, 0.87],
        ].map(([x, z]) => [x * R, z * R]),
        R * 0.13,
      ) +
        r(0, (i - (n - 1) / 2) * 27, 0) +
        xf,
      'Inlay',
    ),
  )
}
function rims(R, z, h, mat = 'gold', n = 64) {
  put('Fillet', mat, ring(R, R - 0.04, h, n) + m(0, 0, z), 'Moulding')
}
// B01 stepped enamel instrument drum, alternating rosettes and relief palmettes
put('Drum', 'lapis', cyl(2.65, 0.44, 80) + m(0, 0, 0.26))
for (const [R, z, h, c] of [
  [2.7, 0.04, 0.08, 'bronze'],
  [2.69, 0.092, 0.035, 'gold'],
  [2.685, 0.431, 0.031, 'light'],
  [2.7, 0.47, 0.049, 'brass'],
  [2.61, 0.514, 0.052, 'gold'],
  [1, 0.57, 0.06, 'brass'],
  [0.87, 0.62, 0.04, 'gold'],
])
  put('Step', c, cyl(R, h, 80) + m(0, 0, z), 'Moulding')
loop(40, (i) => {
  const t = rz(i * 9)
  if (i % 2) fan(0.195, m(0, -2.655, 0.145) + t)
  else rosette(0.146, m(0, -2.655, 0.255) + t)
  put('Join', 'brass', box(0.016, 0.02, 0.32, 0, -2.65, 0.26) + rz(4.5) + t)
})
loop(40, (i) =>
  put('Pearl', 'light', cyl(0.023, 0.038, 6) + r(90, 0, 0) + m(0, -2.65, 0.39) + rz(i * 9 + 4.5)),
)
for (const R of [1.06, 1.91, 2.05, 2.49]) rims(R, 0.54, 0.009, 'bronze', 40)
loop(32, (i) => put('Dial', 'brass', box(0.2, 0.026, 0.009, 2.22, 0, 0.54) + rz(i * 11.25)))
save('B01')
// Support is an extruded offset spline, not a cylinder. Relief is swept along its profile.
const bend = (t) => 0.75 * (3 * t * t - 2 * t ** 3),
  width = (t) => 0.142 + 0.19 * (1 - t) ** 5 + 0.035 * cos(t * PI * 2)
const leg = list(20, (i) => i / 19)
put(
  'Swan',
  'brass',
  face(
    [
      ...leg.map((t) => [bend(t) - width(t), 0.09 + t * 2.69]),
      ...leg.map((t) => [bend(t) + width(t), 0.09 + t * 2.69]).reverse(),
    ],
    0.28,
  ),
)
for (const side of [-1, 1]) {
  for (const k of [-1, 1])
    put(
      'Scroll',
      'light',
      cord(
        leg.map((t) => [bend(t) + k * (width(t) - 0.025), 0.14 * side, 0.09 + t * 2.69]),
        0.014,
      ),
    )
  fan(0.25, m(0.015, 0.14 * side, 0.22))
  for (let j = 0; j < 5; j++) {
    const t = 0.21 + j * 0.136
    put(
      'Leaf',
      'gold',
      face(
        [
          [0, -0.14],
          [-0.065, 0],
          [0, 0.14],
          [0.06, 0],
        ],
        0.018,
      ) +
        r(0, 19, 0) +
        m(bend(t), 0.142 * side, 0.09 + 2.69 * t),
    )
  }
}
put('Eye', 'gold', ring(0.26, 0.153, 0.36, 36) + r(0, 90, 0) + m(0.75, 0, 2.96))
put('Shoe', 'bronze', cyl(0.39, 0.09) + sc(1, 0.74, 1) + m(0, 0, 0.045))
put('ShoeLip', 'gold', cyl(0.37, 0.07) + sc(1, 0.74, 1) + m(0, 0, 0.125))
loop(8, (i) =>
  put('Bolt', 'light', cyl(0.036, 0.045, 6) + m(0.31 * cos((i * PI) / 4), 0.21 * sin((i * PI) / 4), 0.16)),
)
put('Pin', 'bronze', cyl(0.025, 0.45, 12) + r(0, 90, 0) + m(0.865, 0, 2.56))
put('SmallBoss', 'gold', cyl(0.068, 0.11, 12) + r(0, 90, 0) + m(0.92, 0, 2.56))
put('SmallCap', 'light', cyl(0.039, 0.027, 8) + r(0, 90, 0) + m(1.086, 0, 2.56))
save('B02')
// Orbital rails are native XY; their exported normal is +Y in glTF.
for (const [id, R, w, d, c, N] of [
  ['B03', 2.75, 0.1, 0.07, 'brass', 120],
  ['B05', 2.08, 0.085, 0.046, 'gold', 96],
  ['B06', 1.76, 0.08, 0.038, 'silver', 96],
  ['B07', 2.5, 0.38, 0.046, 'lapis', 120],
  ['B08', 1.43, 0.12, 0.035, 'brass', 88],
]) {
  put('Hoop', c, ring(R, R - d, w, N))
  for (const k of [-1, 1])
    put(
      'Lip',
      id === 'B06' ? 'ivory' : 'light',
      ring(R + 0.005, R - d - 0.003, 0.012, N) + m(0, 0, k * (w / 2 - 0.004)),
      'Moulding',
    )
  if (id === 'B03' || id === 'B08')
    loop(80, (i) =>
      put(
        'Graduation',
        i % 5 ? 'bronze' : 'light',
        box(0.013, 0.008, i % 5 ? 0.031 : 0.068, 0, -R, 0.007) + rz(4.5 * i),
        'Inlay',
      ),
    )
  if (id === 'B08')
    loop(3, (i) =>
      put(
        'Index',
        'red',
        face(
          [
            [0, 0.055],
            [-0.058, -0.04],
            [0.058, -0.04],
          ],
          0.025,
        ) +
          m(0, -R, 0) +
          rz(i * 120),
      ),
    )
  if (id === 'B06')
    loop(24, (i) =>
      put(
        'Phase',
        'deep',
        face([...arc(0.032, 65, 295, 9), [0.003, -0.019], [-0.005, 0], [0.003, 0.019]], 0.012) +
          m(0, -R, 0) +
          rz(i * 15),
      ),
    )
  save(id)
}
put('Sleeve', 'brass', ring(0.07, 0.042, 0.62, 24) + r(0, 90, 0))
for (const x of [-0.295, -0.19, 0.22, 0.3])
  put('Collar', 'light', ring(0.087, 0.042, 0.033, 20) + r(0, 90, 0) + m(x, 0, 0))
put('Shaft', 'gold', cyl(0.039, 2.76, 12) + r(0, 90, 0) + m(-1.67, 0, 0), 'Rod')
save('B04')
for (const large of [true, false]) {
  let teeth = large ? 36 : 12
  put('Teeth', 'brass', 'gear(' + teeth + ',module=0.016666667,h=0.065,bore=' + (large ? 0.218 : 0.026) + ')')
  if (large) {
    put('Band', 'lapis', ring(0.271, 0.225, 0.071, 48))
    put('Hub', 'gold', ring(0.1, 0.07, 0.099, 24))
    loop(6, (i) => put('Spoke', 'gold', box(0.05, 0.15, 0.056, 0, 0.16, 0) + rz(60 * i)))
    loop(12, (i) => put('Stud', 'light', cyl(0.015, 0.083, 6) + m(0.248, 0, 0) + rz(i * 30)))
  } else put('Hub', 'gold', ring(0.058, 0.026, 0.091, 16))
  save(large ? 'B09' : 'B10')
}
put('Bearing', 'brass', ring(0.21, 0.0725, 0.068, 32))
put('Liner', 'bronze', ring(0.136, 0.0725, 0.154, 32))
loop(6, (i) => put('Rivet', 'light', cyl(0.022, 0.094, 8) + m(0, 0.167, 0) + rz(i * 60)))
save('B11')
put(
  'Alidade',
  'gold',
  slab(
    [
      [-0.11, 0],
      [-0.06, -0.037],
      [0.41, 0],
      [-0.06, 0.037],
    ],
    0.021,
  ),
)
put('Gem', 'lapis', cyl(0.04, 0.028, 8) + m(-0.068, 0, 0))
put('Tip', 'light', cyl(0.025, 0.033, 10))
save('B12')
put('Tile', 'lapis', slab(seg(2.501, 2.488, -97.45, -82.55, 5), 0.35))
rosette(0.151, m(0, -2.502, 0))
for (const k of [-1, 1]) {
  rosette(0.034, m(0, -2.506, 0.054 * k) + rz(5 * k), 'light', 4)
  put(
    'Line',
    'gold',
    cord(
      [
        [0.08 * k, -2.501, 0],
        [0.216 * k, -2.497, 0.054 * k],
        [0.32 * k, -2.485, -0.05 * k],
      ],
      0.004,
      4,
    ),
  )
}
save('B13')
put('Rays', 'gold', face(star(0.16, 16, 0.57), 0.032))
put('Orb', 'light', ball(0.087, 16) + sc(1, 0.56, 1))
put('Flange', 'brass', ring(0.098, 0.083, 0.041, 32) + r(90, 0, 0))
put('Clip', 'brass', cyl(0.054, 0.13, 10) + r(90, 0, 0) + m(0, 0.062, 0))
save('B14')
put('Moon', 'moon', ball(0.09, 18))
loop(9, (i) =>
  put('Crater', 'mist', cyl(0.009 + (i % 3) * 0.004, 0.006, 8) + m(0, 0, 0.089) + r(50 + i * 11, 0, i * 121)),
)
save('B15')
put('Grip', 'bronze', slab(star(0.0185, 16, 0.86), 0.17) + r(0, 90, 0))
for (const k of [-1, 1]) {
  put('End', 'gold', cyl(0.029, 0.035, 12) + r(0, 90, 0) + m(0.092 * k, 0, 0))
  put('Chase', 'lapis', cyl(0.022, 0.015, 12) + r(0, 90, 0) + m(0.069 * k, 0, 0))
  put('Clasp', 'brass', box(0.025, 0.075, 0.026, 0.09 * k, 0.038, 0))
}
save('B16')

// Construction kit. A bay is centered along X, front -Y, spring line at z.
function crown(w, R, z, top, d, xf = '', fine = 0) {
  put(
    'Vault',
    'stone',
    face([[-w / 2, z], ...arc(R, 180, 0, 16, 0, z), [w / 2, z], [w / 2, top], [-w / 2, top]], d) + xf,
    'Vault',
  )
  if (!fine) return
  for (const side of [-1, 1]) {
    const offset = m(0, (side * d) / 2, z) + xf
    loop(fine, (i) => {
      let l = (180 * i) / fine,
        h = (180 * (i + 1)) / fine
      put(
        'Wedge',
        i % 2 ? 'ivory' : 'warm',
        face(seg(R + (i === (fine - 1) / 2 ? 0.235 : 0.157), R - 0.006, l + 0.24, h - 0.24, 2), 0.07) +
          offset,
        'Rim',
      )
    })
  }
}
// Spiral approach: centreline radius 18. Six risers per modular section.
const stepAngle = 0.34 / 18 / deg
loop(6, (i) => {
  let a0 = i * stepAngle
  put(
    'Tread',
    i % 2 ? 'ivory' : 'stone',
    slab(seg(19.6, 16.4, a0, a0 + stepAngle, 1), 0.36) + m(-16.4, 0, i * 0.15 - 0.03),
  )
  put('Lip', 'warm', slab(seg(19.61, 16.39, a0, a0 + 0.1, 1), 0.04) + m(-16.4, 0, i * 0.15 + 0.124))
  put('Skirt', 'warm', slab(seg(19.6, 19.35, a0, a0 + stepAngle, 1), 0.31) + m(-16.4, 0, i * 0.15 + 0.3))
})
// Sloping outer rail follows the ascent pitch and closes on the next piece.
const rail = list(7, (i) => [
  19.475 * cos(i * stepAngle * deg) - 16.4,
  19.475 * sin(i * stepAngle * deg),
  0.91 + i * 0.15,
])
put('Rail', 'gold', cord(rail, 0.036, 8), 'BrassRail')
for (const [x, y, z] of [rail[0], rail[3]]) {
  put('Post', 'brass', cyl(0.05, 0.556, 8) + m(x, y, z - 0.25), 'BrassRail')
  put('Pearl', 'gold', ball(0.085, 5) + m(x, y, z + 0.062), 'BrassRail')
}
save('A01')
for (const side of [-1, 1]) {
  let X = side * 2.8
  put('Pier', 'stone', box(2, 1.4, 3, X, 0, 1.5))
  // Saddle outline up the stepped buttresses
  for (const [z, w, h, c] of [
    [0.18, 2.14, 0.36, 'warm'],
    [0.41, 2.08, 0.1, 'ivory'],
    [0.78, 2, 0.56, 'lapis'],
    [1.11, 2.04, 0.09, 'ivory'],
    [3.53, 2.05, 0.11, 'warm'],
    [5.23, 2.14, 0.15, 'ivory'],
  ]) {
    put('Course', c, box(w, 1.48, h, X, 0, z))
  }
  for (const b of [-1, 1]) {
    loop(4, (i) => rosette(0.204, m(X + (i - 1.5) * 0.46, b * 0.746, 0.78)))
    put('Jamb', 'ivory', box(0.19, 0.15, 2.52, side * 1.894, b * 0.705, 1.81))
    put('Cap', 'gold', box(0.25, 0.215, 0.085, side * 1.9, b * 0.705, 3.05))
  }
}
crown(7.6, 1.8, 3, 5.24, 1.4, '', 17)
put('Lintel', 'lapis', box(7.63, 1.46, 0.29, 0, 0, 5.37))
put('Coping', 'ivory', box(7.68, 1.51, 0.16, 0, 0, 5.59))
for (const b of [-1, 1]) {
  put('KeyRim', 'gold', box(1, 0.11, 0.96, 0, b * 0.77, 5.14))
  put('Key', 'lapis', box(0.94, 0.13, 0.9, 0, b * 0.78, 5.14))
  rosette(0.4, m(0, 0.851 * b, 5.14))
  loop(12, (i) => put('Stud', 'light', box(0.069, 0.03, 0.069, (i - 5.5) * 0.61, b * 0.737, 5.37) + ''))
}
loop(11, (i) => put('Merlon', 'stone', box(0.418, 1.36, 0.34, (i - 5) * 0.705, 0, 5.83)))
put('Threshold', 'ivory', box(3.59, 1.55, 0.16, 0, 0, -0.076))
save('A02')
put('Pier', 'stone', box(0.68, 0.68, 3, 0, 0, 1.5))
for (const [z, w, h, c] of [
  [0.1, 0.9, 0.2, 'warm'],
  [0.24, 0.8, 0.08, 'ivory'],
  [0.46, 0.72, 0.38, 'lapis'],
  [0.67, 0.74, 0.07, 'ivory'],
  [2.69, 0.75, 0.12, 'warm'],
  [2.91, 0.86, 0.12, 'ivory'],
  [3.01, 0.88, 0.08, 'gold'],
])
  put('Moulding', c, box(w, w, h, 0, 0, z))
for (const d of [0, 180]) fan(0.225, m(0, -0.36, 0.31) + rz(d), 5)
save('A03')
// Shared endpoints: separate piers are instanced at joints in the assembly.
const chord = 27 * sin(7.5 * deg)
for (const j of [0, 1]) {
  const xf = m(0, -13.5 * cos(deg * 7.5), 0) + rz(7.5 + j * 15) + m(0, 13.5, 0)
  crown(chord, 1.411, 3, 4.67, 0.67, xf)
  put('ArchRim', 'ivory', face(seg(1.548, 1.406, 0, 180, 16), 0.725) + m(0, 0, 3) + xf, 'Rim')
  put(
    'Key',
    'warm',
    face(
      [
        [-0.1, 0],
        [0.1, 0],
        [0.18, 0.34],
        [-0.18, 0.34],
      ],
      0.75,
    ) +
      m(0, 0, 4.39) +
      xf,
  )
  put('Header', 'ivory', box(chord + 0.07, 0.81, 0.13, 0, 0, 4.735) + xf)
  put('Frieze', 'lapis', box(chord, 0.702, 0.113, 0, 0, 4.583) + xf)
  let end = m(0, -13.5, 0) + rz(j * 15) + m(0, 13.5, 0)
  include('A03', end, 'Columns')
  put('Shield', 'lapis', box(0.79, 0.73, 0.83, 0, 0, 4.11) + end)
  for (const k of [-1, 1]) rosette(0.31, m(0, k * 0.371, 4.11) + end)
}
include('A03', m(0, -13.5, 0) + rz(30) + m(0, 13.5, 0), 'LastPier')
save('A04')
// Floating plinth: hand-built scalloped soffit with open arches and descending masonry.
put('Drum', 'lapis', cyl(5.98, 0.48, 96) + m(0, 0, -0.395))
for (const z of [-0.19, -0.61]) rims(6.012, z, 0.055, 'gold', 96)
loop(64, (i) => {
  if (i % 2) fan(0.226, m(0, -5.984, -0.543) + rz((i * 360) / 64))
  else rosette(0.172, m(0, -5.982, -0.408) + rz((i * 360) / 64))
})
loop(24, (i) => {
  const xf = m(0, -5.63, 0) + rz(15 * i + 7.5)
  crown(1.49, 0.596, -1.4, -0.635, 0.52, xf)
  const p = m(0, -5.68, 0) + rz(15 * i)
  put('Corbel', 'warm', box(0.305, 0.52, 0.32, 0, 0, -1.54) + p)
  put('Lip', 'ivory', box(0.417, 0.61, 0.102, 0, 0, -1.386) + p)
})
loop(10, (i) => {
  const R = 5.15 - i * 0.5
  put('Course', i % 2 ? 'warm' : 'stone', cyl(R, 0.315, 48) + m(0, 0, -0.77 - 0.311 * i))
})
put(
  'Pendant',
  'brass',
  lat(
    [
      [0.002, -4.4],
      [0.14, -4.065],
      [0.197, -3.962],
      [0.134, -3.82],
      [0.26, -3.75],
      [0.26, -3.63],
      [0.002, -3.63],
    ],
    16,
  ),
)
loop(24, (i) =>
  put('Lining', 'ivory', face(seg(0.67, 0.593, 0, 180, 10), 0.042) + m(0, -5.9, -1.4) + rz(i * 15 + 7.5)),
)
save('A05')
put('Pavement', 'warm', cyl(6, 0.149, 96) + m(0, 0, -0.0855))
loop(16, (i) => {
  const xf = rz(22.5 * i)
  for (const [R, b] of [
    [3.51, 0.14],
    [4.46, 3.52],
    [5.55, 4.47],
    [5.96, 5.6],
  ]) {
    put('Stone', i % 3 ? 'stone' : 'ivory', slab(seg(R, b, -11.19, 11.19, 6), 0.019) + m(0, 0, -0.0095) + xf)
  }
  put(
    'Ray',
    i % 2 ? 'brass' : 'gold',
    slab(
      [
        [1.8, -0.34],
        [i % 2 ? 4.97 : 5.49, 0],
        [1.8, 0.34],
      ],
      0.008,
    ) +
      m(0, 0, 0.002) +
      xf,
  )
})
for (const R of [2.88, 3.06, 5.59, 5.97]) rims(R, 0.002, 0.008, 'brass', 96)
loop(96, (i) =>
  put('Ticks', 'brass', box(i % 4 ? 0.08 : 0.18, 0.019, 0.006, 5.72, 0, 0.003) + rz((i * 360) / 96)),
)
save('A06')
put('Wall', 'stone', box(2, 0.244, 0.51, 1, 0, 0.255))
put('Top', 'ivory', box(2, 0.26, 0.073, 1, 0, 0.552))
put('Bar', 'gold', cyl(0.029, 2, 10) + r(0, 90, 0) + m(1, 0, 0.843))
put('Post', 'brass', cyl(0.046, 0.31, 10) + m(0, 0, 0.724))
put('Finial', 'gold', ball(0.066, 7) + m(0, 0, 0.883))
put('Panel', 'lapis', box(1.86, 0.251, 0.345, 1, 0, 0.309))
loop(5, (i) => rosette(0.128, m(0.27 + i * 0.36, -0.13, 0.31)))
save('A07')
// Bridge meets circular deck at both ends. Origin is 6m from centre.
const endY = (R, x) => sqrt(R * R - x * x) - 6
const bridge = (x, y, A, B) => [
  ...list(9, (i) => [x + ((y - x) * i) / 8, -endY(A, x + ((y - x) * i) / 8)]),
  ...list(9, (i) => [y - ((y - x) * i) / 8, -endY(B, y - ((y - x) * i) / 8)]),
]
put('Deck', 'warm', slab(bridge(-1.1, 1.1, 5.99, 11.01), 0.36) + m(0, 0, -0.2))
loop(10, (i) =>
  loop(2, (j) => {
    let x = j - 1
    put(
      'Flag',
      (i + j) % 3 ? 'stone' : 'ivory',
      slab(bridge(x + 0.005, x + 0.995, 6.003 + i * 0.5, 6.496 + i * 0.5), 0.034) + m(0, 0, -0.017),
    )
  }),
)
for (const k of [-1, 1]) {
  loop(10, (i) => put('Kerb', 'ivory', box(0.1, 0.494, 0.16, 1.05 * k, -i * 0.5 - 0.178, 0.043)))
  const ha = list(17, (i) => [(i * 5) / 16 - 2.5, -1.25 + 0.8 * sin((i * PI) / 16)])
  put('Rib', 'stone', face([...ha, [2.5, -0.3], [-2.5, -0.3]], 0.19) + rz(90) + m(k * 0.96, -2.43, 0))
}
save('A08')
include('A03')
put('Stump', 'stone', box(0.695, 0.705, 1.41, 0, 0, 3.69))
put('Shield', 'lapis', box(0.76, 0.77, 0.75, 0, 0, 4.02))
for (let k of [-1, 1]) rosette(0.286, m(0, 0.39 * k, 4.02))
loop(6, (i) =>
  put(
    'Wedge',
    i % 2 ? 'ivory' : 'stone',
    face(seg(1.74, 1.41, 180 - 11 * i, 169.2 - 11 * i, 2), 0.68) + m(1.75, 0, 3),
  ),
)
save('A09')
put(
  'Stone',
  'stone',
  face(
    [
      [-0.37, 0],
      [-0.13, -0.22],
      [0.16, -0.05],
      [0.38, -0.17],
      [0.38, -1.8],
      [-0.37, -1.8],
    ],
    0.75,
  ),
)
for (const [w, h, z, c] of [
  [0.9, 0.176, -1.3, 'warm'],
  [1, 0.5, -1.64, 'lapis'],
  [1.14, 0.17, -1.95, 'ivory'],
  [0.85, 0.16, -2.1, 'warm'],
  [0.58, 0.24, -2.29, 'stone'],
])
  put('Capital', c, box(w, w, h, 0, 0, z))
loop(4, (i) => rosette(0.213, m(0, -0.505, -1.64) + rz(i * 90)))
put(
  'Bob',
  'gold',
  lat(
    [
      [0.003, -3.2],
      [0.19, -2.81],
      [0.16, -2.65],
      [0.052, -2.56],
      [0.052, -2.35],
      [0.003, -2.35],
    ],
    10,
  ),
)
save('A10')
put(
  'Island',
  'stone',
  lat(
    [
      [0.01, -3.2],
      [3.87, -0.58],
      [4, -0.16],
      [4, 0],
      [0.01, 0],
    ],
    24,
  ),
)
rims(4.01, -0.35, 0.22, 'lapis', 24)
loop(5, (i) => {
  let t = m(0, 3.24, 0) + rz(36 * i - 72)
  put('Tower', 'ivory', box(0.41, 0.42, 1.55, -1.02, 0, 0.775) + t)
  crown(2.12, 0.826, 1.55, 2.57, 0.41, t)
})
put('Dial', 'gold', ring(2.12, 1.97, 0.23, 32) + r(90, 0, 0) + m(0, 0, 2.1))
put('Dial', 'gold', ring(1.82, 1.68, 0.12, 32) + r(35, 0, 0) + m(0, 0, 2.1))
save('A11')
put('Stone', 'warm', box(0.71, 0.45, 0.36) + r(17, -13, 7))
put('Wedge', 'ivory', face(seg(1.59, 1.27, 32, 48, 2), 0.35) + m(-0.1, 0.3, -0.6), 'Wedge')
put('Shard', 'lapis', box(0.24, 0.13, 0.25, -0.53, 0.1, 0.39), 'Shard')
rosette(0.103, m(-0.53, 0.029, 0.39))
save('A12')
put('Walk', 'stone', ring(14, 11, 0.36, 144) + m(0, 0, -0.18))
rims(14.01, -0.28, 0.175, 'lapis', 144)
for (const R of [11.1, 11.31, 13.17]) rims(R, 0.001, 0.008, 'brass', 144)
loop(72, (i) => put('Seam', 'warm', box(2.95, 0.019, 0.006, 12.5, 0, 0.001) + rz(i * 5)))
save('Gallery')

// D series. The telescope's tilt axis and the stand are distinct groups.
put(
  'Tube',
  'brass',
  lat([
    [0.008, -0.44],
    [0.039, -0.44],
    [0.047, -0.31],
    [0.058, -0.31],
    [0.065, -0.15],
    [0.077, -0.15],
    [0.1, 0.4],
    [0.099, 0.44],
    [0.008, 0.44],
  ]) + r(0, 70, 0),
  'Optic',
)
for (const z of [-0.373, -0.15, 0.303, 0.405]) {
  put('Band', 'gold', cyl(z < 0 ? 0.069 : 0.112, 0.064) + m(0, 0, z) + r(0, 70, 0), 'Optic')
  put('Glaze', 'lapis', cyl(z < 0 ? 0.071 : 0.114, 0.042) + m(0, 0, z) + r(0, 70, 0), 'Optic')
}
put('Lens', 'deep', cyl(0.086, 0.018) + m(0, 0, 0.44) + r(0, 70, 0), 'Optic')
put('Hinge', 'gold', cyl(0.039, 0.26) + r(90, 0, 0))
put('Cradle', 'brass', face(seg(0.127, 0.095, 180, 360, 16), 0.05) + rz(90))
put(
  'Foot',
  'gold',
  lat(
    [
      [0.001, -0.32],
      [0.136, -0.32],
      [0.132, -0.29],
      [0.07, -0.267],
      [0.027, -0.18],
      [0.047, -0.109],
      [0.001, -0.109],
    ],
    18,
  ),
)
save('D01')
put('Plinth', 'stone', cyl(0.38, 0.119, 40) + m(0, 0, 0.06))
put('Frieze', 'lapis', cyl(0.381, 0.068, 40) + m(0, 0, 0.06))
put(
  'Needle',
  'gold',
  face(
    [
      [-0.18, 0],
      [0.19, 0],
      [0.18, 0.222],
    ],
    0.019,
  ) + m(0, 0, 0.119),
  'Gnomon',
)
loop(24, (i) => put('Hour', 'brass', box(0.2, 0.007, 0.004, 0.239, 0, 0.121) + rz(i * 15)))
save('D02')
put('Tablet', 'warm', box(0.28, 0.045, 0.37, 0, 0, 0.185) + ' | bevel(vertical,0.015,segs=2)')
rosette(0.082, m(0, -0.023, 0.249), 'brass')
put('Orbit', 'shade', ring(0.1, 0.095, 0.006) + r(90, 0, 0) + m(0, -0.023, 0.25))
loop(4, (j) =>
  loop(8, (i) =>
    put(
      'Writ',
      'bronze',
      face(
        [
          [-0.011, 0.008],
          [0.009, 0.008],
          [-0.008, -0.009],
        ],
        0.004,
      ) +
        r(0, 90 * ((i * j + i) % 3), 0) +
        m((i - 3.5) * 0.029, -0.024, 0.032 + j * 0.028),
    ),
  ),
)
save('D03')
put('Paper', 'ivory', box(0.61, 0.415, 0.005))
for (const k of [-1, 1]) {
  put('Roll', 'stone', cyl(0.032, 0.42, 14) + r(90, 0, 0) + m(k * 0.304, 0, 0.026))
  put('Rod', 'gold', cyl(0.019, 0.48, 10) + r(90, 0, 0) + m(k * 0.304, 0, 0.026))
}
for (const R of [0.065, 0.117, 0.176]) put('Chart', 'azure', ring(R, R - 0.002, 0.002, 32) + m(0, 0, 0.003))
put('Compass', 'brass', slab(star(0.064), 0.004) + m(0, 0, 0.004))
loop(12, (i) =>
  put('Dot', 'gold', cyl(0.008, 0.005, 8) + m(0.106 + 0.039 * sin(i * 1.45), 0, 0.004) + rz(30 * i)),
)
save('D04')
for (const k of [-1, 1])
  put(
    'Arm',
    'brass',
    slab(
      [
        [0, 0],
        [0.016, -0.036],
        [0, -0.23],
        [-0.006, -0.04],
      ],
      0.007,
    ) +
      rz(24 * k) +
      m(0, 0, k * 0.0035),
    k > 0 ? 'Right' : 'Left',
  )
put('Bolt', 'gold', cyl(0.022, 0.021, 10))
put('Arc', 'gold', slab(seg(0.102, 0.091, -129, -51, 16), 0.004))
save('D05')
for (const k of [-1, 1]) {
  put('Pier', 'stone', box(0.355, 0.64, 0.824, k * 0.581, 0, 0.412))
  put('Base', 'warm', box(0.44, 0.709, 0.114, k * 0.581, 0, 0.057))
  put('Panel', 'lapis', box(0.281, 0.66, 0.263, k * 0.581, 0, 0.511))
  fan(0.128, m(0.581 * k, -0.334, 0.437))
}
put('Apron', 'lapis', box(1.67, 0.69, 0.162, 0, 0, 0.719))
loop(9, (i) => rosette(0.072, m((i - 4) * 0.184, -0.346, 0.715)))
put('Counter', 'ivory', box(1.8, 0.75, 0.103, 0, 0, 0.8485))
save('D06')
loop(7, (i) =>
  put(
    'Link',
    'brass',
    ring(0.045, 0.033, 0.012, 10) + r(90, 0, 0) + rz(i * 90) + m(0, 0, -i * 0.065),
    'Links',
  ),
)
put(
  'Weight',
  'gold',
  lat(
    [
      [0.001, -0.85],
      [0.052, -0.727],
      [0.113, -0.677],
      [0.132, -0.59],
      [0.122, -0.518],
      [0.047, -0.46],
      [0.04, -0.402],
      [0.001, -0.402],
    ],
    18,
  ),
  'Bob',
)
put('Belt', 'lapis', ring(0.134, 0.11, 0.055, 18) + m(0, 0, -0.585), 'Bob')
put('Bracket', 'brass', box(0.122, 0.213, 0.068, 0, -0.081, 0.033))
save('D07')
// Guardian relief. Local X runs tail to face. The layering is cut at 7 depths.
put('Block', 'warm', box(1.7, 0.089, 2.2, 0, -0.0445, 0))
const relief = (p, y, c = 'stone', id = 'Carving') => put(id, c, face(p, 0.034) + m(0, -y, 0), 'Lamassu')
relief(
  [
    [-0.69, -0.6],
    [-0.744, -0.27],
    [-0.688, -0.105],
    [-0.51, -0.019],
    [0.073, -0.021],
    [0.26, 0.345],
    [0.492, 0.37],
    [0.584, -0.221],
    [0.49, -0.426],
    [0.25, -0.488],
    [-0.356, -0.453],
    [-0.531, -0.684],
  ],
  0.101,
)
for (const [x, dx] of [
  [-0.596, -0.08],
  [-0.385, 0.13],
  [0.277, -0.086],
  [0.444, 0.203],
]) {
  relief(
    [
      [x - 0.084, -0.284],
      [x - 0.069 + dx, -0.642],
      [x - 0.045 + dx, -0.907],
      [x + 0.128 + dx, -0.907],
      [x + 0.046 + dx, -0.8],
      [x + 0.059 + dx, -0.635],
      [x + 0.099, -0.31],
    ],
    0.118,
    'stone',
    'Leg',
  )
  put('Hoof', 'warm', box(0.15, 0.064, 0.043, x + dx + 0.036, -0.117, -0.902), 'Lamassu')
}
put('Plinth', 'ivory', box(1.65, 0.156, 0.077, 0, -0.084, -0.97))
put(
  'Tail',
  'stone',
  cord(
    [
      [-0.551, -0.125, -0.091],
      [-0.73, -0.125, -0.21],
      [-0.776, -0.125, -0.635],
      [-0.735, -0.125, -0.798],
    ],
    0.021,
  ),
)
relief(
  [
    [0.31, 0.452],
    [0.382, 0.721],
    [0.575, 0.714],
    [0.626, 0.491],
    [0.72, 0.389],
    [0.648, 0.355],
    [0.648, 0.27],
    [0.505, 0.215],
    [0.311, 0.298],
  ],
  0.129,
  'ivory',
  'Face',
)
relief(
  [
    [0.459, 0.355],
    [0.661, 0.302],
    [0.691, -0.034],
    [0.493, -0.02],
    [0.391, 0.193],
  ],
  0.147,
  'stone',
  'Beard',
)
put(
  'Eye',
  'bronze',
  face(
    [
      [0.536, 0.488],
      [0.609, 0.465],
      [0.55, 0.444],
    ],
    0.035,
  ) + m(0, -0.15, 0),
)
put(
  'Crown',
  'stone',
  face(
    [
      [0.26, 0.625],
      [0.604, 0.625],
      [0.683, 0.934],
      [0.207, 0.934],
    ],
    0.112,
  ) + m(0, -0.111, 0),
)
for (const z of [0.624, 0.682, 0.934])
  put('Band', 'ivory', box(z > 0.8 ? 0.49 : 0.406, 0.122, 0.032, 0.44, -0.125, z))
loop(8, (i) => put('Rib', 'ivory', box(0.023, 0.061, 0.22, 0.27 + i * 0.049, -0.162, 0.803)))
loop(6, (i) => put('Braid', 'warm', cyl(0.043, 0.125, 8) + r(90, 0, 0) + m(0.336, -0.115, 0.577 - i * 0.086)))
loop(4, (i) =>
  loop(4, (j) =>
    put(
      'Curl',
      'ivory',
      cyl(0.026, 0.038, 7) + r(90, 0, 0) + m(0.492 + i * 0.05 + j * 0.011, -0.163, 0.203 - j * 0.064),
    ),
  ),
)
relief(
  [
    [0.266, -0.154],
    [-0.27, -0.04],
    [-0.762, 0.555],
    [-0.74, 0.949],
    [-0.258, 0.513],
    [0.171, 0.282],
    [0.362, -0.061],
  ],
  0.13,
  'stone',
  'Wing',
)
loop(10, (i) => {
  let x = -0.71 + 0.01 * i,
    z = 0.949 - 0.086 * i
  put(
    'Quill',
    'shade',
    cord(
      [
        [x, -0.191, z],
        [x + 0.117, -0.191, z - 0.065],
        [0.093 + 0.013 * i, -0.191, 0.14 - 0.029 * i],
      ],
      0.009,
      4,
    ),
  )
  relief(
    [
      [x, z],
      [x + 0.117, z - 0.065],
      [0.093 + 0.013 * i, 0.14 - 0.029 * i],
      [0.155, -0.104],
      [x + 0.116, z - 0.204],
      [x, z - 0.085],
    ],
    0.15 + i * 0.003,
    'ivory',
    'Feather',
  )
})
loop(7, (i) =>
  put(
    'Pinion',
    'stone',
    face(
      [
        [-0.18, 0.113],
        [0.03, 0.024],
        [0.031, -0.019],
        [-0.037, -0.039],
      ],
      0.043,
    ) +
      r(0, i * -7, 0) +
      m(0.143 + i * 0.025, -0.18, 0.184 - i * 0.056),
  ),
)
save('D08')
put(
  'Vessel',
  'brass',
  lat(
    [
      [0.002, 0],
      [0.067, 0],
      [0.092, 0.04],
      [0.07, 0.069],
      [0.029, 0.079],
      [0.025, 0.089],
      [0.002, 0.089],
    ],
    18,
  ),
)
put(
  'Nozzle',
  'gold',
  face(
    [
      [0, 0],
      [0.14, -0.017],
      [0.146, 0.019],
      [0, 0.052],
    ],
    0.039,
  ) + m(0, 0, 0.046),
)
put('Loop', 'gold', ring(0.047, 0.035, 0.012, 16) + r(90, 0, 0) + m(-0.075, 0, 0.081))
put(
  'Flame',
  'light',
  lat(
    [
      [0.001, 0],
      [0.017, 0.022],
      [0.013, 0.048],
      [0.001, 0.093],
    ],
    9,
  ) + m(0.136, 0, 0.058),
  'Flame',
)
save('D09')
put(
  'Glaze',
  'lapis',
  lat([
    [0.01, 0],
    [0.118, 0],
    [0.113, 0.063],
    [0.197, 0.315],
    [0.19, 0.408],
    [0.107, 0.515],
    [0.123, 0.6],
    [0.143, 0.62],
    [0.106, 0.619],
    [0.084, 0.527],
    [0.113, 0.453],
    [0.01, 0.328],
  ]),
)
for (const [z, R] of [
  [0.04, 0.12],
  [0.351, 0.197],
  [0.431, 0.18],
  [0.597, 0.133],
])
  rims(R, z, 0.019, 'gold', 24)
for (const k of [-1, 1])
  put(
    'Handle',
    'brass',
    cord(
      [
        [0.112 * k, 0, 0.57],
        [k * 0.212, 0, 0.574],
        [k * 0.255, 0, 0.499],
        [k * 0.198, 0, 0.343],
      ],
      0.019,
      7,
    ),
  )
loop(12, (i) => rosette(0.029, m(0, -0.196, 0.389) + rz(i * 30)))
save('D10')
put('Medal', 'brass', cyl(0.15, 0.039) + r(90, 0, 0) + m(0, 0, 0.078))
put('Mane', 'gold', face(star(0.138, 12, 0.714), 0.043) + m(0, -0.036, 0.079))
put('Feline', 'brass', ball(0.081, 8) + m(0, -0.049, 0.077))
for (let k of [-1, 1]) {
  put('Ear', 'gold', ball(0.024, 6) + m(k * 0.057, -0.079, 0.131))
  put('Eye', 'bronze', ball(0.009, 6) + m(k * 0.031, -0.122, 0.086))
}
put('Jaw', 'gold', ball(0.048, 6) + m(0, -0.11, 0.032))
put('Ring', 'gold', ring(0.098, 0.072, 0.029, 14) + r(90, 0, 0) + m(0, -0.129, -0.085), 'Drop')
save('D11')
put('Pole', 'brass', cyl(0.023, 1.25, 10) + m(0, 0, -0.58))
put('Tip', 'gold', ball(0.054, 7) + m(0, 0, 0.067))
for (const v of [0, 1]) {
  put(
    'Cloth',
    v ? 'clay' : 'red',
    sheet(
      17,
      4,
      (u, f) => [
        1.7 * u,
        0.132 * sin(10 * u) + 0.027 * f * sin(16 * u),
        -0.23 * v - 0.21 * f * (1 - 0.95 * u) + 0.15 * sin(7 * u) - 0.16 * u,
      ],
      0.008,
    ),
    'Flag',
  )
}
rosette(0.084, m(0.244, 0.091, -0.012))
save('D12')

// Sky models use unit radius, with viewing distance set at assembly.
put('Photosphere', 'light', ball(1, 20))
put('Corona', 'gold', face(star(1.106, 40, 0.98), 0.02))
save('C01')
put('Luna', 'moon', ball(1, 24))
loop(21, (i) => {
  let d = 0.025 + 0.073 * (0.5 + 0.5 * sin(i * 18.21))
  let t = r(46 + (88 * (i % 11)) / 11, 0, i * 137.51)
  put('Mare', i % 3 ? 'silver' : 'mist', cyl(d, 0.014, 10) + m(0, 0, 0.995) + t)
  put('Ejecta', 'ivory', ring(d * 1.04, d * 0.83, 0.02, 10) + m(0, 0, 0.996) + t)
})
save('C02')
put('Jove', 'warm', ball(1, 22))
for (const [R, b, c] of [
  [1.48, 1.29, 'silver'],
  [1.93, 1.52, 'ivory'],
  [2.04, 1.975, 'mist'],
])
  put('Rings', c, ring(R, b, 0.013, 64), 'Dust')
for (const z of [-0.53, -0.49, -0.37, 0.136, 0.25, 0.29])
  put('Storm', 'shade', cyl(sqrt(1 - z * z) + 0.009, 0.037, 32) + m(0, 0, z))
save('C03')
put(
  'Rock',
  'mist',
  'loft(' +
    '[(0,' +
    points(disc(0.33, 7)) +
    '),(.37,' +
    points(disc(0.61, 7, 0.051, -0.15)) +
    '),(.75,' +
    points(disc(0.29, 7, 0.24)) +
    ')])' +
    m(0, 0, -0.38),
)
save('C04')
// Little globe. Flatten the north cap and trace gilded land on the surface.
put('Ocean', 'sea', lat([...arc(0.45, -89.7, 30, 21), [0.001, 0.225]], 48))
loop(9, (i) => {
  const a0 = (i * 2 * PI) / 9
  put(
    'Land',
    i % 2 ? 'gold' : 'brass',
    sheet(
      9,
      4,
      (u, v) => {
        const t = (u - 0.49) * (0.71 + 0.2 * cos(4 * i)) - 0.093 + 0.119 * sin(9 * i) + 0.028 * sin(5 * v + i)
        const h =
          a0 +
          0.092 * sin(5 * u + i) +
          (v - 0.5) * (0.2 + 0.29 * sin(u * PI)) * (0.79 + 0.236 * sin(u * 21 + 4 * i))
        return [0.455 * cos(h) * cos(t), 0.455 * sin(h) * cos(t), 0.455 * sin(t)]
      },
      0.011,
    ),
    'Relief',
  )
})
for (const z of [-0.1, -0.127])
  put('Latitude', 'light', ring(sqrt(0.46 ** 2 - z * z), 0.419, 0.008, 48) + m(0, 0, z))
save('C05')
// 5 storeys, arched galleries, 5 uninterrupted ramp turns. All values in metres.
loop(5, (j) => {
  let R = 0.185 - 0.026 * j,
    N = 16 - 2 * j,
    h = 0.091,
    z = h * j,
    l = 2 * R * Math.tan(PI / N)
  put('Core', 'shade', cyl(R * 0.65, h, N) + m(0, 0, z + h / 2))
  loop(N, (i) => {
    const xf = m(0, -R, z) + rz(((i + 0.5) * 360) / N)
    put(
      'Portal',
      'stone',
      face(
        [
          [-l / 2, 0],
          [-l * 0.34, 0],
          ...arc(0.34 * l, 180, 0, 8, 0, 0.047),
          [l * 0.34, 0],
          [l / 2, 0],
          [l / 2, h],
          [-l / 2, h],
        ],
        0.018,
      ) + xf,
    )
  })
  put('Floor', 'ivory', cyl(R + 0.011, 0.006, 32) + m(0, 0, z + 0.003))
  put(
    'Ramp',
    'warm',
    sheet(
      49,
      2,
      (u, v) => {
        const t = 2 * PI * u,
          R0 = R + 0.012 - 0.026 * u + 0.022 * v
        return [R0 * sin(t), -R0 * cos(t), z + 0.002 + h * u]
      },
      0.008,
    ),
    'Road',
  )
})
put(
  'Gate',
  'lapis',
  face(
    [
      [-0.043, 0],
      [-0.022, 0],
      ...arc(0.022, 180, 0, 9, 0, 0.051),
      [0.022, 0],
      [0.043, 0],
      [0.043, 0.141],
      [-0.043, 0.141],
    ],
    0.04,
  ) + m(0, -0.204, 0),
)
put('Sun', 'gold', cyl(0.016, 0.006, 16) + r(90, 0, 0) + m(0, -0.226, 0.107))
for (const k of [-1, 1]) put('Pylon', 'ivory', box(0.016, 0.046, 0.151, k * 0.042, -0.204, 0.0755))
put('Crown', 'stone', ring(0.063, 0.053, 0.043, 16) + m(0, 0, 0.475))
put(
  'Oculus',
  'ivory',
  face(
    [
      [-0.035, 0],
      [0.035, 0],
      [0.035, 0.083],
      [-0.035, 0.083],
    ],
    0.014,
    [disc(0.021, 16, 0, 0.05)],
  ) + m(0, -0.057, 0.456),
)
put(
  'Pennant',
  'red',
  face(
    [
      [0, 0],
      [0.047, 0.003],
      [0.038, -0.004],
      [0.052, -0.011],
      [0, -0.012],
    ],
    0.002,
  ) + m(0.029, -0.058, 0.554),
)
put('Staff', 'brass', cyl(0.002, 0.061, 6) + m(0.029, -0.058, 0.529))
save('C06')
put('City', 'stone', cyl(0.39, 0.033, 52))
put('Wall', 'warm', ring(0.39, 0.377, 0.061, 56))
put('Canal', 'sea', slab(seg(0.303, 0.275, -78, 213, 36), 0.006) + m(0, 0, 0.018))
loop(45, (i) => {
  let a = i * 8,
    xf = m(0, -(i % 2 ? 0.329 : 0.248), 0.016) + rz(a),
    h = 0.023 + 0.04 * (0.5 + 0.5 * cos(i * 74))
  put('Villa', i % 3 ? 'ivory' : 'warm', box(0.044, 0.041, h, 0, 0, h / 2) + xf)
  put('Door', 'dark', box(0.009, 0.003, 0.017, 0, -0.021, 0.011) + xf)
  put('Merlon', 'stone', box(0.03, 0.014, 0.02, 0, -0.384, 0.036) + rz(a))
})
put('Gate', 'lapis', box(0.088, 0.035, 0.08, 0, -0.374, 0.029))
rosette(0.024, m(0, -0.393, 0.03))
save('C07')
put('Drum', 'gold', cyl(0.021, 0.006, 14) + m(0, 0, 0.003))
for (const [R, x, c] of [
  [0.024, 90, 'brass'],
  [0.022, 32, 'lapis'],
  [0.02, 142, 'gold'],
])
  put('Orbit', c, ring(R, R - 0.002, 0.003, 16) + r(x, 0, 0) + m(0, 0, 0.03))
save('C08')
const path = [
  [-3, 0, 0.7],
  [-2, 0, -0.5],
  [-1, 0, -0.25],
  [0, 0, 0.8],
  [1, 0, 0.2],
  [2, 0, 0.45],
  [3, 0, -1],
]
put('Path', 'light', cord(path, 0.014, 4))
for (const [x, y, z] of path) rosette(0.19, m(x, y, z), 'light')
save('C09')
for (const R of [24, 23.6, 22.7]) put('Orbit', 'light', ring(R, R - 0.037, 0.04, 60), 'Track')
for (let i = 0; i < 3; i++)
  put('Satellite', 'gold', ball(0.27, 8) + m(0, -[24, 23.6, 22.7][i], 0) + rz(i * 130), 'Bead')
save('C10')
include('C05', m(0, 0, -0.195), 'Globe')
include('C07', m(0, 0, 0.046), 'Town')
include('C06', m(0, 0, 0.063), 'Tower')
include('C08', m(0, 0, 0.564), 'Echo')
save('C11')
for (let s of [-1, 1]) {
  put('Pier', 'ivory', box(0.86, 1, 5.4, s * 1.57, 0, 2.7))
  put('Face', 'lapis', box(0.42, 1.025, 2.8, s * 1.57, 0, 1.8))
  for (let z of [0.3, 3.3, 5.31]) put('Belt', 'warm', box(0.96, 1.09, 0.13, s * 1.57, 0, z))
}
crown(2.32, 1.14, 2.82, 4.14, 0.91, '', 11)
put('Top', 'lapis', box(2.32, 0.91, 1.09, 0, 0, 4.682))
put('Sun', 'gold', cyl(0.349, 1, 32) + r(90, 0, 0) + m(0, 0, 4.679))
save('C12')
