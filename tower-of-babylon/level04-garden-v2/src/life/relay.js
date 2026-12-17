import * as T from 'three'

// A wake of pollen or starlight. All three destinations use one transient draw.
// Positions are evaluated in world space for stable binocular depth.
export function relay(root, sites) {
  const night = sites.some((row) => row[0] === 'VI-Chart')
  const destinations = night
    ? [
        ['VI-Chart', 0.96],
        ['VI-Drive', 0.62],
        ['VI-Scope', 1.34],
      ]
    : [
        ['IV-Nursery', 0.81],
        ['IV-Sluice', 0.67],
        ['IV-Grain', 0.49],
      ]
  const targets = destinations.map(([name, height]) => {
    const [, x, z] = sites.find((row) => row[0] === name)
    return new T.Vector3(x, height, z)
  })
  const position = new T.BufferAttribute(new Float32Array(3 * 48 * 3), 3).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry().setAttribute('position', position)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { fade: { value: 0 }, moon: { value: night ? 1 : 0 } },
    vertexShader: `
      varying float k;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        k=1.-mod(float(gl_VertexID),48.)/48.;
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((12.+45.*k*k)/max(.6,-p.z),1.,11.);
      }`,
    fragmentShader: `
      varying float k;
      uniform float fade,moon;
      void main(){
        vec2 q=abs(gl_PointCoord-.5);
        float r=length(q);
        float star=1.-smoothstep(.055,.096,(q.x+.12)*(q.y+.12));
        vec3 c=mix(vec3(1.,.69,.13),vec3(.61,.87,1.),moon);
        gl_FragColor=vec4(mix(c,vec3(1.,1.,.81),star),fade*k*(1.-smoothstep(.16,.49,r))*(.5+star*.5));
      }`,
  })
  const points = new T.Points(geo, material)
  points.frustumCulled = false
  points.name = 'WorkshopRelay'
  root.add(points)
  let age = 5,
    serial = 0
  const start = new T.Vector3(),
    v = new T.Vector3()
  points.visible = false
  return {
    start(big, tip) {
      age = 0
      if (tip) start.copy(tip)
      else start.set(0, 3.5, 0)
      geo.setDrawRange(big ? 0 : 48 * (serial++ % 3), big ? 144 : 48)
      points.visible = true
    },
    update(dt) {
      if (!points.visible) return
      age += dt
      if (age > 1.65) {
        points.visible = false
        return
      }
      material.uniforms.fade.value =
        T.MathUtils.smoothstep(age, 0, 0.18) * (1 - T.MathUtils.smoothstep(age, 1.1, 1.65))
      for (let i = geo.drawRange.start; i < geo.drawRange.start + geo.drawRange.count; i++) {
        const j = Math.floor(i / 48)
        const k = (i % 48) / 48
        const s = T.MathUtils.smoothstep(age - 0.54 * k, 0, 1.12)
        const a = Math.PI * s
        v.lerpVectors(start, targets[j], s)
        v.y += (night ? 0.28 : 1.07) * Math.sin(a) + 0.1 * k * Math.sin(37 * k + age * 6)
        v.x += Math.sin(2 * a) * (0.23 + j * 0.12) + 0.15 * k * Math.sin(i * 2.4)
        v.z += Math.sin(a) * (0.8 - j * 0.42) + 0.18 * k * Math.cos(i * 2.4)
        position.setXYZ(i, v.x, v.y, v.z)
      }
      position.needsUpdate = true
    },
  }
}
