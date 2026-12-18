import { inkPass } from './shaders/ink.js'
import * as T from 'three'
import { createGarden } from './level.js'
import './style.css'
import '../../atelier/dock.css'
import { attachEditor, viewport } from '../../atelier/editor.mjs'
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
document.body.prepend(renderer.domElement)
const camera = new T.PerspectiveCamera(61, 1, 0.04, 135)
function resize() {
  if (renderer.xr.isPresenting) return
  const { width, height } = viewport()
  camera.aspect = width / height
  // Keep the two outer stations visible while the tuning desk is docked.
  camera.fov = camera.aspect < 1 ? 76 : 57
  if (document.body.classList.contains('ink-open') && camera.aspect >= 1)
    camera.fov =
      (2 * Math.atan(Math.tan((Math.PI * 57) / 360) * Math.max(1, 1.46 / camera.aspect)) * 180) / Math.PI
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    Math.min(Math.max(devicePixelRatio, 1.35), 1.6, 2180 / Math.max(innerWidth, innerHeight)),
  )
  renderer.setSize(width, height)
}
resize()
addEventListener('resize', resize)
renderer.xr.enabled = true
renderer.xr.setReferenceSpaceType('local-floor')
renderer.xr.setFramebufferScaleFactor(0.93)
const $ = (id) => document.getElementById(id)
let hint = '',
  warning
for (const id of ['door', 'sound', 'vr']) $(id).disabled = true
const initialMode =
  new URLSearchParams(location.search).get('mode') || document.documentElement.dataset.planting
const level = createGarden({
  renderer,
  camera,
  hint: (text) => {
    hint = text
    if (!warning) $('hint').textContent = text
  },
  onPortal: (where) => {
    $('door').textContent = where === 'garden' ? '塔外回廊' : '进入花园'
    if (!renderer.xr.isPresenting)
      renderer.domElement.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 480 })
  },
})
if (initialMode === 'seed') level.setPlanting('seed')
$('door').onclick = () => {
  level.portal(level.state.exterior ? 'garden' : 'stairs')
  $('door').blur()
}
$('help').onclick = () => document.querySelector('dialog').showModal()
$('close').onclick = () => document.querySelector('dialog').close()
$('sound').onclick = () => {
  const on = level.toggleSound()
  $('waves').setAttribute('d', on ? 'M16 8Q20 12 16 16 M19 5Q26 12 19 19' : 'm16 10 5 5m0-5-5 5')
  $('sound').title = on ? '关闭声音' : '开启声音'
  $('sound').setAttribute('aria-label', $('sound').title)
  $('sound').blur()
}
$('vr').onclick = async () => {
  try {
    level.enableAudio()
    if (!navigator.xr) throw Error()
    const session = await navigator.xr.requestSession('immersive-vr', {
      requiredFeatures: ['local-floor'],
    })
    try {
      await renderer.xr.setSession(session)
    } catch (e) {
      await session.end()
      throw e
    }
  } catch {
    $('hint').textContent = '用 PICO 浏览器通过 HTTPS 开启 VR'
    clearTimeout(warning)
    warning = setTimeout(() => {
      warning = null
      $('hint').textContent = hint
    }, 4200)
  }
  $('vr').blur()
}
renderer.xr.addEventListener('sessionstart', () => {
  level.portal('garden')
})
renderer.xr.addEventListener('sessionend', () => {
  camera.position.set(0, 1.54, 0)
  camera.quaternion.identity()
  camera.near = 0.04
  camera.far = 135
  resize()
  level.portal('garden')
})
async function launch() {
  await level.enter(new URLSearchParams(location.search).has('stairs') ? 'stairs' : 'garden')
  for (const id of ['door', 'sound', 'vr']) $(id).disabled = false
  const ink = inkPass(renderer, level.uniforms)
  const editor = attachEditor({ level: 4, u: level.uniforms, renderer, resize })
  let last = performance.now()
  renderer.setAnimationLoop((t) => {
    level.update(Math.max(0, (t - last) * 0.001))
    last = t
    ink.draw(level.scene, camera)
    editor.afterFrame()
  })
  function shutdown() {
    renderer.setAnimationLoop(null)
    editor.dispose()
    ink.dispose()
    level.dispose()
    renderer.dispose()
  }
  window.addEventListener(
    'pagehide',
    (e) => {
      if (!e.persisted) shutdown()
    },
    { once: true },
  )
  if (import.meta.env.DEV || location.search.includes('review=1'))
    window.garden = { level, camera, renderer, shutdown, ink }
}
launch().catch((e) => {
  console.error(e)
  $('hint').textContent = '花园载入失败，请刷新重试'
})
