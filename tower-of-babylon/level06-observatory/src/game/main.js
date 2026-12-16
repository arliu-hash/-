import * as T from 'three'
import { createObservatory } from './level.js'
import { rings, TAU } from './mechanism.js'

const $ = (id) => document.getElementById(id)
const symbols = [
  '<circle fill="#ffcb55" stroke="#ffe7a7" stroke-width="1.5" r="9"/>' +
    Array.from(
      { length: 12 },
      (_, j) => '<path transform="rotate(' + j * 30 + ')" fill="#ffcf6b" d="M-2-12 0-20 2-12Z"/>',
    ).join(''),
  '<path fill="#fff2cd" d="M6-17A18 18 0 1 0 17 8A16 16 0 0 1 6-17"/><path fill="#b9e6ff" d="M8-10 9-6 13-5 9-4 8 0 7-4 3-5 7-6Z"/>',
  '<path fill="#f7bf76" d="M-14-14 0-5 14-14 5 0 14 14 0 5-14 14-5 0Z"/><path fill="#ffebac" d="M0-21 5-5 19 0 5 5 0 21-5 5-19 0-5-5Z"/><path fill="#b588bd" d="M0-6 4 0 0 6-4 0Z"/>',
]
const buttons = rings.map((h, i) => {
  const b = document.createElement('button')
  b.className = 'wheel'
  b.dataset.wheel = i
  b.title = h.title + ' · 左右拖动或轻点'
  b.setAttribute('aria-label', h.title)
  b.innerHTML = `<svg aria-hidden="true" viewBox="-42 -42 84 84">
    <circle r="39" fill="#936334" stroke="#4a2d37" stroke-width="2"/>
    <circle class="rim" r="37" fill="#162444" stroke="#ffda86" stroke-width="2"/>
    <circle r="31" fill="none" stroke="#af956e" stroke-width="1.35" stroke-dasharray="1 3.058"/>
    <circle class="inside" r="24.8" fill="${['#553849', '#2e4a71', '#443862'][i]}" stroke="#d8ab69" stroke-width="1.3"/>
    ${symbols[i]}
    <path class="fixed" d="M0-40 7-31 0-23-7-31Z" fill="#172343" stroke="#ffe6a1" stroke-width="1.9"/>
    <g class="gem"><circle cy="-31" r="4.8" fill="#fff9cf" stroke="#ee9c32" stroke-width="1.8"/></g>
  </svg>`
  $('dials').append(b)
  return b
})
const gems = buttons.map((b) => b.querySelector('.gem'))
const ui = $('interface'),
  manual = $('manual')
function label(id, v) {
  const el = $(id)
  if (el.textContent !== v) el.textContent = v
}
let notice
function toast(text) {
  clearTimeout(notice)
  label('toast', text)
  $('toast').hidden = false
  notice = setTimeout(() => ($('toast').hidden = true), 2550)
}
async function launch() {
  const renderer = new T.WebGLRenderer({
    canvas: $('stage'),
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local-floor')
  renderer.xr.setFramebufferScaleFactor(0.93)
  const camera = new T.PerspectiveCamera(45, 1, 0.085, 164)
  const game = createObservatory({ renderer, camera, deck: $('dials') })
  const { m, nav, sound } = game
  function resize() {
    if (renderer.xr.isPresenting) return
    camera.aspect = innerWidth / innerHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 2100 / Math.max(innerWidth, innerHeight)))
    renderer.setSize(innerWidth, innerHeight, false)
    nav.resize()
  }
  resize()
  window.addEventListener('resize', resize)
  await game.load()
  game.enter(location.hash === '#stair' ? 'stair' : 'bridge')
  function refresh() {
    const out = nav.exterior,
      inspect = nav.place === 'lens',
      reveal = m.win && m.age < 2.9
    ui.classList.toggle(
      'night',
      m.win ? Math.cos(m.items[0].angle - m.items[0].target) > 0.14 : Math.cos(m.items[0].angle) < -0.25,
    )
    $('console').hidden = nav.place === 'crossing'
    $('dials').hidden = out || reveal
    $('action').hidden = !(out || (m.win && !reveal))
    label('gate-label', out ? '进入观星台' : '塔外长阶')
    label('action', out ? '穿过观星门' : inspect ? '返回天球仪' : '靠近微缩塔')
    const current = m.items.find((h) => h.owner !== null) ?? m.items.find((h) => game.hover.has(h.i))
    for (const h of m.items) {
      const b = buttons[h.i]
      b.classList.toggle('hot', h === current)
      b.classList.toggle('done', h.locked)
      b.classList.toggle('close', h.near)
      const angle = (h.offset * 360) / TAU
      const value = 'rotate(' + angle.toFixed(2) + ')'
      if (gems[h.i].getAttribute('transform') !== value) gems[h.i].setAttribute('transform', value)
      if (b.getAttribute('aria-pressed') !== String(h.locked))
        b.setAttribute('aria-pressed', String(h.locked))
    }
    let hint = '拖动圆环，让光点与顶部菱形重合'
    if (out) hint = '沿长阶而上，穿过前方拱门'
    else if (reveal) hint = '三环归一，星海初生'
    else if (m.win) hint = inspect ? '再拨星环，远方也随之倾斜' : '星球上，竟也有一座巴别塔'
    else if (current)
      hint =
        current.title +
        '　' +
        (current.locked
          ? '已归位'
          : current.near
            ? '松手，让星芒归位'
            : current.owner !== null
              ? '让星芒移向空心菱形'
              : ['转动昼夜', '唤起明月', '牵引星空'][current.i])
    else if (m.items.some((h) => h.locked)) hint = '继续拨动尚未归位的圆环'
    label('hint', hint)
  }
  let last = performance.now()
  renderer.setAnimationLoop((now) => {
    const dt = Math.max(0, (now - last) * 0.001)
    last = now
    if (game.paused) return
    game.update(dt)
    game.draw()
    if (!renderer.xr.isPresenting) refresh()
  })
  $('sound').onclick = () => {
    sound.toggle()
    $('sound')
      .querySelector('use')
      .setAttribute('href', sound.enabled ? '#sound-icon' : '#mute-icon')
    $('sound').setAttribute('aria-label', sound.enabled ? '关闭声音' : '开启声音')
  }
  $('gate').onclick = () => {
    sound.start()
    game.travel(nav.exterior ? 'bridge' : 'stair')
  }
  $('action').onclick = () => {
    sound.start()
    game.travel(nav.exterior || nav.place === 'lens' ? 'bridge' : 'lens')
  }
  $('home').onclick = () => game.travel(nav.exterior ? 'stair' : 'bridge')
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('当前窗口无法全屏')
    }
  }
  $('guide').onclick = () => {
    game.pause(true)
    manual.showModal()
  }
  $('restart').onclick = () => {
    game.restart()
    manual.close()
  }
  $('resume').onclick = () => manual.close()
  manual.onclose = () => {
    $('stage').focus({ preventScroll: true })
    sound.start()
    game.pause(false)
    last = performance.now()
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (manual.open) {
        e.stopImmediatePropagation()
        return
      }
      if (e.code === 'KeyH' && !e.repeat) {
        ui.hidden = !ui.hidden
        game.cancel()
      }
      if (e.code === 'Escape' && !document.fullscreenElement) ui.hidden = false
    },
    true,
  )
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now()
    else game.cancel()
  })
  if (navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr').catch(() => false))) {
    $('vr').hidden = false
    $('vr').onclick = async () => {
      sound.start()
      let session
      try {
        session = await navigator.xr.requestSession('immersive-vr', {
          requiredFeatures: ['local-floor'],
        })
        await renderer.xr.setSession(session)
        $('vr').textContent = 'VR 中'
      } catch {
        if (session) await session.end().catch(() => {})
        toast('未能启动 VR，请检查头显权限')
      }
    }
    renderer.xr.addEventListener('sessionend', () => {
      $('vr').textContent = '进入 VR'
      resize()
    })
  }
  refresh()
  $('loading').hidden = true
  ui.hidden = false
  // Read-only telemetry for browser and headset QA.
  if (location.search.includes('review=1')) window.reviewVI = { game, renderer, camera }
  window.observatory = () => ({
    angles: m.items.map((h) => h.angle),
    locks: m.items.map((h) => h.locked),
    won: m.win,
    age: m.age,
    place: nav.place,
    pos: camera.getWorldPosition(new T.Vector3()).toArray(),
    paused: game.paused,
    triangles: renderer.info.render.triangles,
    calls: renderer.info.render.calls,
    buffers: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
  })
}
launch().catch((e) => {
  console.error(e)
  $('loading').hidden = false
  $('loading').querySelector('span').textContent = '无法展开星图，请用支持 WebGL 2 的浏览器打开'
})
