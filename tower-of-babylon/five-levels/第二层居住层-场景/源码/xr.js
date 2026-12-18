import {extras,route,nextID} from './xr-more.js'
import * as T from 'three'
import {actions,stops} from './xr-actions.js'
import {buildArt} from './xr-art.js'
import {tracking} from './xr-input.js'
const $=id=>document.getElementById(id)
export function experience({scene,renderer,mat,jar,uniforms,sound,geos,updateProps,leaveWalk,returnWalk,render}){
 const canvas=renderer.domElement,xr=renderer.xr
 const base=new T.Group(),origin=new T.Group(),cam=new T.PerspectiveCamera(75,1,.09,550)
 scene.add(base);base.add(origin);origin.add(cam)
 base.visible=false
 const tracked=new T.Group();base.add(tracked)
 const pointer=new Map(),versions={}
 let mode='',session,stage=0,last=0,height=1.6,needsCentre=true,live,selection=3,completed=false
 const completedIDs=new Set()
 try{for(const id of JSON.parse(localStorage.getItem('babel02Stations')||'[]'))if(route.includes(id))completedIDs.add(id)}catch{}
 function mark(){
  $('stations').querySelectorAll('button').forEach((b,j)=>{
   b.classList.toggle('on',route[j]===stage);b.classList.toggle('checked',completedIDs.has(route[j]))
  })
  $('stationScore').textContent=completedIDs.size+' / 10'
 }
 const input=tracking(tracked,jump,exit,advance,completedIDs)
 function advance(){
  if(stage===9&&completed){
   const go=()=>location.assign('第三层/翼牛铜印.html')
   if(session)session.end().then(go).catch(()=>{})
   else go()
  }else jump(nextID(stage))
 }
 function announce(hint,done,progress){
  completed=done
  if(done&&!completedIDs.has(stage)){
   completedIDs.add(stage);mark()
   try{localStorage.setItem('babel02Stations',JSON.stringify([...completedIDs]))}catch{}
  }
  if(mode==='xr')input.text(hint,done)
  else{
   if($('instruction').textContent!==hint)$('instruction').textContent=hint
   $('progress').style.width=(100*progress).toFixed(1)+'%'
   $('again').textContent=done?'再试一次':'重置'
   $('next').textContent=stage===9&&done?'前往第三层':stage===9?'回到升降台':stage===1&&done?'进入庭院':'下一站'
  }
 }
 function jump(i){
  stage=selection=i;pointer.clear();needsCentre=true;completed=false
  const stop=stops[i]
  base.position.fromArray(stop.base);base.rotation.y=stop.yaw
  base.updateMatrixWorld(true)
  if(mode==='preview'){
   cam.position.set(0,1.6,.41);cam.rotation.set(stop.pitch,0,0);cam.fov=75
   cam.aspect=canvas.clientWidth/canvas.clientHeight
   if(cam.aspect<1)cam.fov=92
   cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
  }
  const v=versions[mode]
  v.original.visible=i<3;v.added.visible=i>=3
  live=i<3?v.core:v.extra
  for(const k of ['lift','bend','loom','bridge','pull','bloom'])uniforms[k].value=0
  updateProps({lift:0,gate:0,loom:0,dip:0,drip:-1,pool:uniforms.pool.value,inCourt:true})
  live.reset(i,height);input.position(i,height);mark()
  if(mode==='preview')live.frame(0,uniforms.time.value,[])
  if(mode==='preview')$('stations').children[route.indexOf(i)]?.scrollIntoView({block:'nearest',inline:'center'})
 }
 function enter(type){
  leaveWalk()
  mode=type;last=0;height=1.6
  document.body.classList.add('immersive')
  $('trainer').hidden=mode!=='preview'
  $('vrPanel').close()
  base.visible=true;tracked.visible=mode==='xr'
  if(!versions[mode]){
   const node=new T.Group();base.add(node)
   const original=new T.Group(),added=new T.Group()
   node.add(original,added)
   const art=buildArt(original,jar,mat,mode==='preview')
   versions[mode]={node,original,added,core:actions(art,sound,uniforms,announce),
    extra:extras({node:added,base,desktop:mode==='preview',tools:art.tools,uniforms,sound,notify:announce,geos,mat,updateProps})}
  }
  for(const [key,v] of Object.entries(versions))v.node.visible=key===mode
  origin.position.set(0,0,0);origin.rotation.set(0,0,0)
  cam.position.set(0,0,0);cam.quaternion.identity()
  jump(selection)
 }
 function restore(){
  if(!mode)return
  pointer.clear();input.bind(null)
  uniforms.pull.value=uniforms.bloom.value=0
  session=null;mode='';base.visible=false
  document.body.classList.remove('immersive');$('trainer').hidden=true
  xr.enabled=false;xr.setAnimationLoop(null)
  returnWalk()
 }
 function exit(){
  if(session)session.end().catch(()=>{})
  else restore()
 }
 function refresh(t,frame){
  if(!mode||mode==='xr'&&!frame||mode==='preview'&&frame)return
  const dt=last?Math.min(.12,Math.max(0,(t-last)*.001)):0;last=t
  let entries
  if(frame){
   const ref=xr.getReferenceSpace(),view=frame.getViewerPose(ref)
   if(!view){live.grabs.forEach((_,id)=>live.release(id));return}
   if(needsCentre){
    const p=view.transform.position,o=view.transform.orientation
    const dir=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(o.x,o.y,o.z,o.w))
    origin.rotation.y=-Math.atan2(-dir.x,-dir.z)
    origin.position.set(-p.x,0,-p.z).applyQuaternion(origin.quaternion)
    height=T.MathUtils.clamp(p.y,1,2.1)
    live.reset(stage,height);input.position(stage,height);needsCentre=false
   }
   entries=input.inputs(frame,ref,origin,live)
   if(needsCentre||!mode)return
   base.updateMatrixWorld(true)
   xr.updateCamera(cam)
  }else{
   const ratio=canvas.clientWidth/canvas.clientHeight
   if(cam.aspect!==ratio){cam.aspect=ratio;cam.fov=ratio<1?92:75;cam.updateProjectionMatrix()}
   entries=[...pointer.values()]
  }
  uniforms.time.value+=dt
  const viewRay=new T.Ray(cam.position.clone().applyQuaternion(origin.quaternion).add(origin.position),
    new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion).applyQuaternion(origin.quaternion))
  live.frame(dt,uniforms.time.value,entries,viewRay)
  if(frame&&[3,4,9].includes(stage))xr.updateCamera(cam)
  if(!frame)cam.updateMatrixWorld()
  for(const e of entries)e.start=false
  render(cam,stage,!!frame)
 }
 xr.addEventListener('sessionend',restore)
 async function start(){
  if(mode)return
  let requested
  $('launchXR').disabled=true
  try{
   requested=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']})
   session=requested
   enter('xr')
   input.bind(session)
   xr.enabled=true;xr.cameraAutoUpdate=false
   xr.setReferenceSpaceType('local-floor');xr.setFramebufferScaleFactor(.84)
   xr.setAnimationLoop(refresh)
   await xr.setSession(session)
  }catch(err){
   if(requested)try{await requested.end()}catch{}
   restore()
   $('vrStatus').textContent='头显启动未完成，请确认浏览器权限和地面定位后重试。'
   $('launchXR').disabled=false
   if(!$('vrPanel').open)$('vrPanel').showModal()
  }
 }
 async function menu(){
  $('vrPanel').showModal();$('launchXR').disabled=true
  $('vrStatus').textContent='正在检测头显…'
  let ok=false
  try{ok=!!await navigator.xr?.isSessionSupported('immersive-vr')}catch{}
  $('launchXR').disabled=!ok
  $('vrStatus').textContent=ok?'已检测到 WebXR，可进入头显体验。':'当前浏览器未检测到可用头显。可先用鼠标或触屏预演。'
 }
 $('vr').onclick=menu;$('closePanel').onclick=()=>$('vrPanel').close()
 $('launchXR').onclick=start;$('previewXR').onclick=()=>enter('preview')
 $('exitXR').onclick=exit;$('again').onclick=()=>jump(stage);$('next').onclick=advance
 route.forEach((i,j)=>{const s=stops[i]
  const b=document.createElement('button');b.textContent=s.title;b.title=(j+1)+' · '+s.title;b.onclick=()=>jump(i)
  $('stations').appendChild(b)
 })
 function interact(e){
  if(mode!=='preview')return
  const ray=new T.Raycaster(),r=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),cam)
  const local=ray.ray.applyMatrix4(base.matrixWorld.clone().invert())
  const p=local.intersectPlane(new T.Plane(new T.Vector3(0,0,1),stops[stage].depth||[.54,.47,.57][stage]),new T.Vector3())
  if(!p)return
  const old=pointer.get(e.pointerId),start=e.type==='pointerdown'
  const sample={hand:p,id:e.pointerId,ray:local,rot:new T.Quaternion(),start:start||!!old?.start,down:start||!!old?.down,pulse(){}}
  if(start)canvas.setPointerCapture(e.pointerId)
  pointer.set(e.pointerId,sample)
  if(sample.down){
   live.frame(0,uniforms.time.value,[...pointer.values()])
   sample.start=false
  }
  canvas.style.cursor=sample.down?'grabbing':live.pick(sample)>=0?'grab':'default'
 }
 for(const event of ['pointermove','pointerdown'])canvas.addEventListener(event,interact)
 for(const event of ['pointercancel','pointerup','lostpointercapture','pointerleave'])canvas.addEventListener(event,e=>{
  if(mode==='preview'&&(!canvas.hasPointerCapture(e.pointerId)||event==='pointerup'||event==='pointercancel')){
   pointer.delete(e.pointerId);live.release(e.pointerId)
  }
 })
 window.addEventListener('blur',()=>pointer.clear())
 window.addEventListener('keydown',e=>{
  if(mode!=='preview'||e.repeat)return
  if(e.code==='Escape')exit()
  if(e.code==='KeyR')jump(stage)
  if(/^Digit[0-9]$/.test(e.code))jump(route[(Number(e.code.slice(-1))+9)%10])
  if(e.code==='KeyW'||e.code==='ArrowUp')live.step?.()
  if(e.code==='ArrowRight')advance()
  if(e.code==='ArrowLeft')jump(nextID(stage,-1))
 })
 return {preview:()=>enter('preview'),get active(){return !!mode},refresh}
}
