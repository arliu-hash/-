// Each call only writes Forma-Pipe. Geometry and tessellation belong to Forma 0.4.6.
import fs from 'node:fs'
const { PI, sin, cos, pow } = Math,
  tau = 2 * PI
const pal = {
  stone: 'f4d5ad',
  cream: 'ffedce',
  pinkstone: 'd89b87',
  shadow: 'a56663',
  umber: '673e41',
  gold: 'dd9537',
  honey: 'ffbd45',
  lemon: 'ffe691',
  metal: 'b5682b',
  blue: '365791',
  tile: '5686ac',
  navy: '25395e',
  teal: '498d83',
  water: '60b7b8',
  loam: '885b4c',
  green: '3f7864',
  sage: '8daa79',
  leaf: 'acc07b',
  dark: '24534e',
  cedar: '436957',
  blush: 'ffb49b',
  shell: 'ffdebd',
  salmon: 'fd896d',
  peach: 'ff996e',
  berry: 'd95a68',
  wine: '9f465c',
  lilac: 'c99bcf',
  sky: 'aacbee',
  wood: 'c0845c',
  milk: 'fff3df',
}
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  arr = (a) => '(' + a.map((v) => +v.toFixed(6)).join(',') + ')',
  pts = (a) => '[' + a.map(arr).join(',') + ']'
const m = (...v) => ' | move' + arr(v),
  r = (...v) => ' | rot' + arr(v),
  s = (...v) => ' | scale' + arr(v),
  turn = (x) => r(0, 0, x)
const box = (...v) => 'box' + arr(v.slice(0, 3)) + (v.length > 3 ? m(...v.slice(3)) : '')
const cyl = (rad, h, n = 16) => 'cyl(' + rad + ',' + h + ',segs=' + n + ')'
const pipe = (a, b, h, n = 40) => 'pipe(' + [a, b, h].join(',') + ',segs=' + n + ')'
const lat = (prof, n = 24) => 'revolve(' + pts(prof) + ',segs=' + n + ')'
const prism = (a, d) => 'extrude2d(' + pts(a) + ',' + -d / 2 + ',' + d / 2 + ')'
const face = (a, d) => prism(a, d) + r(90, 0, 0)
const sweep = (path, width, k = 0.25, N = 5) =>
  'sweep(' +
  pts(seq(N, (i) => [width * cos((tau * i) / N), width * sin((tau * i) / N)])) +
  ',' +
  pts(path) +
  ',scale_end=' +
  k +
  ')'
const sheet = (nx, ny, f, t) =>
  'sheet([' +
  seq(nx, (j) => pts(seq(ny, (i) => f(j / (nx - 1), (i * 2) / (ny - 1) - 1)))).join(',') +
  '],t=' +
  t +
  ')'
let parts = [],
  book = {}
function add(group, name, c, body) {
  const rgb = arr(pal[c].match(/../g).map((v) => parseInt(v, 16) / 255))
  parts.push({
    group,
    name,
    c,
    body,
    mat: ' | mat("' + c + '",color=' + rgb + ',roughness=0.64) | group("' + group + '")',
  })
}
function save(id) {
  book[id] = parts
  let src = '# Babylon IV / ' + id + ' / Z-up metres / generated for Forma-Pipe\nunits("m")\n'
  for (const [i, p] of parts.entries()) src += p.name + '_' + (i + 1) + ' = ' + p.body + p.mat + '\n'
  fs.writeFileSync('models/' + id + '.forma', src)
  parts = []
}
const include = (id, xf = '') => book[id].forEach((p) => parts.push({ ...p, body: p.body + xf }))
// P01: the core is visible between six twisted gold shells. Beadwork follows each seam.
add(
  'Seed',
  'Heart',
  'lemon',
  lat(
    seq(17, (i) => [0.002 + 0.079 * sin((PI * i) / 16) ** 0.91, 0.3 * (i / 16 - 0.5)]),
    20,
  ),
)
for (let i = 0; i < 6; i++) {
  const f = (t, v) => {
    let R = 0.002 + 0.092 * sin(PI * t) ** 0.88 * (1 - 0.07 * v * v),
      a = 0.493 * v + 1.55 * t
    return [R * cos(a), R * sin(a), 0.33 * (t - 0.5)]
  }
  const tr = turn(60 * i)
  add('Seed', 'Husk', i % 2 ? 'honey' : 'gold', sheet(14, 6, f, 0.0026) + tr)
  add(
    'Seed',
    'Seam',
    'lemon',
    sweep(
      seq(12, (j) => f(0.022 + (0.95 * j) / 11, -0.96)),
      0.002,
      1,
      4,
    ) + tr,
  )
  for (const t of [0.35, 0.55, 0.77]) {
    const q = f(t, 0)
    add(
      'Seed',
      'Star',
      'lemon',
      face(
        [
          [0, -0.012],
          [0.003, -0.002],
          [0.008, 0],
          [0.002, 0.002],
          [0, 0.012],
          [-0.002, 0.002],
          [-0.008, 0],
          [-0.002, -0.002],
        ],
        0.0018,
      ) +
        turn(90) +
        m(Math.hypot(q[0], q[1]) + 0.0006, 0, q[2]) +
        turn((t * 1.55 * 180) / PI) +
        tr,
    )
  }
}
save('P01')
add(
  'Bowl',
  'Foot',
  'metal',
  lat(
    [
      [0.138, 0],
      [0.16, 0.012],
      [0.156, 0.032],
      [0.123, 0.045],
      [0.09, 0.124],
      [0.116, 0.15],
      [0.18, 0.169],
      [0.287, 0.213],
      [0.356, 0.289],
      [0.375, 0.316],
      [0.365, 0.346],
      [0.348, 0.348],
      [0.326, 0.306],
      [0.29, 0.274],
      [0.195, 0.213],
      [0.05, 0.188],
    ],
    48,
  ),
)
for (const [R, h, w] of [
  [0.16, 0.023, 0.01],
  [0.115, 0.084, 0.009],
  [0.135, 0.147, 0.008],
  [0.373, 0.321, 0.009],
  [0.374, 0.345, 0.006],
])
  add('Bowl', 'Fillet', 'honey', pipe(R, R - w, w, 48) + m(0, 0, h))
for (let i = 0; i < 32; i++) {
  const a = turn(i * 11.25)
  add(
    'Bowl',
    'Flute',
    i % 2 ? 'honey' : 'gold',
    sheet(
      6,
      4,
      (t, v) => [
        0.113 + 0.25 * t + 0.029 * sin(t * PI) * (1 - v * v),
        (0.009 + 0.019 * sin(t * 2.36)) * v,
        0.133 + 0.044 * t + 0.114 * t * t,
      ],
      0.004,
    ) + a,
  )
  add(
    'Bowl',
    'Bud',
    'lemon',
    face(
      [
        [0.009, 0],
        [0, 0.009],
        [-0.009, 0],
        [0, -0.009],
      ],
      0.006,
    ) +
      m(0, -0.369, 0.333) +
      a,
  )
}
add('Pool', 'Mirror', 'water', cyl(0.322, 0.009, 48) + m(0, 0, 0.305))
save('P02')
add(
  'Clay',
  'Vase',
  'cream',
  lat(
    [
      [0.174, 0],
      [0.19, 0.04],
      [0.17, 0.07],
      [0.28, 0.17],
      [0.354, 0.34],
      [0.36, 0.48],
      [0.334, 0.581],
      [0.275, 0.67],
      [0.151, 0.745],
      [0.133, 0.802],
      [0.17, 0.849],
      [0.171, 0.888],
      [0.118, 0.888],
      [0.093, 0.805],
      [0.114, 0.73],
      [0.26, 0.602],
      [0.29, 0.445],
      [0.15, 0.084],
    ],
    28,
  ),
)
add(
  'Clay',
  'Glaze',
  'blue',
  lat(
    [
      [0.344, 0.32],
      [0.361, 0.34],
      [0.366, 0.48],
      [0.349, 0.537],
    ],
    28,
  ),
)
for (let i = 0; i < 2; i++)
  add(
    'Clay',
    'Handle',
    'gold',
    sweep(
      [
        [0.133, 0, 0.762],
        [0.21, 0, 0.82],
        [0.317, 0, 0.811],
        [0.388, 0, 0.717],
        [0.392, 0, 0.61],
        [0.33, 0, 0.536],
      ],
      0.026,
      0.83,
      7,
    ) + turn(i * 180),
  )
for (let i = 0; i < 16; i++)
  add(
    'Clay',
    'Iris',
    'honey',
    face(
      [
        [0, 0.072],
        [0.036, 0.021],
        [0.022, -0.029],
        [0, -0.068],
        [-0.022, -0.029],
        [-0.036, 0.021],
      ],
      0.01,
    ) +
      m(0, -0.363, 0.427) +
      turn(22.5 * i),
  )
for (const [R, z] of [
  [0.353, 0.324],
  [0.349, 0.535],
  [0.174, 0.877],
  [0.197, 0.033],
])
  add('Clay', 'Rim', 'gold', pipe(R, R - 0.012, 0.013, 28) + m(0, 0, z))
save('P03')
for (let i = 0; i < 2; i++)
  add('Halo', 'Dial', 'lemon', pipe(0.217 + i * 0.021, 0.214 + i * 0.022, 0.003, 48) + r(90, 0, 0))
for (let j = 0; j < 12; j++)
  add(
    'Halo',
    'Index',
    'honey',
    face(
      [
        [0, 0.207],
        [0.009, 0.234],
        [0, j % 3 ? 0.249 : 0.275],
        [-0.009, 0.234],
      ],
      0.006,
    ) + r(0, j * 30, 0),
  )
save('P04')
// Annular shells in two orientations. All openings stay open in three dimensions.
function arc(inner, outer, a, b, n) {
  return [
    ...seq(n + 1, (j) => [outer * cos(a + ((b - a) * j) / n), outer * sin(a + ((b - a) * j) / n)]),
    ...seq(n + 1, (j) => [inner * cos(b - ((b - a) * j) / n), inner * sin(b - ((b - a) * j) / n)]),
  ]
}
function cap(rad, h, W, H) {
  return [
    [-W, H],
    [W, H],
    [W, h],
    ...seq(29, (j) => [rad * cos((j * PI) / 28), h + rad * sin((j * PI) / 28)]),
    [-W, h],
  ]
}
function lotus(x, y, z, size, grp = 'Frieze') {
  const basic = [
    [0, 0],
    [0.16, 0.32],
    [0.42, 0.65],
    [0.33, 0.752],
    [0.127, 0.53],
    [0.14, 0.817],
    [0, 1],
    [-0.14, 0.817],
    [-0.127, 0.53],
    [-0.33, 0.752],
    [-0.42, 0.65],
    [-0.16, 0.32],
  ]
  add(
    grp,
    'Lily',
    'honey',
    face(
      basic.map(([a, b]) => [a * size, b * size]),
      0.012,
    ) + m(x, y, z),
  )
}
for (let i of [-1, 1]) {
  for (let j = 0; j < 9; j++)
    add(
      'Columns',
      'Stone',
      j % 3 ? 'stone' : 'cream',
      box(0.784, 1.28, 0.452, 1.872 * i, 0, 0.235 + j * 0.455),
    )
  for (const [z, w, h, c] of [
    [0.12, 0.96, 0.24, 'pinkstone'],
    [0.275, 0.88, 0.07, 'cream'],
    [0.472, 0.84, 0.31, 'blue'],
    [0.65, 0.88, 0.064, 'gold'],
    [3.73, 0.84, 0.28, 'blue'],
    [3.91, 0.93, 0.09, 'cream'],
    [4.14, 0.88, 0.09, 'cream'],
  ])
    add('Columns', 'Band', c, box(w, 1.36, h, i * 1.87, 0, z))
  for (let j = -1; j <= 1; j++) {
    add('Columns', 'Merlon', 'cream', box(0.181, 1.216, 0.24, i * 1.87 + 0.29 * j, 0, 4.26))
    for (let z of [0.343, 3.607]) lotus(i * 1.87 + 0.254 * j, -0.685, z, 0.234)
  }
}
add('Portal', 'Vault', 'stone', face(cap(1.506, 1.86, 1.55, 4.5), 1.115))
add('Portal', 'Enamel', 'blue', face(cap(1.511, 1.86, 1.658, 4.4), 1.34))
for (let k = 0; k < 3; k++)
  add(
    'Portal',
    'Arc',
    k === 1 ? 'metal' : 'honey',
    face(arc(1.454 + k * 0.052, 1.506 + k * 0.052, 0, PI, 32), 1.403 - k * 0.016) + m(0, 0, 1.86),
  )
for (let i of [-1, 1]) add('Portal', 'Edge', 'gold', box(0.143, 1.402, 1.86, i * 1.528, 0, 0.93))
for (const y of [-1, 1]) {
  add('Sun', 'Disc', 'gold', cyl(0.411, 0.07, 44) + r(90, 0, 0) + m(0, 0.697 * y, 3.913))
  add('Sun', 'Edge', 'lemon', pipe(0.392, 0.369, 0.082, 48) + r(90, 0, 0) + m(0, 0.697 * y, 3.913))
  add(
    'Sun',
    'Inner',
    'honey',
    lat(
      [
        [0.327, -0.033],
        [0.34, 0],
        [0.303, 0.051],
        [0.194, 0.078],
        [0.038, 0.093],
      ],
      32,
    ) +
      r(-90 * y, 0, 0) +
      m(0, y * 0.716, 3.913),
  )
  for (let j = 0; j < 30; j++) {
    const a = (tau * j) / 30,
      L = Math.min(1.548 / Math.max(0.01, Math.abs(cos(a))), 0.474 / Math.max(0.005, Math.abs(sin(a))))
    const beam = face(
      [
        [0.374, -0.021],
        [0.445, -0.039],
        [L, 0],
        [0.445, 0.039],
        [0.374, 0.021],
      ],
      0.022,
    )
    add(
      'Sun',
      'Ray',
      j % 2 ? 'gold' : 'honey',
      beam + r(0, (-360 * j) / 30, 0) + m(0, 0.693 * y, 3.913),
    )
  }
}
add('Portal', 'Cap', 'cream', box(3.43, 1.399, 0.19, 0, 0, 4.467))
add('Portal', 'Glaze', 'blue', box(3.42, 1.422, 0.133, 0, 0, 4.462))
for (let i = -9; i <= 9; i++) lotus(i * 0.172, -0.717, 4.405, 0.109)
for (let j = -5; j <= 5; j++)
  add('Portal', 'Crown', 'stone', box(0.187, 1.194, 0.216, j * 0.308, 0, 4.65))
save('A01')
for (let j = 0; j < 6; j++)
  add('Pier', 'Stone', j % 3 ? 'stone' : 'cream', box(0.475, 0.475, 0.401, 0, 0, 0.333 + 0.404 * j))
for (let [h, d, w, c] of [
  [0.115, 0.23, 0.62, 'pinkstone'],
  [0.283, 0.111, 0.547, 'cream'],
  [0.42, 0.17, 0.52, 'blue'],
  [0.526, 0.043, 0.543, 'gold'],
  [2.303, 0.06, 0.549, 'gold'],
  [2.463, 0.26, 0.522, 'blue'],
  [2.657, 0.186, 0.62, 'cream'],
])
  add('Pier', 'Fillet', c, box(w, w, d, 0, 0, h))
for (let j = -1; j <= 1; j++) lotus(j * 0.157, -0.266, 2.367, 0.178)
save('A03')
for (let i = 0; i < 18; i++)
  add(
    'Arch',
    'Voussoir',
    i % 4 ? 'stone' : 'cream',
    face(arc(1.35, 1.77, (i * PI) / 18, ((i + 1) * PI) / 18 - 0.00035, 2), 3.36),
  )
save('A04')
for (let x of [-1, 1]) for (let y of [-1, 1]) include('A03', m(x * 1.56, y * 1.36, 0))
include('A04', m(0, 0, 2.75))
save('A02')
for (let j = 0; j < 7; j++) {
  add('Flight', 'Riser', 'stone', box(3.3, 0.56, 0.14 * (j + 1), 0, 0.56 * (j + 0.5), 0.07 * (j + 1)))
  add('Flight', 'Tread', 'cream', box(3.304, 0.558, 0.042, 0, 0.56 * (j + 0.5), 0.14 * (j + 1) - 0.02))
  add('Flight', 'Edge', 'gold', box(3.304, 0.018, 0.02, 0, 0.56 * j + 0.005, 0.14 * (j + 1) - 0.019))
}
save('A05')
for (let j = 0; j < 3; j++) {
  const R = 6.6 + 2.35 * j,
    H = 0.48 + 1.32 * j,
    d = (PI / 2 - 0.48) / 4
  for (const [col, x, w, z, h] of [
    ['stone', R, 2.32, 0, H - 0.2],
    ['blue', R - 0.023, 2.37, H - 0.2, 0.155],
    ['gold', R - 0.033, 2.39, H - 0.068, 0.029],
    ['cream', R - 0.048, 0.197, H - 0.042, 0.071],
    ['cream', R + 2.165, 0.207, H - 0.042, 0.071],
    ['loam', R + 0.149, 2.016, H - 0.048, 0.048],
  ]) {
    add(
      'Terrace',
      'Arc',
      col,
      prism(arc(x, x + w, -PI / 2 - d, -PI / 2 + d, 9), h) + m(0, 0, h / 2 + z),
    )
  }
  if (j)
    for (let i = -2; i <= 2; i++)
      add(
        'Terrace',
        'Buttress',
        'cream',
        box(0.15, 0.121, H - 0.198, 0, -R + 0.03, (H - 0.198) / 2) + turn(6 * i),
      )
  save('A0' + (6 + j))
}
for (let x of [-2.385, 2.385]) {
  add('Span', 'Foot', 'stone', box(0.63, 1.5, 10, x, 0, 5))
  add('Span', 'Cap', 'cream', box(0.761, 1.64, 0.21, x, 0, 9.82))
}
add('Span', 'Vault', 'stone', face(cap(2.07, 10, 2.7, 12.65), 1.52))
add('Span', 'Trim', 'cream', face(arc(2.07, 2.28, 0, PI, 14), 1.64) + m(0, 0, 10))
for (const i of [-1, 1]) add('Span', 'Rail', 'cream', box(5.4, 0.26, 0.34, 0, 0.69 * i, 12.82))
add('Pool', 'River', 'water', box(5.4, 1.12, 0.15, 0, 0, 12.731))
save('A09')
add(
  'Island',
  'Crag',
  'pinkstone',
  lat(
    [
      [0.01, -4],
      [0.83, -2.42],
      [1.19, -2.2],
      [2.33, -1.384],
      [2.81, -0.276],
      [3, -0.175],
      [3, -0.045],
    ],
    11,
  ),
)
add('Island', 'Soil', 'sage', cyl(2.99, 0.094, 12))
for (let j = 0; j < 7; j++)
  add(
    'Island',
    'Tree',
    j % 2 ? 'cedar' : 'leaf',
    lat(
      [
        [0.12, 0.02],
        [0.24, 0.53],
        [0.189, 1],
        [0.01, 1.71],
      ],
      6,
    ) +
      s(1, 1, 0.56 + 0.43 * sin(j * 7)) +
      m(1.45 * sin(j * 2.66), 1.65 * cos(j * 2.66), 0),
  )
save('A10')
// W family. The retaining wall under the coping is real geometry.
for (const [c, ri, ro, z, h] of [
  ['stone', 2.09, 2.34, 0.103, 0.206],
  ['blue', 2.334, 2.367, 0.125, 0.138],
  ['gold', 2.36, 2.372, 0.196, 0.014],
  ['cream', 2.076, 2.392, 0.245, 0.07],
]) {
  add('Rim', 'Marble', c, prism(arc(ri, ro, -PI / 2 - PI / 24, -PI / 2 + PI / 24, 4), h) + m(0, 0, z))
}
for (let j = -1; j <= 1; j++)
  add(
    'Rim',
    'Lozenge',
    'honey',
    face(
      [
        [0, -0.049],
        [0.035, 0],
        [0, 0.049],
        [-0.035, 0],
      ],
      0.012,
    ) +
      m(0, -2.364, 0.132) +
      turn(j * 4.5),
  )
save('W04')
for (let j = 0; j < 24; j++) include('W04', turn(j * 15))
add('Pool', 'Surface', 'water', cyl(2.097, 0.016, 96) + m(0, 0, 0.185))
add('Rim', 'Bed', 'teal', cyl(2.11, 0.042, 64) + m(0, 0, 0.021))
save('W01')
add('Canal', 'Channel', 'stone', box(0.54, 1.66, 0.04, 0, 0, 0.02))
for (let i of [-1, 1]) {
  add('Canal', 'Side', 'cream', box(0.09, 1.66, 0.19, i * 0.225, 0, 0.132))
  add('Canal', 'Gold', 'gold', box(0.097, 1.66, 0.015, i * 0.225, 0, 0.228))
}
add('Pool', 'Water', 'water', box(0.36, 1.66, 0.02, 0, 0, 0.183))
save('W02')
for (let k of [-1, 1]) {
  add('Valve', 'Pillar', 'gold', box(0.069, 0.107, 0.47, 0.215 * k, 0, 0.24))
  add('Valve', 'Base', 'metal', box(0.124, 0.19, 0.032, 0.231 * k, 0, 0.016))
  for (let i of [-1, 1])
    add('Valve', 'Rivet', 'honey', cyl(0.014, 0.025, 8) + m(0.243 * k, 0.062 * i, 0.04))
}
add('Valve', 'Post', 'gold', box(0.52, 0.13, 0.072, 0, 0, 0.475))
add('Valve', 'Collar', 'teal', cyl(0.06, 0.064, 12) + m(0, 0, 0.536))
add('Wheel', 'Stem', 'metal', cyl(0.019, 0.619, 12) + m(0, 0, 0.375))
add('Wheel', 'Handle', 'honey', pipe(0.172, 0.15, 0.024, 32) + m(0, 0, 0.683))
for (let j = 0; j < 3; j++)
  add('Wheel', 'Spoke', 'gold', box(0.31, 0.016, 0.015, 0, 0, 0.684) + turn(j * 60))
add('Wheel', 'Cap', 'honey', cyl(0.044, 0.045, 12) + m(0, 0, 0.685))
add('Slider', 'Gate', 'metal', box(0.35, 0.04, 0.272, 0, 0, -0.039))
for (let i = -6; i <= 6; i++)
  add('Slider', 'Gild', 'gold', box(0.014, 0.05, 0.26, i * 0.026, 0, -0.039))
lotus(0, -0.032, -0.1, 0.172, 'Slider')
save('W03')
// Parametric botanical sheets: curled petals with watertight edges and sculpted veins.
const clamp = (x) => Math.max(0, x),
  wave = (t) => clamp(sin(PI * t))
function blossom(kind) {
  const mother = kind === 'B01',
    sun = kind === 'B05',
    violet = kind === 'B06',
    large = kind === 'G04'
  const counts = mother ? [12, 10, 8, 6] : sun ? [14, 10] : large ? [8, 7, 5] : [9, 8]
  const L = mother ? 3.43 : large ? 0.785 : 0.338
  counts.forEach((N, k) => {
    for (let i = 0; i < N; i++) {
      const phi = 2.399 * k + (i * tau) / N,
        osc = sin(i * 46.19 + k * 33),
        len = L * (1 - 0.156 * k) * (0.978 + 0.078 * osc)
      const pt = (t, v) => {
        const width = mother ? 0.189 + 0.043 * k : sun ? 0.128 + 0.04 * k : large ? 0.467 : 0.259
        const b = wave(t ** (large ? 1.37 : 1.05)) ** (large ? 0.35 : 0.73)
        const y =
          v * width * (0.1 + b) + t * t * (violet ? 0.36 : mother ? 0.137 : 0.063) * (0.72 + 0.53 * osc)
        const bend = mother
          ? -(0.195 + 0.119 * k) * t -
            0.086 * sin(PI * t) +
            0.227 * t ** 6 +
            0.098 * osc * t * t -
            0.067 * k +
            0.065 * sin(2 * PI * t + phi) * t
          : (0.29 + 0.226 * k) * t +
            0.162 * sin(PI * t) -
            0.15 * t * t * t +
            0.11 * t ** 6 +
            0.11 * osc * t * t
        const h =
          bend +
          (0.069 * v * v - 0.024 * (1 - Math.abs(v))) * b +
          (large ? 0.083 : 0.035) * sin(v * 4.1 + t * 6.4 + phi) * t * t * b
        return [len * (0.041 + 0.959 * t), len * y, len * h]
      }
      const col = mother
        ? [i % 2 ? 'blush' : 'shell', 'peach', 'blush', 'salmon'][k]
        : large
          ? ['blush', 'salmon', 'berry'][k]
          : sun
            ? [i % 2 ? 'lemon' : 'shell', 'honey'][k]
            : [i % 2 ? 'blush' : 'lilac', 'berry'][k]
      add(
        'Corolla_' + k,
        mother ? 'Petal' : 'Ray',
        col,
        sheet(mother ? 14 : large ? 10 : 8, mother ? 7 : 5, pt, mother ? 0.009 : 0.0017) +
          turn((phi * 180) / PI),
      )
      if (mother || large)
        add(
          'Veins',
          'Spine',
          k > 1 ? 'salmon' : 'blush',
          sweep(
            seq(8, (j) => {
              const p = pt(0.092 + (0.866 * j) / 7, 0)
              p[2] -= mother ? 0.016 : -0.004
              return p
            }),
            mother ? 0.016 : 0.004,
            0.21,
            4,
          ) + turn((phi * 180) / PI),
        )
    }
  })
  const sg = mother ? -1 : 1,
    H = mother ? 2.37 : large ? 0.49 : 0.173
  add(
    'Nectar',
    'Throat',
    mother ? 'berry' : large ? 'wine' : 'honey',
    lat(
      [
        [0.012, -0.08],
        [0.176, 0],
        [0.142, 0.126],
        [0.06, 0.161],
        [0.012, 0.171],
      ],
      24,
    ) + s(L, L, sg * L),
  )
  const n = mother ? 36 : large ? 18 : 13
  for (let j = 0; j < n; j++) {
    const q = j * 2.4,
      Hj = H * (0.77 + 0.265 * cos(j * 3.4)),
      k = 0.12 + (0.17 * (j % 3)) / 3
    const line = seq(mother ? 8 : 4, (i) => {
      const t = i / (mother ? 7 : 3)
      return [L * (0.045 + k * t * t), L * (mother ? 0.091 : 0.048) * t * sin(j + 3 * t), sg * Hj * t]
    })
    const tip = line.at(-1)
    add(
      'Nectar',
      'Filament',
      'honey',
      sweep(line, (mother ? 0.0033 : 0.006) * L, 0.62, 4) + turn((q * 180) / PI),
    )
    const d = L * (mother ? 0.014 : 0.03)
    add(
      'Nectar',
      'Anther',
      j % 3 ? 'gold' : 'lemon',
      lat(
        [
          [0.28 * d, -1.7 * d],
          [0.9 * d, -0.74 * d],
          [d, 0.42 * d],
          [0.28 * d, 1.36 * d],
        ],
        6,
      ) +
        m(...tip) +
        turn((q * 180) / PI),
    )
  }
}
blossom('B01')
save('B01')
for (let j = 0; j < 10; j++) {
  const a = (j * tau) / 10
  const pt = (t) => [
    (0.185 + 1.89 * t) * cos(a + t * 0.44 + 0.072 * sin(t * 17)),
    (0.185 + 1.89 * t) * sin(a + t * 0.44 + 0.072 * sin(t * 17)),
    0.045 + (1.56 + 0.464 * cos(2 * j)) * t + 0.124 * sin(t * 10 + j),
  ]
  add(
    'Roots',
    'Taproot',
    j % 3 ? 'wood' : 'gold',
    sweep(
      seq(13, (i) => pt(i / 12)),
      0.111,
      0.045,
      6,
    ),
  )
  for (let i of [3, 5, 7, 10]) {
    const q = pt(i / 12),
      d = a + (i % 3 === 1 ? 1 : -1)
    const branch = (t) => [
      q[0] + t * 0.695 * cos(d + t * 0.34),
      q[1] + t * 0.695 * sin(d + t * 0.34),
      q[2] + 0.517 * t + 0.058 * sin(10 * t),
    ]
    add(
      'Roots',
      'Fork',
      'wood',
      sweep(
        seq(7, (i) => branch(i / 6)),
        0.047,
        0.094,
        5,
      ),
    )
    const u = branch(0.5)
    add(
      'Roots',
      'Tip',
      'wood',
      sweep(
        seq(4, (i) => [u[0] + i * 0.1 * cos(a), u[1] + i * 0.1 * sin(a), u[2] + i * 0.12]),
        0.022,
        0.14,
        4,
      ),
    )
  }
}
add(
  'Roots',
  'Calyx',
  'wood',
  lat(
    [
      [0.13, -0.134],
      [0.46, 0],
      [0.274, 0.29],
      [0.024, 0.83],
    ],
    18,
  ),
)
save('B02')
add('Orbit', 'Ring', 'honey', pipe(3.389, 3.363, 0.032, 96))
for (const q of [0, 127, 254])
  add(
    'Orbit',
    'Bead',
    'gold',
    lat(
      [
        [0.04, -0.11],
        [0.099, -0.073],
        [0.123, 0],
        [0.099, 0.073],
        [0.04, 0.11],
      ],
      14,
    ) +
      m(3.376, 0, 0) +
      turn(q),
  )
save('B03')
function blade(length = 0.56, w = 0.113, xf = '', col = 'sage', fine = true) {
  const pt = (t, v) => [
    length * t,
    w * v * (0.061 + wave(t) ** 0.81),
    length * (0.147 * t + 0.324 * wave(t) - 0.08 * v * v * wave(t)),
  ]
  add('Leaves', 'Blade', col, sheet(fine ? 8 : 4, 3, pt, fine ? 0.004 : 0.0018) + xf)
  if (fine)
    add(
      'Leaves',
      'Midrib',
      'honey',
      sweep(
        seq(7, (i) => pt(i / 6, 0)),
        0.005,
        0.24,
        4,
      ) + xf,
    )
}
blade()
save('B04')
blossom('B05')
save('B05')
blossom('B06')
save('B06')
function little(bell) {
  for (let i = 0; i < 5; i++)
    add(
      'Petals',
      'Lobe',
      bell ? (i % 2 ? 'lilac' : 'blush') : 'sky',
      sheet(
        5,
        3,
        (t, v) => [
          0.004 + 0.088 * (bell ? t * t : t),
          v * 0.037 * (0.05 + wave(t) ** 0.73),
          bell ? -0.094 * t + 0.026 * t ** 6 : 0.029 * wave(t) + 0.025 * t,
        ],
        0.002,
      ) + turn(i * 72),
    )
  add(
    'Heart',
    'Pistil',
    'honey',
    lat(
      [
        [0.004, 0],
        [0.022, 0.031],
        [0.01, 0.051],
      ],
      7,
    ) + (bell ? r(180, 0, 0) : ''),
  )
  if (bell)
    for (let i = -1; i <= 1; i++)
      add(
        'Heart',
        'Thread',
        'gold',
        sweep(
          [
            [0, 0, 0],
            [i * 0.019, 0, -0.129 + 0.016 * Math.abs(i)],
          ],
          0.003,
          1,
          4,
        ),
      )
}
little(true)
save('B07')
little(false)
save('B08')
add(
  'Leaves',
  'Limb',
  'green',
  sweep(
    [
      [0, 0, 0],
      [0.348, 0, 0.224],
      [0.697, 0, 0.39],
    ],
    0.009,
    0.29,
  ),
)
for (let i = 1; i < 7; i++)
  for (let j of [-1, 1])
    blade(
      0.109,
      0.025,
      turn(j * 46) + r(0, -27, 0) + m(i * 0.096, 0, 0.061 * i - 0.004 * clamp(i - 3)),
      i % 2 ? 'leaf' : 'sage',
      false,
    )
save('B09')
add(
  'Petals',
  'Ray',
  'salmon',
  sheet(
    12,
    7,
    (t, v) => [
      0.81 * t,
      0.391 * (0.03 + wave(t ** 1.32) ** 0.45) * v,
      0.41 * t + 0.145 * wave(t) + 0.103 * v * v * wave(t) + 0.041 * sin(v * 4) * t * t * wave(t),
    ],
    0.007,
  ),
)
save('B10')
// G assets are fully editable reference poses. Runtime strokes dress the live curve with the same parts.
add(
  'Stem',
  'Stem',
  'green',
  sweep(
    [
      [0, 0, 0],
      [0, 0, 1.72],
    ],
    0.029,
    0.48,
    9,
  ),
)
for (let i = 0; i < 6; i++)
  include('B04', s(1 - 0.065 * i, 1, 1) + turn(164 * i) + m(0, 0, 0.31 + 0.205 * i))
include('B05', r(26, 0, 0) + m(0, 0, 1.72))
save('G01')
const helix = (t) => [
  sin(t * 17) * 0.457 * (1 - Math.exp(-16 * t)),
  -cos(t * 17) * 0.457 * (1 - Math.exp(-16 * t)),
  t * 1.78,
]
add(
  'Stem',
  'Stem',
  'green',
  sweep(
    seq(73, (j) => helix(j / 72)),
    0.036,
    0.66,
    7,
  ),
)
for (let i = 1; i < 8; i++) {
  const q = helix(i / 8)
  include('B07', m(...q))
  blade(0.207, 0.071, turn(i * 120) + m(...q), 'sage', false)
}
save('G02')
add(
  'Stem',
  'Stem',
  'green',
  sweep(
    [
      [0, 0, 0],
      [0.21, 0, 0.33],
      [0.668, 0, 0.646],
      [1.373, 0, 1.1],
    ],
    0.024,
    0.19,
    6,
  ),
)
for (let i = 1; i < 6; i++)
  include('B09', r(0, i % 2 ? -21 : 17, 0) + m(0.21 * i, 0, 0.333 + 0.155 * (i - 1)))
save('G03')
add(
  'Stem',
  'Stem',
  'green',
  sweep(
    [
      [0, 0, 0],
      [-0.058, 0, 0.32],
      [0, 0, 0.611],
    ],
    0.056,
    0.71,
    9,
  ),
)
for (let j of [0, 180]) include('B04', s(1.21, 1.54, 1.27) + turn(j) + m(0, 0, 0.11))
blossom('G04')
parts = parts.map((p) =>
  /Leaves|Stem/.test(p.group) ? p : { ...p, body: p.body + r(26, 0, 0) + m(0, 0, 0.611) },
)
save('G04')
const loop = (t, i) => [
  sin(t) * (0.7 + 0.024 * i * sin(11 * t)),
  0.024 * i * cos(11 * t),
  0.83 - cos(t) * (0.7 + 0.024 * i * sin(11 * t)),
]
for (let i of [-1, 1])
  add(
    'Stem',
    'Braid',
    i > 0 ? 'sage' : 'green',
    sweep(
      seq(93, (j) => loop((j * (tau - 0.128)) / 92, i)),
      0.028,
      1,
      5,
    ),
  )
add(
  'Stem',
  'Stem',
  'green',
  sweep(
    [
      [0, 0, 0],
      [0, 0, 0.139],
    ],
    0.04,
  ),
)
for (let j = 0; j < 9; j++) {
  const pos = m(...loop((tau * (j + 0.5)) / 9, 0))
  if (j % 2) include('B08', r(70, 0, 0) + pos)
  blade(0.17, 0.058, r(0, -j * 40 + 35, 0) + pos, 'leaf', false)
}
save('G05')
// Supplementary courtyard and cloud-bridge units.
add('Court', 'Floor', 'stone', cyl(12.36, 0.221, 96) + m(0, 0, -0.11))
for (let rad of [2.55, 2.63, 4.3, 4.412, 5.69, 6.19])
  add(
    'Court',
    'Band',
    rad === 4.3 ? 'blue' : 'gold',
    pipe(rad, rad - 0.038, 0.012, 60) + m(0, -1.15, 0.006),
  )
save('Court')
add('Bridge', 'Deck', 'cream', box(5.9, 5, 0.274, 0, 0, -0.137))
for (let y of [2.4, -2.4]) add('Bridge', 'Curb', 'gold', box(5.9, 0.084, 0.035, 0, y, 0))
save('Bridge')
add(
  'Spire',
  'Cypress',
  'cedar',
  lat(
    [
      [0.077, 0],
      [0.121, 0.16],
      [0.181, 0.61],
      [0.131, 1.08],
      [0.008, 1.63],
    ],
    7,
  ),
)
save('Spire')
add(
  'Cascade',
  'Falls',
  'water',
  sheet(
    4,
    5,
    (t, v) => [
      0.31 * v * (1 - t * 0.59),
      -0.23 * (1 - Math.exp(-13 * t)) + 0.046 * cos(v * 4),
      -12 * t,
    ],
    0.01,
  ),
)
save('Cascade')
// Performance families, also compiled using Forma. Asymmetric aerial foliage.
for (let i = 0; i < 9; i++) {
  const a = i * 137,
    h = 0.65 + 0.46 * cos(2.1 * i)
  const xf = r(0, -15 - 48 * h, 0) + turn(a)
  const line = (t, v) => [
    0.78 * t,
    0.193 * (0.038 + wave(t ** 1.48) ** 0.61) * v,
    0.272 * wave(t) + 0.071 * wave(t) * Math.abs(v) - 0.16 * t * t + 0.048 * wave(t) * sin(6 * t + i),
  ]
  add('Leaves', 'Palm', ['green', 'sage', 'leaf'][i % 3], sheet(7, 3, line, 0.002) + xf)
}
save('Fan')
for (let j = 0; j < 2; j++) {
  const x = 0.34 * (j - 0.5),
    h = 0.24 + 0.084 * cos(j * 9)
  add(
    'Bush',
    'Cushion',
    ['sage', 'green', 'leaf'][j],
    lat(
      [
        [0.31, 0],
        [0.394, h * 0.46],
        [0.31, h * 0.89],
        [0.019, h],
      ],
      6,
    ) + m(x, 0.08 * cos(j * 6), 0),
  )
}
for (let i = 0; i < 6; i++) {
  const a = i * 137.5
  blade(
    0.31 + 0.18 * sin(i * 3.78),
    0.079,
    r(0, -11 - i * 7, 0) + turn(a) + m(0.128 * cos(i * 3.9), 0.128 * sin(i * 3.9), 0.237),
    i % 2 ? 'sage' : 'leaf',
    false,
  )
}
save('Bush')
for (let i = 0; i < 7; i++) {
  const xf = turn((i * 360) / 7)
  add(
    'Petals',
    'Floret',
    i % 2 ? 'blush' : 'salmon',
    prism(
      [
        [0.006, 0],
        [0.142, -0.064],
        [0.225, 0],
        [0.142, 0.064],
      ],
      0.011,
    ) +
      r(0, -24, 0) +
      xf,
  )
}
add(
  'Petals',
  'Pollen',
  'honey',
  lat(
    [
      [0.065, 0],
      [0.076, 0.086],
      [0.03, 0.11],
    ],
    7,
  ),
)
save('Flora')
for (let k = 0; k < 2; k++)
  for (let i = 0; i < 8 - k * 2; i++) {
    add(
      'Corolla_' + k,
      'Ray',
      k ? 'honey' : i % 2 ? 'blush' : 'shell',
      sheet(
        5,
        3,
        (t, v) => [
          0.014 + 0.31 * t * (1 - k * 0.31),
          (0.008 + 0.091 * wave(t)) * v + 0.025 * t * t,
          0.075 * t * (1 + k) + 0.048 * wave(t) + 0.021 * v * v * wave(t),
        ],
        0.002,
      ) + turn((i * 360) / (8 - k * 2) + 16 * k),
    )
  }
add(
  'Nectar',
  'Pollen',
  'gold',
  lat(
    [
      [0.048, 0],
      [0.056, 0.087],
      [0.024, 0.128],
    ],
    9,
  ),
)
save('Bud')
add('Orbit', 'Ring', 'honey', pipe(0.128, 0.124, 0.009, 36))
save('Ring')
for (let j = 0; j < 2; j++) {
  const pt = (t) => [
    0.086 * sin(t * 15 + j * 3) + 0.082 * sin(10 * t),
    0.082 * cos(t * 10 + j * 2),
    -2.47 * t,
  ]
  add(
    'Stem',
    'Vine',
    'green',
    sweep(
      seq(22, (i) => pt(i / 21)),
      0.024,
      0.33,
      4,
    ),
  )
  for (let i = 0; i < 12; i++) {
    const p = pt((i + 0.8) / 12),
      a = i * 174 + j * 142
    add(
      'Leaves',
      'Leaf',
      i % 2 ? 'sage' : 'leaf',
      prism(
        [
          [0, 0],
          [0.069, -0.058],
          [0.192, 0],
          [0.064, 0.058],
        ],
        0.009,
      ) +
        r(57, 37, 0) +
        turn(a) +
        m(...p),
    )
  }
}
save('Ivy')
// A stepped temple in the haze beyond the aqueduct
for (let j = 0; j < 6; j++) {
  const radius = 5.42 - 0.794 * j
  add(
    'Ziggurat',
    'Terrace',
    j % 2 ? 'stone' : 'cream',
    prism(
      [
        [-radius, -radius],
        [radius, -radius],
        [radius, radius],
        [-radius, radius],
      ],
      1.78,
    ) + m(0, 0, j * 1.78 + 0.89),
  )
  add(
    'Ziggurat',
    'Frieze',
    j % 2 ? 'tile' : 'pinkstone',
    box(radius * 2 + 0.23, radius * 2 + 0.23, 0.17, 0, 0, j * 1.78 + 1.69),
  )
  for (let k = -5 + j; k <= 5 - j; k++)
    add('Ziggurat', 'Buttress', 'cream', box(0.29, 0.22, 1.62, k * 0.817, -radius, j * 1.78 + 0.81))
}
add('Ziggurat', 'Stair', 'stone', box(1.17, 13.84, 0.32, 0, 0, 0) + r(51, 0, 0) + m(0, -5.9, 5.24))
add('Ziggurat', 'Sanctum', 'cream', box(1.86, 1.86, 2, 0, 0, 11.67))
add('Ziggurat', 'Eave', 'gold', box(2.16, 2.16, 0.26, 0, 0, 12.7))
save('Ziggurat')
