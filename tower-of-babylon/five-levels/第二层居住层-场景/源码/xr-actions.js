import {moreStops} from './xr-more.js'
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),{clamp,damp,smoothstep}=T.MathUtils
export const stops=[
 {title:'巨人牵线',base:[21,0,33],yaw:1.98,pitch:-.22,help:'抓住金环，向下拉动红线'},
 {title:'双手拨帘',base:[0,1.92,27.01],yaw:0,pitch:-.22,help:'抓住两边金环，向外拨开粉帘'},
 {title:'陶罐取水',base:[0,1.92,7.56],yaw:0,pitch:-.63,help:'抓住陶罐，下移至罐口入水'},...moreStops
]
export function actions(art,sound,uniforms,notify){
 const pins=[V(),V()],grabs=new Map(),owners=new Map(),targets=[]
 const s={jar:V(),home:V(.235,1.14,-.57),plant:V(-.34,.31,-.59),rotation:new T.Quaternion(),splash:V(),rest:V(),knot:V()}
 let stage,reach
 function reset(i,height=1.6){
  grabs.clear();owners.clear();stage=i
  reach=clamp(height-.26,1.02,1.43)
  Object.assign(s,{fill:0,full:false,growth:0,pouring:false,done:false,ripple:-1,open:[0,0],wanted:[0,0],latched:[false,false],pull:0,lower:0})
  s.rest.set(0,reach,-.54);s.knot.copy(s.rest);s.jar.copy(s.home);s.rotation.identity()
  uniforms.pull.value=0
  uniforms.bloom.value=0
  art.stages.forEach((o,j)=>o.visible=j===i)
  refresh()
 }
 function refresh(){
  targets.length=0
  if(stage===0)targets.push(s.knot)
  if(stage===1)for(let j=0;j<2;j++)targets.push(pins[j])
  if(stage===2)targets.push(s.jar)
 }
 function pick(input){
  let id=-1,best=Infinity
  targets.forEach((v,i)=>{
   if(owners.has(i)||s.latched[i])return
   let d=input.hand.distanceTo(v)
   if(d>.17&&input.ray)d=input.ray.distanceToPoint(v)+.025
   if(d<(stage===2?.205:.166)&&d<best){best=d;id=i}
  })
  return id
 }
 function release(id){
  const g=grabs.get(id)
  if(!g)return
  owners.delete(g.i);grabs.delete(id)
  if(stage===1&&!s.latched[g.i])s.wanted[g.i]=0
 }
 function grab(input){
  const i=pick(input)
  if(i<0)return
  grabs.set(input.id,{i,origin:input.hand.clone(),rotation:input.rot.clone().invert(),point:targets[i].clone()})
  owners.set(i,input.id)
  input.pulse(.23,32)
 }
 function tug(g,d,dt,input){
  const offset=d.clone().clampLength(0,.45)
  offset.z=clamp(offset.z,-.2,.24)
  s.knot.copy(g.point).add(offset)
  s.knot.y=clamp(s.knot.y,reach-.48,reach+.18)
  const power=smoothstep(s.knot.distanceTo(s.rest),.03,.34)
  s.pull=damp(s.pull,power,14,dt)
  if(s.pull>.72&&!g.taut){
   g.taut=true;s.done=true;sound.string();input.pulse(.65,95)
  }
  if(s.pull<.2)g.taut=false
 }
 function sweep(g,d,input){
  const j=g.i,side=j?1:-1
  s.wanted[j]=clamp(d.x*side/.31,0,1)
  if(s.wanted[j]>.78){
   s.wanted[j]=1;s.latched[j]=true;s.done=s.latched.every(Boolean)
   sound.rope();input.pulse(.35,48);release(input.id)
   if(s.done)sound.string()
  }
 }
 function scoop(g,d,input,dt){
  const twist=input.rot.clone().multiply(g.rotation)
  const roll=Math.acos(clamp(V(0,1,0).applyQuaternion(twist).y,-1,1))
  // Map a comfortable downward reach to the deeper basin beyond the rim.
  if(!s.full&&!s.done){
   s.lower=smoothstep(-d.y+.4*Math.max(0,-d.z),.04,.255)
   const k=s.lower
   s.jar.set(.235+clamp(d.x,-.7,.18)-.26*k,1.14-1.01*k+clamp(d.y,0,.32),-.57-1.12*k)
   s.rotation.setFromEuler(new T.Euler(-1.71*smoothstep(k,.23,1),0,0))
   const lip=V(0,.234,0).applyQuaternion(s.rotation).add(s.jar)
   if(lip.y<.106&&lip.z<-.93){
    if(s.fill===0){s.ripple=0;s.splash.copy(lip);input.pulse(.32,68);sound.water()}
    s.fill=Math.min(1,s.fill+dt*1.75)
    if(s.fill>=1){s.full=true;sound.water();input.pulse(.5,84)}
   }else if(s.fill>0)s.fill=0
   return
  }
  s.lower=damp(s.lower,smoothstep(-d.y,.04,.255),10,dt)
  const k=s.lower,x=clamp(.235+d.x*1.24,-.57,.53)
  s.jar.set(x-.26*k,1.14-1.01*k+clamp(d.y,0,.3),-.57-1.12*k)
  const over=x<-.11&&k<.16
  const tilt=over?Math.max(smoothstep(-x,.11,.33),smoothstep(roll,.12,.62)):0
  s.jar.x+=(.21+s.plant.x-s.jar.x)*tilt
  s.jar.y+=.17*tilt
  s.rotation.setFromEuler(new T.Euler(-1.71*k,0,tilt*1.92))
  if(over&&tilt>.7&&!s.done){
   s.pouring=true
   if(s.fill===1){sound.water();input.pulse(.25,68)}
   s.fill=Math.max(0,s.fill-dt*.92)
   if(s.fill<=0){s.pouring=false;s.done=true;s.full=false;sound.string();input.pulse(.64,132)}
  }
 }
 function frame(dt,t,inputs){
  s.pouring=false
  for(const id of grabs.keys())if(!inputs.some(p=>p.id===id&&p.down))release(id)
  for(const p of inputs){
   if(p.start)grab(p)
   const g=grabs.get(p.id)
   if(!g)continue
   const d=p.hand.clone().sub(g.origin)
   if(stage===0)tug(g,d,dt,p)
   else if(stage===1)sweep(g,d,p)
   else scoop(g,d,p,dt)
  }
  if(stage===0){
   if(!grabs.size){
    s.pull=damp(s.pull,0,5,dt)
    s.knot.lerp(s.rest,1-Math.exp(-dt*9))
   }
   uniforms.pull.value=s.pull
   art.tension(t,s.pull,s.knot)
  }else if(stage===1){
   for(let j=0;j<2;j++){
    s.open[j]=damp(s.open[j],s.wanted[j],10,dt)
    pins[j].copy(art.cloth[j](t,s.open[j],reach))
   }
  }else{
   if(!grabs.size){
    s.jar.lerp(s.home,1-Math.exp(-dt*8))
    s.rotation.slerp(new T.Quaternion(),1-Math.exp(-dt*9))
    s.lower=0
    if(!s.full)s.fill=0
   }
   if(s.ripple>=0)s.ripple+=dt
   s.growth=damp(s.growth,s.done?1:0,3,dt)
   uniforms.bloom.value=s.growth
   art.vessel(s,t)
  }
  refresh()
  art.marks.forEach((o,i)=>{
   const focus=inputs.some(p=>!p.down&&pick(p)===i)
   o.visible=!!targets[i]&&!s.latched[i]&&!owners.has(i)&&!s.done
   if(!o.visible)return
   o.position.copy(targets[i]);o.position.z+=.025
   o.scale.setScalar((stage===2?2.32:1.19)*(focus?1.13:1+.04*Math.sin(t*3)))
   o.material.color.setHex(focus?0xffc062:0xfff0c4)
  })
  const hint=s.done?['织线已绷紧，巨手回应了','粉帘已打开，可以进入庭院','树根已浇灌，新芽开花了'][stage]:
    stage===2&&s.pouring?'保持倾斜，浇灌树根':
    stage===2&&s.full?'提起陶罐，移向左侧的树苗倾倒':
    stage===2&&s.fill>0?'保持入水，等待陶罐装满':
    stage===1&&s.latched.some(Boolean)?'再向外拨开另一侧的帘子':stops[stage].help
  notify(hint,s.done,stage===2?(s.done?1:s.fill):stage===1?(s.open[0]+s.open[1])/2:s.pull)
 }
 return {target:i=>targets[i],reset,frame,pick,release,targets,grabs}
}
