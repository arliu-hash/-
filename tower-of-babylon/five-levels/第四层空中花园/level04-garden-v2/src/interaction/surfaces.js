import * as T from 'three'

// Pick the posed triangle once. The two resident LODs share their position and
// skin attributes, so these three vertex numbers also survive a LOD change.
function garment(hit, ray) {
  const { object, face, point } = hit
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone()
  function read() {
    object.getVertexPosition(face.a, a)
    object.getVertexPosition(face.b, b)
    object.getVertexPosition(face.c, c)
  }
  read()
  const weights = T.Triangle.getBarycoord(object.worldToLocal(point.clone()), a, b, c, new T.Vector3())
  if (!weights) return
  return {
    kind: 'person',
    actor: object.name,
    point,
    air: true,
    outward: ray.direction.clone().negate(),
    track(out) {
      read()
      return out
        .copy(a)
        .multiplyScalar(weights.x)
        .addScaledVector(b, weights.y)
        .addScaledVector(c, weights.z)
        .applyMatrix4(object.matrixWorld)
    },
  }
}

// Only run this pass on pointer/trigger down. Hover keeps the analytic ray.
// Exclude effects, shadow cards, drawn flowers and the distant scenery.
export function contactPicker(scene) {
  const surfaces = [],
    cast = new T.Raycaster()
  scene.traverse((o) => {
    if (o.isSkinnedMesh || (o.isMesh && /^(Court_|W0[123]_|P02_|A0[12678]_|Stonework$)/.test(o.name)))
      surfaces.push(o)
  })
  cast.far = 13
  function visible(o) {
    for (; o; o = o.parent) if (!o.visible) return false
    return true
  }
  return (ray, seed) => {
    if (!surfaces.length) return
    scene.updateMatrixWorld(true)
    cast.ray.copy(ray)
    const hit = cast.intersectObjects(surfaces.filter(visible), false)[0]
    const d = ray.origin.distanceTo(seed)
    if (d < 8 && ray.distanceToPoint(seed) < 0.34 && (!hit || d < hit.distance + 0.08))
      return { kind: 'seed', point: seed.clone() }
    if (hit) {
      if (hit.object.isSkinnedMesh) return garment(hit, ray)
      const top = Math.abs(hit.face.normal.y) > 0.75
      if (top && hit.object.name.endsWith('_water')) return { kind: 'water', point: hit.point }
      if (top && /^(Court_|A0[678]_|W0[12]_body)/.test(hit.object.name))
        return { kind: 'ground', point: hit.point }
    }
    // No support or a vertical obstacle. Start just in front of it, never
    // behind a solid wall, and freeze the point in world space.
    const depth = hit ? Math.min(2.45, Math.max(0.02, hit.distance - 0.045)) : 2.45
    return { kind: 'air', point: ray.at(depth, new T.Vector3()), air: true }
  }
}
