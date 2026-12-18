import * as T from 'three'
import {decorate} from './detail.js'
import {sights} from './closeups.js'
import {workshop} from './game.js'
import views from './views.json'
const $=id=>document.getElementById(id),V=(x,y,z)=>new T.Vector3(x,z,-y), clamp=T.MathUtils.clamp,{sin,cos,atan2,hypot,PI,abs}=Math
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.09,550),renderer=new T.WebGLRenderer({antialias:false,powerPreference:"high-performance"})
document.body.prepend(renderer.domElement)
const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const post=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
import {uniforms,rig,vertexShader,waterShader} from './motion.js'
const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms,vertexShader,
fragmentShader:`varying vec3 col,norm,point;varying float depth,water;
uniform float time,flash;

void main(){
vec3 n=normalize(norm);float d=dot(n,normalize(vec3(-.56,.85,.45)));vec3 c=pow(max(col,vec3(.00001)),vec3(1./2.2));
#ifdef WEAVER
// Encode focus by eye distance. Hands retain their volume as they reach toward the camera.
float range=distance(cameraPosition,point);
float farMix=smoothstep(70.,190.,range);
float nearHand=step(.5,MASK)*(1.-farMix);
float high=smoothstep(-16.,45.,point.y);
float light=mix(smoothstep(-.45,.68,d),smoothstep(-.13,.19,d),.6*nearHand);
float relief=MASK<.2?.132:MASK<.5?.26:.32;
c*=.85+relief*(light-.45);
c+=vec3(.021,.025,.028)*high;

float fog=.084+.20*farMix+.72*(1.-smoothstep(-46.,19.,point.y));
c=mix(c,mix(vec3(.44,.74,.76),vec3(.68,.83,.79),high),fog);
float focus=MASK>.5?.32+.08*farMix:MASK<.2?.48+.2*farMix:.31+.03*farMix;
gl_FragColor=vec4(c,focus);
#else
#ifdef CLOUDS
 vec3 cw=mix(vec3(.77,.838,.872),vec3(1.,.986,.91),smoothstep(-.21,.19,d));
 gl_FragColor=vec4(mix(cw,vec3(.54,.80,.84),smoothstep(50.,220.,depth)*.43),.315);return;
#endif
#ifdef FLOOR
 if(abs(point.x-37.)<1.58&&abs(point.z-1.)<1.58&&point.y>-.09)discard;
#endif
float facing=max(n.y,0.);float inward=1.-smoothstep(26.,31.,length(point.xz));
float interior=dot(n,normalize(vec3(-point.x-3.,13.,-point.z+4.)));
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
const platform=mat.clone();platform.uniforms=uniforms;platform.defines={LIFT:1}
const cloudMat=mat.clone();cloudMat.uniforms=uniforms;cloudMat.defines={CLOUDS:1}
const floorMat=mat.clone();floorMat.uniforms=uniforms;floorMat.defines={FLOOR:1}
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
 float radius=sky?7.5:mix(1.5,6.8,smoothstep(.31,.7,src.a));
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
 if(doc.meshes[n.mesh].name==='Citizen2'&&Math.abs(n.translation[0]-30.584)<.01)continue
 let zone=n.name.split('_')[0],key=zone+n.mesh
 if(!groups.has(key))groups.set(key,{zone,name:doc.meshes[n.mesh].name,g:geos[n.mesh],items:[]})
 let {g,items}=groups.get(key),M=new T.Matrix4().compose(new T.Vector3(...n.translation),new T.Quaternion(...n.rotation),new T.Vector3(...n.scale))
 items.push([M,g.boundingSphere.clone().applyMatrix4(M)])
}
for(let {zone,name,g,items} of groups.values()){
 let material=name==='Giant'?face:name==='Hands'?hands:name==='Pillar'?robe:name==='Lift'?platform:name==='Cloud'?cloudMat:name==='Promenade'?floorMat:mat
 let o=new T.InstancedMesh(g,material,items.length);o.name=name;o.frustumCulled=false;scene.add(o);batches.push({zone,o,items})
}
let dirty=true,keys=new Set(),pos=[0,0,0],heading=0,pitch=0,viewIndex=0,free=false,auto=false,travel=0,prev=0
const fr=new T.Frustum(),mat4=new T.Matrix4()
function draw(){
 cam.position.copy(V(...pos));cam.position.y+=shake;cam.rotation.order='YXZ';cam.rotation.set(clamp(pitch,-1.48,1.48),-heading,0)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 fr.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 let inCourt=hypot(pos[0],pos[1])<29.35
 for(let {zone,o,items} of batches){
  o.visible=!(inCourt&&pos[1]>-16&&['Titan','Horizon'].includes(zone))
  if(!o.visible)continue
  let j=0;for(let [m,s] of items)if(o.name==='Lift'||o.name==='A06'||fr.intersectsSphere(s))o.setMatrixAt(j++,m)
  o.count=j;o.instanceMatrix.needsUpdate=true
 }
 renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(post,quadCam)
 game.draw()
 label()
 let zoneText='BABEL　 /　03 '+(inCourt?'B':'A')+'　·　雕刻与锻造'
 let title=macro>=0?'细看 · '+sights[macro][0]:inCourt?'永恒锻造厂':'塔外雕刻长廊'
 if($('zone').textContent!==zoneText)$('zone').textContent=zoneText
 if($('title').textContent!==title)$('title').textContent=title
 dirty=false
}
function resize(){let d=Math.min(Math.max(1,devicePixelRatio),1680/innerWidth,1040/innerHeight)
 renderer.setPixelRatio(d);renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight
 let w=renderer.domElement.width,h=renderer.domElement.height;target.setSize(w,h);px.set(1/w,1/h);dirty=true}
addEventListener('resize',resize);resize()
function aim(q){let dx=q[0]-pos[0],dy=q[1]-pos[1];heading=atan2(dx,dy);pitch=atan2(q[2]-pos[2],hypot(dx,dy))}
function mark(i){Array.from($('views').children).forEach((b,k)=>b.classList.toggle('on',k===i))}
function stop(){auto=false;dirty=true;$('play').textContent='▷　自动漫游'}
function go(i){
 leaveMacro()
 game.close();game.stopRoute();moveTouch=0
 finish();stop();keys.clear();free=i===3||i===1;travel=0;viewIndex=i;const [_,title,p,q,f]=views[i]
 pos=[...p];cam.fov=f;aim(q);mark(i);dirty=true
}
views.forEach(([label,title],i)=>{let b=document.createElement('button');b.textContent=label;b.title=title;b.onclick=()=>go(i);$('views').appendChild(b)})
import {sound} from './sound.js'
import {can,floor,along,total,ringStart} from './route.mjs'
const S=sound(),U=uniforms,canvas=renderer.domElement,panel=$('action')
let motion=true,clock=0,shake=0,action=null,drag=null,moveTouch=0
const ease=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
const flecks=new T.InstancedMesh(new T.OctahedronGeometry(.086),new T.MeshBasicMaterial({color:0xffbd25}),48)
const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshBasicMaterial({color:0xf6e4c6}),24)
for(let o of [flecks,chips]){o.frustumCulled=false;scene.add(o)}
const details=decorate(scene,S,U)
let macro=-1,priorView=null,stoneOffset=0,hit=false,blow=false
function leaveMacro(){
 if(macro<0)return
 ;[pos,heading,pitch,cam.fov,free]=priorView
 macro=-1;dirty=true
 $('macros').hidden=true;$('views').hidden=false;$('lens').textContent='近看'
 document.body.classList.remove('closeup')
}
function focusDetail(i){
 if(game.active||action)return
 stop();keys.clear();moveTouch=0;game.stopRoute()
 if(macro<0)priorView=[[...pos],heading,pitch,cam.fov,free]
 macro=i;free=true;pos=[...sights[i][1]];cam.fov=sights[i][3];aim(sights[i][2])
 $('views').hidden=true;$('macros').hidden=false;$('lens').textContent='返回'
 document.body.classList.add('closeup')
 Array.from($('macros').children).forEach((b,k)=>b.classList.toggle('on',k===i))
 details.replay(i)
 if(i===0)stoneOffset=clock-2.28
 if(i===4)rest=clock-2.5
 if(i===1||i===7)carryPhase=0
 dirty=true
}
sights.forEach(([title],i)=>{let b=document.createElement('button');b.textContent=title;b.onclick=()=>focusDetail(i);$('macros').append(b)})
$('lens').onclick=()=>macro>=0?leaveMacro():focusDetail(viewIndex)
let hammer=null,hammerPrev=-1,rest=0,carryPhase=0,heldCargo=false
const game=workshop({
 renderer,cam,S,
 read:()=>({pos:[...pos],h:heading,p:pitch,f:cam.fov,free,auto,action}),
 stand:()=>{land();keys.clear();moveTouch=0;mark(-1);dirty=true},
 place:(p,q,f,t=1)=>{
  pos=[...p];const h=heading,a=pitch;aim(q)
  heading=h+t*atan2(sin(heading-h),cos(heading-h));pitch=a+t*(pitch-a);cam.fov=f;dirty=true
 },
 restore:o=>{pos=o.pos;pitch=o.p;heading=o.h;cam.fov=o.f;keys.clear();drag=null;shake=0;dirty=true;label()},
 impact:t=>{if(t===null){rest=clock;hammerPrev=-1}hammer=t},
 redraw:()=>dirty=true
})
function animate(dt){
 clock+=dt
 let f=(clock-rest)%12,t=(clock-stoneOffset)%9,k=f-3.7,g=t-3.12
 U.time.value=clock
 U.strike.value=ease(2.63,3.71,f)**2*(1-ease(4.6,11.2,f))
 if(hammer!==null){
  U.strike.value=ease(0,.73,hammer)**2*(1-ease(.98,1.87,hammer))
  k=hammer-.73
 }
 U.blow.value=ease(1.7,3.12,t)**2*(1-ease(3.49,8.9,t))
 // Resume from the current loaded height after a manual lift, without snapping.
 if(game.job===0)heldCargo=true
 else{
  if(heldCargo)carryPhase=2*PI-Math.acos(clamp(1-2*U.carry.value,-1,1))
  heldCargo=false;carryPhase=(carryPhase+dt*.676)%(2*PI)
  U.carry.value=.5-.5*cos(carryPhase)
 }
 U.flash.value=k<0?0:Math.exp(-6*k)
 let r=hypot(pos[0],pos[1])
 hit=k>=0&&(hammer===null?k<dt:hammerPrev<.73);blow=g>=0&&g<dt
 if(hit)S.impact(clamp(1-r/36,.05,1)*(1-.73*ease(28,33,r)))
 hammerPrev=hammer??-1
 if(g>=0&&g<dt&&r>30)S.chisel(.58)
 shake=(r<29&&k>0&&k<.58)?sin(k*71)*.067*Math.exp(-6*k):0
 for(let [o,v] of [[flecks,k],[chips,g]]){
 o.visible=v>=0&&v<(o===flecks?.69:2.2)
 if(!o.visible)continue
 let m=new T.Matrix4()
 for(let i=0;i<o.instanceMatrix.count;i++){
 let a=i*2.4,b=1+i%9*.31
 if(o===flecks){
 m.makeScale(.46,1.0,.54).setPosition((1.27+v*b*2)*cos(a),5.12+v*(b+1.12)-9*v*v,(1.06+v*b*2)*sin(a))
 }else{
 m.makeScale(.34*b,.46*b,.52*b).setPosition(57.6+v*b*4*cos(a),17+v*b*2-19*v*v,151.5+v*b*5*sin(a))
 }
 o.setMatrixAt(i,m)
 }
 o.instanceMatrix.needsUpdate=true
 }
}
function label(){
 const [x,y]=pos,r=hypot(x,y),a=atan2(x,-y)
 let k=free||auto||game.walking||game.active?'':game.verb?'job':y>26.05&&abs(x)<.86?'up':y> -2.47&&x>35?'down':r<24&&r>8?'hit':r>34&&r<41&&a>.13?'stone':''
 panel.hidden=!k&&!action
 panel.dataset.key=k
 let v=action?'返回第三层':({job:game.verb,up:'升往空中花园',down:'降往居住层',hit:'启动锻锤',stone:'观看巨人凿石'})[k]||''
 if($('verb').textContent!==v)$('verb').textContent=v
}
function finish(){
 if(action){pos=action.pos;heading=action.h;pitch=action.p;cam.fov=action.f;action=null}
 U.hoist.value=0;dirty=true
}
function trigger(){
 if(action){finish();return}
 if(game.walking){game.stopRoute();return}
 if(game.take())return
 label()
 let k=panel.dataset.key
 if(!k||auto)return
 keys.clear();if(!motion&&(k==="hit"||k==="stone")){motion=true;motionLabel()}
 if(k==='hit'||k==='stone'){
 aim(k==='hit'?[0,0,6.35]:[106,-212,54])
 if(k==='hit')rest=clock-2.1;else stoneOffset=clock-1.18;cam.fov=k==='hit'?74:60;return
 }
 action={pos:[...pos],h:heading,p:pitch,f:cam.fov,k,t:0}
 U.liftY.value=k==='up'?-27.63:1
 S.rope()
}
panel.onclick=trigger
function travelLift(dt){
 action.t+=dt
 let up=action.k==='up',p=ease(0,1.85,action.t)
 U.hoist.value=p*(up?3.39:-3.58)
 pos=[...action.pos];pos[2]+=U.hoist.value
 pitch=action.p*(1-p)+p*(up?.73:.19)
 $('veil').style.opacity=ease(1.11,2.02,action.t)
 if(action.t>2.15){
 const f=up?'第四层':'第二层'
 finish();$('veil').style.opacity=0
 location.href='相邻楼层/'+f+'.html'
 }
}
function tour(){
 let [x,y]=along(travel),r=hypot(x,y)
 pos=[x,y,floor(x,y)+1.66]
 let [u,v]=along(travel+3.46)
 let face=(X,Y,Z,f)=>{
 let d=atan2(X-x,Y-y)-heading
 heading+=atan2(sin(d),cos(d))*f
 pitch+=(atan2(Z-pos[2],hypot(X-x,Y-y))-pitch)*f
 }
 aim([u,v,floor(u,v)+1.91])
 if(travel<49){
 face(55,-180,46,1-ease(2,19,travel))
 face(18,-28,4.2,ease(26,31,travel)*(1-ease(35,45,travel))*.84)
 }
 if(travel>46&&travel<72)face(0,-29,10,ease(46,54,travel)*(1-ease(55,64,travel)))
 if(travel>55&&travel<ringStart)face(0,0,7.95,ease(56,68,travel)*(1-ease(95,104,travel))*.88)
 if(travel>=ringStart-2){
 const d=travel-ringStart
 face(0,0,6.64,ease(0,7,d)*(1-ease(138,151,d))*(.53+.3*sin(d*.13)))
 face(0,29,6.4,ease(148,156,d))
 }
 cam.fov=74
 if(travel>total-6.8){
 const t=ease(total-6.8,total-.16,travel)
 heading+=atan2(sin(PI-heading),cos(PI-heading))*t
 pitch=pitch*(1-t)+.12*t
 }
 if(travel>=total){aim([0,0,7.44]);stop();travel=0}
}
function startTour(){
 leaveMacro()
 game.stopRoute();moveTouch=0
 if(auto){stop();$('play').textContent='▷　继续漫游';return}
 finish();keys.clear();auto=true;free=false;$('play').textContent='Ⅱ　暂停漫游';mark(-1);tour()
}
function motionLabel(){$('motion').textContent=motion?'动态开':'动态关'}
$('play').onclick=startTour;$('reset').onclick=()=>go(0)
$('audio').onclick=()=>{let on=S.toggle();$('audio').textContent=on?'声音开':'声音关';$('audio').setAttribute('aria-pressed',on)}
$('motion').onclick=()=>{motion=!motion;motionLabel();if(!motion)shake=0;dirty=true}
function hide(){document.body.classList.toggle('hide')}
$('restore').onclick=$('hide').onclick=hide
canvas.onpointerdown=e=>{game.stopRoute();stop();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onpointermove=e=>{if(!drag)return;if(game.active){game.turn(e.clientX-drag[0]);drag=[e.clientX,e.clientY];return}heading-=(e.clientX-drag[0])*.004;pitch=clamp(pitch+(e.clientY-drag[1])*.004,-1.48,1.48);drag=[e.clientX,e.clientY];dirty=true}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.onwheel=e=>{if(game.active)return;game.stopRoute();stop();cam.fov=clamp(cam.fov+e.deltaY*.032,33,97);dirty=true}
function land(){
 leaveMacro()
 game.stopRoute();stop();travel=0
 if(free){free=false;pos=viewIndex===1?[34.15,-14.25,floor(34.15,-14.25)+1.66]:[0,-24.81,4.07];aim(viewIndex===1?[21,-31,5.3]:[0,0,7.9]);cam.fov=74}
}
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(!game.active&&e.code==='KeyF'){$('lens').click();return}
 if(macro>=0){
  if(e.code==='Escape'||e.code==='KeyE'){leaveMacro();return}
  if(e.code==='KeyR'){focusDetail(macro);return}
  if(/^Digit[1-9]$/.test(e.code)){focusDetail(+e.code.slice(-1)-1);return}
  if(e.code==='KeyG')leaveMacro()
 }
 if(game.key(e))return
 if(e.code==='KeyH')hide()
 if(e.code==='KeyE')trigger()
 if(e.code==='Escape')finish()
 if(e.code==='Space'){e.preventDefault();startTour()}
 if(e.code==='KeyR')go(viewIndex)
 if(/^Digit[1-6]$/.test(e.code))go(+e.key-1)
 if(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){land();keys.add(e.code)}
})
addEventListener('keyup',e=>{keys.delete(e.code);game.keyup(e)});addEventListener('blur',()=>{keys.clear();moveTouch=0})
for(let b of document.querySelectorAll('#pad button')){
 b.onpointerdown=e=>{land();b.setPointerCapture(e.pointerId);moveTouch=+b.dataset.v}
 b.onpointercancel=b.onpointerup=()=>moveTouch=0
}
function tick(t){
 const dt=Math.min(.18,(t-prev)*.001);prev=t
 if(document.hidden){requestAnimationFrame(tick);return}
 hit=false;blow=false;game.tick(dt)
 if(motion||game.active){animate(motion?dt:0);dirty=true}
 if(action){travelLift(dt);dirty=true}else $('veil').style.opacity=0
 if(auto){
  let speed=travel>ringStart?4.36:3.08
  if(travel>total-7)speed=1.97
  if(travel<76&&travel+speed*dt>=76&&motion)rest=clock-2.43
  if(travel>=76&&travel<79.4)speed=1.22
  travel=Math.min(total,travel+dt*speed);tour();dirty=true
 }
 if((keys.size||moveTouch)&&!action&&!game.active){
 let k=(a,b)=>Number(keys.has(a)||keys.has(b)),f=k('KeyW','ArrowUp')-k('KeyS','ArrowDown')+moveTouch,s=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),v=dt*3.9/Math.max(1,hypot(f,s))
 let [x,y]=pos,a=x+(sin(heading)*f+cos(heading)*s)*v,b=y+(cos(heading)*f-sin(heading)*s)*v
 if(can(a,b)){x=a;y=b}else if(can(a,y))x=a;else if(can(x,b))y=b
 pos=[x,y,floor(x,y)+1.66];dirty=true
 }
 if(dirty){details.update(motion?dt:0,pos,hit,blow,game);draw()}
 requestAnimationFrame(tick)
}
go(0)
if(location.hash==='#exit'){
 pos=[0,27.45,4.07];aim([0,0,6.5]);viewIndex=5;mark(-1)
}
animate(0);details.update(0,pos,false,false,game);draw();$('load').remove();requestAnimationFrame(tick)
