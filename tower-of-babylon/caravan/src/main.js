import "./style.css";
import {createSpread, walkLayout, groundWidth} from "./portrait.js";
import {createWalk} from "./walk.js";
let drawSpread;
import { grasses } from "./grasses.js";
import { groundEdge } from "./groundEdge.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  defaults,
  state,
  set,
  clock,
  sunClock,
  material,
  depthMaterial,
  silhouette,
} from "./ink.js";
const $ = (s) => document.querySelector(s),
  r = new T.WebGLRenderer({ alpha:true, antialias: true, preserveDrawingBuffer: true });
$("#stage").append(r.domElement);
const gl = r.getContext(),
  debug = gl.getExtension("WEBGL_debug_renderer_info");
const software =
  debug &&
  /swiftshader|llvmpipe/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
const sceneRatioCap = software ? 1 : 1.65;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(42, 1, 0.05, 360),
  F = 1050,
  H = 1.83,
  horizon = 202;
scene.background = new T.Color(state.paper);
const world = (x, y, d) =>
  new T.Vector3(((x - 728) * d) / F, H + ((horizon - y) * d) / F, -d);
const sun = new T.DirectionalLight(0xffffff, 2);
sun.position.set(6, 14, -2);
sun.target.position.set(-0.6, 0, -5);
scene.add(sun, sun.target, new T.HemisphereLight(0xfff9eb, 0x999184, 1.2));
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -6,
  right: 6,
  top: 6,
  bottom: -6,
  near: 0.1,
  far: 30,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.008;
sun.shadow.bias = -0.00015;
const tex = new T.TextureLoader(),
  loader = new GLTFLoader();
function addGeometry(geo, mat, weight = () => 0) {
  const p = geo.attributes.position;
  geo.setAttribute(
    "fabric",
    new T.Float32BufferAttribute(
      Array.from({ length: p.count }, (_, i) =>
        weight(p.getX(i), p.getY(i), p.getZ(i)),
      ),
      1,
    ),
  );
  const m = new T.Mesh(geo, mat);
  scene.add(m);
  return m;
}
async function plate(name, d, box = [0, 0, 1456, 816], fade = 0.6, shift = 0) {
  const map = await tex.loadAsync("./assets/" + name + ".webp");
  map.colorSpace = T.SRGBColorSpace;
  const [x, y, w, h] = box,
    geo = new T.PlaneGeometry((w * d) / F, (h * d) / F, 1, 1);
  const sky = name === "13_sky", cloud = name.startsWith("cloud"), wall = name === "10_city";
  if(sky){
    geo.scale(4,4,1);
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,(uv.getX(i)-.5)*4+.5,(uv.getY(i)-.5)*4+.5);
  }
  const mode = sky ? 3 : wall ? 4 : cloud ? 5 : 1;
  const mesh = addGeometry(geo, material(map, mode, 1, fade, 0, sky || cloud || wall ? 0 : 1));
  if (sky || wall || name === "11_skyline") mesh.layers.enable(2);
  mesh.position.copy(world(x + w / 2 + shift, y + h / 2, d));
  return mesh;
}
async function terrain(name, base = false) {
  const map = await tex.loadAsync("./assets/" + name + ".webp");
  map.colorSpace = T.SRGBColorSpace;
  if(base) map.wrapS=T.MirroredRepeatWrapping;
  const geo = new T.PlaneGeometry(1, 1, base?96:24, 156),
    p = geo.attributes.position,
    uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    let u = uv.getX(i),
      v = uv.getY(i);
    const y = T.MathUtils.lerp(220, base ? 3100 : 816, Math.pow(1 - v, 1.7)),
      x = base ? (u-.5)*8224+728 : u * 1456,
      d = (H * F) / (y - horizon);
    const pos = world(x, y, d);
    p.setXYZ(i, pos.x, base ? 0 : 0.006, pos.z);
    if(base) uv.setX(i,(x+300)/2056);
    uv.setY(i, 1 - y / (base ? 1576 : 816));
  }
  geo.computeVertexNormals();
  const mesh = addGeometry(geo, material(map, base ? 2 : name === "02_near_stones" ? 6 : 1, 1, 0.08, 0, name === "02_near_stones" ? 0 : 1));
  mesh.receiveShadow = true;
  if (base) {
    mesh.material.alphaMap = groundEdge(map);
    mesh.layers.enable(2);
  }
}
const sat = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const loadModel = (file) => loader.loadAsync("./assets/" + file + ".glb");
async function model(file, x, foot, height, yaw, kind = 0) {
  const [g, cloth] = await Promise.all([
    loadModel(file),
    kind === 1
      ? fetch("./assets/shawl-weights.bin")
          .then((r) => r.arrayBuffer())
          .then((b) => new Uint8Array(b))
      : null,
  ]);
  const group = g.scene;
  const bounds = new T.Box3().setFromObject(group),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3());
  const d = (H * F) / (foot - horizon),
    scale = height / size.y;
  const anchor = new T.Group();
  group.position.set(-center.x, -bounds.min.y, -center.z);
  anchor.add(group);
  anchor.scale.setScalar(scale);
  if (file === "Ancient luggage cart") {
    anchor.scale.x *= 0.78;
    anchor.scale.z *= 0.78;
  }
  anchor.rotation.y = yaw;
  anchor.position.copy(world(x, foot, d));
  anchor.position.y = 0;
  const outlines = [];
  group.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    const weights = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      let w = 0;
      if (file === "portrait-hero") w = sat(.025,.072,-x)*(1-sat(.87,.943,y))*sat(.01,.055,z);
      if (cloth) w = Math.max(cloth[i] / 255, .66*sat(.30,.335,y)*(1-sat(.35,.385,y))*sat(.065,.116,Math.abs(z)));
      if (kind === 0.3) w = sat(0.07, 0.2, y) * sat(0.12, 0.21, Math.abs(z));
      weights.push(w);
    }
    m.geometry.setAttribute("fabric", new T.Float32BufferAttribute(weights, 1));
    const map = m.material.map;
    m.material = material(map, 0, (scale * F) / d, 0.04, kind, 0);
    m.castShadow = file !== "portrait-hero";
    m.receiveShadow = file !== "portrait-hero";
    m.customDepthMaterial = depthMaterial(kind);
    outlines.push([
      m,
      new T.Mesh(m.geometry, silhouette(kind, file === "portrait-hero" ? 1170 : (scale * F) / d, file === "portrait-hero")),
    ]);
  });
  for (const [surface,line] of outlines) surface.add(line);
  scene.add(anchor);
  return anchor;
}
const ptr = new T.Vector2(),
  smooth = new T.Vector2();
let scroll = 0,
  offset = 0,
  paused = false,
  last = performance.now(),
  locked = false;
let fence = null,
  dirty = true;
function resize() {
  dirty = true;
  // Resolve the last, two-colour pass at display resolution. On very large
  // displays use an integer pixel multiple so resampling cannot dilute ink.
  const scale = Math.ceil(Math.max(1, devicePixelRatio * Math.sqrt(innerWidth * innerHeight / 9000000),
    devicePixelRatio * Math.max(innerWidth, innerHeight) / r.capabilities.maxTextureSize));
  const ratio = devicePixelRatio / scale;
  if (r.getPixelRatio() !== ratio) r.setPixelRatio(ratio);
  r.domElement.style.imageRendering = scale > 1 ? "pixelated" : "auto";
  r.setSize(innerWidth, innerHeight);
  $("footer").style.right = walkLayout(innerWidth, innerHeight).footerRight;
  cam.aspect = innerWidth / innerHeight;
  cam.fov = T.MathUtils.radToDeg(
    2 * Math.atan((408 / F) * Math.max(1, 1.34 / cam.aspect)),
  );
  projection();
}
function projection() {
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[9] =
    -(408 - horizon + offset * (1 - (0.00155 * F) / 8)) /
    408 /
    Math.max(1, 1.34 / cam.aspect);
  cam.projectionMatrix.elements[0]/=groundWidth;
  cam.projectionMatrix.elements[5]/=2.70;
  cam.projectionMatrix.elements[9]=(cam.projectionMatrix.elements[9]-.34)/2.70;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
addEventListener("resize", resize);
resize();
// The iframe preserves its drawing buffer. Never expose the warm-up pose
// or the last rendered frame from an earlier visit to the spread.
function clearSpread(){
  r.setRenderTarget(null);
  r.setClearColor(0x000000,0);
  r.clear();
}
let entry=0;
window.explore=(travel,x,y,stop,start=0)=>{
  entry=start;
  if(window.travel>entry && travel<=entry)clearSpread();
  window.skyCue?.(travel,stop);
  if(window.travel===travel && ptr.x===x && ptr.y===y && paused===stop)return;
  ptr.set(x,y);
  paused=stop;
  dirty=true;
  window.travel=travel;
  scroll=offset=.7*310*T.MathUtils.smoothstep(1-travel,0,.8)+.7*18*T.MathUtils.smoothstep(travel,.92,1.555);
};
function render(now) {
  if(!(window.travel>entry)){last=now;return}
  if (fence) {
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(fence);
    fence = null;
  }
  if (
    paused &&
    !dirty &&
    Math.abs(offset - scroll) < 0.02 &&
    smooth.distanceTo(ptr) < 0.0001
  ) {
    last = now;
    return;
  }
  dirty = false;
  const dt = Math.min(0.2, (now - last) / 1000);
  last = now;
  if (!paused) {
    clock.value += dt;
    sunClock.value += dt;
  }
  const a = 1 - Math.exp(-dt * 7);
  smooth.lerp(ptr, a);
  offset += (scroll - offset) * a;
  // A common elevation change in radians drives all three lenses.
  // Ease the lift later, crossing eye level at 65% of the camera arc.
  const u=T.MathUtils.clamp((window.travel-.52)/1.035,0,1);
  const phase=T.MathUtils.smoothstep(u*(.34+.66*u),0,1);
  const tilt=.8*(.285*(2*phase-1)-.062*(1-T.MathUtils.smoothstep(window.travel,0,1.18)));
  cam.userData.tilt=tilt;
  cam.rotation.x=-tilt;
  cam.position.set(
    smooth.x * .335,
    1.61 + smooth.y * .18 + 3.45*Math.sin(tilt),
    3.77*(Math.cos(tilt)-1)-.48*Math.sin(tilt),
  );
  $(".caption").style.opacity = String(Math.max(0, 1 - Math.abs(offset) / 205));
  projection();
  dirty = drawSpread(offset, smooth, ptr, dt);
  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
}
function centerSpread() {
  ptr.set(0, 0);
  dirty = true;
}
addEventListener("blur", centerSpread);
function pan(v) {
  scroll = T.MathUtils.clamp(scroll + v, -490, 490);
}
r.domElement.addEventListener("pointermove", (e) => {
  if (!locked && e.pointerType === "mouse")
    ptr.set(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    );
});
r.domElement.addEventListener("pointerleave", centerSpread);
r.domElement.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    pan(e.deltaY * (e.deltaMode === 1 ? 16 : 1) * 0.7);
  },
  { passive: false },
);
let ty = 0;
r.domElement.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "mouse") {
    ty = e.clientY;
    r.domElement.setPointerCapture(e.pointerId);
  }
});
r.domElement.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" && e.buttons) {
    pan(((ty - e.clientY) * 816) / innerHeight);
    ty = e.clientY;
  }
});
addEventListener("keydown", (e) => {
  if (e.target.closest("aside,button")) return;
  if (e.key === "ArrowDown") pan(50);
  if (e.key === "ArrowUp") pan(-50);
  if (e.key === "Home") scroll = 0;
});
const icons = {
  sliders:
    "M3 6h6m4 0h8M3 12h10m4 0h4M3 18h3m4 0h11 M9 3v6m4 0V3m0 6v6m4 0V9M6 15v6m4 0v-6",
  down: "m7 10 5 5 5-5",
  mouse: "M7 10a5 5 0 0 1 10 0v5a5 5 0 0 1-10 0z M12 5v5",
  scroll: "M12 3v18m-4-14 4-4 4 4m-8 10 4 4 4-4",
  pause: "M8 5v14m8-14v14",
  play: "m8 5 11 7-11 7z",
  full: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="' +
    icons[k] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("i[data-icon]")
  .forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
const panel = $("#panel"),
  button = $("#settings");
function toggle(open) {
  panel.hidden = !open;
  button.setAttribute("aria-expanded", String(open));
  locked = false;
}
button.onclick = () => toggle(panel.hidden);
panel.onpointerenter = () => {
  locked = true;
  ptr.copy(smooth);
};
panel.onpointerleave = () => (locked = false);
panel.onwheel = (e) => e.stopPropagation();
addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggle(false);
});
const fields = [
  ["排线"],
  ["coverage", "覆盖范围", 0, 1],
  ["spacing", "线间距", 1.5, 9, 0.1],
  ["width", "笔触粗细", 0, 1],
  ["angle", "主排线角度", -90, 90, 1],
  ["cross", "交叉排线强度", 0, 1],
  ["墨线与纸张"],
  ["ink", "墨色"],
  ["paper", "纸色"],
  ["outline", "轮廓粗细", 0, 1.5],
  ["fade", "远景淡化", 0, 0.95],
  ["grain", "纸纹强度", 0, 1],
  ["low", "range · 下限", 0, 0.98],
  ["high", "range · 上限", 0.02, 1],
  ["threshold", "threshold", 0, 1],
  ["e", "e", 0.00, 0.49],
  ["clothMotion", "人物随风摆动", 0, 1],
  ["fieldMotion", "草地起伏", 0, 1],
  ["cloudMotion", "云层起伏", 0, 1],
];
function sync() {
  dirty = true;
  for (const input of panel.querySelectorAll("input")) {
    const k = input.name;
    input.value = state[k];
    input.nextElementSibling.textContent =
      typeof state[k] === "string" ? "" : String(+state[k].toFixed(2));
  }
  scene.background.set(state.paper);
}
for (const [key, label, min, max, step] of fields) {
  if (!label) {
    const h = document.createElement("h2");
    h.textContent = key;
    $("#fields").append(h);
    continue;
  }
  const row = document.createElement("label"),
    input = document.createElement("input");
  row.append(label, input, document.createElement("output"));
  input.name = key;
  input.type = min === undefined ? "color" : "range";
  if (min !== undefined) Object.assign(input, { min, max, step: step || 0.01 });
  input.oninput = () => {
    let v = input.type === "color" ? input.value : +input.value;
    if (key === "low") v = Math.min(v, state.high - 0.01);
    if (key === "high") v = Math.max(v, state.low + 0.01);
    set(key, v);
    sync();
  };
  if (key === "clothMotion") {
    const h = document.createElement("h2");
    h.textContent = "风动幅度";
    $("#advanced").append(h);
  }
  (["low", "high", "threshold", "e"].includes(key) || key.endsWith("Motion")
    ? $("#advanced")
    : $("#fields")
  ).append(row);
}
sync();
function playback() {
  paused = !paused;
  $("#pause").textContent = paused ? "继续动画" : "暂停动画";
  $("#play").innerHTML = icon(paused ? "play" : "pause");
  $("#play").title = $("#play").ariaLabel = $("#pause").textContent;
}
$("#pause").onclick = $("#play").onclick = playback;
$("#save").onclick = () => {
  if (!drawSpread) return;
  drawSpread(offset, smooth, ptr);
  const a = document.createElement("a");
  a.download = "Tower-of-Babylon.png";
  a.href = r.domElement.toDataURL();
  a.click();
};
$("#reset").onclick = () => {
  Object.entries(defaults).forEach(([k, v]) => set(k, v));
  sync();
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
async function makeInsets() {
  // Both crops retain the UVs of the original full-body GLB.
  const [portrait, legs] = await Promise.all([
    model("portrait-hero", 466, 712, .58, 0, .99),
    loadModel("walk-hero"),
  ]);
  const atlas = portrait.getObjectByProperty("isMesh", true).material.map;
  const geometry = legs.scene.getObjectByProperty("isMesh", true).geometry;
  drawSpread = createSpread(r, scene, portrait, cam, createWalk(r, geometry, atlas), sceneRatioCap);
}
async function init() {
  T.DefaultLoadingManager.onProgress=(_,done,total)=>{
    document.body.dataset.progress=done+'/'+total;
  };
  grasses(scene, world);
  await Promise.all([
    plate("13_sky", 172, [-550, -680, 2556, 2210], 0.94),
    plate("11_skyline", 66),
    plate("11_skyline", 71, [700, 30, 850, 760], 0.82),
    plate("10_city", 39),
    plate("08_far_queue", 41, [856, 137, 399, 255], 0.8),
    plate("07_near_queue", 9.85),
    plate("08_far_queue", 13.4),
    terrain("12_ground", true),
    terrain("02_near_stones"),
    terrain("03_near_grass"),
    model("Hillalum static 3D model", 466, 712, 1.81, -1.22, 1),
    makeInsets(),
    model("Gray pack donkey", 527, 601, 1.34, -2.88, 0.3),
    model("Ancient luggage cart", 779, 451, 1.37, -1.11),
  ]);
  $("#load").hidden = true;
  // Warm the offscreen passes and both close-ups before the quarry exits.
  const saved=window.travel;
  window.travel=1;
  cam.position.set(0,H,0);
  projection();
  drawSpread(0,smooth,ptr,0);
  clearSpread();
  window.travel=saved;
  dirty=true;
  r.setAnimationLoop(render);
  document.body.dataset.ready = "true";
}
init().catch((e) => {
  document.body.dataset.failed="true";
  $("#load").textContent = "场景载入失败 · " + e.message;
  console.error(e);
});
