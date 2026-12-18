import { loadScenery } from './scenery/pack.js'
import { gameGeometry, headsetDetail } from './scenery/reduce.js'
import { seasons } from './scenery/index.js'
import { contactEffects } from './effects/contact.js'
import { residents } from './life/people.js'
import { formaModels } from './models/forma.js'
import { inputs } from './interaction/controls.js'
import { chimes } from './audio/chimes.js'
import { pollen as dust, pollenThread } from './effects/pollen.js'
import { nursery } from './plants/nursery.js'
import * as T from 'three'
import { V } from './scene/geometry.js'
import { entry, limits } from '../config/garden.js'
import { assemble } from './scene/garden.js'
import { printStyle, pigment, sky, sunlight, poolProbe } from './shaders/print.js'

export function createGarden({
  renderer,
  camera,
  style,
  planting = 'free',
  onPortal = () => {},
  hint = () => {},
}) {
  const scene = new T.Scene(),
    rig = new T.Group(),
    u = printStyle(style)
  const materials = {
    stone: pigment(u),
    water: pigment(u, 1),
    hero: pigment(u, 4),
    seasonal: pigment(u, 2),
    light: pigment(u, 3),
  }
  let elapsed = 0,
    showStart = null,
    count = 0,
    active = false,
    loaded = false,
    exterior = false
  let scenery,
    setDetail,
    contacts,
    crew,
    thread,
    kit,
    cull,
    probe,
    sun,
    garden,
    seed,
    gate,
    controls,
    plants,
    sound,
    pollen
  let original,
    saved,
    disposed = false,
    followUp = false,
    fadeStart = -10,
    hideAt = Infinity
  const headPosition = V()
  const position = V(0, 0.78, 2.38)
  let loading
  function load() {
    if (disposed) throw Error('Garden has been disposed')
    if (!loading)
      loading = prepare().catch((error) => {
        loading = null
        throw error
      })
    return loading
  }
  async function prepare() {
    const [models, forms] = await Promise.all([formaModels(), loadScenery()])
    await gameGeometry(models)
    kit = models
    if (disposed) {
      for (const g of Object.values(forms)) g.dispose()
      for (const obj of Object.values(models)) for (const g of Object.values(obj)) g.dispose()
      return
    }

    const layout = assemble(scene, materials, models)
    gate = layout.gate
    seed = layout.seed
    garden = layout.animate
    cull = layout.cull
    sun = sunlight(renderer, scene, u)
    scene.add(sky(u))
    probe = poolProbe(renderer, scene, u)
    scenery = seasons(scene, u, forms)
    crew = await residents(scene, u)
    if (disposed) {
      crew.dispose()
      return
    }
    setDetail = headsetDetail(scene)
    contacts = contactEffects(scene, u)
    sound = chimes()
    pollen = dust(scene)
    thread = pollenThread(scene, seed, u)
    plants = nursery(
      scene,
      u,
      (tip, shape, contact) => {
        count++
        crew.react(count === 3, tip, contact?.actor)
        if (contact?.kind === 'seed') u.wave.value = 0
        scenery.visit(tip, elapsed)
        pollen.burst(tip, elapsed)
        if (count === 3) showStart = elapsed
        sound.bloom(count === 3)
        hint(
          count === 3
            ? ''
            : count === 1
              ? '试试画一个圆，或停留一秒结出花苞'
              : count === 2
                ? '再种一株，唤醒整座花园'
                : '',
        )
      },
      models,
    )
    loaded = true
    controls = inputs({
      scene,
      renderer,
      camera,
      rig,
      seed,
      plants,
      sound,
      portal,
      exterior: () => exterior,
      mode: () => planting,
      time: () => elapsed,
      active: () => active,
      u,
    })
  }
  // VR 内的切场遮罩在双眼画面中分别绘制，不使用网页覆盖层。
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { alpha: { value: 0 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'uniform float alpha;void main(){gl_FragColor=vec4(.97,.91,.80,alpha);}',
    }),
  )
  veil.renderOrder = 99
  veil.frustumCulled = false
  veil.visible = false
  scene.add(veil)
  function explain() {
    hint(
      exterior
        ? '点击或穿过石拱门，进入空中花园'
        : planting === 'seed'
          ? '按住金色种子向上拉，松手 2.5 秒后收回'
          : '按住拖动拉花，也试试水面和人物的衣袖',
    )
  }
  function setPlanting(mode) {
    if (mode !== 'seed' && mode !== 'free') throw Error('Unknown planting mode')
    planting = mode
    controls?.reset()
    hideAt = Infinity
    explain()
  }
  function portal(to = 'garden') {
    if (!active) return
    controls.reset()
    fadeStart = elapsed
    exterior = to !== 'garden'
    gate.visible = exterior
    rig.position.set(entry.x, 0, exterior ? 10.65 : entry.z)
    rig.rotation.y = 0
    if (!exterior && !renderer.xr.isPresenting) {
      rig.position.set(3.15, 0, 5.75)
      rig.rotation.y = 0.638
    }
    if (renderer.xr.isPresenting) {
      // 头显游玩者可能已经离开追踪中心，重定位时抵消物理偏移。
      rig.position.x -= camera.position.x
      rig.position.z -= camera.position.z
    }
    if (!renderer.xr.isPresenting) camera.rotation.set(exterior ? 0.035 : 0.055, 0, 0, 'YXZ')
    camera.updateWorldMatrix(true, false)
    explain()
    onPortal(to)
  }
  async function enter(where = 'garden') {
    if (disposed) throw Error('Garden has been disposed')
    if (!loaded) await load()
    if (active || disposed) return
    original = camera.parent
    saved = camera.clone(false)
    active = true
    scene.add(rig)
    rig.add(camera)
    controls.attach()
    if (!renderer.xr.isPresenting) camera.position.set(0, 1.54, 0)
    portal(where)
  }
  function update(dt) {
    if (!active) return
    dt = Math.min(0.08, dt)
    elapsed += dt
    veil.visible = renderer.xr.isPresenting && elapsed - fadeStart < 0.44
    veil.material.uniforms.alpha.value = 1 - T.MathUtils.smoothstep(elapsed - fadeStart, 0, 0.44)
    const s = showStart === null ? 0 : Math.min(1, (elapsed - showStart) / limits.show)
    u.clock.value = elapsed
    u.season.value = s
    u.wave.value += dt
    seed.position.copy(position)
    seed.position.y += 0.043 * Math.sin(elapsed * 2) + 0.064 * u.attention.value
    seed.rotation.y = 0.42 * Math.sin(elapsed * 1.4)
    scene.userData.orbitAngle = Math.atan2(rig.position.x, rig.position.z - position.z)
    garden(elapsed, s)
    controls.update(dt)
    plants.update(elapsed)
    plants.distanceLOD(camera.getWorldPosition(headPosition))
    const xr = renderer.xr.isPresenting && renderer.xr.getCamera()
    setDetail(xr)
    cull(camera, xr)
    crew.update(dt, headPosition, exterior)
    contacts.update(elapsed, plants.list)
    scenery.update(elapsed, dt, s, camera, headPosition, exterior, xr)
    pollen.update(elapsed, s, plants.list)
    seed.visible = !plants.list.some(
      (p) => p.phase === 'pull' && p.root.position.distanceTo(position) < 0.22,
    )
    thread.visible = seed.visible
    if (s === 1 && !followUp) {
      followUp = true
      if (!exterior) {
        hint('花藤已展开，穿过对岸拱门可返回外梯')
        hideAt = elapsed + 4
      }
    }
    if (elapsed > hideAt) {
      hideAt = Infinity
      if (!exterior) hint('')
    }
  }
  function exit() {
    if (!active) return
    active = false
    controls.detach()
    sound.pause()
    rig.remove(camera)
    original?.add(camera)
    camera.copy(saved, false)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    exit()
    controls?.destroy()
    sound?.dispose()
    probe?.dispose()
    sun?.dispose()
    crew?.dispose()
    plants?.dispose()
    for (const obj of Object.values(kit || {})) for (const g of Object.values(obj)) g.dispose()
    kit = cull = thread = setDetail = null
    scene.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose()
      obj.geometry?.dispose()
      obj.material?.dispose()
    })
    scene.clear()
    for (const m of Object.values(materials)) m.dispose()
    loading = null
    scene.background = null
    scenery = contacts = controls = plants = seed = gate = garden = pollen = sound = null
  }
  return {
    scene,
    rig,
    load,
    enter,
    update,
    exit,
    dispose,
    portal,
    uniforms: u,
    setPlanting,
    toggleSound: () => sound.toggle(),
    enableAudio: () => sound.unlock(),
    get state() {
      return { count, plants: plants?.list.length, exterior, season: u.season.value, planting }
    },
  }
}
