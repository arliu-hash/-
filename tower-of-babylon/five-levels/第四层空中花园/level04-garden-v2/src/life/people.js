import * as T from 'three'
import { clothInk } from '../shaders/contacts.js'
import { washes } from '../../../atelier/press.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import farIndices from './distance.json' with { type: 'json' }
import { relay } from './relay.js'
import { sites } from './sites.js'
function embeddedSites() {
  const files = import.meta.glob('./*.glb', { query: '?url&inline', import: 'default', eager: true })
  const loader = new GLTFLoader()
  return (name) => loader.loadAsync(files['./' + name + '.glb'])
}

// A single colour shader for the character skins and the Forma workstations.
// The game renders ink into a display-space target, so the palette is converted here.
function pigment(u, echo, clock) {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      ...u,
      night: u.night || { value: 0 },
      echo,
      clock,
      sunView: u.sunView,
      sunDepth: u.sunDepth,
    },
    vertexShader: `
    #include <skinning_pars_vertex>
    varying vec3 dye, n, w;
    void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      dye=color.rgb;
      n=mat3(modelMatrix)*objectNormal;
      w=(modelMatrix*vec4(transformed,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
    fragmentShader: `
    ${washes}
    ${clothInk}
    uniform float night,echo,clock;
    uniform mat4 sunView;
    uniform sampler2D sunDepth;
    varying vec3 dye,n,w;
    void main(){
      vec3 N=normalize(n), V=normalize(cameraPosition-w);
      vec3 q=(sunView*vec4(w+.023*N,1.)).xyz*.5+.5;
      float lit=smoothstep(-.001,.001,texture2D(sunDepth,q.xy).r-q.z+.001);
      float L=dot(N,normalize(vec3(.52,.78,.46)));
      float sun=smoothstep(-.02,.14,L)*(.42+.58*lit);
      float edge=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.);
      vec3 v=pow(max(dye,vec3(.00001)),vec3(.4545));
      vec3 c=v*mix(vec3(.69,.64,.79),vec3(1.,.995,.94),sun)+vec3(.05,.035,.083)*(1.-sun);
      float hatch=smoothstep(.73,1.,sin((gl_FragCoord.y+gl_FragCoord.x*.38)*1.59));
      c*=1.-.046*hatch*(1.-sun)*(1.-bp_active);
      if(bp_active>.5) c=wash(c,v,sun,.80);
      c+=vec3(.058,.041,.013)*smoothstep(.65,1.,L);
      // Fine liquid streaks on the pale turquoise spout, in world metres.
      if(dye.b>.65 && dye.g>.91 && dye.r<.45){
        float streak=sin(w.y*58.+clock*6.8+w.x*37.+3.*sin(w.z*89.+w.y*9.));
        c+=vec3(.38,.29,.15)*smoothstep(.54,.98,streak);
      }
      // The two bronze instruments serve as warm fill lights when the sun goes down.
      float lamp=1.-smoothstep(.24,1.56,length(vec3(abs(w.x)-3.04,w.y-1.,w.z-2.46)));
      float lens=length(vec3(abs(w.x)-5.34,w.y-1.76,w.z-1.66));
      c=mix(c,c*vec3(.50,.57,.81)+vec3(.053,.046,.12)+lamp*(v*vec3(.49,.31,.04)+vec3(.13,.068,.008)),night);
      c+=night*vec3(.85,.62,.14)*(1.-smoothstep(.10,.33,lens));
      c+=edge*(vec3(.12,.19,.34)*night+vec3(.44,.26,.06)*echo);
      if(bp_active>.5) c=finishInk(c,N,w,night);
      else c=mix(c,vec3(.27,.19,.27),.4*smoothstep(.79,.98,edge));
      gl_FragColor=vec4(embroidery(c,w),1.);
    }`,
  })
}
export async function residents(scene, u, readSite = embeddedSites()) {
  const root = new T.Group(),
    actors = [],
    drivers = []
  root.name = 'Residents'
  const echo = { value: 0 },
    clock = { value: 0 },
    ink = pigment(u, echo, clock)
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;void main(){gl_FragColor=vec4(.21,.12,.31,.43*(1.-smoothstep(.14,.98,length(v))));}',
  })
  const contacts = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shade, sites.length)
  const pen = new T.Object3D()
  root.add(contacts)
  const assets = await Promise.all(sites.map(([name]) => readSite(name)))
  sites.forEach(([name, x, z, yaw, size, radius, y = 0], i) => {
    const { scene: model, animations } = assets[i]
    model.name = 'Site_' + name
    model.position.set(x, y, z)
    model.rotation.y = yaw
    model.scale.setScalar(size)
    root.add(model)
    pen.position.set(x - 0.07, y + 0.022, z - 0.06)
    pen.rotation.x = -Math.PI / 2
    pen.scale.set(radius * 3.16, radius * 2.1, 1)
    pen.updateMatrix()
    contacts.setMatrixAt(i, pen.matrix)
    model.traverse((o) => {
      if (!o.isMesh) return
      o.material.dispose()
      o.material = ink
      if (o.isSkinnedMesh) {
        o.computeBoundingSphere()
        o.boundingSphere.radius += 0.4
      }
    })
    if (animations.length) {
      const mixer = new T.AnimationMixer(model)
      const work = mixer.clipAction(T.AnimationClip.findByName(animations, 'Work')).play()
      const reply = mixer.clipAction(T.AnimationClip.findByName(animations, 'Respond'))
      reply.setLoop(T.LoopOnce, 1)
      reply.clampWhenFinished = true
      mixer.update(i * 0.713)
      const skin = model.getObjectByName(name)
      const near = skin.geometry,
        far = new T.BufferGeometry()
      for (const [key, attr] of Object.entries(near.attributes)) far.setAttribute(key, attr)
      const bytes = Uint8Array.from(atob(farIndices[name]), (c) => c.charCodeAt(0))
      far.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer), 1))
      actors.push({ mixer, work, reply, model, near, far, skin, due: Infinity, age: -1, close: false })
    }
    for (const [tag, px, py, channel] of [
      ['IV_Runner', 0.09, 0.46, 0],
      ['VI_Pointer', 0, 0.94, 1],
      ['VI_GearA', -0.1, 0.63, 2],
      ['VI_GearB', 0.2, 0.31, 3],
    ]) {
      const o = model.getObjectByName(tag)
      if (!o) continue
      o.geometry.translate(-px, -py, 0)
      o.position.set(px, py, 0)
      drivers.push({ o, channel })
    }
  })
  // Batch only static station parts. Animated wheels and character skins keep independent pivots.
  // Split the batch spatially so a close view need not submit the opposite shore.
  root.updateMatrixWorld(true)
  const panels = [[], []]
  root.traverse((o) => {
    if (o.isMesh && /^(IV|VI)_Body$/.test(o.name)) panels[Number(o.matrixWorld.elements[12] > 0)].push(o)
  })
  for (const layer of panels) {
    if (layer.length < 2) continue
    const g = mergeGeometries(layer.map((o) => o.geometry.applyMatrix4(o.matrixWorld)))
    if (!g) throw Error('Incompatible station attributes')
    for (const o of layer) {
      o.geometry.dispose()
      o.removeFromParent()
    }
    const station = new T.Mesh(g, ink)
    station.name = 'Stonework'
    root.add(station)
  }
  scene.add(root)
  const path = relay(root, sites)
  let time = 0,
    turn = 0,
    cooldown = 0
  function react(big = false, tip = null, touched) {
    // The wearer can respond even while the wider garden is cooling down.
    const wearer = touched && actors.find((a) => a.skin.name === touched)
    if (wearer && wearer.age < 0) wearer.due = time
    if (time < cooldown && !big) return
    cooldown = time + 1.8
    path.start(big, tip)
    echo.value = big ? 1 : 0.56
    actors.forEach((a, i) => {
      a.due = a === wearer ? time : time + 0.12 * i
    })
  }
  return {
    react,
    update(dt, eye, away, rings) {
      root.visible = !away
      if (away) return
      time += dt
      clock.value = time
      path.update(dt)
      echo.value = Math.max(0, echo.value - dt * 0.57)
      turn += dt * (0.51 + echo.value * 2.4)
      for (const { o, channel } of drivers) {
        const angle = rings ? rings[0].angle + 0.52 * rings[1].angle + 0.24 * rings[2].angle : 0
        o.rotation.z = [turn, angle + 0.36, -0.28 * turn + angle, 0.448 * turn - 1.6 * angle + 0.31][
          channel
        ]
      }
      for (const a of actors) {
        const d = a.model.position.distanceToSquared(eye)
        if (d > 27) a.skin.geometry = a.far
        else if (d < 21) a.skin.geometry = a.near
        if (d < 4.7 && !a.close) {
          a.close = true
          if (a.age < 0) a.due = Math.min(a.due, time + 0.09)
        }
        if (d > 7.6) a.close = false
        if (time >= a.due) {
          a.due = Infinity
          if (a.age < 0) {
            a.age = 0
            a.reply.reset().play()
            a.work.crossFadeTo(a.reply, 0.28, false)
          }
        }
        if (a.age >= 0) {
          if (a.age < 2.05 && a.age + dt >= 2.05) {
            // Three disables an action when its weight reaches zero.
            a.work.enabled = true
            a.reply.crossFadeTo(a.work, 0.43, false)
          }
          a.age += dt
          if (a.age > 2.55) {
            a.reply.stop()
            a.work.enabled = true
            a.age = -1
          }
        }
        a.mixer.update(dt)
      }
    },
    dispose() {
      for (const a of actors) {
        a.mixer.stopAllAction()
        a.mixer.uncacheRoot(a.model)
        a.near.dispose()
        a.far.dispose()
      }
      root.traverse((o) => {
        o.skeleton?.dispose()
        o.geometry?.dispose()
      })
      contacts.dispose()
      ink.dispose()
      shade.dispose()
      root.removeFromParent()
    },
  }
}
