// The south bridge and all portal destinations must remain traversable.
export const sites = [
  ['Surveyor', -3.75, 2.0, 2.41, 1, 0.39],
  ['VI-Chart', -3, 2.35, 0.19, 1, 0.49],
  ['Artisan', 3.82, 1.94, -2.38, 1, 0.44],
  ['VI-Drive', 2.95, 2.48, -0.23, 1, 0.49],
  ['VI-Lantern', -5.34, 1.66, 0.13, 1.03, 0.28],
  ['VI-Lantern', 5.34, 1.66, -0.13, 1.03, 0.28],
  ['VI-Scope', 3.96, -0.88, -0.55, 1, 0.38],
  ['VI-Standard', 5.61, -10.5, -0.62, 1.31, 0.31],
  ['Mason', -9.76, -6.86, -0.51, 1, 0.42],
  ['VI-Ashlars', -9.28, -7.66, 0.69, 0.87, 0.5],
]
export function occupied(x, z, margin = 0.16) {
  return sites.some(([, a, b, , , r]) => (x - a) ** 2 + (z - b) ** 2 < (r + margin) ** 2)
}
