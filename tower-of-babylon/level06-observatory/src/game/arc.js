import * as T from 'three'
import { wrap } from './mechanism.js'

// A ray that stays on the brass follows the actual angular displacement,
// including multiple turns. A straight swipe that leaves the rim keeps its
// initial tangent, so a thin or nearly edge-on ring remains controllable.
export function trackArc(origin, rotation, radius, ray) {
  const inverse = rotation.clone().invert()
  const plane = new T.Plane().setFromNormalAndCoplanarPoint(
    new T.Vector3(0, 1, 0).applyQuaternion(rotation),
    origin,
  )
  const hit = new T.Vector3()
  function polar(ray) {
    if (Math.abs(plane.normal.dot(ray.direction)) < 0.16 || !ray.intersectPlane(plane, hit)) return null
    hit.sub(origin).applyQuaternion(inverse)
    if (Math.abs(hit.length() - radius) > 0.085 * radius) return null
    return Math.atan2(hit.x, hit.z)
  }
  let previous = polar(ray),
    following = previous !== null
  return function advance(ray, linear) {
    if (!following) return linear
    const current = polar(ray)
    if (current === null) {
      following = false
      return linear
    }
    const change = wrap(current - previous)
    previous = current
    return change
  }
}
