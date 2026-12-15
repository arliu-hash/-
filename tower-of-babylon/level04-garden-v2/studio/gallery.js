import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import catalog from '../docs/assets.json'
const files = import.meta.glob('../src/models/*.glb', {
  query: '?url&inline',
  import: 'default',
  eager: true,
})
const qs = new URLSearchParams(location.search)
const groups = { B: '花与根系', P: '器物', G: '手势植物', A: '建筑', W: '水工', X: '辅助件' }
const ids = Object.keys(groups).flatMap((key) =>
  Object.keys(catalog).filter((k) => (/^[ABGPW]\d/.test(k) ? k[0] : 'X') === key),
)
const family = (id) => (/^[ABGPW]\d/.test(id) ? id[0] : 'X')
const el = (s) => document.querySelector(s)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(35, 1, 0.002, 220)
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: qs.has('plate'),
})
document.body.append(renderer.domElement)
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const controls = new OrbitControls(camera, renderer.domElement)
const key = new T.DirectionalLight(0xfff2d4, 2.03),
  fill = new T.DirectionalLight(0xfcd4c3, 1.63)
key.position.set(4, 7, 3)
fill.position.set(-3, 2, -5)
const bounce = new T.DirectionalLight(0xfff6f1, 1.44)
bounce.position.set(-1, -4, 2)
scene.add(key, fill, bounce, new T.HemisphereLight(0xfffcf3, 0xf3dbdf, 1.97))
let current,
  wire = false,
  generation = 0
const loader = new GLTFLoader()
const draw = () => renderer.render(scene, camera)
function fit() {
  if (!current) return
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  const { radius: r, angle: a } = current
  const d = (r * (camera.aspect < 0.76 ? 4.26 : 5.17)) / Math.min(1, camera.aspect)
  controls.minDistance = r * 0.24
  controls.maxDistance = d * 3.5
  camera.position.set(0.35, Math.sin(a), Math.cos(a)).normalize().multiplyScalar(d)
  controls.target.set(0, 0, 0)
  controls.update()
  draw()
}
function lines() {
  if (!current) return
  current.root.traverse((m) => {
    if (m.isMesh) m.material.wireframe = wire
  })
  el('#mesh').setAttribute('aria-pressed', String(wire))
  draw()
}
function free(root) {
  scene.remove(root)
  root.traverse((m) => {
    if (m.isMesh) {
      m.geometry.dispose()
      m.material.dispose()
    }
  })
}
const angles = {
  B01: -0.63,
  B03: 0.6,
  B05: 1.13,
  B06: 1.19,
  B08: 1.24,
  B07: -0.72,
  B04: 0.64,
  P02: 0.43,
  W01: 0.75,
  Flora: 1.01,
  Bud: 1.03,
  Court: 1.07,
  Bridge: 0.61,
  A06: 0.61,
}
async function choose(id) {
  if (!catalog[id]) id = 'B01'
  const rev = ++generation
  const item = catalog[id],
    url = files['../' + item.file]
  const { scene: root } = await loader.loadAsync(url)
  if (rev !== generation) return free(root)
  if (current) free(current.root)
  const box = new T.Box3().setFromObject(root, true)
  const size = box.getSize(new T.Vector3())
  root.position.sub(box.getCenter(new T.Vector3()))
  const radius = Math.max(...size.toArray()) * 0.5
  current = { id, item, root, radius, size, angle: angles[id] ?? 0.225 }
  scene.add(root)
  el('h1').textContent = item.title
  el('#data').textContent =
    id + '　/　' + item.parts + ' 个构件　/　' + item.triangles.toLocaleString() + ' 面'
  el('#dimensions').textContent =
    size
      .toArray()
      .map((n) => n.toFixed(3))
      .join(' × ') + ' m'
  el('#select').value = id
  el('#count').textContent = String(ids.indexOf(id) + 1).padStart(2, '0') + ' / ' + ids.length
  el('#section').textContent = 'IV　/　' + groups[family(id)] + '　·　FORMA'
  fit()
  lines()
  if (qs.has('plate')) plate()
}
for (const [code, label] of Object.entries(groups)) {
  const group = document.createElement('optgroup')
  group.label = label
  for (const id of ids.filter((id) => family(id) === code)) {
    const opt = document.createElement('option')
    opt.value = id
    opt.textContent = id + '　' + catalog[id].title
    group.append(opt)
  }
  el('#select').append(group)
}
function next(n) {
  choose(ids[(ids.indexOf(current.id) + ids.length + n) % ids.length])
}
el('#mesh').onclick = () => {
  wire = !wire
  lines()
}
el('#reset').onclick = fit
el('#prev').onclick = () => next(-1)
el('#next').onclick = () => next(1)
el('#select').onchange = (e) => choose(e.target.value)
controls.addEventListener('change', draw)
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'SELECT') return
  if (e.key === 'ArrowLeft') next(-1)
  if (e.key === 'ArrowRight') next(1)
})
window.onresize = fit
// 单体图使用真实模型四个正交视角。固定各自包围盒的屏占比，不裁切长条资产。
function plate() {
  const { item, id, size, angle, radius: r } = current
  document.body.classList.add('plate')
  let canvas = el('#print')
  if (!canvas) {
    canvas = document.createElement('canvas')
    canvas.id = 'print'
    document.body.append(canvas)
  }
  canvas.width = 1600
  canvas.height = 1060
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fbf8ef'
  ctx.fillRect(0, 0, 1600, 1060)
  const text = (t, x, y, font, color = '#513b30') => {
    ctx.fillStyle = color
    ctx.font = font
    ctx.fillText(t, x, y)
  }
  const rule = (x, y, w, h) => {
    ctx.fillStyle = '#d5c5a6'
    ctx.fillRect(x, y, w, h)
  }
  text(
    'TOWER OF BABYLON     /     THE HANGING GARDEN     /     IV',
    64,
    63,
    '600 19px Georgia',
    '#985034',
  )
  text(id + '    ' + item.title, 60, 136, '600 54px Songti SC,serif')
  text('FORMA     ·     ' + groups[family(id)], 1290, 70, '20px system-ui', '#995734')
  text(
    String(ids.indexOf(id) + 1).padStart(2, '0') + '     /     ' + ids.length,
    1290,
    129,
    '30px Georgia',
  )
  rule(64, 166, 1472, 2)
  rule(64, 947, 1472, 2)
  rule(1010, 194, 1, 719)
  const vec = (...v) => new T.Vector3(...v)
  renderer.setPixelRatio(1)
  function shot(label, dir, x, y, w, h) {
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 20 * r)
    if (Math.abs(dir.y) === 1 && dir.x === 0) cam.up.set(0, 0, -1)
    cam.position
      .copy(dir)
      .normalize()
      .multiplyScalar(7 * r)
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()
    const box = new T.Box3(),
      p = vec()
    current.root.updateMatrixWorld()
    current.root.traverse((m) => {
      if (!m.isMesh) return
      const mat = new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld)
      const pos = m.geometry.attributes.position
      for (let i = 0; i < pos.count; i++)
        box.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(mat))
    })
    const center = box.getCenter(vec()),
      s = box.getSize(vec()),
      k = (1.12 * Math.max(s.x / w, s.y / h)) / 2
    cam.left = center.x - k * w
    cam.right = center.x + k * w
    cam.top = center.y + k * h
    cam.bottom = center.y - k * h
    cam.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    renderer.render(scene, cam)
    ctx.drawImage(renderer.domElement, x, y, w, h)
    text(label, x + 12, y + h + 4, '17px system-ui', '#855a3e')
  }
  shot('01    立体视图', vec(0.49, Math.sin(angle), Math.cos(angle)), 64, 200, 900, 700)
  shot('02    正面', vec(0, 0, 1), 1064, 192, 446, 209)
  shot('03    右侧', vec(1, 0, 0), 1064, 443, 446, 208)
  shot('04    俯视', vec(0, 1, 0), 1064, 686, 446, 212)
  text(
    '宽 × 高 × 深     ' +
      size
        .toArray()
        .map((n) => n.toFixed(3))
        .join('  ×  ') +
      '  m',
    64,
    1008,
    '23px system-ui',
  )
  text(
    item.parts + ' 个构件     /     ' + item.triangles.toLocaleString() + ' 三角面',
    728,
    1008,
    '21px system-ui',
  )
  text(id + '.forma    /    ' + id + '.glb', 1200, 1008, '20px Georgia')
  canvas.dataset.id = id
}
choose(qs.get('asset')).catch((e) => {
  el('#data').textContent = e.message
  console.error(e)
})
