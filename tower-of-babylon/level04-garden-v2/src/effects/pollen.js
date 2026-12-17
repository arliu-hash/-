import * as T from 'three'
import { at } from '../plants/curve.js'
import { random } from '../scene/geometry.js'
export function pollen(scene) {
  const rng = random(651),
    count = 460,
    buffer = new Float32Array(count * 3)
  const g = new T.BufferGeometry(),
    position = new T.BufferAttribute(buffer, 3)
  g.setAttribute('position', position)
  const field = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying float kind;
  void main(){
    kind=step(360.,float(gl_VertexID));
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp((33.+kind*40.)/max(.1,-p.z),1.,14.);
    gl_Position=projectionMatrix*p;
  }`,
      fragmentShader: `varying float kind;void main(){
    vec2 d=gl_PointCoord-.5;d.x*=1.+kind;
    float f=1.-smoothstep(.21,.49,length(d));
    gl_FragColor=vec4(mix(vec3(1.,.91,.49),vec3(1.,.62,.43),kind),f*.96);
  }`,
    }),
  )
  field.frustumCulled = false
  scene.add(field)
  const seeds = Array.from({ length: count }, () => [rng() * 21 - 10, rng() * 11, rng() * 22 - 11])
  const grain = new T.Vector3()
  let birth = -10,
    spot
  return {
    burst(p, t) {
      birth = t
      spot = p.clone()
    },
    update(t, s, plants = []) {
      const age = t - birth
      // Reuse the airborne seeds for up to two live hands. Sample the actual
      // stem in world space, including its bend, without another particle pass.
      let index = 42
      for (const plant of plants) {
        if (plant.phase !== 'pull' || plant.stroke.length < 0.06 || index >= 90) continue
        const end = index + 24
        for (; index < end; index++) {
          const [x, y, z] = seeds[index]
          const u = (y + t * (0.66 + 0.24 * plant.flow.rate)) % 1
          at(plant.path, plant.visibleLength * u, grain).add(plant.root.position)
          const spread = 0.005 + 0.008 * Math.sin(u * Math.PI)
          position.setXYZ(
            index,
            grain.x + x * spread,
            grain.y + 0.039 * Math.cos(x + t * 4),
            grain.z + z * spread,
          )
        }
      }
      for (let i = 0; i < count; i++) {
        if (i >= 42 && i < index) continue
        const [x, y, z] = seeds[i]
        if (i < 42 && age < 2.1) {
          const d = Math.sqrt(age) * 0.053
          position.setXYZ(i, spot.x + x * d, spot.y + y * d + age * 0.24, spot.z + z * d)
        } else if (i >= 360)
          position.setXYZ(i, x + Math.cos(y + t * 0.62), 11 - ((y + t * 0.42) % 11), z)
        else position.setXYZ(i, x + Math.sin(y + t * 0.6), (y + 0.26 * t + 8 * s) % 11, z)
      }
      position.needsUpdate = true
      g.setDrawRange(0, s > 0 && s < 1 ? count : 108)
    },
  }
}

// 一束间断的金粉把母花与可抓取点连起来。参数绑定世界坐标，双眼看到同一条空间曲线。
export function pollenThread(scene, seed, u) {
  const g = new T.BufferGeometry()
  const rng = random(3001),
    data = new Float32Array(3 * 248)
  for (let i = 0; i < data.length; i++) data[i] = rng()
  g.setAttribute('position', new T.BufferAttribute(data, 3))
  const obj = new T.Points(
    g,
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      uniforms: {
        clock: u.clock,
        season: u.season,
        attention: u.attention,
        origin: { value: seed.position },
      },
      vertexShader: `
    varying float glow;
    uniform vec3 origin;
    uniform float clock,season,attention;
    void main(){
      float s=fract(position.x+.061*clock);
      float a=position.y*6.283+1.15*clock+s*16.;
      float scatter=(position.z-.35)*(.16+.26*sin(3.14159*s));
      vec3 curl=vec3(cos(a),sin(a*2.)*.64,sin(a))*scatter;
      vec3 p=mix(origin,vec3(-3.09,3.24+.1*season,-4.57),s);
      p+=vec3(-.92,.13,.25)*sin(s*6.283)+vec3(-.67,0.,.54)*sin(s*3.14159)+curl;
      if(gl_VertexID>168)p=origin+vec3(.132*cos(a),.45*(s-.5),.132*sin(a))+curl*.42;
      vec4 eye=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      glow=.48+.35*sin(4.*clock+position.z*127.)+.16*attention;
      gl_PointSize=clamp((12.+position.z*17.)/max(.25,-eye.z),1.,12.);
    }`,
      fragmentShader: `
     varying float glow;
     void main(){
      float r=length(gl_PointCoord-.5);
      vec3 c=mix(vec3(.99,.59,.072),vec3(1.,.977,.68),1.-smoothstep(.08,.28,r));
      gl_FragColor=vec4(c,glow*(1.-smoothstep(.07,.48,r)));
     }`,
    }),
  )
  obj.frustumCulled = false
  obj.name = 'Sun thread'
  scene.add(obj)
  return obj
}
