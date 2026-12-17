import { applyStyle, initialPalette, ranges, colors, presets, preset, pack, unpack } from './press.mjs'
import { horizon, icon } from './marks.mjs'
import css from './editor.css?raw'

const keyFor = (level) => 'babylon.press.v1.' + level
const buttons = (key, label, caption = '') =>
  `<button type="button" id="${key}" title="${label}" aria-label="${label}">${icon(key)}${caption}</button>`

function slider(key) {
  const [label, min, max, step] = ranges[key]
  return `<div class="slider"><span>${label}</span>
    <input data-edit="${key}" type="range" min="${min}" max="${max}" step="${step}" aria-label="${label}"/>
    <span class="number"><input aria-label="${label}数值" data-number="${key}" type="number" min="${min}" max="${max}" step="${step}"/>${key === 'angle' ? '°' : '%'}</span>
  </div>`
}
function chip(key) {
  return `<label class="chip"><input aria-label="${colors[key]}" type="color" data-edit="${key}"/><span>${colors[key]}<small></small></span></label>`
}
const rows = (...list) => list.map(slider).join('')
const chips = (...list) => '<div class="swatches">' + list.map(chip).join('') + '</div>'
function body(level) {
  return `<style>${css}</style>
  <div class="head"><div class="title">${icon('pen')}<h2>渲染调节</h2></div>
  ${buttons('undo', '撤销')}${buttons('redo', '重做')}<i></i>${buttons('close', '关闭编辑器 (E)')}</div>
  <div id="scroll">
    <div class="section"><b>色彩预设</b>${buttons('reset', '恢复本关默认效果', '重置')}</div>
    <div class="scenes">${Object.entries(presets)
      .filter(([id]) => id !== 'meadow' || level === 4)
      .map(
        ([id, s], i) =>
          `<button class="swatch" data-preset="${id}" aria-pressed="false">${horizon(id, preset(id, level), i)}<span>${s.title}</span></button>`,
      )
      .join('')}</div>
    <div class="tabs" role="group" aria-label="参数分组">
      <button data-tab="stroke" aria-pressed="true">笔触</button>
      <button data-tab="paint" aria-pressed="false">光色</button>
      <button data-tab="sky" aria-pressed="false">天空</button>
    </div>
    <div id="stroke">
      <div class="section"><b>轮廓</b><label class="ink">墨色<input data-edit="ink" type="color" aria-label="墨线"/></label></div>
      ${rows('weight', 'strength', 'contour')}
      <div class="section ruled"><b>暗部排线</b><span id="sample"></span></div>
      ${rows('hatch', 'density', 'angle', 'cross')}
    </div>
    <div id="paint" hidden>
      <div class="section"><b>受光与阴影</b></div>
      ${chips('light', 'shadow')}
      ${rows('warmth', 'shadowMix', 'cutoff')}
      <div class="section ruled"><b>画面</b></div>
      ${rows('saturation', 'exposure', 'grain')}
    </div>
    <div id="sky" hidden>
      <div class="section"><b>天空渐变</b></div>
      <div class="gradient"></div>
      ${chips('sky', 'horizon')}
      ${rows('height', 'cloud', 'veil')}
      <div class="section ruled"><b>纸张</b>${chip('paper')}</div>
      <p>${level === 6 ? '天色仍随太阳环变化。调节白昼的天空色后，拨动圆环可查看黄昏和夜景。' : '纸色影响云层、高光和线稿底色，池面的环境倒影在入场时生成。'}</p>
    </div>
  </div>
  <div class="bottom">
    <div class="modes" role="group" aria-label="画面模式">
      <button data-mode="original" title="显示原版效果">原版</button>
      <button data-mode="proof">线稿</button>
      <button data-mode="print" aria-pressed="true">成稿</button>
      ${buttons('photo', '保存无界面的 PNG 截图')}
    </div>
    <div class="files"><span id="status" role="status"></span>
    ${buttons('up', '导入配色文件', '导入')}${buttons('down', '导出配色文件', '导出')}
    <input id="file" type="file" hidden accept=".json,application/json"/>
    </div>
  </div>`
}

// The dock occupies its own strip. The camera and pointer maths both use the
// remaining viewport, so changing a slider never covers or picks a game object.
export function viewport() {
  const panel = document.getElementById('print-dock')
  const size = panel && !panel.hidden ? panel.getBoundingClientRect() : null
  const narrow = matchMedia('(max-width: 840px) and (orientation:portrait)').matches
  return {
    width: Math.round(innerWidth - (!narrow && size ? size.width : 0)),
    height: Math.round(innerHeight - (narrow && size ? size.height : 0)),
  }
}

export function attachEditor({ level, u, renderer, resize }) {
  const trigger = document.createElement('button')
  trigger.id = 'print-toggle'
  trigger.title = '渲染调节 (E)'
  trigger.setAttribute('aria-label', '渲染调节')
  trigger.setAttribute('aria-controls', 'print-dock')
  trigger.innerHTML = icon('adjust') + '<span>渲染调节</span>'
  document.querySelector('header nav').prepend(trigger)
  const dock = document.createElement('aside')
  dock.id = 'print-dock'
  dock.setAttribute('aria-label', '着色器编辑器')
  dock.hidden = true
  document.body.append(dock)
  const root = dock.attachShadow({ mode: 'open' })
  root.innerHTML = body(level)
  const $ = (id) => root.getElementById(id)
  const all = (s) => [...root.querySelectorAll(s)]
  const paired = document.documentElement.hasAttribute('data-babylon-studio')
  if (paired) {
    const link = document.createElement('a')
    link.className = 'switch'
    link.href = level === 4 ? 'VI.html' : 'IV.html'
    link.textContent = level === 4 ? '观星台 ↗' : '空中花园 ↗'
    link.title = '前往另一关，本关进度将重新开始'
    root.querySelector('.title').after(link)
  }
  const inputs = all('[data-edit]'),
    fields = all('[data-number]')
  const undo = [],
    redo = []
  let settings = preset(initialPalette(level), level),
    mode = 'print',
    message,
    delay,
    snapshot = false
  let stored = '本关自动保存'
  try {
    const last = localStorage.getItem(keyFor(level))
    if (last) settings = unpack(last)
  } catch {
    stored = '仅本次有效'
  }
  function notice(s) {
    clearTimeout(message)
    $('status').textContent = s
    $('status').setAttribute('data-alert', '')
    message = setTimeout(() => {
      $('status').textContent = stored
      $('status').removeAttribute('data-alert')
    }, 2600)
  }
  function save() {
    clearTimeout(delay)
    try {
      localStorage.setItem(keyFor(level), pack(settings))
      stored = '本关已保存'
    } catch {
      stored = '请导出保存'
    }
    if (!$('status').hasAttribute('data-alert')) $('status').textContent = stored
  }
  function display(which) {
    mode = which
    u.bp_active.value = Number(which !== 'original')
    u.bp_proof.value = Number(which === 'proof')
    for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === which))
  }
  function paint() {
    applyStyle(u, settings)
    for (const el of inputs) {
      const k = el.dataset.edit
      el.value = settings[k]
      if (k in ranges) {
        const [, lo, hi] = ranges[k]
        el.style.setProperty('--fill', (100 * (settings[k] - lo)) / (hi - lo) + '%')
      } else {
        const code = el.parentElement.querySelector('small')
        if (code) code.textContent = settings[k].toUpperCase()
      }
    }
    for (const el of fields) el.value = settings[el.dataset.number]
    $('undo').disabled = !undo.length
    $('redo').disabled = !redo.length
    for (const b of all('[data-preset]')) {
      const p = preset(b.dataset.preset, level)
      b.setAttribute('aria-pressed', String(Object.keys(colors).every((k) => p[k] === settings[k])))
    }
    const step = (10 - settings.density * 0.065).toFixed(1) + 'px'
    $('sample').style.background =
      'repeating-linear-gradient(' +
      -settings.angle +
      'deg,' +
      settings.ink +
      ' 0 1px, transparent 1px ' +
      step +
      ')'
    $('sample').style.opacity = 0.22 + settings.hatch * 0.0078
    root.querySelector('.gradient').style.background =
      'linear-gradient(90deg,' + settings.sky + ',' + settings.horizon + ')'
  }
  let editing = null
  function commit(next, field = null) {
    if (mode === 'original' || !field) display('print')
    if (Object.keys(next).some((k) => settings[k] !== next[k])) {
      if (!field || editing !== field) {
        undo.push(settings)
        if (undo.length > 64) undo.shift()
        redo.length = 0
      }
      editing = field
      settings = next
      paint()
      clearTimeout(delay)
      delay = setTimeout(save, 160)
    }
  }
  function history(from, to) {
    if (!from.length) return
    editing = null
    to.push(settings)
    settings = from.pop()
    display('print')
    paint()
    save()
  }
  $('undo').onclick = () => history(undo, redo)
  $('redo').onclick = () => history(redo, undo)
  $('reset').onclick = () => commit(preset(initialPalette(level), level))
  for (const el of inputs) {
    const k = el.dataset.edit
    el.oninput = () => commit({ ...settings, [k]: k in ranges ? Number(el.value) : el.value }, el)
    el.onchange = el.onblur = () => {
      editing = null
    }
  }
  for (const el of fields) {
    const k = el.dataset.number
    el.onchange = () => {
      const [, min, max] = ranges[k]
      if (el.value !== '')
        commit({ ...settings, [k]: Math.min(max, Math.max(min, Math.round(Number(el.value)))) })
      el.value = settings[k]
    }
    el.onkeydown = (e) => {
      if (e.key === 'Enter') el.blur()
    }
  }
  for (const b of all('[data-mode]')) b.onclick = () => display(b.dataset.mode)
  for (const b of all('[data-preset]')) b.onclick = () => commit(preset(b.dataset.preset, level))
  for (const b of all('[data-tab]'))
    b.onclick = () => {
      for (const other of all('[data-tab]')) {
        other.setAttribute('aria-pressed', String(other === b))
        $(other.dataset.tab).hidden = other !== b
      }
    }
  function download(blob, filename) {
    if (!blob) {
      notice('无法保存')
      return
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'Babylon-' + (level === 4 ? 'IV' : 'VI') + '-' + filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 15000)
  }
  $('up').onclick = () => $('file').click()
  $('file').onchange = async (e) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    if (!file) return
    try {
      if (file.size > 16384) throw Error()
      commit(unpack(await file.text()))
      notice('已导入配色')
    } catch {
      notice('配色文件无效')
    } finally {
      input.value = ''
    }
  }
  $('down').onclick = () =>
    download(new Blob([pack(settings)], { type: 'application/json' }), 'ink.json')
  $('photo').onclick = () => {
    snapshot = true
    notice('正在出图…')
  }
  function afterFrame() {
    if (!snapshot || renderer.xr.isPresenting) return
    snapshot = false
    renderer.domElement.toBlob((blob) => {
      if (blob) {
        download(blob, mode + '-' + Date.now() + '.png')
        notice('已导出画面')
      } else notice('无法导出')
    }, 'image/png')
  }
  function open(value) {
    dock.hidden = !value
    document.body.classList.toggle('ink-open', value)
    trigger.setAttribute('aria-expanded', String(value))
    if (!value) {
      if (mode !== 'print') display('print')
      trigger.blur()
    }
    resize()
  }
  function hide() {
    open(false)
  }
  trigger.onclick = () => {
    open(dock.hidden)
    trigger.blur()
  }
  $('close').onclick = hide
  const keys = (e) => {
    if (renderer.xr.isPresenting || document.querySelector('dialog[open]')) return
    if (e.code === 'Escape' && !dock.hidden) {
      e.preventDefault()
      hide()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (
      e.code === 'KeyE' &&
      !e.repeat &&
      !e.composedPath()[0].matches?.('input[type=number],textarea,[contenteditable=true]')
    ) {
      e.preventDefault()
      open(dock.hidden)
    }
  }
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' && e.code !== 'KeyE') e.stopPropagation()
  })
  window.addEventListener('keydown', keys)
  window.addEventListener('pagehide', save)
  renderer.xr.addEventListener('sessionstart', hide)
  paint()
  display(mode)
  $('status').textContent = stored
  open(
    (paired || new URLSearchParams(location.search).get('studio') === '1') && !renderer.xr.isPresenting,
  )
  return {
    afterFrame,
    dispose() {
      clearTimeout(message)
      clearTimeout(delay)
      window.removeEventListener('keydown', keys)
      window.removeEventListener('pagehide', save)
      renderer.xr.removeEventListener('sessionstart', hide)
      document.body.classList.remove('ink-open')
      dock.remove()
      trigger.remove()
    },
  }
}
