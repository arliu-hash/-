// Original vector studies for Babylon. All measurements in the elevation views are cm.
import { writeFileSync } from 'node:fs'
const brass = '#eeb451',
  lapis = '#294971',
  ink = '#443551',
  chalk = '#ffedce',
  iris = '#b994cc',
  rose = '#f29891',
  aqua = '#55bdb0',
  terra = '#d97348'
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const g = (x, y, k, b, r = 0) =>
  '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + k + ')">' + b + '</g>'
const el = (x, y, r, h, c) =>
  '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + h + '" fill="' + c + '"/>'
const d = (path, c = 'none', s = ink, w = 1.2) =>
  '<path d="' + path + '" fill="' + c + '" stroke="' + s + '" stroke-width="' + w + '"/>'
const rect = (x, y, w, h, c) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'
const label = (x, y, b, h = 18, c = ink) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  h +
  '" letter-spacing="2" fill="' +
  c +
  '" stroke="none">' +
  b +
  '</text>'
const svg = (file, b) =>
  writeFileSync(
    'design/' + file + '.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 810" width="1440" height="810" stroke="' +
      ink +
      '" stroke-linejoin="round" stroke-linecap="round" font-family="Georgia,serif"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#9cdbe4"/><stop offset="1" stop-color="#fff8d8"/></linearGradient><linearGradient id="stars" x2="0" y2="1"><stop stop-color="#37355f"/><stop offset="1" stop-color="#f5a880"/></linearGradient></defs>' +
      b +
      '</svg>',
  )
const gear = (x, y, r, n = 12) =>
  g(
    x,
    y,
    r / 30,
    seq(n, (i) => g(0, 0, 1, rect(-3, -33, 6, 34, brass), (360 * i) / n)) +
      el(0, 0, 28, 28, 'none').replace('/>', ' stroke-width="5" stroke="' + brass + '"/>') +
      el(0, 0, 6, 6, brass) +
      el(0, 0, 2, 2, lapis),
  )
const sprout = (x, y, q) =>
  g(
    x,
    y,
    q,
    d(
      'M0 0Q-5 -20 8 -39M0 -13 Q-24 -17 -23 -27 Q-8 -29 0 -13M3 -23 Q7 -38 23 -33 Q20 -24 3 -23',
      '#729d73',
    ) + el(8, -39, 5, 7, rose),
  )
const props = [
  d('M-28 0L-18 -13L-9 -15L-7 -42L7 -42L9 -15L18 -13L28 0Z', aqua) +
    d('M-34 -46 L-20 -36L20 -36L34 -46Z', brass) +
    el(0, -46, 34, 6, chalk) +
    seq(8, (i) => el(i * 6 - 20, -47 + Math.sin(i * 7) * 2, 3, 2, brass)),
  d('M-45 0L-52 -30L52 -30L45 0Z', terra) +
    rect(-55, -34, 110, 7, brass) +
    rect(-47, -10, 94, 4, iris) +
    seq(4, (i) => sprout(-38 + i * 24, -34, 1.1 - i * 0.13)),
  rect(-48, -19, 96, 19, aqua) +
    d('M-44 -20V-78Q-23 -112 0 -78V-20Z', lapis) +
    el(-22, -72, 14, 14, brass) +
    d('M-25 -71Q20 -66 28 -8H16Q10 -63 -25 -64Z', aqua) +
    gear(9, -38, 31, 10) +
    rect(-52, -8, 104, 5, brass),
  d('M-40 0L-24 -86L-8 -76L-31 0ZM40 0L24 -86L8 -76L31 0Z', brass) +
    el(0, -94, 37, 37, lapis) +
    seq(24, (i) => g(0, -94, 1, rect(-0.8, -36, 1.6, i % 3 ? 4 : 9, brass), i * 15)) +
    d('M-49 -112Q-41 -46 0 -48Q39 -46 49 -112Q54 -35 0 -35Q-54 -35 -49 -112Z', brass) +
    d('M-12 -71L11 -124L-6 -68Z', chalk) +
    el(0, -94, 5, 5, brass),
  rect(-43, -94, 86, 94, lapis) +
    rect(-49, -10, 98, 10, brass) +
    rect(-46, -97, 92, 6, brass) +
    gear(-10, -63, 27) +
    gear(21, -31, 16, 9) +
    el(-27, -22, 6, 6, brass),
  rect(-59, -16, 118, 16, terra) +
    seq(
      3,
      (i) =>
        rect(i * 36 - 53, -41 + (i % 2) * 5, 34, 24 - (i % 2) * 5, chalk) +
        rect(i * 36 - 51, -35 + (i % 2) * 5, 30, 3, brass),
    ) +
    rect(-21, -52, 40, 15, lapis),
]
const man = (x, y, h, k) =>
  g(
    x,
    y,
    h / 180,
    el(13, -1, 39, 5, '#a78075') +
      rect(-13, -52, 9, 52, ink) +
      rect(4, -52, 9, 52, ink) +
      d('M-18 -141L15 -144L26 -24L-24 -24Z', k === 2 ? iris : '#f2d46b') +
      d('M-16 -142L-25 -90L-12 -84L-5 -127M17 -142L25 -98L-5 -92L-1 -106L14 -110', brass) +
      el(0, -155, 15, 20, terra) +
      d(
        'M-15 -164 Q1 -195 17 -166 L23 -129 L9 -142L13 -161L-11 -162L-11 -129L-21 -130Z',
        k === 1 ? chalk : iris,
      ) +
      (k === 1 ? d('M-17 -169L-19 -212L-2 -171M11 -166L22 -210L20 -154', iris) : ''),
  )
const names = [
  '01    谷盘   /   GRAIN',
  '02    育苗床   /   NURSERY',
  '03    引水轮   /   SLUICE',
  '04    星图仪   /   ALIDADE',
  '05    齿轮架   /   DRIVE',
  '06    石样座   /   ASHLARS',
]
for (let j = 0; j < 2; j++) {
  const key = j ? 'VI' : 'IV'
  let b = rect(0, 0, 1440, 810, chalk) + rect(0, 0, 1440, 532, j ? 'url(#stars)' : 'url(#sky)')
  b += el(1021, 204, 82, 82, '#fff7ce')
  b += seq(44, (i) => el((i * 827) % 1450, 65 + ((i * 337) % 426), 2 + Math.sin(i), 2, chalk))
  b += seq(8, (i) =>
    g(
      i * 200 - 30,
      300 + 58 * Math.cos(i * 5),
      1,
      d('M-160 80 Q-57 79 -30 47 Q-2 -4 48 38 Q92 19 102 58 L234 80Z', '#fff3dc', '#cfaaaa'),
    ),
  )
  b += seq(10, (i) =>
    g(
      i * 167 - 60,
      470 + 14 * Math.sin(i * 2),
      0.9,
      d('M-80 30V-195 Q0 -328 80 -195V30H65V-185Q0 -293 -65 -185V30Z', i % 2 ? '#f2bc86' : chalk) +
        rect(-78, -146, 11, 104, iris) +
        rect(67, -199, 15, 12, brass),
    ),
  )
  b += seq(3, (i) => el(721, 490 + 43 * i, 860 - i * 29, 86 + 70 * i, i % 2 ? brass : chalk))
  b += seq(16, (i) => d('M720 466L' + (-1250 + 277 * i) + ' 820', 'none', '#b88c78'))
  if (j) {
    b += el(720, 546, 310, 77, lapis) + el(720, 536, 290, 71, brass) + el(720, 521, 262, 61, lapis)
    b += seq(3, (i) =>
      g(
        720,
        305,
        1,
        '<g stroke="' +
          [brass, chalk, '#96d9ea'][i] +
          '" stroke-width="14">' +
          el(0, 0, 237 - i * 9, [216, 86, 139][i], 'none') +
          '</g>' +
          el(236 - i * 9, 0, 15, 15, brass),
        [-9, 36, -42][i],
      ),
    )
    b +=
      man(1172, 491, 116, 2) +
      g(1087, 494, 0.8, props[5]) +
      man(274, 666, 238, 0) +
      g(385, 669, 1.42, props[3]) +
      man(1151, 650, 224, 0) +
      g(1055, 666, 1.4, props[4])
  } else {
    b += seq(3, (i) => el(697, 579, 387 - 15 * i, 104 - 8 * i, [iris, brass, aqua][i]))
    b += seq(17, (i) =>
      g(723, 143, 1, d('M0 0Q-12 -95 45 -190 Q93 -50 0 0Z', i % 2 ? rose : iris), i * 21),
    )
    b += seq(5, (i) =>
      d(
        'M724 140Q' + (603 + 43 * i) + ' 246 ' + (676 + i * 16) + ' ' + (307 - i * 11),
        'none',
        brass,
        4,
      ),
    )
    b +=
      man(122, 484, 129, 0) +
      g(196, 482, 1.1, props[1]) +
      man(942, 464, 107, 2) +
      man(254, 663, 221, 0) +
      g(369, 682, 1.22, props[0]) +
      man(1198, 637, 228, 1) +
      g(1071, 653, 1.4, props[2])
    b +=
      el(691, 620, 85, 17, brass) +
      d('M691 616 C790 546 626 479 700 402', 'none', '#526d4d', 6) +
      el(700, 402, 14, 21, brass) +
      el(700, 402, 38, 38, 'none')
  }
  b +=
    rect(0, 748, 1440, 62, chalk) +
    label(
      42,
      788,
      'BABYLON      /      ' +
        key +
        '      +      ' +
        (j ? '观星台     THE OBSERVATORY' : '空中花园     HANGING GARDEN'),
      23,
    ) +
    label(1135, 787, '构图研究     •     01')
  svg(key + '-scene', b)
}
for (let j = 0; j < 2; j++) {
  let b =
    rect(0, 0, 1440, 810, '#fff3dc') +
    label(
      48,
      68,
      'BABYLON     /     ' +
        (j ? 'VI    观星台' : 'IV    空中花园') +
        '     +     工位拆件      •      WORKSTATIONS',
      24,
    )
  for (let k = 0; k < 3; k++) {
    let i = j * 3 + k,
      x = 249 + k * 471
    b +=
      d('M' + (x - 212) + ' 106h418m-418 492h418') +
      g(x, 551, 3, props[i]) +
      label(x - 196, 645, names[i], 22) +
      label(
        x - 194,
        694,
        ['68 × 52  cm', '110 × 34  cm', '104 × 95  cm', '98 × 131  cm', '98 × 97  cm', '118 × 52  cm'][
          i
        ],
      ) +
      label(
        x - 194,
        732,
        [
          '陶釉  /  粟粒',
          '红陶  /  芽叶',
          '转轴  /  水舌',
          '游标  /  月牙托',
          '双齿轮  /  铜销',
          '样块  /  量规',
        ][i],
        15,
      )
  }
  svg((j ? 'VI' : 'IV') + '-parts', b)
}

// Second pass elevations from the two scenic paintings.
const canopy =
  seq(2, (i) =>
    g(
      i * 202 - 101,
      0,
      1,
      rect(-3, -235, 6, 235, brass) + el(0, -235, 5, 6, brass) + el(0, 0, 9, 5, lapis),
    ),
  ) +
  rect(-114, -218, 228, 4, brass) +
  d('M-111 -221Q0 -183 111 -221L121 -194Q0 -147 -121 -194Z', chalk) +
  d('M-118 -199Q0 -155 118 -199', 'none', brass, 2) +
  seq(5, (i) => g(i * 36 - 69, 0, 0.76, d('M-15 0L-20 -26H20L15 0Z', terra) + sprout(0, -26, 1.4)))
const rack =
  seq(2, (i) => g(i * 130 - 65, 0, 1, rect(-3, -180, 6, 180, brass) + el(0, -180, 5, 5, brass))) +
  rect(-75, -177, 150, 4, brass) +
  rect(-80, -86, 160, 9, terra) +
  seq(5, (i) =>
    g(
      i * 25 - 50,
      -174,
      0.9,
      d('M0 0V18L-9 47L0 41L10 48L2 20Z', i % 2 ? iris : '#96a45c') + el(0, 14, 5, 2, brass),
    ),
  ) +
  el(-36, -103, 16, 16, aqua) +
  rect(-40, -129, 8, 13, brass)
const perch =
  rect(-2, -161, 4, 161, brass) +
  el(0, 0, 13, 4, brass) +
  d('M-41 -114Q-40 -155 0 -151 Q40 -155 41 -114', 'none', brass, 4) +
  seq(2, (i) =>
    g(
      i * 82 - 41,
      -117,
      0.78,
      d('M-27 92V32C-27 -8 27 -8 27 32V92Z') +
        seq(5, (j) => el(0, 48, 5 + j * 4, 45, 'none')) +
        rect(-28, 84, 56, 8, brass),
    ),
  )
const lamp =
  rect(-3, -142, 6, 142, brass) +
  d('M-20 0H20L6 -26H-6Z', lapis) +
  el(0, -172, 31, 31, 'none') +
  g(0, -172, 1, el(0, 0, 13, 30, 'none'), 34) +
  el(0, -172, 11, 11, brass) +
  el(0, -206, 5, 8, brass)
const flag =
  rect(-4, -214, 8, 214, brass) +
  rect(-10, -202, 92, 5, brass) +
  d('M7 -196H74V-47L41 -68L7 -47Z', lapis) +
  d('M41 -168L46 -138L67 -130L46 -123L41 -93L35 -123L13 -130L35 -138Z', brass)
const scope =
  seq(3, (i) => d('M0 -99L' + (i - 1) * 40 + ' 0', 'none', brass, 4)) +
  el(0, -99, 12, 10, brass) +
  g(
    0,
    -124,
    1,
    rect(-63, -9, 108, 18, lapis) + rect(10, -14, 49, 28, brass) + rect(53, -18, 9, 36, terra),
    -21,
  )
for (const j of [0, 1]) {
  let b =
    rect(0, 0, 1440, 810, '#fff3dc') +
    label(45, 62, 'BABYLON   /   ' + (j ? 'VI' : 'IV') + '      +      细节拆分    •    ORNAMENTS', 24)
  for (let k = 0; k < 3; k++) {
    const idx = j * 3 + k,
      x = 225 + 465 * k
    b +=
      g(x, 588, [1.65, 2.3, 2.33, 2.15, 2.2, 2.54][idx], [canopy, rack, perch, lamp, flag, scope][idx]) +
      d('M' + (x - 186) + ' 608h399') +
      label(
        x - 185,
        665,
        ['07   育苗棚', '08   晾草台', '09   鸟栖架', '10   星灯', '11   星幡', '12   望远镜'][idx],
        23,
      ) +
      label(
        x - 185,
        704,
        [
          '弧面帆布  /  黄铜撑杆',
          '陶釉细颈瓶  /  草束',
          '拱架  /  成对穹顶',
          '空心轨道  /  琉璃灯芯',
          '双尖下摆  /  八芒星',
          '脚架  /  镜筒与铜箍',
        ][idx],
        15,
      )
  }
  svg((j ? 'VI' : 'IV') + '-ornaments', b)
}
