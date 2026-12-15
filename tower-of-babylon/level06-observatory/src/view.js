import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { u, paperSky, paint } from './art.js'
import { inkPass, sunlight } from './ink.js'
import sceneFile from '../models/Babylon-VI.glb?url&inline'
import catalog from '../docs/names.json'
const assets = import.meta.glob('./models/*.glb', { import: 'default', query: '?url&inline', eager: true })
const $ = (s) => document.querySelector(s)
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
document.body.prepend(renderer.domElement)
const camera = new T.PerspectiveCamera(44, 1, 0.09, 160),
  controls = new OrbitControls(camera, renderer.domElement)
const scene = new T.Scene(),
  loader = new GLTFLoader(),
  ink = inkPass(renderer, u),
  shader = paint()
let current = 0,
  world,
  model,
  version = 0,
  shadow,
  rods = [],
  index,
  universe
const presets = [
  ['初见', [0.89, 1.75, 12.65], [-0.67, 2.76, 0], 41],
  ['俯瞰', [3.6, 27, 28], [0, 0.5, 0], 50],
  ['回廊', [-9.3, 3.05, 4.9], [0, 2.63, 0], 46],
  ['观星门', [0.1, 1.72, 5.22], [0, 2.84, 13.25], 52],
  ['台底', [8, -5.5, 14], [0, -0.46, 0], 44],
  ['齿轮', [4.48, 3.61, 0.82], [3.25, 3.38, 0], 44],
  ['塔中世界', [0.43, 3.7, 3.58], [0, 3.48, 0], 38],
  ['外阶', [-1.52, -0.37, 21.35], [0, 2.3, 13.5], 56],
]
function draw() {
  ink.draw(scene, camera)
}
function aim(p, t, f) {
  camera.position.set(...p)
  controls.target.set(...t)
  camera.fov = innerWidth < innerHeight ? Math.min(96, f * 1.6) : f
  camera.updateProjectionMatrix()
  controls.update()
  draw()
}
function select(i) {
  version++
  camera.near = 0.09
  camera.far = 160
  current = i
  $('#model').value = ''
  if (model) model.visible = false
  world.visible = true
  u.solo.value = 0
  const reveal = i === 6
  universe.visible = reveal
  index.visible = reveal
  for (let r of rods) r.scale.x = reveal ? 0.13 : 1
  u.night.value = Number(reveal || i === 5)
  $('#light').textContent = u.night.value ? '切换白昼' : '切换夜色'
  document.querySelectorAll('footer button').forEach((v, j) => v.classList.toggle('on', i === j))
  if (shadow) shadow.dispose()
  shadow = sunlight(renderer, scene, u)
  aim(...presets[i].slice(1))
}
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
  renderer.setSize(innerWidth, innerHeight)
  draw()
}
function fit() {
  const b = new T.Box3().setFromObject(model),
    s = b.getBoundingSphere(new T.Sphere()),
    view = new T.Vector3(0.53, 0.39, 1).normalize()
  let d = (s.radius * 2.85) / Math.min(1, camera.aspect * 1.36)
  camera.near = Math.min(0.06, s.radius * 0.035)
  camera.far = 400
  aim(view.multiplyScalar(d).add(s.center).toArray(), s.center.toArray(), 46)
}
async function single(id) {
  if (!id) return select(current)
  const seq = ++version
  const src = (await loader.loadAsync(assets['./models/' + id + '.glb'])).scene
  if (version !== seq) return
  if (model) {
    model.removeFromParent()
    model.traverse((o) => {
      if (o.isMesh) o.geometry.dispose()
    })
  }
  model = src
  model.name = id
  model.traverse((o) => {
    if (!o.isMesh) return
    let g = (o.geometry = o.geometry.clone()),
      a = g.attributes.position
    const c = new Float32Array(a.count * 3)
    for (let j = 0; j < c.length; j += 3) o.material.color.toArray(c, j)
    g.setAttribute('color', new T.BufferAttribute(c, 3))
    o.material = shader
  })
  scene.add(model)
  world.visible = false
  u.solo.value = 1
  u.night.value = 0
  $('#light').textContent = '切换夜色'
  document.querySelectorAll('footer button').forEach((b) => b.classList.remove('on'))
  fit()
}
async function launch() {
  const requested = location.hash.slice(1)
  const source = (await loader.loadAsync(sceneFile)).scene
  source.updateMatrixWorld(true)
  world = new T.Group()
  scene.add(world)
  // This inspector batches by visibility state. Editable source GLBs are untouched.
  const bins = { Court: [], Sky: [], Universe: [], Index: [] }
  source.traverse((o) => {
    if (!o.isMesh) return
    if (o.name.includes('B04_Rod')) {
      let parent = new T.Group()
      parent.matrixAutoUpdate = false
      parent.matrix.copy(o.parent.matrixWorld)
      let rod = o.clone()
      rod.material = shader
      rods.push(rod)
      parent.add(rod)
      world.add(parent)
      return
    }
    let k = 'Court'
    for (let p = o.parent; p; p = p.parent) {
      if (p.name === 'Microcosm') k = 'Universe'
      if (p.name === 'Index') k = 'Index'
      if (p.name.startsWith('Sky_')) k = 'Sky'
    }
    bins[k].push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
  for (const [k, gs] of Object.entries(bins)) {
    let mesh = new T.Mesh(mergeGeometries(gs), shader)
    world.add(mesh)
    if (k === 'Universe') universe = mesh
    if (k === 'Index') index = mesh
  }
  resize()
  scene.add(paperSky())
  presets.forEach(([name], i) => {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      camera.near = 0.09
      camera.far = 160
      select(i)
    }
    $('footer').append(b)
  })
  for (const [id, title] of Object.entries(catalog)) $('#model').add(new Option(id + '　' + title, id))
  $('#model').onchange = (e) => single(e.target.value)
  $('#light').onclick = (e) => {
    u.night.value = 1 - u.night.value
    e.target.textContent = u.night.value ? '切换白昼' : '切换夜色'
    draw()
  }
  $('#reset').onclick = () => (model?.visible ? fit() : select(current))
  window.addEventListener('resize', resize)
  controls.addEventListener('change', draw)
  select(/^[0-7]$/.test(requested) ? Number(requested) : 0)
  if (Object.hasOwn(catalog, requested)) {
    $('#model').value = requested
    await single(requested)
  }
  window.inspectVI = {
    select,
    draw,
    renderer,
    rods,
    bins: Object.keys(bins),
    modelId: () => model?.name,
    stats: () => renderer.info.render,
  }
}
launch().catch((e) => {
  console.error(e)
  $('strong').textContent = '载入失败，请检查 WebGL 2'
})
