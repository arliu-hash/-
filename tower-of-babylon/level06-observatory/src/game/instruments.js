import * as T from 'three'

// Calibrate once per XR entry from the tracked eye height. This is rig-local,
// never attached to the face. Three procedural brass dials cost six triangles.
export function instruments(rig, camera, m) {
  const group = new T.Group()
  group.visible = false
  rig.add(group)
  let frames = 0
  const plane = new T.PlaneGeometry(0.154, 0.154)
  const dials = m.items.map((h) => {
    const dial = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        uniforms: {
          symbol: { value: h.i },
          angle: { value: h.offset },
          hot: { value: 0 },
          locked: { value: 0 },
        },
        vertexShader: `varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 p;uniform float symbol,angle,hot,locked;
      void main(){
        float r=length(p); if(r>.99)discard;
        float a=atan(p.x,p.y+.0001);
        vec3 brass=vec3(1.,.77,.38);
        vec3 paper=vec3(1.,.94,.75);
        vec3 c=mix(vec3(.1,.16,.3),vec3(.14,.41,.44),locked);
        if(r>.9||abs(r-.61)<.018||abs(r-.83)<.03&&cos(48.*a)>.35)c=brass;
        if(r<.58){
          if(symbol<.5){
            if(r<.225||r<.33+.18*pow(max(0.,cos(a*12.)),2.))c=brass;
          }else if(symbol<1.5){
            if(r<.42&&length(p-vec2(.18,.14))>.365)c=paper;
          }else if(r<.18+.345*pow(abs(cos(2.*a)),5.)+.15*pow(abs(sin(2.*a)),8.))c=paper;
        }
        float diamond=abs(p.x)+abs(p.y-.76);
        if(abs(diamond-.166)<.034)c=brass;
        if(length(p-.76*vec2(sin(angle),cos(angle)))<.107)c=paper;
        gl_FragColor=vec4(c+hot*vec3(.21,.15,.08),1.);
      }`,
      }),
    )
    dial.position.set((h.i - 1) * 0.185, 0, 0)
    group.add(dial)
    return dial
  })
  const local = new T.Vector3(),
    localRay = new T.Ray(),
    inverse = new T.Matrix4()
  const face = new T.Plane(new T.Vector3(0, 0, 1), 0)
  return {
    reset() {
      frames = 0
      group.visible = false
    },
    update(outside, hover) {
      if (frames < 3) {
        group.position.copy(camera.position)
        group.position.y = Math.max(0.46, camera.position.y - 0.3)
        group.position.z -= 0.49
        group.rotation.x = -0.48
        frames++
      }
      group.visible = frames >= 3 && !outside && (!m.win || m.age > 2.9)
      if (!group.visible) return
      group.updateWorldMatrix(true, true)
      inverse.copy(group.matrixWorld).invert()
      for (const h of m.items) {
        const u = dials[h.i].material.uniforms
        u.angle.value = h.offset
        u.hot.value = Number(hover.has(h.i) || h.owner !== null)
        u.locked.value = Number(h.locked)
      }
    },
    hit(ray, hand) {
      if (!group.visible) return null
      let i = -1,
        touch = false
      if (hand) {
        local.copy(hand).applyMatrix4(inverse)
        i = dials.findIndex((d) => local.distanceToSquared(d.position) < 0.105 ** 2)
        touch = i >= 0
      }
      if (i === -1) {
        localRay.copy(ray).applyMatrix4(inverse)
        if (localRay.direction.z > -0.05 || !localRay.intersectPlane(face, local)) return null
        i = dials.findIndex((d) => local.distanceToSquared(d.position) < 0.087 ** 2)
      }
      if (i < 0) return null
      return { i, dial: true, touch, depth: touch ? 0 : local.distanceTo(localRay.origin) }
    },
    dispose() {
      group.removeFromParent()
      plane.dispose()
      for (const d of dials) d.material.dispose()
    },
  }
}
