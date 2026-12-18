/*AIR*/
let auto=false,held=new Set(),touch=null,toastTime=0
const path=info.map(v),dist=[0],clip=(n,a,b)=>Math.min(b,Math.max(a,n)),lerp=(a,b,t)=>a+(b-a)*t
for(let i=1;i<path.length;i++)dist.push(dist.at(-1)+path[i].distanceTo(path[i-1]))
const end=dist.at(-1)
function point(t){
 t=clip(t,0,end)
 let i=1;while(i<dist.length-1&&dist[i]<t)i++
 return path[i-1].clone().lerp(path[i],(t-dist[i-1])/Math.max(.00001,dist[i]-dist[i-1]))
}
let at=2.1,turn=0,pitch=0,zoom=1,arch=false
const angle=d=>Math.atan2(d.x,d.z)
function routeYaw(){
 const u=point(at+4).sub(point(at-1))
 return at<10?lerp(-.024,angle(u),clip((at-3)/7,0,1)):angle(u)
}
/*HERO*/
function place(){
 if(follow&&!arch)orbit();else{spriteState.on.value=0
 let pos=point(at)
 pos.y=(point(at-.32).y+point(at+.32).y)/2+1.67
 if(arch)pos.set(47.25,2.12,13.8)
 cam.position.copy(pos)
 let a=routeYaw(),y=.125-.089*clip((12-at)/9,0,1)
 if(arch){a=.373;y=.055}
 a+=turn;y=clip(y+pitch,-1.26,1.26)
 cam.lookAt(pos.clone().add(new T.Vector3(Math.sin(a)*Math.cos(y),Math.sin(y),Math.cos(a)*Math.cos(y))))
 cam.fov=clip(60/zoom+Math.max(0,1-cam.aspect)*48,30,102)
 }
 cam.updateProjectionMatrix()
 $('fill').style.width=(at/end*100)+'%'
 $('meter').textContent=Math.floor(at)+' / '+Math.round(end)+' m'
 $('name').textContent=arch?'拱廊内侧':at<11?'塔外观景台':at<dist[712]?'环塔长阶':'升降台入口'
}
function toast(msg){$('notice').textContent=msg;$('notice').classList.add('show');clearTimeout(toastTime);toastTime=setTimeout(()=>$('notice').classList.remove('show'),1800)}
function updateReverse(){
 const label=Math.cos(turn)*facing<0?'看背面':'看正面'
 if($('reverse').textContent!==label)$('reverse').textContent=label
}
function sync(){
 $('mode').textContent=follow?'第一人称':'跟随旅人'
 $('reverse').hidden=!follow||arch
 updateReverse()
 $('pillars').classList.toggle('on',arch)
 $('walkText').textContent=auto?'停下':at>=end-.01?'返回起点':'沿阶漫游'
 $('pause').textContent=playing?'Ⅱ':'▶'
 $('pause').setAttribute('aria-label',playing?'暂停':'播放')
}
function center(){pitch=turn=0;zoom=1}
function stop(){auto=false;sync()}
function home(){at=2.1;facing=1;stride=0;walking=false;arch=false;center();stop()}
$('home').onclick=home
$('mode').onclick=()=>{arch=false;follow=!follow;center();sync()}
$('reverse').onclick=()=>{const reverse=Math.cos(turn)>0;center();turn=reverse?Math.PI:0;sync()}
$('pause').onclick=()=>{playing=!playing;sync()}
$('pillars').onclick=()=>{arch=!arch;center();stop()}
$('walk').onclick=()=>{
 if(at>=end-.01){home();return}
 auto=!auto;if(auto){arch=false;playing=true;if(!follow)center()}sync()
}
const cvs=rend.domElement
cvs.onpointerdown=e=>{cvs.setPointerCapture(e.pointerId);touch=[e.clientX,e.clientY]}
cvs.onpointermove=e=>{
 if(!touch)return
 const k=cam.fov*.01745/innerHeight
 turn-=(e.clientX-touch[0])*k;pitch=clip(pitch+(e.clientY-touch[1])*k,-1.24,1.12)
 touch=[e.clientX,e.clientY];sync()
}
cvs.onlostpointercapture=cvs.onpointercancel=()=>touch=null
cvs.onwheel=e=>{e.preventDefault();zoom=clip(zoom*Math.exp(-.0012*e.deltaY),.79,1.75)}
function down(k){
 if(['KeyW','KeyS','ArrowUp','ArrowDown'].includes(k)){if(arch){arch=false;center()}stop()}held.add(k)
}
for(let [id,k] of [['back','KeyS'],['next','KeyW']]){
 let b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);down(k)}
 b.onlostpointercapture=b.onpointercancel=()=>held.delete(k)
}
onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Space'){e.preventDefault();$('pause').click()}
 else if(e.code==='KeyV')$('mode').click()
 else if(e.code==='KeyH')document.body.classList.toggle('hide')
 else if(e.code==='KeyR')home()
 else if(e.code==='Escape'){document.body.classList.remove('hide');arch=false;center();stop()}
 else down(e.code)
}
onkeyup=e=>held.delete(e.code)
onblur=()=>{held.clear();touch=null}
const focus=v([28,-36,21])
sun.position.copy(focus).addScaledVector(light,270);sun.lookAt(focus);sun.updateProjectionMatrix();sun.updateMatrixWorld();sp.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse)
function resize(){
 let sc=Math.min(devicePixelRatio,1.5,2048/innerWidth,1400/innerHeight);rend.setPixelRatio(sc);rend.setSize(innerWidth,innerHeight,false)
 stage.setSize(Math.floor(innerWidth*sc),Math.floor(innerHeight*sc))
 ink.uniforms.px.value.set(.88/stage.width,.88/stage.height);cam.aspect=innerWidth/innerHeight;place()
}
function draw(){
 place()
 figure.visible=false;skyline.visible=false;swifts.visible=false;skyPanel.visible=false;scene.overrideMaterial=depthMat;rend.setRenderTarget(shadow);rend.render(scene,sun);scene.overrideMaterial=null
 figure.visible=spriteState.on.value>.5;cam.updateMatrixWorld();setAir();skyline.visible=true;swifts.visible=true;flockMat.uniforms.vh.value=stage.height;skyPanel.visible=true
 rend.setClearColor(new T.Color(.385,.65,.71));rend.setRenderTarget(stage);rend.render(scene,cam);rend.setRenderTarget(null);rend.render(screen,quad)
}
function tick(t){
 let dt=clip((t-previous)/1000,0,.18);previous=t
 if(playing){airTime+=dt;sec=(sec+dt)%35;applyFrame()}
 const k=(...codes)=>+codes.some(c=>held.has(c))
 let velocity=(auto&&playing?1.74:0)+2.06*(k('KeyW','ArrowUp')-k('KeyS','ArrowDown'))
 turn+=dt*1.1*(k('KeyA','ArrowLeft')-k('KeyD','ArrowRight'))
 if(playing||velocity||!auto)walking=false
 if(velocity){
  let old=at;at=clip(at+dt*velocity,0,end)
  if(old!==at){walking=true;facing=Math.sign(at-old);stride+=Math.abs(at-old)/(point(at+.27).y-point(at-.27).y>.08?.98:1.52)}
  if(at===end&&old<end){stop();toast('已到升降台入口')}
  if(old===end&&at<end)sync()
 }
 updateReverse()
 draw();requestAnimationFrame(tick)
}
onresize=resize;resize();applyFrame(true);sync();requestAnimationFrame(tick)
