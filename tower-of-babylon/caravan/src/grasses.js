import * as T from "three";
import { material } from "./ink.js";
// Sparse tapering blades around the banks. Each bent blade keeps its root on the road mesh.
export function grasses(scene, world) {
  let seed = 8721;
  const random = () =>
    ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  const verts = [],
    uv = [],
    weights = [],
    indices = [];
  // Hand-placed tufts grow out of the existing roadside contours.
  // Keep the interiors clear so the long pen strokes read uninterrupted.
  for (const [x, y] of [[175,526],[365,491],[888,451],[723,589],[634,674],[488,800],[322,927],[155,1030]]) {
    const root = world(x, y, (1.83 * 1050) / (y - 202));
    const count = 3 + Math.floor(random() * 6);
    for (let j = 0; j < count; j++) {
      const h = 0.021 + random() * 0.045,
        b = (random() - 0.45) * 0.061,
        w = 0.0016 + random() * 0.0012;
      const bx = root.x + (random() - 0.5) * 0.055,
        bz = root.z + (random() - 0.5) * 0.024,
        k = weights.length;
      verts.push(
        bx - w,
        0,
        bz,
        bx + w,
        0,
        bz,
        bx + b * 0.38 - w * 0.6,
        h * 0.58,
        bz,
        bx + b * 0.38 + w * 0.6,
        h * 0.58,
        bz,
        bx + b,
        h,
        bz + 0.006,
      );
      uv.push(0, 0, 1, 0, 0, 0.55, 1, 0.55, 0.5, 1);
      weights.push(0, 0, 0.23, 0.23, 0.78);
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("fabric", new T.Float32BufferAttribute(weights, 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  // A grass blade is already a tapered pen stroke. Give it a single
  // ink value and keep these tiny triangles out of the shadow map.
  const mat = material(null, 0, 290, 0.18, 0.21, 0, {
    key: "ink-blade",
    shade: "dark = .94;",
  });
  const mesh = new T.Mesh(g, mat);
  scene.add(mesh);
}
