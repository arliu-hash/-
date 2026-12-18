import * as T from 'three'
import { washes } from '../../../atelier/press.mjs'
import { random, V } from '../scene/geometry.js'
const { sin, cos } = Math
const smooth = T.MathUtils.smoothstep

function wingPaint(u, bird) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: u,
    vertexShader: `
 attribute vec3 dye;
 uniform float clock;
 varying vec3 toneRGB,local,world;
 void main(){
   float i=float(gl_InstanceID);
   vec3 p=position;
   float phase=clock*${bird ? '4.6' : '19.8'}+i*8.3+sin(i+.9*clock)*1.95;
   float beat= ${bird ? '(.23+.45*sin(phase)*smoothstep(-.42,.62,sin(clock*1.3+i*.37)))' : '(.37+.84*sin(phase))'};
   p.x=position.x*cos(beat);
   p.y=position.y+abs(position.x)*sin(beat);
   local=position;
   toneRGB=dye;
   if(mod(i,2.)>.5 && dye.r>.8)toneRGB=vec3(.99,.40,.28);
   world=(instanceMatrix*vec4(p,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
    fragmentShader: `
 ${washes}
 varying vec3 toneRGB,local,world;
 void main(){
   float r=length(local.xz);
   vec3 c=toneRGB;
   ${
     bird
       ? 'c=mix(c,vec3(.93,.78,.60),.74*(1.-smoothstep(.0,.24,abs(local.x))));'
       : `
   if(c.g>.42){
    float a=atan(local.z,abs(local.x));
    float vein=1.-smoothstep(.016,.083,abs(sin(9.*a+1.55*r)));
    c=mix(c,vec3(.145,.162,.29),.74*vein+.24*(1.-smoothstep(.0,.09,r)));
    c=mix(c,vec3(.14,.17,.26),smoothstep(.104,.114,r));
    float dotEye=length(vec2(abs(local.x)-.078,abs(local.z)-.058));
    c=mix(c,vec3(1.,.956,.78),1.-smoothstep(.008,.012,dotEye));
   }`
   }
   if(bp_active>.5)c=proofs(atmosphere(c,distance(cameraPosition,world),0.));
   gl_FragColor=vec4(c,1.);
 }`,
  })
}

// A butterfly samples a bloom without holding a reference to the drawn plant.
// An exponential approach and a speed cap keep repeat blossoms from teleporting it.
export function flight(scene, models, u) {
  const moths = new T.InstancedMesh(models.Sunmoth, wingPaint(u, false), 5)
  const birds = new T.InstancedMesh(models.Swift, wingPaint(u, true), 9)
  const pen = new T.Object3D(),
    goal = V(),
    delta = V(),
    point = V()
  const swarm = Array.from({ length: 5 }, () => ({
    pos: V(),
    dir: V(0, 0, -1),
    init: false,
    until: -1,
    target: V(),
  }))
  for (const [mesh, name] of [
    [moths, 'Sunmoths'],
    [birds, 'Swifts'],
  ]) {
    mesh.name = name
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  let chosen = 0
  function visit(p, t) {
    let best = Infinity
    for (let i = 0; i < moths.count; i++) {
      const m = swarm[i]
      const score = m.pos.distanceToSquared(p) + (t < m.until ? 7 : 0)
      if (score < best) {
        best = score
        chosen = i
      }
    }
    const m = swarm[chosen]
    m.target.copy(p)
    m.until = t + 2.62
  }
  function update(t, dt, s, eye, away, xr) {
    const pulse = sin(Math.PI * s)
    moths.visible = !away
    moths.count = xr ? 3 : 5
    for (let i = 0; i < swarm.length; i++) {
      const m = swarm[i],
        a = t * (0.27 + 0.027 * i) + i * 2.4 + 0.38 * sin(0.8 * t + i)
      const r = 1.54 + i * 0.53 + 0.42 * sin(t * 0.63 + i)
      goal.set(
        cos(a) * r,
        0.95 + 0.27 * cos(1.57 * t + i) + 0.34 * sin(t * 0.53 + i) + 0.14 * i,
        1.15 + sin(a) * r,
      )
      // The third blossom lifts their usual paths up under the hanging corolla.
      goal.lerp(
        point.set(
          -3.09 + (1.79 + 0.19 * i) * cos(a * 2),
          3.26 + 0.58 * sin(t + i),
          -4.57 + (1.79 + 0.19 * i) * sin(a * 2),
        ),
        pulse,
      )
      if (t < m.until) {
        point
          .copy(m.target)
          .add(delta.set(0.31 * cos(a * 3), 0.19 + 0.09 * sin(t * 4), 0.29 * sin(a * 3)))
        goal.lerp(point, smooth(m.until - t, 0, 0.68))
      }
      if (!m.init) {
        m.pos.copy(goal)
        m.init = true
      }
      delta
        .subVectors(goal, m.pos)
        .multiplyScalar(1 - Math.exp(-dt * 3.7))
        .clampLength(0, dt * (t < m.until ? 2.32 : 1.62))
      m.pos.add(delta)
      if (delta.lengthSq() > 1e-9) m.dir.lerp(delta.normalize(), 1 - Math.exp(-dt * 7))
      pen.position.copy(m.pos)
      pen.rotation.set(m.dir.y * 0.41, Math.atan2(-m.dir.x, -m.dir.z), 0.32 * sin(t * 1.66 + i), 'YXZ')
      pen.scale.setScalar(
        (0.73 + 0.21 * sin(i * 2.7) + 0.3 * pulse) * smooth(m.pos.distanceTo(eye), 0.49, 1.22),
      )
      pen.updateMatrix()
      moths.setMatrixAt(i, pen.matrix)
    }
    moths.instanceMatrix.needsUpdate = true
    for (let i = 0; i < birds.count; i++) {
      const rank = Math.ceil(i / 2),
        side = i % 2 ? 1 : -1,
        a = t * 0.091 - 1.48 - 0.055 * rank + 0.32 * pulse
      const r = 22 + rank * 1.03 * side
      pen.position.set(
        sin(a) * r,
        8.6 + 0.48 * side * rank + 0.83 * sin(a * 3 + i * 0.8) + pulse * 2.3,
        cos(a) * r,
      )
      pen.rotation.set(0.048 * sin(i + t), a - Math.PI / 2, 0.19 + 0.11 * sin(t + i), 'YXZ')
      pen.scale.setScalar(0.72 + 0.18 * cos(i * 2.47))
      pen.updateMatrix()
      birds.setMatrixAt(i, pen.matrix)
    }
    birds.instanceMatrix.needsUpdate = true
  }
  return { visit, update }
}

// Each falling petal reuses a front sheet from the Forma lotus, including its
// curved profile. The two ends of a cycle vanish while crossing their emitter.
export function shower(scene, u, petal) {
  // Six small petals leave a flower on release. Retain three overlapping
  // paths, independent of plant meshes and their rewind. The first 18 slots
  // share the falling petals' draw call and disappear at the ends of the arc.
  const paths = Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, -100))
  const bound = 18
  let next = 0
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...u, arcs: { value: paths } },
    vertexShader: `
  uniform float clock,season,wind,drawing;
  uniform vec4 arcs[3];
  varying vec3 c;
  void main(){
    float id=float(gl_InstanceID)-18.;
    vec3 seed=instanceMatrix[3].xyz;
    float phase=fract(seed.x+.107*clock*(.64+.7*seed.y));
    float wave=sin(3.14159*season);
    float turn=seed.x*141.+clock*(.45+seed.z*.37)+wave*1.34;
    float r=1.42+seed.y*3.42+phase*1.66;
    vec3 center=vec3(-3.09,4.19,-4.57);
    if(mod(id,3.)<.5)center=vec3(.0,4.48,1.15);
    vec3 p=center+vec3(cos(turn)*r,-phase*4.14+.12*sin(turn*3.),sin(turn)*r);
    p.x+=wind*(.25+.28*phase)*sin(4.*turn+clock*.54);
    float size=smoothstep(.0,.14,phase)*(1.-smoothstep(.78,1.,phase));
    size*=(.61+.36*seed.z)*(1.-.39*drawing);
    if(id>28.)size*=wave*1.15;
    if(id<0.){
      vec4 arc=arcs[gl_InstanceID/6];
      float a=clamp((clock-arc.w-.07*mod(id,6.))/2.41,0.,1.);
      float lift=sin(a*3.141593);
      p=mix(arc.xyz,vec3(-3.09,4.10,-4.57),a*a*(2.-a));
      float phi=a*7.3+seed.y*6.28;
      p+=vec3(cos(phi)*.64,.81+.36*seed.x,sin(phi)*.64)*lift;
      size=.52*smoothstep(0.,.16,a)*(1.-smoothstep(.6,1.,a));
    }
    size*=smoothstep(.66,1.7,distance(cameraPosition,p));
    float spin=2.27*clock+seed.z*126.;
    vec3 leaf=position-vec3(.09,.04,0.);
    leaf.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*leaf.xy;
    leaf.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*leaf.xz;
    c=mix(vec3(1.,.49,.34),vec3(1.,.94,.60),seed.z);
    if(id<0.)c=vec3(1.,.74+.16*seed.x,.24);
    c+=vec3(.08,.07,.16)*smoothstep(.02,.18,position.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(p+size*leaf,1.);
  }`,
    fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`,
  })
  const rain = new T.InstancedMesh(petal, mat, bound + 128)
  const rng = random(32),
    m = new T.Matrix4()
  for (let i = 0; i < rain.count; i++) rain.setMatrixAt(i, m.makeTranslation(rng(), rng(), rng()))
  rain.frustumCulled = false
  rain.name = 'Shower'
  scene.add(rain)
  return {
    release(p, t) {
      paths[next].set(p.x, p.y, p.z, t)
      next = (next + 1) % paths.length
    },
    update(s, xr) {
      rain.count = bound + (s > 0 && s < 1 ? (xr ? 64 : 128) : xr ? 16 : 29)
    },
  }
}
