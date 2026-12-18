import {route,nextID} from './xr-more.js'
import * as T from 'three'
import {stops} from './xr-actions.js'
const V=(...p)=>new T.Vector3(...p)
function card(parent,w,h,x,y,z){
 const c=document.createElement('canvas');c.width=Math.round(w*840);c.height=Math.round(h*840)
 const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
 o.position.set(x,y,z);o.renderOrder=9;parent.add(o)
 let old
 return (text,selected=false)=>{
  if(old===text+selected)return
  old=text+selected
  ctx.clearRect(0,0,c.width,c.height)
  ctx.beginPath();ctx.roundRect(2,2,c.width-4,c.height-4,22)
  ctx.fillStyle=selected?'#ffe3ac':'#173b38ed';ctx.fill()
  ctx.font='600 35px sans-serif';ctx.fillStyle=selected?'#50362b':'#fff6e1'
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(text,c.width/2,c.height/2,c.width-16);map.needsUpdate=true
 }
}
export function tracking(root,change,exit,advance,completedIDs){
 const ui=new T.Group();root.add(ui)
 let complete=false
 const label=card(ui,1.56,.102,0,.172,0)
 function text(hint,done){complete=done;label(hint,done)}
 const buttons=[...route,-1,-2].map((_,i)=>card(ui,.25,.09,((i%6)-2.5)*.263,i<6?.051:-.056,0))
 const markers=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial(),84)
 markers.frustumCulled=false;root.add(markers)
 const line=new T.InstancedMesh(new T.CylinderGeometry(.002,.002,1,6),new T.MeshBasicMaterial({color:0xffd490,transparent:true,opacity:.7}),2)
 line.frustumCulled=false;root.add(line)
 let session,prev=new Map(),held=new Map(),axis=false,stage=0
 const note=e=>{
  const src=e.inputSource
  const bit=e.type.startsWith('select')?1:2
  held.set(src,e.type.endsWith('start')?(held.get(src)||0)|bit:(held.get(src)||0)&~bit)
 }
 const events=['selectstart','selectend','squeezestart','squeezeend']
 function bind(next){
  for(const type of events){session?.removeEventListener(type,note);next?.addEventListener(type,note)}
  session=next;prev.clear();held.clear();axis=false
 }
 function position(i,h){
  ui.position.set(0,h+.83,-1.72);stage=i
  markers.count=0;line.count=0
 }
 const m=new T.Matrix4(),q=new T.Quaternion(),up=V(0,1,0)
 function dot(p,r,color){
  const i=markers.count++
  markers.setMatrixAt(i,m.makeScale(r,r,r).setPosition(p));markers.setColorAt(i,new T.Color(color))
 }
 function inputs(frame,ref,origin,live){
  const found=[],next=new Map()
  markers.count=0;line.count=0
  let hover=-1,stick=0,select=-1
  const show=session.visibilityState==='visible'||!session.visibilityState
  for(const src of session.inputSources){
   if(!show||found.length>=2)break
   const last=prev.get(src)||{},pad=src.gamepad
   const local=p=>V(p.x,p.y,p.z).applyQuaternion(origin.quaternion).add(origin.position)
   const orientation=o=>origin.quaternion.clone().multiply(new T.Quaternion(o.x,o.y,o.z,o.w))
   const aim=src.targetRaySpace&&frame.getPose(src.targetRaySpace,ref)?.transform
   const grip=src.gripSpace&&frame.getPose(src.gripSpace,ref)?.transform
   let down=!!held.get(src)||!!pad?.buttons?.[0]?.pressed||!!pad?.buttons?.[1]?.pressed
   if(pad?.axes?.length>=2)stick=pad.axes[pad.axes.length-2]||stick
   let hand,rot
   if(src.hand&&frame.getJointPose){
    const joint=name=>{const space=src.hand.get(name);return space&&frame.getJointPose(space,ref)?.transform}
    const thumb=joint('thumb-tip'),index=joint('index-finger-tip'),wrist=joint('wrist')
    if(!thumb||!index||!wrist)continue
    const a=local(thumb.position),b=local(index.position)
    down=a.distanceTo(b)<(last.down?.042:.024)
    hand=a.lerp(b,.5);rot=orientation(wrist.orientation)
    for(const space of src.hand.values()){
     const j=frame.getJointPose(space,ref)
     if(j)dot(local(j.transform.position),Math.max(.008,j.radius||.011),down?0xffb970:0xffe7b1)
    }
   }else{
    const pose=grip||aim
    if(!pose)continue
    rot=orientation(pose.orientation);hand=local(pose.position)
    dot(hand,.032,down?0xff9a70:0xffdc95)
    for(let i=1;i<=4;i++)dot(V(0,-i*.018,i*.009).applyQuaternion(rot).add(hand),.019,0x27746c)
   }
   const ray=aim?new T.Ray(local(aim.position),V(0,0,-1).applyQuaternion(orientation(aim.orientation))):null
   const pulse=(power,duration)=>{
    const motor=pad?.hapticActuators?.[0]
    try{motor?.pulse?.(power,duration)?.catch(()=>{})}catch{}
   }
   let button=-1
   if(ray){
    const aimPoint=ray.intersectPlane(new T.Plane(V(0,0,1),-ui.position.z),V())
    let len=.23
    if(aimPoint&&Math.abs(aimPoint.y-ui.position.y)<.104&&Math.abs(aimPoint.x)<.788){
     hover=button=Math.floor((aimPoint.x+.789)/.263)+(aimPoint.y<ui.position.y?6:0);len=aimPoint.distanceTo(ray.origin)
     dot(aimPoint,.012,0xff9037)
    }
    if(button<0&&!down){
     const i=live.pick({hand,ray})
     if(i>=0){
      const point=live.target(i)
      len=point.distanceTo(ray.origin)
      dot(ray.at(len,V()),.018,0xff9636)
     }
    }
    if(!down||button>=0)line.setMatrixAt(line.count++,m.compose(ray.at(len*.5,V()),q.setFromUnitVectors(up,ray.direction),V(1,len,1)))
   }
   const start=down&&!last.down
   if(button>=0&&start){pulse(.22,38);select=button}
   found.push({id:src,hand,rot,ray,down,start:start&&button<0,pulse})
   next.set(src,{down})
  }
  prev=next
  markers.instanceMatrix.needsUpdate=line.instanceMatrix.needsUpdate=true
  if(markers.instanceColor)markers.instanceColor.needsUpdate=true
  buttons.forEach((b,i)=>{
   let id=route[i]
   b(i===11?'退出':i===10?(stage===9?(complete?'去第三层':'回起点'):'下一站'):(completedIDs.has(id)?'✓ ':'')+stops[id].title,id===stage||i===hover)
  })
  if(!axis&&Math.abs(stick)>.74){axis=true;select=route.indexOf(nextID(stage,Math.sign(stick)))}
  if(Math.abs(stick)<.34)axis=false
  if(select===11)exit()
  else if(select===10){advance();return []}
  else if(select>=0){change(route[select]);return []}
  return found
 }
 return {inputs,position,bind,text}
}
