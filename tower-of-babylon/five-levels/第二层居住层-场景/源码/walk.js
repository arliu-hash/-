import * as T from 'three'
import views from './views.json'
const $=id=>document.getElementById(id),V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp,{sin,cos,atan2,hypot,PI,abs}=Math
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.09,550),renderer=new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"})
document.body.prepend(renderer.domElement)
const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const post=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
import {uniforms,rig,vertexShader,waterShader} from './motion.js'
const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms,vertexShader,
fragmentShader:`varying vec3 col,norm,point;varying float depth,water;
uniform float time,drip,stereo;
uniform vec2 pool;
void main(){
vec3 n=normalize(norm);float d=dot(n,normalize(vec3(-.56,.85,.45)));vec3 c=pow(max(col,vec3(.00001)),vec3(1./2.2));
#ifdef WEAVER
// Encode focus by eye distance. Hands retain their volume as they reach toward the camera.
float range=distance(cameraPosition,point);
float farMix=smoothstep(32.,77.,range);
float nearHand=step(.5,MASK)*(1.-farMix);
float high=smoothstep(-16.,45.,point.y);
float light=mix(smoothstep(-.45,.68,d),smoothstep(-.13,.19,d),.6*nearHand);
float relief=MASK<.2?.04:MASK<.5?.076:.25+.105*nearHand;
c*=.85+relief*(light-.45);
c+=vec3(.066,.061,.048)*high;
if(MASK<.2)c+=vec3(.054,.057,.047)*(smoothstep(23.,44.,point.y)-.42);
float fog=.11+.28*farMix+.54*(1.-smoothstep(-25.,12.,point.y));
c=mix(c,mix(vec3(.44,.74,.76),vec3(.68,.83,.79),high),fog);
float focus=MASK>.5?.04+.22*farMix:MASK<.2?.46+.24*farMix:.32+.35*farMix;
if(stereo>.5)c=mix(c,vec3(.46,.72,.73),.17*farMix);
gl_FragColor=vec4(c,stereo>.5?1.:focus);
#else
float facing=max(n.y,0.);float inward=1.-smoothstep(16.,23.,length(point.xz));
float interior=dot(n,normalize(vec3(-point.x,16.,-point.z)));
d=mix(d,interior,inward*.86);
float t=smoothstep(-.04,.035,d)*.75+smoothstep(.69,.73,d)*.25;
vec3 tint=mix(vec3(.78,.735,.74),vec3(1.03,1.01,.987),t);
${waterShader}
c*=tint;c+=vec3(.034,.032,.03);
if(point.y< -15.)c=mix(c,vec3(.97,.90,.78),.10);
float mist=1.-exp(-max(0.,depth-10.)*.0051);
c=mix(c,vec3(.95,.89,.78),min(.63,mist));
gl_FragColor=vec4(c,1.);
#endif
}`})
mat.defaultAttributeValues.act=[0,0]
function weaver(mask){
 const m=mat.clone();m.uniforms=uniforms;m.defaultAttributeValues.act=[0,0];m.defines={WEAVER:1,MASK:mask};return m
}
const face=weaver(.10),robe=weaver(.34),hands=weaver(.58)
const px=new T.Vector2()
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{tex:{value:target.texture},dep:{value:target.depthTexture},px:{value:px}},
vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`varying vec2 v;uniform sampler2D tex,dep;uniform vec2 px;
float z(vec2 p){return .09/(1.-texture2D(dep,p).x*(1.-.09/550.));}
void main(){
float d=z(v);vec4 src=texture2D(tex,v);vec3 c=src.rgb;
if(src.a<.29){
 // Local outlines and contact shadows between overlapping fingers.
 float line=0.,shade=0.;
 for(int i=0;i<6;i++){
  float a=float(i)*1.047198;
  vec2 stepv=px*vec2(cos(a),sin(a));
  float diff=(z(v+stepv*1.28)-d)/d;
  line=max(line,smoothstep(.006,.036,diff));
  float r=(d-z(v+stepv*4.))/d;
  shade+=smoothstep(.005,.037,r)*(1.-smoothstep(.09,.24,r));
 }
 float strength=1.-.62*smoothstep(.05,.26,src.a);
 c*=1.-.029*shade*strength;
 gl_FragColor=vec4(mix(c,c*vec3(.29,.37,.38),.68*line*strength),1.);return;
}
if(src.a<.75||d>500.){
 // Let the far silhouette diffuse into the sky. Never include hands, threads or architecture.
 bool sky=d>500.;
 float radius=sky?7.5:mix(3.,8.8,smoothstep(.31,.7,src.a));
 vec2 scale=px*(radius/(765.*px.y));
 vec2 dir=vec2(1.,0.);
 float sum=1.;
 int count=sky?20:32;
 for(int i=0;i<count;i++){
  float f=(float(i)+.5)/float(count);
  dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
  vec2 q=v+dir*sqrt(f)*scale;
  vec4 tap=texture2D(tex,q);
  bool farPart=tap.a>.29&&tap.a<.75;
  float weight=(1.-f)*float(farPart||z(q)>500.);
  c+=tap.rgb*weight;sum+=weight;
 }
 gl_FragColor=vec4(c/sum,1.);return;
}
float edge=0.,tone=0.,ao=0.;
for(int i=0;i<4;i++){
float a=float(i)*1.570796;vec2 stepv=px*vec2(cos(a),sin(a));
float o=z(v+stepv);
edge=max(edge,(o-d)/d);
tone=max(tone,length(texture2D(tex,v+stepv).rgb-c));
float r=(d-z(v+stepv*4.))/d;
ao+=smoothstep(.003,.036,r)*(1.-smoothstep(.08,.3,r));
}
float line=max(smoothstep(.008,.029,edge)*.78,smoothstep(.12,.35,tone)*.50);

c=mix(c,c*vec3(.23,.175,.19),line*(1.-.70*smoothstep(24.,125.,d)));
c*=1.-.037*ao;
gl_FragColor=vec4(c,1.);
}`})))
scene.background=new T.Color().setRGB(.385,.719,.761)
const buf=Uint8Array.from(atob($('payload').textContent),c=>c.charCodeAt(0)).buffer
$('payload').remove()
const size=new DataView(buf).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,size)))
function attr(i){let a=doc.accessors[i],v=doc.bufferViews[a.bufferView],Ctor=({5121:Uint8Array,5125:Uint32Array,5126:Float32Array})[a.componentType],k={VEC3:3,VEC4:4,SCALAR:1}[a.type]
 return new T.BufferAttribute(new Ctor(buf,28+size+v.byteOffset,k*a.count),k,!!a.normalized)}
const geos=doc.meshes.map(m=>{let g=new T.BufferGeometry(),p=m.primitives[0];g.setIndex(attr(p.indices))
 for(let [key,name] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color'}))g.setAttribute(name,attr(p.attributes[key]))
 rig(m.name,g);g.computeBoundingSphere();return g})
let groups=new Map(),batches=[]
for(let n of doc.nodes){
 let zone=n.name.split('_')[0],key=zone+n.mesh
 if(!groups.has(key))groups.set(key,{zone,name:doc.meshes[n.mesh].name,g:geos[n.mesh],items:[]})
 let {g,items}=groups.get(key),M=new T.Matrix4().compose(new T.Vector3(...n.translation),new T.Quaternion(...n.rotation),new T.Vector3(...n.scale))
 items.push([M,g.boundingSphere.clone().applyMatrix4(M)])
}
for(let {zone,name,g,items} of groups.values()){
 let material=name==='SpiritHead'?face:name.startsWith('Spirit')?robe:name.startsWith('Hand')?hands:mat
 let o=new T.InstancedMesh(g,material,items.length);o.name=name;o.frustumCulled=false;scene.add(o);batches.push({zone,o,items})
}
let dirty=true,keys=new Set(),pos=[0,0,0],heading=0,pitch=0,viewIndex=0,free=false,auto=false,travel=0,prev=0
import {props} from './props.js'
import {sound} from './sound.js'
const soundFX=sound(),updateProps=props(scene,mat,geos[doc.meshes.findIndex(m=>m.name==='A10')])
const ease=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp,angleDiff=(a,b)=>atan2(sin(b-a),cos(b-a))
const labels={lift:'体验升降',pull:'牵动织线',loom:'拨动织梭',dip:'池畔取水'}
const durations={lift:15,pull:3.8,loom:4.6,dip:4.5}
const panel=$('action'),pool=uniforms.pool.value
let clock=0,action=null,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches,paused=false
let gate=0,phase=0,dip=0,bounce=0,bridgeZ=0,elapsed=0,lastStep=0,checkpoint=0,waterHit=-1
const beats=[[3,'pull'],[21.4,'loom'],[47,'dip']]
function available(){
 const [x,y,z]=pos,r=hypot(x,y)
 if(free)return viewIndex===1?'pull':null
 if(y< -31.88){
  if(x>=22.85)return 'lift'
  if(x>5)return 'pull'
  if(x>=-2)return 'loom'
 }
 if(y>=-31.88&&y<-29.7&&x>-.2)return 'loom'
 if(r<=14.1&&z<4.3)return 'dip'
 return null
}
function label(){
 const kind=action?.kind||available()
 const ready=!!kind&&!auto&&!paused
 panel.hidden=!ready
 if(!ready)return
 const caption=action?(action.kind==='lift'?'提前停靠':'结束动作'):labels[kind]
 if($('verb').textContent!==caption)$('verb').textContent=caption
 panel.style.setProperty('--p',action?100*action.t/durations[kind]+'%':'0%')
}
function begin(kind,fromTour=false){
 if(!kind||action)return
 if(!fromTour)stop()
 keys.clear()
 const [x,y,z]=pos
 const a=atan2(x,-y)
 const eye=kind==='dip'?[8.38*sin(a),-8.38*cos(a),3.76]:kind==='loom'?[2.58,-33.17,1.89]:[...pos]
 if(kind==='dip')pool.set(5.61*sin(a),5.61*cos(a))
 let target=kind==='dip'?[6.14*sin(a),-6.14*cos(a),2.28]:kind==='loom'?[3.52,-30.76,2.99]:[.4,-43,7.8]
 const dx=target[0]-eye[0],dy=target[1]-eye[1]
 action={kind,t:0,fromTour,start:[...pos],eye,h:heading,p:pitch,f:cam.fov,
  dh:angleDiff(heading,atan2(dx,dy)),dp:atan2(target[2]-eye[2],hypot(dx,dy))-pitch,
  df:(kind==='pull'?58:kind==='loom'?46:53)-cam.fov}
 if(kind==='lift')soundFX.wood()
 dirty=true;label()
}
function finish(restore=true){
 if(action){
  let a=action
  pos=a.start
  if(restore&&a.kind!=='lift'){heading=a.h;pitch=a.p;cam.fov=a.f}
 }
 action=null;gate=0;dip=0;uniforms.loom.value=uniforms.lift.value=uniforms.pull.value=uniforms.bend.value=0
 phase=0;dirty=true
}
function trigger(){
 if(auto||paused)return
 if(action){finish();waterHit=-1;label();return}
 begin(available())
}
panel.onclick=trigger
function animateAction(dt){
 const a=action
 if(!a||paused&&a.fromTour)return
 let prev=a.t,t=a.t=Math.min(durations[a.kind],a.t+dt),u=t/durations[a.kind]
 const passed=n=>prev<n&&t>=n
 if(a.kind==='lift'){
  gate=ease(t,0,.92)*(1-ease(t,14.02,15))
  uniforms.bend.value=gate
  let z=-18.8*(ease(t,1,5.9)-ease(t,6.34,14))
  uniforms.lift.value=z
  pos=[a.start[0],a.start[1],a.start[2]+z]
  if(Math.floor(t*2.45)!==Math.floor(prev*2.45)&&t>1&&t<14)soundFX.rope()
  if(passed(6)||passed(14))soundFX.wood()
 }else{
  let blend=ease(u,0,.26)*(1-ease(u,.74,1))
  pos=a.start.map((v,i)=>lerp(v,a.eye[i],blend))
  heading=a.h+a.dh*blend;pitch=a.p+a.dp*blend;cam.fov=a.f+a.df*blend
  if(a.kind==='pull'){
   uniforms.pull.value=ease(u,.16,.45)*(1-ease(u,.49,.81))
   if(passed(1.55))soundFX.string()
  }else if(a.kind==='loom'){
   phase=4*PI*ease(u,.19,.81)
   uniforms.loom.value=Math.pow(abs(sin(phase)),5)
   for(const v of [1.48,2.07,2.54,3.1])if(passed(v))soundFX.wood()
  }else{
   dip=clamp((u-.16)/.7,0,1)
   if(passed(1.98)){waterHit=elapsed;soundFX.water()}
   if(passed(2.48))soundFX.water()
  }
 }
 if(u>=1)finish()
 dirty=true
}
function ambient(dt,moved){
 if(!motion&&!action&&!dirty&&waterHit<0&&bounce<.01)return
 if(motion)clock+=dt
 const [x,y]=pos
 let onBridge=x>5&&x<15&&abs(y+33)<1.05
 if(onBridge&&moved&&elapsed-lastStep>.42){
  lastStep=elapsed;bounce=.052;soundFX.wood()
 }
 bounce*=Math.exp(-3*dt)
 const stretch=onBridge?sin(PI*(x-5)/10):0
 const b=uniforms.bridge.value=(motion?.014*sin(clock*1.6):0)-stretch*(.046+bounce)
 bridgeZ=b*stretch
 uniforms.time.value=clock
 uniforms.curtain.value=(1-ease(abs(y+26.11),.84,4.7))*(1-ease(abs(x),1.4,3))
 if(waterHit>=0&&elapsed-waterHit>3.05)waterHit=-1
 uniforms.drip.value=waterHit<0?-1:elapsed-waterHit
 updateProps({lift:uniforms.lift.value,gate,loom:phase,dip,pool,drip:uniforms.drip.value,inCourt:hypot(x,y)<18.3})
 dirty=true
}
function toggleMotion(){
 $('motion').textContent=motion?'动态开':'动态关'
 $('motion').setAttribute('aria-pressed',motion)
 dirty=true
}
toggleMotion()
$('motion').onclick=()=>{motion=!motion;toggleMotion()}
$('audio').onclick=()=>{const on=soundFX.toggle();$('audio').textContent=on?'声音开':'声音关';$('audio').setAttribute('aria-pressed',on)}

const fr=new T.Frustum(),mat4=new T.Matrix4()
import {experience} from './xr.js'
// Stereo draws both eyes directly. The desktop depth filter expects a single projection.
const extraFrustum=new T.Frustum(),sky=scene.background.clone()
function renderStation(camera,stage,stereo){
 uniforms.stereo.value=Number(stereo)
 const eyes=stereo?renderer.xr.getCamera().cameras:[camera]
 for(let i=0;i<eyes.length;i++){
  const eye=eyes[i]
  ;(i?extraFrustum:fr).setFromProjectionMatrix(mat4.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
 }
 for(const {zone,o,items} of batches){
  o.visible=stage===1?zone!=='Horizon':[2,7,9].includes(stage)?zone==='Court'||zone==='Threshold':zone!=='Court'
  if(!o.visible)continue
  let j=0
  for(const [m,s] of items)if(o.name==='A06'||fr.intersectsSphere(s)||(eyes.length>1&&extraFrustum.intersectsSphere(s)))o.setMatrixAt(j++,m)
  o.count=j;o.instanceMatrix.needsUpdate=true
 }
 if(stereo){
  scene.background.copy(sky).convertSRGBToLinear()
  renderer.render(scene,camera)
 }else{
  renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,quadCam)
 }
}
const vr=experience({scene,renderer,mat,updateProps,geos:Object.fromEntries(doc.meshes.map((m,i)=>[m.name,geos[i]])),jar:geos[doc.meshes.findIndex(m=>m.name==='A10')],uniforms,sound:soundFX,
 leaveWalk(){
  stop();finish();keys.clear();waterHit=-1;drag=null;bounce=0
  uniforms.curtain.value=1;uniforms.drip.value=-1;uniforms.bridge.value=0
  updateProps({lift:0,gate:0,loom:0,dip:0,drip:-1,pool,inCourt:true})
 },
 returnWalk(){
  canvas.style.cursor='';uniforms.lift.value=uniforms.bend.value=uniforms.loom.value=0;uniforms.stereo.value=0;scene.background.copy(sky);prev=0
  resize();ambient(0,false);dirty=true
 },
 render:renderStation})
function draw(){
 cam.position.copy(V(...pos));cam.position.y+=bridgeZ;cam.rotation.order='YXZ';cam.rotation.set(clamp(pitch-.255*gate,-1.48,1.48),-heading,0)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 fr.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 let inCourt=hypot(pos[0],pos[1])<18.3
 for(let {zone,o,items} of batches){
  o.visible=!(inCourt&&['Village','Arrival','Weaver','Horizon'].includes(zone))&&!(zone==='Court'&&pos[1]<-28&&pos[0]>7)
  if(!o.visible)continue
  let j=0;for(let [m,s] of items)if(o.name==='A06'||fr.intersectsSphere(s))o.setMatrixAt(j++,m)
  o.count=j;o.instanceMatrix.needsUpdate=true
 }
 renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,quadCam)
 label()
 let zoneText='BABEL　 /　02 '+(inCourt?'B':'A')+'　·　居住层'
 let title=action?.kind==='lift'&&uniforms.lift.value< -2?'升降竖井':inCourt?'永昼庭院':'悬空聚落'
 if($('zone').textContent!==zoneText)$('zone').textContent=zoneText
 if($('title').textContent!==title)$('title').textContent=title
 dirty=false
}
function resize(){if(renderer.xr.isPresenting)return;let d=Math.min(Math.max(1.22,devicePixelRatio),1920/innerWidth,1250/innerHeight)
 renderer.setPixelRatio(d);renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight
 let w=renderer.domElement.width,h=renderer.domElement.height;target.setSize(w,h);px.set(1/w,1/h);dirty=true}
addEventListener('resize',resize);resize()
function aim(q){let dx=q[0]-pos[0],dy=q[1]-pos[1];heading=atan2(dx,dy);pitch=atan2(q[2]-pos[2],hypot(dx,dy))}
function mark(i){Array.from($('views').children).forEach((b,k)=>b.classList.toggle('on',k===i))}
function stop(){auto=false;paused=false;dirty=true;$('play').textContent='▷　自动漫游'}
function go(i){
 finish();waterHit=-1;bounce=0;stop();keys.clear();free=i===5||i===1;travel=0;viewIndex=i;const [_,title,p,q,f]=views[i]
 pos=[...p];cam.fov=f;aim(q);mark(i);dirty=true
}
views.forEach(([label,title],i)=>{let b=document.createElement('button');b.textContent=label;b.title=title;b.onclick=()=>go(i);$('views').appendChild(b)})
function height(x,y){
 if(y< -31.9)return (x<=15&&x>=5?-.65*(1-((x-10)/5)**2):0)
 return 1.92*clamp((y+31.9)/4.32,0,1)
}
const route=[[24,-33],[21,-33],[15,-33],[10,-33],[5,-33],[1.6,-33],[.4,-32.74],[0,-32],[0,-28],[0,-25],[0,-18],[0,-12],[0,-9.5]]
for(let j=1;j<=48;j++)route.push([-9.5*sin(j*PI/24),-9.5*cos(j*PI/24)])
let run=0;const dist=route.map(([x,y],i)=>i?run+=hypot(x-route[i-1][0],y-route[i-1][1]):0)
function along(d){
 d=clamp(d,0,run);let i=Math.max(1,dist.findIndex(x=>x>=d)),t=(d-dist[i-1])/(dist[i]-dist[i-1])
 return route[i].map((x,j)=>route[i-1][j]*(1-t)+x*t)
}
function tour(){
 const [x,y]=along(travel);pos=[x,y,height(x,y)+1.64]
 let q=along(travel+3.5),k=clamp((travel-39)/9,0,1)
 aim([q[0]*(1-k),q[1]*(1-k)+(travel<15?-.49:0),height(...q)+1.99+k*3.75])
 cam.fov=72;dirty=true
 if(travel>=run)stop()
}
function startTour(){
 if(auto){auto=false;paused=true;$('play').textContent='▷　继续漫游';dirty=true;return}
 if(!paused){
  finish();travel=0;checkpoint=0;waterHit=-1
 }
 keys.clear();auto=true;free=false;paused=false;$('play').textContent='Ⅱ　暂停漫游';mark(-1)
 if(!action)tour()
 dirty=true
}
$('play').onclick=startTour;$('reset').onclick=()=>go(0)
function hide(){document.body.classList.toggle('hide')}
$('restore').onclick=$('hide').onclick=hide
const canvas=renderer.domElement
let drag=null
canvas.onpointerdown=e=>{
 if(vr.active)return
 if(e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,dragged:false}
}
canvas.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.dragged&&hypot(dx,dy)<4)return
 if(!drag.dragged){if(action?.kind!=='lift')finish();stop()}
 drag={x:e.clientX,y:e.clientY,dragged:true}
 heading-=dx*.004;pitch=clamp(pitch-dy*.004,-1.48,1.48);dirty=true
}
canvas.onpointerup=e=>{
 if(drag&&!drag.dragged&&!action&&!auto&&!paused){
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam)
  // Use the whole working area so thin yarn, overlapping flowerpots and gaps don't eat a tap.
  const kind=available(),point=new T.Vector3()
  if(kind==='loom'){
   const box=new T.Box3(V(2.68,-30.12,1.85),V(4.36,-31.48,3.77))
   if(ray.ray.intersectsBox(box))begin('loom')
  }else if(kind==='dip'){
   if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-2.022),point)){
    const r=hypot(point.x,point.z)
    if(r>=2.5&&r<=7.5)begin('dip')
   }
  }else if(kind){
   const hit=ray.intersectObjects(batches.filter(b=>b.o.visible&&b.o.count).map(b=>b.o),false)[0]
   if(hit&&/^(Hand|Warp|Canopy)/.test(hit.object.name))begin('pull')
   if(hit?.object.name==='A06'&&kind==='lift')begin('lift')
  }
 }
 drag=null
}
canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{if(vr.active)return;if(action?.kind!=='lift')finish();stop();cam.fov=clamp(cam.fov+e.deltaY*.032,33,97);dirty=true}
addEventListener('keydown',e=>{
 if(vr.active||$('vrPanel').open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.code==='KeyE'){e.preventDefault();trigger()}
 if(e.code==='Escape'){finish();stop();waterHit=-1;keys.clear()}
 if(e.code==='KeyH')hide()
 if(e.code==='Space'){e.preventDefault();startTour()}
 if(e.code==='KeyR')go(viewIndex)
 if(/^Digit[1-6]$/.test(e.code))go(+e.key-1)
 if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
  e.preventDefault()
  if(action?.kind==='lift')return
  if(action)finish()
  stop();travel=0;mark(-1)
  if(free){
   free=false
   if(viewIndex===1){pos=[10,-33,1.01];aim([4,-33,1.78])}
   else{pos=[10.47,-4.65,3.58];aim([10.47,0,4.9])}
  }
  keys.add(e.code)
 }
})
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear())
function can(x,y){
 if(free)return false
 let h=pos[2]-1.66-1.92,a=atan2(x,-y),r0=hypot(x,y)
 let u=x-13.785,v=y+3.315,t=atan2(v,-u),d=hypot(u,v)
 if(v>=0&&d>2.88&&d<3.74&&Math.abs(t*4.8/PI-h)<.345)return true
 if(h>4.48&&x>16.56&&x<17.73&&y< -3.30&&y> -6.10)return true
 if(h>.28)return false
 if(x>=22.3&&x<=25.04&&abs(y+33)<1.12)return true
 if(x>=15&&x<22.5&&abs(y+33)<1.85)return true
 if(x>=5&&x<=15&&abs(y+33)<.52)return true
 if(x>=-4.17&&x<=5&&y>=-35.38&&y<=-32.06)return true
 if(abs(x)<1.66&&y>=-32.16&&y< -27.55)return true
 if(abs(x)<.89&&y>=-27.55&&y< -14)return true
 let r=hypot(x,y)
 if(r<7.69||r>14.05||(x>9.88&&y>=-3.315&&y<1.4))return false
 if(r>10.56&&[2,3,9,11,14,17,19,21,23,24].some(j=>Math.abs(Math.atan2(Math.sin(a-j*PI/13),Math.cos(a-j*PI/13)))<.136))return false
 return true
}
function tick(t){
 if(vr.active){vr.refresh(t);requestAnimationFrame(tick);return}
 if(document.hidden){prev=t;requestAnimationFrame(tick);return}
 const interval=auto||action||keys.size?0:1000/30
 if(!dirty&&t-prev<interval){requestAnimationFrame(tick);return}
 let dt=prev?Math.min(.35,(t-prev)*.001):0;prev=t
 if(paused)dt=0
 elapsed+=dt
 let oldX=pos[0],oldY=pos[1]
 if(auto&&!action){
  travel+=dt*2.18
  const beat=beats[checkpoint]
  if(beat&&travel>=beat[0]){
   travel=beat[0];tour();checkpoint++;begin(beat[1],true)
  }else tour()
 }
 animateAction(dt)
 if(keys.size){
 let k=(a,b)=>Number(keys.has(a)||keys.has(b)),f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown'),s=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),v=dt*2.95/Math.max(1,hypot(f,s))
 let [x,y]=pos,a=x+(sin(heading)*f+cos(heading)*s)*v,b=y+(cos(heading)*f-sin(heading)*s)*v
 const steps=Math.max(1,Math.ceil(hypot(a-x,b-y)/.12)),dx=(a-x)/steps,dy=(b-y)/steps
 for(let j=0;j<steps;j++){
  if(can(x+dx,y))x+=dx
  if(can(x,y+dy))y+=dy
 }
 let stepZ=0
 if(x>=9.88&&y>=-3.315&&y<1.4)stepZ=atan2(y+3.315,13.785-x)*4.8/PI
 else if(x>16.55&&y> -6.11&&y< -3.30)stepZ=4.8
 pos=[x,y,height(x,y)+1.66+stepZ];dirty=true
 }
 ambient(dt,hypot(pos[0]-oldX,pos[1]-oldY)>.0001)
 if(dirty)draw()
 requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{prev=0;keys.clear()})
go(location.hash==='#return'?5:0);ambient(0,false);draw();$('load').remove();requestAnimationFrame(tick)
if(location.hash==='#preview')vr.preview()
