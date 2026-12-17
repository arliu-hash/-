// Asset, X, Z, yaw, scale, floor clearance radius, optional base elevation. Metres.
export const sites = [
  ['AnimalKeeper', -2.58, 2.63, 0.72, 1, 0.34],
  ['Kid', -2.81, 3.55, -2.54, 1.19, 0.19],
  ['IV-Grain', -2.28, 3.19, 0.4, 0.68, 0.25],
  ['WaterTender', 2.91, -0.67, -0.46, 1, 0.32],
  ['IV-Sluice', 2.57, 0.03, -0.32, 1, 0.55],
  ['Cultivator', -4.35, -0.38, 0.72, 1, 0.37],
  ['IV-Canopy', -4.95, -0.85, 0.59, 1, 0.62],
  ['IV-Herbs', 2.21, -3.05, -0.34, 1, 0.68],
  ['IV-Perch', -3.67, 2.94, 0.49, 0.95, 0.43],
  ['IV-Nursery', -3.91, 0.15, 0.68, 1, 0.55],
  ['WaderKeeper', -1.04, -3.53, 0.62, 1, 0.32],
  ['Walker', -1.92, -3.72, 1.87, 1.1, 0.44],
  ['Wader', -1.44, -3.07, 2.48, 1.14, 0.23],
  ['Grazing', -0.75, -2.85, 0.73, 1.22, 0.23],
]
export function occupied(x, z, margin = 0.18) {
  return sites.some(([, a, b, , , r]) => (x - a) ** 2 + (z - b) ** 2 < (r + margin) ** 2)
}
