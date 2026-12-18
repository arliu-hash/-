import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import views from './views.json'
const $=id=>document.getElementById(id), V=(x,y,z)=>new T.Vector3(x,z,-y), {sin,cos,atan2,asin,abs,hypot,min,max,PI}=Math,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.055,420)
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
const canvas=renderer.domElement
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color(0x36afc6)
scene.add(cam)
const sun=new T.DirectionalLight(0xffffff,PI)
sun.position.copy(V(-48,-7,34));sun.target.position.copy(V(-3,-7,0));scene.add(sun,sun.target)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:100})
sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.013
const light=new T.PointLight(0xffa346,0,8)
light.castShadow=true;light.shadow.mapSize.set(384,384);light.shadow.camera.near=.05;light.shadow.camera.far=10;light.shadow.camera.updateProjectionMatrix();light.shadow.bias=-.001;light.shadow.normalBias=.018;light.shadow.autoUpdate=false
scene.add(light)
const U={memory:{value:new T.Vector4()},orb:{value:light.position},power:{value:0},lit:{value:new T.Vector4()},dusk:{value:0},opened:{value:0}}
const cache=new Map()
function ink(type,map=null){
 if(cache.has(type))return cache.get(type)
 const m=new T.MeshLambertMaterial({map,vertexColors:!map,side:T.DoubleSide})
 m.customProgramCacheKey=()=>type
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,U)
  s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nplace=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader='#define '+type+' 1\nvarying vec3 place;uniform vec3 orb;uniform float power,dusk,opened;uniform vec4 lit,memory;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 c=pow(max(diffuseColor.rgb,vec3(.0005)),vec3(.4545));
 vec3 p=place;
 float day=1.,vis=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 DirectionalLightShadow ds=directionalLightShadows[0];
 day=getShadow(directionalShadowMap[0],ds.shadowMapSize,ds.shadowIntensity,ds.shadowBias,ds.shadowRadius,vDirectionalShadowCoord[0]);
 #endif
 #if defined(USE_SHADOWMAP) && NUM_POINT_LIGHT_SHADOWS > 0
 if(power>.001){
 PointLightShadow ps=pointLightShadows[0];
 vis=getPointShadow(pointShadowMap[0],ps.shadowMapSize,ps.shadowIntensity,ps.shadowBias,ps.shadowRadius,vPointShadowCoord[0],ps.shadowCameraNear,ps.shadowCameraFar);
 }
 #endif
 float d=dot(N,normalize(vec3(-.76,.66,0.)));
 float litSide=.60+.21*smoothstep(-.06,.04,d)+.19*smoothstep(.31,.41,d);
 vec3 a=mix(c*vec3(.53,.55,.71)+vec3(.038,.04,.065),c*vec3(1.01,1.,.99),litSide*smoothstep(.3,.62,day));
 #ifdef GIANT
 if(cameraPosition.y>9.)discard;
 a=mix(vec3(.41,.38,.55),vec3(.69,.62,.74),smoothstep(-.75,.10,d));a=mix(a,vec3(1.,.76,.28),smoothstep(.39,.59,d));
 #endif
 #ifdef ROOM
 vec3 l=orb-p;
 float len=length(l);
 float inc=dot(N,normalize(l));
 float k=power*(1.-smoothstep(.12,6.,len))*(.23+.77*smoothstep(-.08,.12,inc))*mix(.16,1.,vis);
 float pool=0.;
 for(int i=0;i<4;i++){
  vec3 fl=vec3(-1.23+.82*float(i),1.195,-10.8)-p;
  pool+=lit[i]*max(.05,dot(N,normalize(fl)))*.31/(.32+dot(fl,fl));
 }
 vec2 ray=vec2(p.z+11.+.016*(p.x+5.45),p.y-3.65+.51*(p.x+5.45));
 float sunPatch=(1.-smoothstep(.59,.63,max(abs(ray.x),abs(ray.y))))*(1.-dusk)*step(-5.51,p.x);
 if(p.y<.1&&abs(p.z+10.8)<.59&&abs(p.x)>1.55)sunPatch=0.;
 vec3 shade=c*vec3(.73,.69,.84)+vec3(.008,.008,.04);
 float stepLight=opened*(1.-smoothstep(.4,2.8,abs(p.x-5.6)))*smoothstep(11.4,15.,-p.z)*(1.-smoothstep(1.,4.3,p.y))*.54;
 vec3 warmth=vec3(1.,.52,.15);
 float e=pool+k+stepLight;
 #ifdef MURAL
 float reveal=power*(1.-smoothstep(1.26,3.55,len));
 float spill=0.;
 for(int i=0;i<4;i++){
   vec2 beam=vec2(p.x-(.32+1.54*(float(i)-1.5)),(p.y-1.4)*.57);
   spill+=memory[i]*(1.-smoothstep(.16,1.43,length(beam)));
 }
 reveal=max(reveal,min(.66,.46*spill+.38*opened));
 a=mix(vec3(.204,.18,.294)+c*.049,c*vec3(1.08,1.,.91),reveal);
 #else
 a=shade*(.86-dusk*.51)+vec3(.038,.031,.03)*(1.-dusk)*max(0.,N.y);
 a=mix(a,vec3(.99,.69,.34)*(.83+.22*c),sunPatch*.90);
 a+=warmth*min(.82,e)*(.7+.3*c);
 #ifdef ECHO
 bool door=p.x>4.;
 float slot=(p.x-(door?5.6:.32))/(door?.491:1.54);
 int idx=int(clamp(floor(slot+2.),0.,3.));
 float glow=memory[idx];
 a=mix(vec3(.202,.175,.28)*(1.-.52*dusk)+vec3(.32,.18,.051)*k,
       mix(c,vec3(1.,.81,.32),.47)*(.94+.09*lit[idx]),glow);
 #endif
 if(p.z<-15.25&&p.x>3.)a=mix(a,c*vec3(1.10,.86,.65)*(.64+.45*max(N.y,0.)),.94);
 if(p.x< -5.42&&abs(p.z+11.)<.67&&abs(p.y-3.65)<.69)a=mix(a,(1.-dusk)*vec3(1.,.7,.32)+vec3(.14,.12,.19),.74);
 #endif
 #endif
 #ifdef ATMOS
 a=mix(vec3(.77,.84,.9),vec3(1.,.979,.91),smoothstep(-.25,.21,d));a=mix(a,vec3(.60,.83,.88),smoothstep(56.,215.,length(vViewPosition))*.7);
 #endif
 #ifdef PLAZA
 if(abs(p.x-6.)<1.58&&abs(p.z-15.)<1.58&&p.y<.01)discard;
 if(abs(p.y)<.008&&length(p.xz+vec2(0.,21.))>19.9){
 float rr=(length(p.xz+vec2(0.,21.))-20.)/1.4;
 float sep=abs(fract(rr+.5)-.5);
 float fw=max(fwidth(rr),.005);
 a*=1.-.33*(1.-smoothstep(.0,fw+.006,sep))*min(1.,.025/fw);
 }
 a=mix(a,vec3(.84,.86,.85),.35*smoothstep(20.,60.,length(vViewPosition)));
 #endif
 #if defined(PLAZA) || (defined(ROOM) && !defined(MURAL) && !defined(ECHO))
 // Fine mineral flecks fixed in stone space, fading before subpixel aliasing.
 vec3 grain=floor(p*64.+.03);
 vec3 hashV=fract(grain*.1031);
 hashV+=dot(hashV,hashV.yzx+33.33);
 float freckles=fract((hashV.x+hashV.y)*hashV.z);
 float mask=1.-smoothstep(3.,8.,length(vViewPosition));
 a*=1.+mask*((freckles-.5)*.036-.088*step(.983,freckles));
 #endif
 outgoingLight=pow(clamp(a,0.,1.),vec3(2.2));
 #include <opaque_fragment>`)
 }
 cache.set(type,m);return m
}
const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2),px=new T.Vector2()
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{img:{value:rt.texture},dep:{value:rt.depthTexture},px:{value:px}},
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D img,dep; uniform vec2 px;varying vec2 v;
 float depth(vec2 p){return .055/(1.-texture2D(dep,p).x*(1.-.055/420.));}
 void main(){
 float z=depth(v);vec3 c=pow(texture2D(img,v).rgb,vec3(.4545));
 if(z>410.)c=mix(vec3(.50,.83,.86),vec3(.08,.617,.733),v.y);
 float edge=0.,shade=0.,tone=0.;
 for(int j=0;j<4;j++){
 vec2 off=vec2(cos(1.5708*float(j)),sin(1.5708*float(j)))*px;
 float r=(depth(v+off)-z)/z;
 edge=max(edge,r);
 float q=(z-depth(v+off*3.5))/z;
 shade+=smoothstep(.005,.044,q)*(1.-smoothstep(.07,.23,q));
 tone=max(tone,length(c-pow(texture2D(img,v+off).rgb,vec3(.4545))));
 }
 float contour=smoothstep(.009,.048,edge)*.73+.29*smoothstep(.14,.44,tone);
 if(z<120.){
 c*=1.-shade*.037;
 c=mix(c,vec3(.14,.085,.17),min(.83,contour)*(1.-smoothstep(37.,72.,z)));
 }
 gl_FragColor=vec4(c,1.);
 }`})))
function resize(){
 const w=innerWidth,h=innerHeight,d=min(1.6,devicePixelRatio,1900/w)
 renderer.setPixelRatio(d);renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
 rt.setSize(Math.floor(w*d),Math.floor(h*d));px.set(1/rt.width,1/rt.height)
}
addEventListener('resize',resize);resize()
async function load(id){
 const b=Uint8Array.from(atob($(id).textContent),v=>v.charCodeAt(0));$(id).remove()
 return new GLTFLoader().parseAsync(b.buffer,'')
}
let medallion,flags,clouds,dust,world,hand,mixer,handModel,ball,giant,gate,lift,little,win,flames
const amber=new T.MeshBasicMaterial({color:0xffd03c})
const find=name=>world.getObjectByName(name)
function init([data,h]){
 world=data.scene;scene.add(world)
 giant=find('G01_Silk').parent;gate=find('Seal_Cut').parent;lift=find('Lift');little=find('LittleSun');win=find('Blue')
 medallion=find('SealMedallion');flags=find('Standards');clouds=find('Clouds')
 flames=[0,1,2,3].map(i=>find('Wick'+i))
 const shaft=new T.Mesh(new T.BoxGeometry(3.4,6.7,3.4),new T.MeshBasicMaterial({color:0x373452,side:T.BackSide}))
 shaft.position.set(6,-3.41,15);scene.add(shaft)
 for(let i=0;i<7;i++){
  const e=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(3.35,.12,3.35)),new T.LineBasicMaterial({color:0x998260}))
  e.position.set(6,-.42-i*.84,15);scene.add(e)
 }
 world.updateMatrixWorld(true)
 world.traverse(o=>{
  if(!o.isMesh)return
  const n=o.name,inside=o.getWorldPosition(new T.Vector3()).z<-3.2
  o.receiveShadow=true;o.castShadow=true
  if(n==='Solar'||n==='LittleSun'){o.material=amber;o.castShadow=false}
  else if(n==='Blue'||n==='Mist'){o.material=new T.MeshBasicMaterial({color:n==='Mist'?0xb5dfef:0x38b6d1});o.castShadow=false}
  else if(n.startsWith('Cloud')){o.material=ink('ATMOS');o.castShadow=false}
  else if(n==='Fresco'){o.material=ink('ROOM\n#define MURAL',o.material.map);o.castShadow=false}
  else if(n.startsWith('Fire')){o.material=new T.MeshBasicMaterial({vertexColors:true});o.castShadow=false}
  else if(n.startsWith('G01'))o.material=ink('GIANT')
  else if(n.startsWith('Echo')){o.material=ink('ROOM\n#define ECHO');o.castShadow=false}
  else if(inside||/^(Temple|Votive|Sanctum|Threshold|Seal|A06|A07|A09|A10|D04)/.test(n)){o.material=ink('ROOM');o.castShadow=!n.startsWith('Sanctum')}
  else{o.material=ink('PLAZA');o.castShadow=!/^(Promenade|Tower)/.test(n)}
 })
 // Pivot the woven standards together at the crossbars, including their fringes.
 const hang=new T.Group();hang.position.copy(V(0,-1.368,7.19))
 world.add(hang);hang.attach(flags);flags=hang
 dust=makeMotes()
 hand=new T.Group();handModel=h.scene;hand.add(handModel);cam.add(hand)
 mixer=new T.AnimationMixer(handModel);mixer.clipAction(h.animations[0]).play()
 handModel.traverse(o=>{
  if(!o.isMesh)return
  if(o.name==='BorrowedSun'){
   ball=o;o.material=new T.MeshBasicMaterial({color:0xffd13e})
  }else o.material=new T.MeshLambertMaterial({color:o.material.color,emissive:o.material.color.clone().multiplyScalar(.64)})
  o.frustumCulled=false
 })
 const sleeve=new T.Mesh(new T.CylinderGeometry(.056,.086,.65,40),new T.MeshLambertMaterial({color:0xffefcb,emissive:0xbdb294}))
 sleeve.position.y=-.494;handModel.getObjectByName('Sleeve').parent.add(sleeve)
 hand.scale.setScalar(.82)
 hand.rotation.set(.38,-.77,-.22)
 hand.visible=false
 reset()
 $('loading').hidden=true;document.body.dataset.ready='yes';requestAnimationFrame(tick)
}

const keys=new Set(),pointer=new T.Vector2(0,-.14),state={lights:[0,0,0,0],held:false,closed:false,door:0}
let yaw=0,pitch=0,clock=0,last=0,slot=0,playing=false,paused=false,progress=0,tween,drag,help=false,sound=false,ctx,transition=0,handT=0,lookAt,action,arriving=false
const marks=['广场','日晷','拱门','石室','借日','暗门']
const all=()=>state.lights.every(Boolean)
const holding=()=>state.held&&!state.closed
const inside=()=>cam.position.z< -4
function bell(hz){
 if(!sound)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.088,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+1.5);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+1.6)
}
$('audio').onclick=()=>{sound=!sound;ctx??=new AudioContext();ctx.resume();$('audio').textContent='声音 '+(sound?'开':'关');bell(440)}
function camera(p,t,f){
 cam.position.copy(V(...p));const d=V(...t).sub(cam.position).normalize()
 yaw=atan2(-d.x,-d.z);pitch=asin(d.y);cam.fov=f;orient()
}
function orient(){cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateProjectionMatrix();cam.updateMatrixWorld()}
function stop(){playing=paused=false;progress=0;tween=null}
function borrow(on){
 state.held=on;state.closed=false
 if(on){handT=.15;pointer.set(0,-.12);bell(523)}
 else{if(all())bell(783);handT=0}
}
function jump(i){
 stop();slot=i;transition=0;arriving=false;lift.position.y=-.2;borrow(false)
 camera(...views[i].slice(1))
 if(i===4)borrow(true)
 if(i===5){U.memory.value.set(1,1,1,1);state.lights.fill(1);state.door=1}
 buttonState()
}
function buttonState(){
 for(const b of $('controls').children)b.classList.toggle('active',+b.dataset.n===slot+1)
}
function reset(){
 U.memory.value.set(0,0,0,0);state.lights.fill(0);state.door=0;clock=0;jump(0);keys.clear()
 if(location.hash==='#rise'){history.replaceState(null,'',location.href.split('#')[0]);arriving=true;transition=1}
}
marks.forEach((n,i)=>{
 const b=document.createElement('button');b.dataset.n=i+1;b.textContent=n;b.title=(i+1)+'　'+views[i][0];b.onclick=()=>jump(i);$('controls').append(b)
})
const tour=[
 [0,...views[0].slice(1)],[4,[1,-14,1.78],[-12,-9,5],63],
 [9,[-3.3,-12.9,1.74],[-9,-9,2.95],62],
 [13,[-3.1,-9,1.75],[-5,-5,3.26],66],
 [18,[-1.6,-6.3,1.76],[.18,0,3.4],66],
 [22,[0,-2.35,1.7],[0,6,2.35],66],[25,[0,2,1.72],[0,9,2.1],66],
 [29,...views[3].slice(1)],[33,[-1,7.31,1.72],[-5.93,11,3.66],59],
 [35,[-1,7.31,1.72],[-5.93,11,3.66],59],[40,...views[4].slice(1)],
 [51,...views[4].slice(1)],[55,[1.1,8.24,1.67],[3,13,2.2],62],
 [60,[4.51,10.4,1.7],[5.61,15,1.81],62],[64,[5.6,14.43,1.7],[5.74,18,2.72],60],
 [67,[5.6,16.85,2.5],[6.6,18.85,3.72],64],[71,[6.44,18.63,3.63],[8.12,19.0,4.16],62]]
function run(){
 if(playing){paused=true;playing=false;return}
 if(paused){playing=true;paused=false;return}
 reset();playing=true
}
function animateRoute(dt){
 progress=min(71,progress+dt)
 let i=1;while(i<tour.length-1&&progress>tour[i][0])i++
 let [t,p,a,f]=tour[i-1],[t2,q,b,g]=tour[i],u=(progress-t)/(t2-t)
 const v=u*.66+.34*u*u*(3-2*u),mix=(x,y)=>x.map((n,j)=>lerp(n,y[j],v))
 camera(mix(p,q),mix(a,b),lerp(f,g,v))
 slot=progress<17?0:progress<26?2:progress<35?3:progress<53?4:5
 if(progress>35&&progress<53){
  if(!state.held)borrow(true)
  state.closed=progress>42.6&&progress<44
  pointer.set(progress<44?sin(progress*1.9)*.32:clamp((progress-48.15)*.159,-.46,.46),progress<44?.16:-.395)
  for(let i=0;i<4;i++)if(progress>45.3+i*1.9)ignite(i)
 }else if(state.held)borrow(false)
 if(progress>=71)playing=false
}
function ignite(i){
 if(state.lights[i])return
 state.lights[i]=1;bell([392,493.88,587.33,783.99][i])
}
function focusTable(){
 const [,p,a,f]=views[4]
 const from=cam.position.clone(),q=cam.quaternion.clone(),old=cam.fov
 camera(p,a,f)
 const to=cam.position.clone(),dest=cam.quaternion.clone()
 cam.position.copy(from);cam.quaternion.copy(q)
 tween={from,to,q,dest,t:0,old};slot=4;borrow(true)
}
function execute(){
 if(help||transition)return
 if(playing||paused)stop()
 const x=cam.position.x,y=-cam.position.z
 if(state.held){borrow(false);return}
 if(y>17.98&&state.door>.95){jump(0);return}
 if(inside()){
  if(all()&&state.door>.93&&x>3&&y>11){walkToExit();return}
  focusTable();return
 }
 if(x>=3.85&&x<=7.3&&y< -13.4&&y>-16.5){transition=.01;arriving=false;return}
 if(y< -3.55){if(slot===1)jump(0);else jump(2)}else jump(3)
}
function walkToExit(){playing=true;paused=false;progress=60}
const walk=(x,y)=>{
 if(y>14.41){
  if(state.door<.96||y>19.54)return false
  if(y<17.37)return abs(x-5.6)<.78
  const dx=7.02-x,dy=y-17.377,r=hypot(dx,dy)
  return r>.73&&r<2.12&&atan2(dy,dx)<1.32
 }
 if(y>4.3)return x>-5.1&&x<7.26&&!(abs(x)<2.83&&abs(y-10.8)<1.02)&&!(x<-3.66&&y>13.36)
 if(y> -1.85)return abs(x)<1.49
 if(hypot(x,y-21)>39.93||hypot(x,y-21)<22.67||abs(x)>21.6||y>1)return false
 if(hypot(x+5.86,y+1.84)<.8||hypot(x+4.74,y+1.68)<.64||hypot(x+5.07,y+2.45)<.54)return false
 if(x>4.18&&x<6.99&&y> -2.19)return false
 if(hypot(x+9,y+9.4)<5.22||hypot(x+6,y+18.58)<1.2||hypot(x+21,y+8.91)<1.24)return false
 if(x>4.18&&x<7.95&&abs(y+15)<2)return x<7.1&&abs(y+15)<1.06
 return true
}
function height(x,y){return y<15.32?1.71:1.71+.165*(y<17.377?(y-15.32)/.343:6+atan2(y-17.377,7.02-x)/.154)}
function move(dt){
 let a=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'))
 let b=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 if(!a&&!b)return
 stop();if(slot===1){jump(0);return}
 const x=cam.position.x,y=-cam.position.z,v=(keys.has('shift')?5.5:3.32)*dt/hypot(a,b)
 const X=x+v*(-sin(yaw)*a+cos(yaw)*b),Y=y+v*(cos(yaw)*a+sin(yaw)*b)
 const nx=walk(X,y)?X:x,ny=walk(nx,Y)?Y:y
 cam.position.set(nx,height(nx,ny),-ny)
 if(ny<4&&state.held)borrow(false)
 slot=ny< -4?0:ny<4?2:ny<9?3:ny>12&&nx>2?5:4
}
function showHelp(on){
 help=on;$('help').hidden=!help;keys.clear()
 if(help&&playing)run()
}
$('close').onclick=()=>showHelp(false);$('guide').onclick=()=>showHelp(true)
$('hide').onclick=()=>{$('hud').hidden=true}
$('tour').onclick=run;$('action').onclick=execute
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 if(k==='escape'){if(help)showHelp(false);else{if(transition)jump(0);stop();borrow(false);transition=0;arriving=false;lift.position.y=-.2};return}
 if(help)return
 keys.add(k)
 if(k==='h')$('hud').hidden=!$('hud').hidden
 if(k==='r')reset()
 if(k===' ')run()
 if(k==='e')execute()
 if(/^[1-6]$/.test(k))jump(+k-1)
})
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{keys.clear();drag=null;state.closed=false})
for(const [id,k] of [['forward','w'],['back','s']]){
 $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);keys.add(k)}
 $(id).onlostpointercapture=()=>keys.delete(k)
}
function cursor(e){pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)}
const ray=new T.Raycaster()
canvas.onpointerdown=e=>{
 if(help||transition)return
 if(playing||paused)stop()
 canvas.setPointerCapture(e.pointerId)
 if($('hud').hidden&&e.pointerType==='touch')$('hud').hidden=false
 if(state.held&&e.button===2){borrow(false);return}
 drag={x:e.clientX,y:e.clientY,dist:0}
 cursor(e)
 if(state.held){if(e.pointerType==='mouse')state.closed=true;return}
 ray.setFromCamera(pointer,cam)
 if(inside()&&ray.intersectObject(little).length){drag=null;focusTable()}
}
canvas.onpointermove=e=>{
 if(playing||paused||help)return
 if(state.held){cursor(e);return}
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.x=e.clientX;drag.y=e.clientY;drag.dist+=abs(dx)+abs(dy)
 yaw-=dx*.0042;pitch=clamp(pitch-dy*.0042,-1.35,1.35);orient()
}
canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;state.closed=false}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{if(!playing&&!transition&&!state.held){cam.fov=clamp(cam.fov+e.deltaY*.036,39,85);orient()}}

function ui(){
 const x=cam.position.x,y=-cam.position.z
 const count=state.lights.filter(Boolean).length
 $('title').textContent=inside()?'借日之室':y>-.4?'翼日门廊':'曝晒广场'
 $('count').hidden=!inside();$('count').textContent='灯　'+'◆'.repeat(count)+'◇'.repeat(4-count)
 $('tour').textContent=playing?'Ⅱ　暂停漫游':paused?'▶　继续漫游':'▶　自动漫游'
 $('bar').style.width=(100*progress/71)+'%'
 buttonState()
 let a='',hint='拖动环顾　·　WASD 行走　·　空格漫游'
 if(transition)hint=arriving?'升降台正在抵达广场':'正在返回空中花园 · Esc 取消'
 else if(playing||paused)hint=paused?'空格继续　·　移动接管':'自动漫游　·　空格暂停'
 else if(inside()){
  if(state.held){a='归还太阳　E';hint=state.closed?'松开手掌，唤回光亮':all()?'四灯已明，归还太阳开启暗门':'移向灯芯点亮油灯　·　上移照亮壁画　·　按住握暗'}
  else if(all()){
   if(y>17.98){a='回到广场　E';hint='第五层行程完成'}
   else if(x>3&&y>11){a='沿旋阶上行　E';hint='门后有光'}
   else hint='四灯长明　·　向右侧的暗门走去'
  }else{a='借取太阳　E';hint='点击小窗中的太阳，或按 E 借日'}
 }else if(y< -13.4&&x>4.45&&x<7.3&&y>-16.5){a='返回空中花园　E';hint='走出升降台前往翼日拱门'}
 else if(slot===1){a='回到地面　E';hint='俯瞰日晷和巨手的影子'}
 else if(y>=-3.55){a='进入石室　E';hint='沿拱门继续前行'}
 else if(y> -10){a='前往拱门　E';hint='沿石墙寻找金色翼日'}
 $('action').hidden=!a;$('action').textContent=a;$('hint').textContent=hint
}
let prevUI=''
function tick(ms){
 requestAnimationFrame(tick)
 if(help){last=ms;return}
 const dt=min(.10,(ms-last)/1000);last=ms
 if(!paused)clock+=dt
 if(playing)animateRoute(dt)
 else if(transition){
  transition+=dt*(arriving?-.42:.54)
  if(arriving){cam.position.set(6,1.73,15);pitch=.15;yaw=1.51;orient()}
  else cam.position.lerp(V(6,-15,1.75),min(1,dt*7))
  const sink=5.7*clamp(transition,0,1)**1.65
  lift.position.y=-.2-sink;cam.position.y=1.73-sink
  $('hud').style.backgroundColor='rgba(28,23,46,'+clamp(transition*2-1,0,1)+')'
  if(transition<=0){transition=0;arriving=false;lift.position.y=-.2}
  if(transition>=1&&!arriving){transition=0;location.href='相邻楼层/index.html'}
 }else if(tween){
  const t=tween;t.t=min(1,t.t+dt*.96)
  const f=t.t*t.t*(3-2*t.t)
  cam.position.lerpVectors(t.from,t.to,f);cam.quaternion.slerpQuaternions(t.q,t.dest,f);cam.fov=lerp(t.old,62,f);cam.updateProjectionMatrix()
  if(t.t>=1)tween=null
 }else if(!paused)move(dt)
 if(!transition)$('hud').style.backgroundColor=''
 cam.updateMatrixWorld()
 const inRoom=inside()
 flags.rotation.x=-.043-.026*sin(clock*1.66)-.015*sin(clock*2.84+.4)
 clouds.position.x=3.8*sin(.055*clock)
 dust.visible=inRoom
 dust.material.uniforms.time.value=clock
 giant.position.x=slot===1?-35:-23
 giant.position.z=slot===1?8.7:14.9+sin(clock*.404)*6.8
 giant.rotation.y=slot===1?.40:1.52+.115*sin(clock*.404+.75)
 sun.shadow.autoUpdate=!inRoom
 sun.shadow.needsUpdate=!inRoom
 hand.visible=state.held
 little.visible=!state.held
 win.material.color.setHex(state.held?0x494777:0x30b6ce)
 U.dusk.value=state.held?1:0
 light.intensity=0
 if(state.held){
  handT=lerp(handT,state.closed?3.32:1.55,min(1,dt*10))
  mixer.setTime(handT)
  const X=clamp(pointer.x,-.86,.84),Y=clamp(pointer.y,-.78,.74)
  
  hand.position.set(0,0,-.445)
  hand.updateMatrixWorld(true)
  const off=cam.worldToLocal(ball.getWorldPosition(new T.Vector3()))
  const radius=-off.z*Math.tan(cam.fov*PI/360)
  hand.position.x=X*radius*cam.aspect-off.x
  hand.position.y=Y*radius-off.y
  hand.updateMatrixWorld(true)
  const aim=new T.Vector3(X,Y,.4).unproject(cam).sub(cam.position).normalize()
  let t=clamp((-10.8-cam.position.z)/min(-.15,aim.z),.5,6)
  if(Y>-.06)t+=min(3.48,(Y+.06)*12)
  light.position.copy(cam.position).addScaledVector(aim,t)
  light.position.y=clamp(light.position.y,1.33,5.5)
  light.position.z=clamp(light.position.z,-14,-6)
  light.position.x=clamp(light.position.x,-4.9,7)
  if(holding()&&!tween&&!playing&&!paused){
   for(let i=0;i<4;i++){
    const q=V(-1.23+i*.82,10.8,1.12).project(cam)
    if(hypot((X-q.x)*cam.aspect,Y-q.y)<.133&&q.z<1)ignite(i)
   }
  }
 }
 U.power.value=holding()?1:0
 light.shadow.needsUpdate=holding()
 for(let i=0;i<4;i++){
  const pulse=1+.085*sin(10*clock+i)+.073*sin(17*clock+2*i)
  flames[i].visible=!!state.lights[i]
  flames[i].scale.y=pulse;flames[i].position.y=.108*(1-pulse)
  if(!paused)U.memory.value.setComponent(i,min(state.lights[i],U.memory.value.getComponent(i)+dt*1.55))
  U.lit.value.setComponent(i,state.lights[i]*pulse)
 }
 if(!paused)state.door=clamp(state.door+dt*(all()&&!state.held?.57:-.75),0,1)
 const f=state.door**2*(3-2*state.door)
 gate.position.y=3.49*f;gate.scale.y=1-.79*f;U.opened.value=f
 medallion.position.y=gate.position.y;medallion.scale.y=gate.scale.y
 const sig=[inRoom,slot,playing,paused,transition,cam.position.x>3,cam.position.x>4.45,cam.position.z,state.held,state.closed,state.lights.join(''),state.door,progress].join('|')
 if(sig!==prevUI){ui();prevUI=sig}
 renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,ortho)
}
Promise.all([load('scene'),load('hand')]).then(init).catch(e=>{console.error(e);$('loading').innerText='载入失败 · '+e.message})


// Warm dust follows the window beam, with a smaller moving pool around the borrowed sun.
function makeMotes(){
 const geo=new T.BufferGeometry(),pts=[]
 let seed=581
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<710;j++){
  if(j<210){
   const u=rand()*6.46
   pts.push(-5.39+u,3.65-.51*u+(rand()-.5)*1.18,-11+(rand()-.5)*1.21)
  }else pts.push(rand()*10-5,.37+rand()*5,-9.64-rand()*4.86)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 const material=new T.ShaderMaterial({
  uniforms:{...U,time:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float time,power,dusk;uniform vec3 orb;uniform vec4 lit;
   varying float opacity;
   void main(){
    vec3 p=position;
    float n=dot(position,vec3(13.,17.,43.));
    p+=vec3(.081*sin(n+.57*time),.12*cos(n+time*.52),.093*sin(2.*n+.43*time));
    float ray=max(abs(p.z+11.),abs(p.y-3.65+.51*(p.x+5.45)));
    float exposure=(1.-dusk)*(1.-smoothstep(.43,.69,ray))*.54;
    exposure+=power*.76*(1.-smoothstep(.23,2.01,length(p-orb)));
    for(int i=0;i<4;i++){
     vec3 u=p-vec3(-1.23+.82*float(i),1.46,-10.8);
     exposure+=lit[i]*.33*(1.-smoothstep(.07,.85,length(u)));
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    opacity=exposure*(.56+.42*sin(n+time*.74))*smoothstep(.45,1.3,-eye.z);
    gl_PointSize=clamp((15.+6.*sin(n))/max(1.,-eye.z),1.,4.7);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying float opacity;
   void main(){
    float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.56,.155,opacity*(1.-smoothstep(.08,.5,r)));
   }`
 })
 const obj=new T.Points(geo,material)
 scene.add(obj)
 return obj
}
