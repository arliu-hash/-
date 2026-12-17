import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const data = ASSET_BYTES
const groups = [
  [
    'IV  /  空中花园',
    [
      ['AnimalKeeper', '饲养者', '托盘随双臂轻抬，灰鸽低头啄食。'],
      ['Cultivator', '耕作者', '一手提篮，一手在育苗床旁挥动短锄。'],
      ['WaterTender', '引水维护者', '俯身探查水位，另一只手照看陶壶。'],
      ['WaderKeeper', '涉禽看护者', '合掌捧杯，回望池中的花冠。'],
      ['Walker', '步行机', '支脚固定，前方的探头和背上的白鸟各自转动。'],
      ['Kid', '小羊', '在谷盘旁低头，听见动静时抬头。'],
      ['Wader', '白鹭', '转头，舒展颈部。'],
      ['Grazing', '觅食的白鹭', '沿水边小幅探喙。'],
    ],
  ],
  [
    'VI  /  观星台',
    [
      ['Surveyor', '记录测量员', '一手托板，一手记录星位。'],
      ['Artisan', '机械工匠', '抬起量具观察，背部机械臂随动。'],
      ['Mason', '石匠', '携机械臂检查外廊的石样。'],
    ],
  ],
  [
    'IV + VI  /  工位单体',
    [
      ['IV-Grain', '谷盘', '黄铜浅碟与釉陶高足。'],
      ['IV-Nursery', '育苗床', '四株幼苗，红陶外壁嵌有菱形纹。'],
      ['IV-Sluice', '引水轮', '釉陶出水口，独立的铜轴与轮叶。'],
      ['VI-Chart', '星图仪', '蓝色星盘和月牙形托架。'],
      ['VI-Drive', '齿轮架', '两枚反向转动的齿轮。'],
      ['VI-Ashlars', '石样座', '三块不同颜色的石样与量规。'],
      ['IV-Canopy', '育苗棚', '绷在四根铜杆之间的帆布，棚下排放幼苗。'],
      ['IV-Herbs', '晾草台', '草束垂挂在细颈瓶、研钵与果盘上方。'],
      ['IV-Perch', '鸟栖架', '两只空笼以细铜丝围成穹顶。'],
      ['VI-Lantern', '星灯', '双层子午圈环绕琉璃灯芯。'],
      ['VI-Standard', '星幡', '靛蓝布面上缀着金色八芒星。'],
      ['VI-Scope', '望远镜', '三角支架托起分段的镜筒。'],
    ],
  ],
]
const $ = (s) => document.querySelector(s),
  view = $('#atelier')
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
renderer.setPixelRatio(Math.min(1.65, devicePixelRatio))
view.prepend(renderer.domElement)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.01, 80)
const orbit = new OrbitControls(camera, renderer.domElement)
orbit.enableDamping = true
orbit.autoRotateSpeed = 1.5
orbit.maxPolarAngle = Math.PI * 0.72
const loader = new GLTFLoader()
const shadow = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;void main(){gl_FragColor=vec4(.24,.12,.25,.32*(1.-smoothstep(.04,.48,length(v-.5))));}',
  }),
)
shadow.rotation.x = -Math.PI / 2
shadow.position.y = -0.003
scene.add(shadow)
const ring = new T.Mesh(
  new T.RingGeometry(0.49, 0.495, 96),
  new T.MeshBasicMaterial({ color: 0xc3a077, opacity: 0.58, transparent: true, side: T.DoubleSide }),
)
ring.rotation.x = -Math.PI / 2
scene.add(ring)
const pigment = new T.ShaderMaterial({
  vertexColors: true,
  vertexShader: `
  #include <skinning_pars_vertex>
  varying vec3 C,N,V;
  void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  C=color.rgb;
  N=mat3(modelMatrix)*objectNormal;
  V=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
  }`,
  fragmentShader: `
   varying vec3 C,N,V;
   void main(){
    vec3 n=normalize(N);
    float l=dot(n,normalize(vec3(-.5,.74,.52)));
    float e=abs(dot(n,normalize(V)));
    vec3 c=pow(C,vec3(.4545));
    vec3 shade=c*vec3(.64,.62,.76)+vec3(.036,.028,.07);
    float hatch=smoothstep(.69,.96,cos((gl_FragCoord.x*.35+gl_FragCoord.y)*1.52));
    c=mix(shade*(1.-hatch*.069),c,smoothstep(-.08,.086,l));
    c+=smoothstep(.56,.99,l)*vec3(.061,.047,.028);
    c=mix(vec3(.26,.18,.26),c,.26+.74*smoothstep(.01,.135,e));
    gl_FragColor=vec4(c,1.);
   }`,
})
let current,
  clip,
  model,
  bones,
  mixer,
  paused = false,
  focus = false,
  box,
  token = 0
const options = [],
  pressed = (selector, state) => $(selector).setAttribute('aria-pressed', String(state))
function home() {
  const dim = box.getSize(new T.Vector3()),
    h = dim.y
  const extent = Math.max(h, dim.x * 0.88, dim.x / Math.max(0.34, camera.aspect))
  const distance = extent * (innerWidth < 821 ? 2.49 : 2.18)
  const yaw =
    { Surveyor: 3.96, Mason: -0.52, Artisan: 1.29, Cultivator: 0.42, WaterTender: 0.36, Walker: -0.36 }[
      current
    ] ?? -0.31
  orbit.target.copy(box.getCenter(new T.Vector3()))
  camera.position
    .set(
      Math.sin(yaw) * distance,
      distance * (current.includes('-') ? 0.26 : 0.112),
      Math.cos(yaw) * distance,
    )
    .add(orbit.target)
  orbit.minDistance = extent * 0.18
  orbit.maxDistance = extent * 6
  orbit.update()
  const w = Math.max(h * 0.65, dim.x * 1.42)
  ring.scale.setScalar(w)
  shadow.scale.set(w, 0.64 * w, 1)
}
function resize() {
  renderer.setSize(view.clientWidth, view.clientHeight, false)
  camera.aspect = view.clientWidth / view.clientHeight
  camera.updateProjectionMatrix()
  if (box) home()
}
new ResizeObserver(resize).observe(view)
resize()
function showBones() {
  if (!bones) return
  bones.visible = focus
  pressed('#bones', focus)
}
function pause(on) {
  paused = on
  $('#pause').textContent = paused ? '播放' : '暂停'
}
function play(i) {
  mixer.stopAllAction()
  clip = mixer.clipAction(model.animations[i]).reset().play()
  pressed('#work', i === 0)
  pressed('#reply', i === 1)
  pause(false)
}
async function choose(i) {
  const [id, title, caption, group] = options[i]
  const rev = ++token
  const asset = await loader.parseAsync(
    Uint8Array.from(atob(data[id]), (c) => c.charCodeAt(0)).buffer,
    '',
  )
  if (rev !== token) return
  if (model) {
    if (mixer) {
      mixer.stopAllAction()
      mixer.uncacheRoot(model)
    }
    model.removeFromParent()
    model.traverse((o) => {
      o.geometry?.dispose()
      o.skeleton?.dispose()
    })
    if (bones) {
      bones.removeFromParent()
      bones.dispose()
    }
  }
  current = id
  model = asset.scene
  model.animations = asset.animations
  const items = $('aside').querySelectorAll('button')
  items.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)))
  $('#select').value = i
  $('#eyebrow').textContent = group.split('/')[0] + '   •   ' + id.toUpperCase()
  $('h1').textContent = title
  $('#caption').textContent = caption
  let triangles = 0,
    skin
  model.traverse((o) => {
    if (o.isMesh) {
      o.material.dispose()
      o.material = pigment
      triangles += o.geometry.index.count / 3
      if (o.isSkinnedMesh) skin = o
    }
  })
  scene.add(model)
  box = new T.Box3().setFromObject(model)
  home()
  $('#readout').textContent =
    triangles.toLocaleString() + ' 三角面' + (skin ? '  ·  ' + skin.skeleton.bones.length + ' 骨骼' : '')
  bones = clip = mixer = null
  $('footer').hidden = !skin
  $('#bones').hidden = !skin
  if (skin) {
    bones = new T.SkeletonHelper(skin)
    bones.material.depthTest = false
    bones.material.depthWrite = false
    bones.renderOrder = 20
    bones.setColors(new T.Color(0x2777ff), new T.Color(0xfa2855))
    scene.add(bones)
    showBones()
    mixer = new T.AnimationMixer(model)
    play(0)
  }
}
for (const [group, entries] of groups) {
  const title = document.createElement('h2')
  title.textContent = group
  $('aside').append(title)
  const tag = document.createElement('optgroup')
  tag.label = group
  $('#select').append(tag)
  for (const entry of entries) {
    const i = options.push([...entry, group]) - 1,
      b = document.createElement('button')
    b.innerHTML = '<i>' + String(i + 1).padStart(2, '0') + '</i>' + entry[1] + '<b>◦</b>'
    b.onclick = () => choose(i)
    $('aside').append(b)
    tag.append(new Option(entry[1], i))
  }
}
$('#select').onchange = (e) => choose(+e.target.value)
$('#pause').onclick = () => pause(!paused)
$('#home').onclick = home
$('#bones').onclick = () => {
  focus = !focus
  showBones()
}
$('#turn').onclick = () => {
  orbit.autoRotate = !orbit.autoRotate
  pressed('#turn', orbit.autoRotate)
}
$('#work').onclick = () => play(0)
$('#reply').onclick = () => play(1)
$('#seek').oninput = (e) => {
  pause(true)
  mixer.setTime(+e.target.value * 0.00099999 * clip.getClip().duration)
}
await choose(0)
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
  last = now
  if (clip) {
    if (!paused) mixer.update(dt)
    const duration = clip.getClip().duration
    $('#time').textContent = clip.time.toFixed(2) + ' / ' + duration.toFixed(2) + ' s'
    $('#seek').value = (1000 * clip.time) / duration
  }
  orbit.update(dt)
  renderer.render(scene, camera)
})
