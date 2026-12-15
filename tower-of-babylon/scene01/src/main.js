import {paperCursor} from './cursor';
import {narration,caravanSound} from './voice';
import {skyPrint} from "./sky";
import * as T from "three";
import "./style.css";
import {
  defaults,
  state as s,
  state,
  set,
  un,
  noise,
  paperTexture,
  extra,
} from "./ink";
import hatch from "./hatch.glsl?raw";
import soil from "./soil.glsl?raw";
const $ = (q) => document.querySelector(q),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(39, 1, 5, 22000);
const r = new T.WebGLRenderer({
    antialias: false,
    preserveDrawingBuffer: true,
  }),
  canvas = r.domElement;
$("#stage").append(canvas);
const updateCursor=paperCursor(canvas);
let locked = false,
  dirty = true,
  paused = false,
  time = 0,
  target = 0,
  pos = 0,
  last = 0;
const ptr = new T.Vector2(),
  smooth = ptr.clone(),
  ray = new T.Raycaster();
const loader = new T.TextureLoader(),
  U = (value) => ({ value });
const uniforms = {
  ...un,
  hashTex: U(noise),
  paperTexture: U(paperTexture),
  cloudTime: U(0),
  clearField: U(0),
  landscapeInk: U(0),
  titleTex: U(loader.load("./title.png")),
  progress: U(0),
  titleWidth: U(840),
  view: U(smooth),
};
// A single folded sheet. The UV ordinate is arc length along the section.
const g = new T.PlaneGeometry(6400, 6400, 320, 400),
  p = g.attributes.position;
function height(x, y) {
  return (
    6 * Math.sin(x * 0.013 + y * 0.031) +
    3 * Math.sin(x * 0.027 - y * 0.057) +
    1.5 * Math.cos(x * 0.08 + y * 0.09)
  );
}
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
    y = p.getY(i) + 2000,
    h = height(x, y);
  p.setXYZ(
    i,
    x,
    Math.min(y, 1648) + h * T.MathUtils.smoothstep(y, 1616, 1680),
    Math.min(0, 1648 - y) + h,
  );
}
g.computeVertexNormals();
const wall = new T.Mesh(
  g,
  new T.ShaderMaterial({
    uniforms,
    vertexShader: `
varying vec2 q;varying vec3 norm;
void main(){q=uv*6400.-vec2(3200.,1200.);norm=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      Object.keys(extra)
        .map((k) => "uniform float u_" + k + ";")
        .join("\n") +
      hatch +
      soil,
  }),
);
scene.add(wall);
import { stones } from './stones';
import {mason} from "./mason";
import {traveller} from './traveller';
const closeup=traveller(uniforms,hatch);
let portraitReady=false,portraitFailed=false;
closeup.ready.then(()=>{portraitReady=true;dirty=true}).catch(error=>{
 console.error(error);portraitFailed=true;dirty=true;
});
const workshop=mason(canvas,uniforms,hatch);
const stonePass=stones(canvas, uniforms, hatch, ()=>dirty=true);
const hints=document.querySelectorAll('.instructions span');
// Project the sky behind the terrain. Depth testing keeps the actual
// cut edge and every ridge in front of the moving bank.
const skyTime=U(0), sky=skyPrint(skyTime,un.u_cloudMotion);
const skyline=U(0), lift=U(0), aspect=U(1);
const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,
  uniforms:{...uniforms,...sky.uniforms,skyline,lift,aspect,cloudTime:skyTime},
  vertexShader:`varying vec2 screen;
    void main(){screen=uv;gl_Position=vec4(position.xy,.99999,1.);}`,
  fragmentShader:hatch+sky.functions+`
    varying vec2 screen;
    uniform float skyline,aspect;
    uniform vec2 view;
    void main(){
      float span=clamp(aspect*816.,780.,2050.);
      vec2 frame=vec2(673.+(screen.x-.5)*span+view.x*16.,
                      173.-(screen.y-skyline)*816.+view.y*6.);
      float ink=skyInk(frame,cloudTime,1.);
      float fiber=texture2D(paperTexture,gl_FragCoord.xy/1024.).r-.739;
      float grain=texture2D(hashTex,gl_FragCoord.xy/256.).r-.5;
      vec3 paper=u_paper*(1.+u_grain*(fiber*3.6+grain*.058));
      gl_FragColor=vec4(pow(mix(sqrt(paper),sqrt(u_ink),ink),vec3(2.)),1.);
      #include <colorspace_fragment>
    }`
}));
backdrop.frustumCulled=false;
backdrop.renderOrder=2;
scene.add(backdrop);
const horizon=new T.Vector3();

// Orthographic contact atlas, fixed in the same world units as the section.
const atlas = new T.WebGLRenderTarget(3072, 1152, { depthBuffer: false });
uniforms.marks = U(atlas.texture);
const stampScene = new T.Scene(),
  ortho = new T.OrthographicCamera(-1600, 1600, 600, -600, 0.1, 10);
ortho.position.z = 2;
const soles = [-1, 1].map((i) => loader.load("./sole" + i + ".png"));
const plane = new T.PlaneGeometry(1, 1);
const pool = Array.from({ length: 40 }, () => {
  const m = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      blending: T.NoBlending,
      depthTest: false,
      uniforms: {
        sole: U(null),
        age: U(0),
        life: U(0),
        axis: U(new T.Vector2()),
      },
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D sole;uniform float age,life;uniform vec2 axis;
 void main(){vec2 d=texture2D(sole,v).rg;if(d.r<.005)discard;
 float roll=age*5.4-v.y+.09-.12*abs(v.x-.5);
 float press=smoothstep(0.,.54,roll);
 if(press<.001)discard;
 float heel=exp(-32.*pow(abs(v.y-.23),2.));
 float ball=exp(-33.*pow(abs(v.y-.75),2.));
 d.g*=.49+.46*heel+.51*ball;
 gl_FragColor=vec4(d.r,d.g,clamp(life+life*.24*dot(v-.5,axis),0.,1.),press);}`,
    }),
  );
  m.visible = false;
  stampScene.add(m);
  return m;
});
let count = 0,
  previous = null,
  travel = 0,
  heading = null;
function step(point, dir) {
  const m = pool[count % pool.length],
    side = count % 2;
  m.userData = {
    point: point.clone(),
    dir: dir.clone(),
    side: side ? 1 : -1,
    born: time,
    index: count++,
  };
  m.material.uniforms.sole.value = soles[side];
  m.rotation.z = Math.atan2(-dir.x, dir.y);
  m.visible = true;
}
function printAt(v, tap = false) {
  if (pos > 0.22 || paused) return;
  ray.setFromCamera(v, camera);
  const hit = ray.intersectObject(wall)[0];
  if (!hit) return;
  const b = new T.Vector2(hit.point.x, hit.point.y);
  if (tap) {
    step(b, new T.Vector2(0, 1));
    return;
  }
  if (previous) {
    const a = previous,
      dir = b.clone().sub(a),
      len = dir.length();
    dir.normalize();
    const spacing = 135 * s.stride * s.size;
    let d = Math.max(0, spacing - travel);
    if (!heading) {
      heading = dir.clone();
      d = Math.min(len, 12);
    }
    for (; d <= len; d += spacing) {
      heading =
        heading.dot(dir) < -0.6
          ? dir.clone()
          : heading.lerp(dir, 0.64).normalize();
      step(a.clone().addScaledVector(dir, d), heading);
    }
    travel = spacing - (d - len);
  }
  previous = b;
}
function contacts() {
  for (const m of pool) {
    if (!m.visible) continue;
    const { point, dir, side, born, index } = m.userData,
      age = time - born;
    const life =
      ((age * s.speed) / s.life) * (1 + 0.035 * Math.min(8, count - index - 1));
    if (life >= 1) {
      m.visible = false;
      continue;
    }
    m.position.set(
      point.x + dir.y * side * 32 * s.gap * s.size,
      point.y - dir.x * side * 32 * s.gap * s.size,
      0,
    );
    m.scale.set(72 * s.size, 125 * s.size, 1);
    const wind = (s.direction * Math.PI) / 180 - m.rotation.z;
    m.material.uniforms.axis.value.set(Math.cos(wind), Math.sin(wind));
    m.material.uniforms.age.value = age;
    m.material.uniforms.life.value = life;
  }
  r.setRenderTarget(atlas);
  r.setClearColor(0, 0);
  r.render(stampScene, ortho);
  r.setRenderTarget(null);
}
function resetPath() {
  previous = heading = null;
  travel = 0;
}
function center() {
  ptr.set(0, 0);
  resetPath();
}
canvas.onpointerleave = center;
window.onblur = center;
// Account for the dry strokes and leave one third of a viewport before the quarry.
const gapDelay=(.927+.854*.53+.32-1.09)/1.09;
const portraitCenter=1.31, cityOffset=1.21;
const cityCenter=2.96+.64*(cityOffset+1.555+gapDelay);
function pan(delta) {
  target = T.MathUtils.clamp(target + (delta * s.scroll) / 1840, 0, cityCenter);
  resetPath();
}
window.addEventListener("wheel", (e) => {
  if (e.target.closest("#panel, button")) return;
  e.preventDefault();
  pan(-e.deltaY * (e.deltaMode === 1 ? 16 : 1) * 0.7);
}, { passive: false });
let touch;
function ndc(e) {
  const b = canvas.getBoundingClientRect();
  return new T.Vector2(
    (2 * (e.clientX - b.left)) / b.width - 1,
    1 - (2 * (e.clientY - b.top)) / b.height,
  );
}
canvas.onpointerdown = (e) => {
  if (e.pointerType !== "mouse") {
    touch = { x: e.clientX, y: e.clientY, last: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  }
};
canvas.onpointermove = (e) => {
  if (locked) return;
  if (e.pointerType === "mouse") {
    ptr.copy(ndc(e));
    if (e.movementX || e.movementY) printAt(ptr);
  } else if (touch) {
    if (Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 8)
      touch.drag = true;
    if (touch.drag) pan((e.clientY - touch.last) * 2.5);
    touch.last = e.clientY;
  }
};
canvas.onpointerup = (e) => {
  if (touch && !touch.drag) printAt(ndc(e), true);
  touch = null;
};
canvas.onpointercancel = () => (touch = null);
function resize() {
  dirty=true;
  r.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  r.setSize(canvas.clientWidth, canvas.clientHeight, false);
  camera.aspect = canvas.clientWidth / canvas.clientHeight;
  camera.updateProjectionMatrix();
  uniforms.titleWidth.value = Math.min(930, 730 * camera.aspect);
}
window.onresize = resize;
resize();
window.bindSkyVoice=(box,three)=>narration(box,true,true,three);
const city=document.createElement('iframe');
city.title='02A 巴比伦城外';
city.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;pointer-events:none;visibility:hidden';
$('#stage').after(city);
let retries=0, stalled=false, watchdog, lastProgress;
function watchCity(){
  clearTimeout(watchdog);
  watchdog=setTimeout(()=>{stalled=true;dirty=true},60000);
}
function preloadCity(){
  stalled=false;
  city.src='./caravan/'+(retries?'?retry='+Date.now():'');
  lastProgress=null;
  watchCity();
}
function retryCity(){
  retries++;
  city.remove();
  preloadCity();
  $('#stage').after(city);
}
canvas.addEventListener('click',()=>{
  if(stalled && pos>2.96 && city.contentDocument?.body?.dataset.ready!=='true')retryCity();
});
setTimeout(()=>{if(!city.src)preloadCity()},1200);
function frame(now) {
  const dt = Math.min(0.2, (now - last) * 0.001);
  last = now;
  if (!paused) time += dt;
  const k = 1 - Math.exp(-s.damping * dt);
  smooth.lerp(ptr, k);
  // Keep incoming scroll intent, but wait at the quarry until the spread can render.
  const status=city.contentDocument?.body?.dataset;
  const ready=status?.ready==='true';
  const limit=!portraitReady&&!portraitFailed?2.96:ready?cityCenter:2.96+.64*portraitCenter;
  const destination=Math.min(target,limit);
  let step=(destination-pos)*k;
  if(Math.max(pos,pos+step)>2.96 && Math.min(pos,pos+step)<cityCenter){
    step=T.MathUtils.clamp(step,-.095,.095);
  }
  pos+=step;
  if(target>.15 && !city.src)preloadCity();
  const quarryExit=Math.max(0,(pos-2.96)/.64);
  const cityExit=Math.max(0,quarryExit-cityOffset);
  const travel=pos>=cityCenter-.00001?1.555:cityExit-gapDelay;
  const child=city.contentWindow;
  if(ready){clearTimeout(watchdog);stalled=false}
  else if(status?.failed || stalled){
    if(retries<2)retryCity();
    else stalled=true;
  }
  else if(status?.progress && lastProgress!==status.progress){
    lastProgress=status.progress;
    watchCity();
  }
  const loading=stalled?'轻触重试载入商队':'载入城外商队 '+(status?.progress||'');
  caravanSound(ready?travel:0,paused);
  child.explore?.(travel,smooth.x,smooth.y,paused,-gapDelay);
  city.style.visibility=travel> -gapDelay && ready?'visible':'hidden';
  const inCity=travel>.62 && ready;
  if(inCity!==document.body.classList.contains('city')){
    document.body.classList.toggle('city',inCity);
    for(const id of ['fields','advanced']){
      const container=$('#'+id);
      if(inCity){
        const controls=child.document.getElementById(id).cloneNode(true);
        controls.removeAttribute('id');
        controls.className='caravan-controls';
        controls.oninput=e=>{
          const input=child.document.querySelector('input[name="'+e.target.name+'"]');
          input.value=e.target.value;
          input.oninput();
          e.target.value=input.value;
          e.target.nextElementSibling.textContent=input.nextElementSibling.textContent;
        };
        container.after(controls);
      }else container.nextElementSibling?.classList.contains('caravan-controls') && container.nextElementSibling.remove();
      container.hidden=inCity;
    }
  }
  if(cityExit>=1.06 && ready){
    canvas.canStrike=canvas.nearStone=false;updateCursor();
    if(city.paperReady!==canvas.width+"x"+canvas.height){r.render(scene,camera);city.paperReady=canvas.width+"x"+canvas.height}
    if(!city.sleeping) {workshop(r,0,0,paused);city.sleeping=true;}
    hints[0].lastChild.textContent=document.body.classList.contains('voice-blocked')?'启用声音 · ↑ 键或轻触':'移动鼠标探看';
    hints[1].lastChild.textContent=travel>1.554?'向下滚动返回':'上下滚动探索';
    return;
  }
  city.sleeping=false;city.paperReady=false;
  const top = T.MathUtils.smoothstep(pos, 0.69, 1),
    y = Math.min(1648, pos * 2000),
    angle = top*.285 - .18*Math.sin(Math.PI*T.MathUtils.smoothstep(pos,0,.45))
      +.12*Math.sin(Math.PI*T.MathUtils.smoothstep(pos,.45,1));
  const x = smooth.x * 108 * s.horizontal * s.track,
    dy = smooth.y * 92 * s.vertical * s.track;
  camera.position.set(
    x,
    y + top * 382 + 1152 * Math.sin(angle) + dy,
    1152 * Math.cos(angle) - top * 74,
  );
  camera.lookAt(x * 0.18, y + top * 382 + dy * 0.18, -top * 74);
  const turn=T.MathUtils.smoothstep(pos,1,1.45);
  if(turn>0){
    const pitch=.285+turn*(Math.PI/2-.285);
    // Start tracking before the pitch settles, then keep a constant scroll speed.
    const lead=T.MathUtils.clamp(pos-1.33,0,.12);
    // Keep the long broken strokes, then cross the bare tail quickly.
    const tail=Math.max(0,pos-1.69);
    const distance=Math.min(.36,Math.max(0,pos-1.45)+.05*(tail/.07)**2);
    const trackZ=3420*lead*lead/.24+1060.2*distance/.36;
    const focus=new T.Vector3(x*.18,1648+(382+dy*.18)*(1-turn),-74-1660*turn-trackZ);
    camera.position.copy(focus).add(new T.Vector3(x*.82*(1-turn),1152*Math.sin(pitch)+dy*.82*(1-turn),1152*Math.cos(pitch)));
    camera.up.set(0,1-turn,-turn);
    camera.lookAt(focus);
    camera.up.set(0,1,0);
  }
  uniforms.clearField.value=T.MathUtils.clamp((pos-1.45)/.31,0,1);
  camera.updateMatrixWorld();
  uniforms.progress.value = Math.pow(
    T.MathUtils.smoothstep(pos, s.start, s.end),
    1 / s.reveal,
  );
  uniforms.cloudTime.value = time * s.flow;
  lift.value=top;
  aspect.value=camera.aspect;
  skyline.value=.5+.5*horizon.set(0,1648,camera.position.y>1648?-3552:0).project(camera).y;
  backdrop.visible=pos>.55 && turn<.99;
  if(!paused) skyTime.value+=dt*s.cloudSpeed;
  if(backdrop.visible) sky.update(top);
  document.body.classList.toggle("sky-view",skyline.value<.94 && backdrop.visible);
  document.body.classList.toggle("field-view",turn>.5 && pos<1.76);
  document.body.classList.toggle("mason-view",pos>2.90);
  contacts();
  r.render(scene, camera);
  const reveal=T.MathUtils.clamp((pos-1.765)/.57,0,1);
  const advance=T.MathUtils.clamp((pos-2.34)/.62,0,1);
  stonePass(r,reveal,paused?0:dt,paused,advance);
  const hint=workshop(r,quarryExit>=1.06?0:advance,paused?0:dt,paused,quarryExit);
  closeup.draw(r,portraitCenter-quarryExit,smooth,time,ptr,paused?0:dt,paused);
  updateCursor();
  const labels=[document.body.classList.contains('voice-blocked')?'启用声音 · ↑ 键或轻触':travel>.1||(!ready&&target>3.82)?(ready?'移动鼠标探看':loading):quarryExit>.75?(portraitFailed?'人物载入失败':'移动鼠标探看'):advance>.91?hint:reveal?'移动拨开石块':pos>.23?'移动鼠标探看':'移动留下脚印',pos>2.90?'上下滚动探索':matchMedia('(pointer:fine)').matches?'滚轮或 ↑ 键向上探索':'向上滚动探索'];
  hints.forEach((el,i)=>{if(el.lastChild.textContent!==labels[i])el.lastChild.textContent=labels[i]});
  $("#load").hidden = true;
}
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
  if(e.target.closest("input, button, #panel") || e.ctrlKey || e.metaKey || e.altKey)return;
  if(e.key==="ArrowUp"||e.key==="ArrowDown"){
    e.preventDefault();
    pan(e.key==="ArrowUp"?160:-160);
  }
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
  ["e", "e", 0.0, 0.49],
  ["脚印"],
  ["size", "脚印大小", 0.5, 2],
  ["stride", "步幅", 0.65, 2],
  ["gap", "左右脚间距", 0, 2],
  ["depth", "压痕深度", 0, 2],
  ["life", "保留时间（秒）", 3, 20],
  ["speed", "风化速度", 0.2, 3],
  ["direction", "风化方向", -180, 180, 1],
  ["chip", "边缘破碎程度", 0.1, 2],
  ["标题"],
  ["scale", "标题大小", 0.4, 1.3],
  ["cut", "雕刻深度", 0, 2],
  ["wear", "侵蚀程度", 0, 2],
  ["reveal", "显现速度", 0.3, 2],
  ["density", "内部排线密度", 0.4, 2],
  ["start", "显现滚动起点", 0, 0.4],
  ["end", "显现滚动终点", 0.41, 0.65],
  ["沙土与风动"],
  ["layers", "地质层理密度", 0.3, 2],
  ["relief", "土层起伏幅度", 0, 2],
  ["flow", "排线流动速度", 0, 2],
  ["cloudSpeed","云层流速",0,2.5],
  ["cloudMotion","云团起伏",0,1.5],
  ["fieldMotion", "排线流动幅度", 0, 1.5],
  ["wind", "风向", -60, 60, 1],
  ["相机"],
  ["horizontal", "水平视差", 0, 2],
  ["vertical", "垂直视差", 0, 2],
  ["scroll", "滚动速度", 0.2, 3],
  ["damping", "阻尼强度", 2, 15],
  ["track", "三维追踪幅度", 0, 2],
];
function sync() {
  dirty = true;
  for (const input of panel.querySelectorAll("input")) {
    const k = input.name;
    input.value = state[k];
    input.nextElementSibling.textContent =
      typeof state[k] === "string" ? "" : String(+state[k].toFixed(2));
  }
  scene.background = new T.Color(state.paper);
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
  closeup.playback(paused);
  dirty=true;
  $("#pause").textContent = paused ? "继续动画" : "暂停动画";
  $("#play").innerHTML = icon(paused ? "play" : "pause");
  $("#play").title = $("#play").ariaLabel = $("#pause").textContent;
}
$("#pause").onclick = $("#play").onclick = playback;
$("#save").onclick = () => {
  if(document.body.classList.contains('city'))return city.contentDocument.querySelector('#save').click();
  const a = document.createElement("a");
  a.download = "Babylon-01.png";
  a.href = r.domElement.toDataURL();
  a.click();
};
$("#reset").onclick = () => {
  if(document.body.classList.contains('city')){
    city.contentDocument.querySelector('#reset').click();
    for(const input of document.querySelectorAll('.caravan-controls input')){
      const source=city.contentDocument.querySelector('input[name="'+input.name+'"]');
      input.value=source.value;
      input.nextElementSibling.textContent=source.nextElementSibling.textContent;
    }
    return;
  }
  Object.entries(defaults).forEach(([k, v]) => set(k, v));
  sync();
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("#clear").onclick = () => {
  dirty=true;
  pool.forEach((m) => (m.visible = false));
  resetPath();
};
for (const [id, v] of Object.entries({ caravan:cityCenter,mason:2.96, rocks:2.34, A: 1, B: 0.45, C: 0 }))
  $("#" + id).onclick = () => {
    target = v;
    resetPath();
  };
for(const t of [noise,paperTexture,...soles,uniforms.titleTex.value]){
  if(!t.image) T.DefaultLoadingManager.onLoad=()=>{dirty=true};
}
const gl = r.getContext();
let fence;
r.setAnimationLoop((now) => {
  if (fence) {
    if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(fence);
  }
  fence = null;
  const still = Math.abs(target-pos)<.00001 && smooth.distanceTo(ptr)<.0001;
  const active = !paused && (pos>.59 || pool.some(m=>m.visible));
  if (!dirty && still && !active) { last = now; return; }
  dirty=false;
  frame(now);
  fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
});
