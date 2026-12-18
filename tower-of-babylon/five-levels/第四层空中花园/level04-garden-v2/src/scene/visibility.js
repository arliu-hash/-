import { Frustum, Matrix4, Sphere, Vector3 } from 'three'

// Both eyes must share one instance list. Test the union, including a margin
// for head motion between the last XR camera update and this frame's draw.
// The budget tool can also pass a single mock eye.
export function visibleInstances() {
  const volumes = [new Frustum(), new Frustum()]
  const vp = new Matrix4(),
    eye = new Vector3(),
    expanded = new Sphere()
  let n = 0,
    stereo = false
  function set(camera, xr) {
    stereo = !!xr
    camera.getWorldPosition(eye)
    const eyes = xr?.cameras
    n = eyes?.length || 1
    for (let i = 0; i < n; i++) {
      const view = eyes?.[i] ?? camera
      volumes[i] ??= new Frustum()
      volumes[i].setFromProjectionMatrix(
        vp.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse),
      )
    }
  }
  function sees(s) {
    if (!stereo) return volumes[0].intersectsSphere(s)
    expanded.copy(s)
    expanded.radius += 0.28 + 0.08 * eye.distanceTo(s.center)
    for (let j = 0; j < n; j++) if (volumes[j].intersectsSphere(expanded)) return true
    return false
  }
  return { set, sees, eye }
}
