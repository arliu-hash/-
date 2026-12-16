import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import file from '../../models/Babylon-VI.glb?url&inline'
import { sunlight } from '../ink.js'
import { paint, paperSky } from './shaders.js'
import { clamp, smooth, TAU } from './mechanism.js'

const colors = [
  [1, 0.72, 0.16],
  [0.59, 0.88, 1],
  [1, 0.68, 1],
]
const center = new T.Vector3(0, 3.5, 0)
const up = new T.Vector3(0, 1, 0)
const point = new T.Vector3(),
  axis = new T.Quaternion(),
  skyRotation = new T.Quaternion()
const qz = new T.Vector3(0, 0, 1)
const temp = new T.Vector3()
const samples = 100

// Local-space batches keep every actuated piece on its original Forma pivot.
function batch(src, name, material) {
  const basis = src.getObjectByName(name)
  if (!basis) throw new Error('GLB 节点缺失 ' + name)
  const inverse = basis.matrixWorld.clone().invert(),
    gs = []
  basis.traverse((o) => {
    if (o.isMesh)
      gs.push(o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld)))
  })
  const mesh = new T.Mesh(mergeGeometries(gs), material)
  basis.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
  mesh.name = name
  basis.removeFromParent()
  return mesh
}

// World-space marks work in both eyes. The hollow diamond is fixed on the
// bearing, the four-point star travels with the engraved ring.
function mark(goal, tint) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        goal: { value: goal ? 1 : 0 },
        tint: { value: new T.Vector3(...tint) },
        alpha: { value: 1 },
      },
      vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;
    vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*clamp(-p.z*.043,.19,.62);
    gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v;uniform vec3 tint;uniform float goal,alpha;
    void main(){
      vec2 p=abs(v);float r=length(p);
      float g=abs(p.x+p.y-.76);
      float star=(p.x+.145)*(p.y+.145);
      float core=goal>.5?1.-smoothstep(.052,.088,g):1.-smoothstep(.117,.155,star);
      float edge=goal>.5?1.-smoothstep(.09,.165,g):1.-smoothstep(.16,.225,star);
      vec3 c=mix(vec3(.12,.11,.24),mix(tint,vec3(1.),.51),core);
      gl_FragColor=vec4(c,edge*alpha*(1.-smoothstep(.88,.98,r)));
    }`,
    }),
  )
  mesh.renderOrder = goal ? 4 : 5
  return mesh
}
function sparks(u) {
  const g = new T.BufferGeometry(),
    pos = []
  for (let i = 1; i <= 380; i++) {
    const a = i * 2.39996,
      r = 1.4 + (4.1 * ((i * 37) % 127)) / 127
    pos.push(r * Math.sin(a), (i * 2.371) % 6.2, r * Math.cos(a))
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { ...u, twinkle: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float hour,twinkle,burst;varying float opacity;
      void main(){
        vec3 p=position;float a=hour*.074+p.y*19.;
        p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
        p.y=mod(p.y+hour*.105,6.2);
        p=mix(p,vec3(0.,3.5,0.)+(p-vec3(0.,3.5,0.))*.27,burst);
        vec4 v=modelViewMatrix*vec4(p,1.);
        opacity=(.51+.49*sin(2.2*hour+position.y*71.))*twinkle*sin(3.141593*p.y/6.2);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(69./max(.1,-v.z),2.,13.);
      }`,
      fragmentShader: `varying float opacity;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(1.,.82,.43,opacity*(1.-smoothstep(.06,.18,(p.x+.17)*(p.y+.17))));}`,
    }),
  )
  return points
}

export async function buildWorld(renderer, scene, u, m) {
  const src = (await new GLTFLoader().loadAsync(file)).scene
  src.updateMatrixWorld(true)
  const stone = paint(u)
  const moving = new T.Group(),
    firmament = new T.Group()
  function take(name, material = stone, parent = moving) {
    const mesh = batch(src, name, material)
    parent.add(mesh)
    return mesh
  }
  const sun = take('C01_01', paint(u), firmament),
    moon = take('C02_01', paint(u, [1, 0.94, 0.84]), firmament)
  const skyPivot = new T.Group()
  firmament.add(skyPivot)
  take('C09_01', paint(u), skyPivot)
  take('C03_01', stone, skyPivot)
  take('C10_01', stone, skyPivot)
  const far = take('Sky_01', stone, firmament)
  const orbit = m.items.map((h) => {
    const mesh = take(h.name, paint(u, colors[h.i]))
    const marker = mark(false, colors[h.i]),
      goal = mark(true, colors[h.i])
    moving.add(marker, goal)
    const rotation = mesh.quaternion.clone()
    const end = new T.Quaternion().setFromEuler(
      new T.Euler(h.i === 1 ? -1.43 : 1.72, (h.i - 1) * 0.03, 0, 'YXZ'),
    )
    if (h.i === 2) end.setFromEuler(new T.Euler(1.35, -0.04, 0, 'YXZ'))
    return {
      mesh,
      marker,
      goal,
      rotation,
      end,
      base: rotation.clone(),
      points: Array.from({ length: samples }, () => new T.Vector3()),
    }
  })
  const rods = []
  src.traverse((o) => {
    if (o.name.includes('B04_Rod')) rods.push(o)
  })
  const sliders = rods.map((o) => {
    const frame = new T.Group()
    o.parent.matrixWorld.decompose(frame.position, frame.quaternion, frame.scale)
    frame.add(o)
    moving.add(frame)
    o.material = stone
    return o
  })
  const gears = ['WheelL', 'WheelR', 'PinionL', 'PinionR'].map((name) => {
    const mesh = take(name)
    return { mesh, base: mesh.quaternion.clone() }
  })
  const index = take('Index', paint(u)),
    globe = take('Microcosm', paint(u, [1, 0.91, 0.68]))
  const indexBase = index.quaternion.clone()
  // Only stationary geometry is in the shadow atlas. A spinning hoop must
  // never leave a frozen shadow across the miniature.
  // Keep the stairs and portal outside the central batch. The bridge faces away
  // from them, so a single bound for all 91k triangles would defeat frustum culling.
  take('Ascent_01', stone, scene)
  const portal = src.getObjectByName('Gate_01')
  for (const part of [...portal.children]) take(part.name, stone, scene)
  take('Observatory', stone, scene)
  const shadow = sunlight(renderer, scene, u)
  const dust = sparks(u)
  scene.add(paperSky(u), moving, firmament, dust)
  function at(h, a, out) {
    return out
      .set(Math.sin(a) * h.radius, 0, Math.cos(a) * h.radius)
      .applyQuaternion(orbit[h.i].base)
      .add(center)
  }
  function animate(dt, hover, xr) {
    const [s, l, t] = m.items
    const time = m.time,
      age = m.age,
      open = smooth((age - 0.68) / 1.84)
    const power = Math.max(...m.items.map((h) => Math.abs(h.speed)))
    const day = (1 - Math.cos(s.angle)) * 0.5,
      rise = (1 - Math.sin(l.angle)) * 0.5
    const eclipse = smooth(age / 1.45)
    const post = (1 + Math.cos(s.angle - s.target)) * 0.5
    const night = clamp(T.MathUtils.lerp(day * 0.92 + 0.39 * (rise - 0.5), post, eclipse), 0, 1)
    u.night.value = T.MathUtils.damp(u.night.value, night, 5.3, dt)
    u.dusk.value = clamp(Math.sin(Math.PI * u.night.value), 0, 1)
    u.turn.value = t.angle
    u.hour.value = time
    u.burst.value = smooth((age - 0.45) / 0.55) * (1 - smooth((age - 1) / 1.25))
    u.trail.value = T.MathUtils.damp(u.trail.value, clamp((power - 1.8) * 0.16, 0, 1), 6, dt)
    dust.material.uniforms.twinkle.value =
      0.16 + 0.48 * u.night.value + u.burst.value + u.trail.value * 0.35
    sun.position.set(-29 + 6 * Math.sin(s.angle), 18.5 - 39 * T.MathUtils.lerp(day, post, eclipse), -51)
    sun.lookAt(center)
    sun.visible = sun.position.y > -0.51
    sun.scale.setScalar(3.76 * smooth((sun.position.y + 0.6) / 6) + 0.001)
    sun.material.uniforms.glow.value = 0.55
    moon.position.set(26.9 - 2 * Math.cos(l.angle), -13 + rise * 32.6, -48)
    moon.scale.setScalar(7.1 * smooth((moon.position.y + 5) / 9) + 0.001)
    moon.material.uniforms.glow.value = 0.2 + u.night.value * 0.61
    moon.rotation.y = l.angle * 0.25
    const bank = open * (0.25 * Math.sin(t.angle - t.target) + 0.11 * Math.sin(s.angle - s.target))
    skyPivot.quaternion.setFromAxisAngle(qz, bank).multiply(skyRotation.setFromAxisAngle(up, t.angle))
    far.rotation.z = bank
    far.position.y = 0.25 * Math.sin(time * 0.36)
    for (const h of m.items) {
      const r = orbit[h.i]
      r.base.slerpQuaternions(r.rotation, r.end, smooth(h.tilt))
      r.mesh.quaternion.copy(r.base).multiply(axis.setFromAxisAngle(up, h.angle))
      const focus = hover.has(h.i) || h.owner !== null
      const intensity = (focus ? 0.73 : h.locked ? 0.23 : 0.025) + h.flash * 0.7
      const light = r.mesh.material.uniforms.glow
      light.value = T.MathUtils.damp(light.value, intensity, 14, dt)
      for (let j = 0; j < samples; j++) at(h, (j * TAU) / samples, r.points[j])
      at(h, h.mark + h.angle, r.marker.position)
      at(h, h.mark + h.target, r.goal.position)
      r.marker.visible = r.goal.visible = !m.win && (focus || xr || h.flash > 0.2)
      r.marker.material.uniforms.alpha.value = focus || h.locked ? 1 : 0.69
      r.goal.material.uniforms.alpha.value = 0.8 + 0.2 * Math.sin(time * 4)
    }
    sliders.forEach((o) => (o.scale.x = 1 - 0.87 * smooth(age / 0.64)))
    const gearTurn = (s.angle + l.angle + t.angle) * 0.35 + smooth(age / 2.1) * 1.8
    gears.forEach(({ mesh, base }, i) =>
      mesh.quaternion
        .copy(base)
        .multiply(axis.setFromAxisAngle(up, gearTurn * (i % 2 ? -1 : 1) * (i > 1 ? -3 : 1))),
    )
    index.visible = m.win && age > 0.55
    index.scale.setScalar(Math.max(0.001, smooth((age - 0.55) / 1.1)))
    index.quaternion.copy(indexBase).multiply(axis.setFromAxisAngle(up, open * 3 + t.angle * 0.4))
    index.material.uniforms.glow.value = u.burst.value
    globe.visible = open > 0.001
    globe.scale.setScalar(Math.max(open, 0.001))
    globe.position.y = 3.5 + 0.023 * Math.sin(time * 1.33)
    globe.rotation.set(
      0.04 * Math.sin(l.angle),
      0.13 + (t.angle - t.target) * 0.62 + open * 0.11 * Math.sin(time * 0.29),
      -bank * 0.66,
      'YXZ',
    )
    globe.material.uniforms.glow.value = 0.18 + 0.43 * u.burst.value
    moving.updateMatrixWorld(true)
  }
  const raycaster = new T.Raycaster()
  const meshes = orbit.map((r) => r.mesh)
  function hit(ray, width = 0.13) {
    raycaster.ray.copy(ray)
    const dist = ray.origin.distanceTo(center)
    if (dist > 13.1 || ray.distanceSqToPoint(center) > 10) return null
    const direct = raycaster.intersectObjects(meshes, false)[0]
    // Enlarged proxies make thin brass wire catchable even edge-on.
    let best = Infinity,
      result = null
    for (const h of m.items) {
      const r = orbit[h.i]
      if (direct && direct.object !== r.mesh) continue
      for (let j = 0; j < samples; j++) {
        const p = r.points[j],
          d = ray.distanceSqToPoint(p),
          depth = p.distanceTo(ray.origin)
        let score = d + 0.0005 * depth
        if (direct) score += p.distanceToSquared(direct.point) * 0.6
        if (score < best && (direct || d < (width + (h.i === 2 ? 0.071 : 0)) ** 2)) {
          best = score
          result = { i: h.i, a: (j * TAU) / samples, depth }
        }
      }
    }
    return result
  }
  // The sampled tangent stays fixed until release, including across edge-on turns.
  function tangent(hit) {
    const h = m.items[hit.i]
    at(h, hit.a + 0.03, point)
    at(h, hit.a - 0.03, temp)
    return point.clone().sub(temp).normalize()
  }
  function near(pos) {
    let result = null,
      best = 0.25 ** 2
    for (const h of m.items)
      orbit[h.i].points.forEach((p, j) => {
        const d = p.distanceToSquared(pos)
        if (d < best) {
          best = d
          result = { i: h.i, a: (j * TAU) / samples, depth: 0 }
        }
      })
    return result
  }
  return { animate, hit, tangent, near, shadow, center, globe, orbit }
}
