import * as T from 'three'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  TAU = Math.PI * 2
export const offset = (p, x, y, z) => p.clone().add(V(x, y, z))
export const polar = (p, r, a, h = 0) => offset(p, r * Math.cos(a), h, r * Math.sin(a))
export function random(seed = 74) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
