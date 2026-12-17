import * as T from 'three'
import { limits } from '../../config/garden.js'

const smooth = T.MathUtils.smoothstep
const up = new T.Vector3(0, 1, 0)
const cores = 12

// One shared batch for all chips, droplets and embroidered petals. No detached
// timers. Removing a plant removes all of its marks on the same update.
export function contactEffects(scene, u) {
  const pieces = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.ShaderMaterial({
      vertexShader: `
        varying vec3 albedo;
        void main(){
          vec4 p=instanceMatrix*vec4(position,1.);
          vec3 n=normalize(mat3(instanceMatrix)*normal);
          float light=dot(n,normalize(vec3(.55,.91,.38)));
          albedo=instanceColor*mix(vec3(.63,.5,.61),vec3(1.06,1.03,1.),smoothstep(-.13,.23,light));
          gl_Position=projectionMatrix*modelViewMatrix*p;
        }`,
      fragmentShader: `varying vec3 albedo;void main(){gl_FragColor=vec4(albedo,1.);}`,
    }),
    limits.plants * cores,
  )
  pieces.name = 'Contact_Pieces'
  pieces.frustumCulled = false
  pieces.visible = false
  pieces.count = 0
  scene.add(pieces)
  const holder = new T.Object3D(),
    color = new T.Color(),
    pos = new T.Vector3()
  const residents = scene.getObjectByName('Residents')
  const side = new T.Vector3(),
    vertical = new T.Vector3(),
    radial = new T.Vector3()
  const axis = new T.Vector3(1, 0, 0)
  function stamp(x, y, z, tint) {
    if (x < 0.0003) return
    holder.scale.set(x, y, z)
    holder.updateMatrix()
    pieces.setMatrixAt(pieces.count, holder.matrix)
    pieces.setColorAt(pieces.count++, color.setHex(tint, T.LinearSRGBColorSpace))
  }
  function ground(age, open, angle, j, s) {
    const t = T.MathUtils.clamp((age - 0.045 * s) / (0.32 + 0.27 * s), 0, 1)
    const rad = (0.05 + (0.06 + 0.112 * s) * t) * open
    const l = (0.019 + 0.024 * s) * open
    holder.position
      .set(Math.cos(angle) * rad, l * 0.33 + 4 * t * (1 - t) * (0.07 + 0.13 * s), Math.sin(angle) * rad)
      .add(pos)
    holder.rotation.set(0.32 * s * t, angle + t * 3.3, Math.PI * t + 0.21)
    stamp(l, l * 0.45, l * 0.78, j % 3 === 0 ? 0xe9a456 : j % 2 ? 0xffdda4 : 0xca8250)
  }
  function droplet(age, angle, j, s, fade) {
    const t = (age - 0.065 * s) / (0.39 + 0.26 * s)
    if (t <= 0 || t >= 1) return
    const rad = 0.043 + t * (0.18 + 0.13 * s)
    const l = (0.008 + 0.013 * s) * Math.sin(Math.PI * t) * fade
    holder.position
      .set(Math.cos(angle) * rad, 4 * t * (1 - t) * (0.08 + 0.14 * s), Math.sin(angle) * rad)
      .add(pos)
    holder.rotation.set(0.38 * Math.sin(angle), angle, -0.44 * Math.cos(angle))
    stamp(l, l * 1.67, l, j % 3 === 0 ? 0x89edf3 : 0xf6fffd)
  }
  function petals(p, age, open, j, s) {
    // A miniature eight-petal brooch stands just proud of the fabric.
    const fixed = j < 8
    const t = (age * 0.85 + s) % 1
    const angle = j * Math.PI * 0.25 + p.phaseOffset + (fixed ? 0.09 * Math.sin(age * 2) : t * 1.65)
    const dist = (fixed ? 0.041 + 0.008 * (j % 2) : 0.064 + 0.095 * t) * open
    radial.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(vertical, Math.sin(angle))
    holder.position
      .copy(pos)
      .addScaledVector(radial, dist)
      .addScaledVector(p.contact.outward, (fixed ? 0.024 : 0.07) * open)
    if (!fixed) holder.position.y += t * 0.135
    holder.quaternion.setFromUnitVectors(axis, radial)
    const l = fixed ? (0.034 + 0.008 * (j % 2)) * open : 0.015 * Math.sin(t * Math.PI) * open
    stamp(l, l * (fixed ? 0.45 : 0.67), l * 0.4, fixed ? (j % 2 ? 0xffbc49 : 0xfff5bd) : 0xffef99)
  }

  return {
    update(now, plants) {
      pieces.count = 0
      u.waterActivity.value = 0
      u.waterN.value = u.groundN.value = u.clothN.value = 0
      if (plants.some((p) => p.contact?.track)) residents?.updateMatrixWorld(true)
      for (const p of plants) {
        const hit = p.contact
        if (!hit || hit.kind === 'air' || hit.kind === 'seed') continue
        const age = now - p.plantedAt
        const close = p.phase === 'close' ? (now - p.closeAt) / p.duration : 0
        const fade = 1 - smooth(close, 0.31, 0.99)
        const open = (0.09 + 0.91 * smooth(age, 0, 0.235)) * fade
        pos.copy(p.root.position)
        if (hit.kind === 'ground') {
          u.groundMark.value[u.groundN.value++].set(pos.x, pos.y, pos.z, open)
        } else if (hit.kind === 'water') {
          const index = u.waterN.value++
          u.waterActivity.value = Math.max(u.waterActivity.value, open)
          u.waterMark.value[index].set(pos.x, pos.y, pos.z, 1)
          // Maintain a small wake during a long hold. Release and withdrawal
          // send a second set of crests from exactly the same XZ coordinate.
          const held = (p.phase === 'pull' ? now : p.birth) - p.plantedAt
          const cycle = age - Math.floor(held / 1.87) * 1.87
          const pulse = p.phase === 'pull' ? -1 : p.phase === 'close' ? now - p.closeAt : now - p.birth
          u.waterPulse.value[index].set(cycle, cycle - 0.205, pulse, fade)
        } else if (hit.track) {
          hit.track(pos)
          const { attachment, layers } = p.stem.material.uniforms
          attachment.value.subVectors(pos, p.root.position)
          const span = Math.min(0.31, p.phase === 'close' ? p.releaseLength : p.visibleLength)
          layers.value.z = span
          if (p.phase === 'close')
            p.head.position.addScaledVector(
              attachment.value,
              1 - smooth(p.visibleLength, 0, Math.max(0.001, span)),
            )
          u.clothMark.value[u.clothN.value++].set(pos.x, pos.y, pos.z, open)
          side.crossVectors(up, hit.outward)
          if (side.lengthSq() < 0.001) side.copy(axis)
          side.normalize()
          vertical.crossVectors(hit.outward, side).normalize()
        } else continue
        for (let j = 0; j < cores; j++) {
          const angle = p.phaseOffset + j * 2.39996
          const s = 0.5 + 0.49 * Math.sin(j * 61.41 + p.phaseOffset)
          if (hit.kind === 'ground') ground(age, open, angle, j, s)
          else if (hit.kind === 'water') droplet(age, angle, j, s, fade)
          else petals(p, age, open, j, s)
        }
      }
      pieces.visible = pieces.count > 0
      if (pieces.visible) pieces.instanceMatrix.needsUpdate = pieces.instanceColor.needsUpdate = true
    },
  }
}
