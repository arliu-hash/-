import * as T from 'three'
const {PI,sin,cos,abs}=Math,{clamp,damp,smoothstep,lerp}=T.MathUtils
const V=(...a)=>new T.Vector3(...a)
export const moreStops=[
 {title:'木台升降',base:[24,0,33],yaw:PI/2,pitch:-.22,depth:.56},
 {title:'悬桥过云',base:[14.85,0,33],yaw:PI/2,pitch:-.53,depth:1.95},
 {title:'珊瑚织物',base:[17.4,0,34.18],yaw:2.15,pitch:-.26,depth:.61},
 {title:'织坊穿梭',base:[2.8,0,33.85],yaw:-.28,pitch:-.36,depth:.69},
 {title:'树心回响',base:[0,2.44,4.16],yaw:0,pitch:-.14,depth:.57},
 {title:'邻里问候',base:[1.48,0,33.7],yaw:.2,pitch:-.14,depth:1.18},
 {title:'登上环廊',base:[10.47,1.92,4.37],yaw:0,pitch:-.56,depth:1.72}
]
// The first three station IDs remain stable for older bookmarks and saves.
export const route=[3,0,4,5,8,6,1,2,7,9]
export const nextID=(id,by=1)=>route[(route.indexOf(id)+by+route.length)%route.length]
const wood=0x844032,oak=0xc47b49,brass=0xe8a652,cream=0xffedd0,green=0x2b7774,red=0xe1644e
export function extras({node,base,desktop,tools,uniforms,sound,notify,geos,mat,updateProps}){
 const {group,add,block,ring,knob,path}=tools
 const all=moreStops.map(()=>group(node)),[lift,bridge,silk,loom,tree,people,stair]=all
 const grabs=new Map()
 function target(parent,r){
  const obj=group(parent)
  const a=ring(obj,r,.005,cream),b=ring(obj,r+.009,.004,brass)
  for(const o of [a,b]){o.material.depthTest=false;o.material.transparent=true;o.renderOrder=4}
  return obj
 }
 const lever=group(lift)
 block(lever,wood,.27,.38,-.67,.182,.75,.162)
 for(const y of [.14,.63,.72])block(lever,brass,.27,y,-.67,.2,.036,.18)
 for(const x of [.17,.37])block(lever,oak,x,.765,-.67,.048,.24,.196)
 const arm=group(lever);arm.position.set(.27,.82,-.67)
 block(arm,wood,0,.235,0,.054,.48,.05)
 knob(arm,brass,0,0,0,.142,.054,.055)
 block(arm,green,0,.475,0,.195,.058,.058)
 for(const x of [-.104,.104])knob(arm,brass,x,.475,0,.034)
 const grip=target(lever,.088)
 function beacon(parent){
  let g=group(parent)
  for(const x of [-1,1])block(g,cream,.072*x,.018,0,.195,.017,.045).rotation.y=-x*.58
  const circle=ring(g,.222,.014,brass);circle.rotation.x=-PI/2
  const inner=ring(g,.19,.006,cream);inner.rotation.x=-PI/2
  for(const o of g.children){o.material.depthTest=false;o.renderOrder=5;o.material.transparent=true}
  return g
 }
 const arrows=[beacon(bridge),beacon(stair)]
 // Woven hem with a propagated, damped displacement from either hand.
 const nu=60,nv=36,xyz=new T.BufferAttribute(new Float32Array((nu+1)*(nv+1)*3),3),uv=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  let a=j*(nu+1)+i
  if(i*j)idx.push(a-nu-2,a-nu-1,a,a-nu-2,a,a-1)
  uv.push(i/nu,1-j/nv)
 }
 // Keep the woven motifs crisp as the hem bends between the grip points.
 const design=document.createElement('canvas')
 design.width=1200;design.height=720
 const paint=design.getContext('2d')
 paint.fillStyle='#f68b76';paint.fillRect(0,0,1200,720)
 for(let x=0;x<1200;x+=2){
  paint.fillStyle='rgba(115,41,37,'+(.115+.095*cos(x*PI/80))+')'
  paint.fillRect(x,0,2,720)
 }
 const diamond=(x,y,w,h,color)=>{
  paint.fillStyle=color;paint.beginPath();paint.moveTo(x-w,y);paint.lineTo(x,y-h)
  paint.lineTo(x+w,y);paint.lineTo(x,y+h);paint.closePath();paint.fill()
 }
 for(let y of [465,680]){
  paint.fillStyle='#ffe0ac';paint.fillRect(0,y-6,1200,12)
  paint.fillStyle='#ad4836';paint.fillRect(0,y-12,1200,4);paint.fillRect(0,y+8,1200,4)
 }
 for(let x=0;x<=1200;x+=120){
  for(let [size,color] of [[105,'#b25340'],[98,'#ffebc0'],[83,'#267372'],[62,'#194f52'],[46,'#eda34d'],[27,'#f7dfae']]){
   diamond(x,572,size*.55,size,color)
  }
  for(let y of [508,636])diamond(x+60,y,14,19,'#ffe8b7')
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',xyz);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const fabric=add(silk,geo,0xffffff),pattern=new T.CanvasTexture(design)
 if(!desktop)pattern.colorSpace=T.SRGBColorSpace
 fabric.material.map=pattern;fabric.frustumCulled=false
 block(silk,oak,0,2.35,-.73,1.94,.055,.06)
 const tassels=Array.from({length:21},(_,i)=>knob(silk,i%2?cream:brass,0,0,0,.012,.064,.012))
 const pins=[target(silk,.071),target(silk,.071)]
 const offsets=[V(),V()],velocity=[V(),V()]
 function cloth(t,dt){
  for(let i=0;i<2;i++){
   if([...grabs.values()].some(g=>g.i===i))continue
   for(let d=0;d<dt;d+=.012){
    const h=Math.min(.012,dt-d)
    velocity[i].addScaledVector(offsets[i],-56*h).multiplyScalar(Math.exp(-4.3*h))
    offsets[i].addScaledVector(velocity[i],h)
   }
  }
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu,v=j/nv,k=j*(nu+1)+i
   let x=(u-.5)*1.58,y=2.31-1.41*v+.032*v*cos(u*PI*8),z=-.73+.045*sin(u*PI*15)+v*v*(.13+.08*sin(2*t+u*7-v*2))
   for(let h=0;h<2;h++){
    const d=u-(h?.67:.33),offset=offsets[h]
    const f=Math.exp(-12*d*d-3.1*(v-.8)**2)*smoothstep(v,0,.6)
    x+=f*offset.x;y+=f*offset.y
    z+=f*(offset.z+offset.length()*.27*cos(d*24-v*8+t*3))
   }
   xyz.setXYZ(k,x,y,z)
   if(j===nv&&i%3===0)tassels[i/3].position.set(x,y-.054,z)
   if(j===29&&(i===20||i===40))pins[i===20?0:1].position.set(x,y,z+.026)
  }
  xyz.needsUpdate=true
 }
 // Mount the original loom on a low base. A narrow band grows by one row per beat.
 function asset(parent,name,material,x,y,z,scale=1){
  const mesh=new T.InstancedMesh(geos[name],material,1)
  mesh.setMatrixAt(0,new T.Matrix4().makeScale(scale,scale,scale).setPosition(x,y,z))
  mesh.frustumCulled=false;parent.add(mesh);return mesh
 }
 const frame=group(loom)
 asset(frame,'A09',mat,0,0,-.925)
 const shuttle=group(frame),batten=group(frame)
 block(shuttle,wood,0,0,0,.227,.061,.059)
 block(shuttle,red,0,0,.014,.12,.077,.067)
 for(const x of [-.084,.084])block(shuttle,brass,x,0,.008,.018,.07,.08)
 const shuttleMark=target(shuttle,.09),beatMark=target(batten,.078)
 block(batten,wood,0,0,-.046,1.08,.066,.071)
 for(const x of [-.47,.47])knob(batten,brass,x,0,0,.022)
 const rows=[]
 for(let j=0;j<3;j++){
  const band=group(frame)
  for(let i=-10;i<=10;i++)block(band,[green,cream,brass,red,cream][(Math.abs(i)+j)%5],.04*i,.879+.044*j,-.643,.04,.044,.012)
  rows.push(band)
 }
 const thread=path(frame,1,.006,cream)
 // Root landing and rings following the surface of the trunk.
 block(tree,wood,0,-.104,.28,1.7,.184,1.69)
 for(let j=0;j<9;j++)block(tree,j%2?oak:0xd6965e,0,-.024,j*.19-.48,1.73,.048,.184)
 const heart=group(tree);heart.position.set(-.12,1.23,-.55);heart.rotation.x=-.20
 const heartMark=target(heart,.122)
 for(let j=0;j<8;j++){
  let a=j*PI*.25
  knob(heart,j%2?green:cream,.068*cos(a),.068*sin(a),.003,.018,.038,.013).rotation.z=a-PI/2
 }
 knob(heart,brass,0,0,.01,.039)
 const waves=Array.from({length:3},()=>{let o=ring(heart,.15,.004,cream);o.material.transparent=true;return o})
 const petals=Array.from({length:28},(_,i)=>knob(tree,[0x88bc92,0xf9a086,cream][i%3],0,0,0,.019,.045,.01))
 // A separate copy of a resident, with a pivot at the elbow and another at the neck.
 const greeting=mat.clone()
 greeting.uniforms={...uniforms,hello:{value:0},look:{value:0}}
 greeting.vertexShader='uniform float hello,look;\n'+mat.vertexShader.replace('vec4 w=instanceMatrix',`
 if(position.y>1.37&&position.x<.2){
  float a=look*.46;
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  p.y-=.035*look;
 }
 if(position.x>.18&&position.y>.89&&position.y<1.445&&color.r>.35&&color.g<.245){
  float a=hello;
  p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-vec2(.259,.99))+vec2(.259,.99);
 }
 vec4 w=instanceMatrix`)
 const resident=group(people)
 resident.position.set(0,0,-1.25)
 asset(resident,'Citizen2',greeting,0,0,0,1.06)
 const helloMark=target(people,.085);helloMark.position.set(.41,1.41,-.917)
 const wreath=Array.from({length:5},(_,i)=>knob(people,i%2?0xf19568:cream,0,0,0,.018,.024,.018))
 let id=3,stage,aim,progress,done,requiresRelease,handle,clock,gate,pass,beat,cnt,attention,answer,step,stepGoal,stepStart,pulse,height
 const lastWave=new Map()
 const activeTarget=()=>id===5?pins.map(o=>o.position):[aim]
 function reset(i,h){
  grabs.clear();id=i;height=h;stage=all[i-3]
  all.forEach(o=>o.visible=o===stage)
  handle=clock=gate=pass=cnt=attention=answer=step=stepGoal=stepStart=pulse=progress=0
  beat=requiresRelease=done=false;lastWave.clear()
  aim=V()
  offsets.forEach(v=>v.set(0,0,0));velocity.forEach(v=>v.set(0,0,0))
  for(const key of ['lift','loom','bridge','bend','bloom'])uniforms[key].value=0
  lever.position.y=clamp(height-1.59,-.34,.16)
  frame.position.y=clamp(height-1.53,-.15,.19)
  updateProps({lift:0,gate:0,loom:0,dip:0,drip:-1,pool:uniforms.pool.value,inCourt:true})
 }
 function pick(p){
  if((done&&id!==5)||requiresRelease||clock&&id===3||stepGoal!==step)return -1
  let min=Infinity,found=-1
  activeTarget().forEach((v,i)=>{
   if([...grabs.values()].some(g=>g.i===i))return
   let d=p.hand.distanceTo(v)
   if(p.ray)d=Math.min(d,p.ray.distanceToPoint(v)+.024)
   if(d<min&&d<([4,9].includes(id)?.355:id===8?.36:.163)){min=d;found=i}
  })
  return found
 }
 function release(key){grabs.delete(key)}
 function walkTarget(index){
  if(id===4){
   const x=14.85-1.97*index
   return [x,-.65*(1-((x-10)/5)**2),33]
  }
  if(!index)return [10.47,1.92,4.37]
  const a=(index-1)*PI/6
  return [13.785-3.315*cos(a),1.94+(index-1)*.8,3.315-3.315*sin(a)]
 }
 function walk(dt,t){
  const total=id===4?5:7,arrow=arrows[id===4?0:1]
  if(step!==stepGoal){
   pulse=Math.min(1,pulse+dt/(desktop?.64:.14))
   if(pulse===1){
    step=stepGoal;done=step===total;progress=step/total
    if(done)sound.string()
   }
  }
  const f=step===stepGoal?step:lerp(stepStart,stepGoal,desktop?smoothstep(pulse,0,1):Number(pulse>.45))
  const [x,y,z]=walkTarget(f<1&&id===9?1:f)
  if(id===9&&f<1)base.position.set(x,1.92+.02*f,4.37-1.055*f)
  else base.position.set(x,y,z)
  if(id===4){
   uniforms.bridge.value=-.059*sin(f*.6283)+.026*sin(t*3.3)
  }else if(desktop){
   base.rotation.y=-Math.max(0,f-1)*PI/6
   if(f>6)base.rotation.y-=1.22*smoothstep(f,6,7)
  }
  base.updateMatrixWorld(true)
  arrow.visible=!done&&step===stepGoal
  if(!done){
   aim=base.worldToLocal(V(...walkTarget(step+1)))
   aim.y+=.065+.018*sin(3*t);arrow.position.copy(aim)
   arrow.rotation.y=Math.atan2(-aim.x,-aim.z)
  }
 }
 function stepOn(p){
  if(step===stepGoal&&!done){
   stepStart=step;stepGoal++;pulse=0;sound.wood();p?.pulse(.34,52)
  }
 }
 function wave(p){
  if(answer||done)return
  if(!lastWave.has(p.id)){lastWave.set(p.id,{x:p.hand.x,dir:0});return}
  const last=lastWave.get(p.id)
  const delta=p.hand.x-last.x
  if(abs(delta)>.12&&Math.sign(delta)!==last.dir){
   if(last.dir)cnt=2;else cnt=1
   last.dir=Math.sign(delta);last.x=p.hand.x
   sound.rope();p.pulse(.19,30)
  }else if(Math.sign(delta)===last.dir)last.x=p.hand.x
  if(cnt>=2){answer=.001;sound.string();p.pulse(.46,80)}
 }
 function interact(p,g,dt){
  const d=p.hand.clone().sub(g.origin)
  if(id===3&&!clock){
   handle=clamp((-d.y+.64*d.z)/.26,0,1)
   if(handle>.8){clock=.001;p.pulse(.48,115);sound.wood()}
  }else if(id===5){
   const v=offsets[g.i]
   v.copy(d).clampLength(0,.39)
   progress=Math.max(progress,clamp(v.length()/.26,0,1))
   if(progress>=1&&!done){done=true;sound.rope();p.pulse(.33,84)}
  }else if(id===6&&!requiresRelease){
   const sign=cnt%2?-1:1
   pass=clamp((beat?-d.y:sign*d.x)/(beat?.18:.4),0,1)
   if(pass>=.94){
    if(beat){cnt++;sound.wood();p.pulse(.6,65)}else{sound.string();p.pulse(.2,35)}
    beat=!beat;pass=0;requiresRelease=true;done=cnt===3
   }
  }else if(id===8)wave(p)
 }
 function frameUpdate(dt,t,inputs,look){
  if(id<3)return
  for(const key of grabs.keys())if(!inputs.some(p=>p.id===key&&p.down))release(key)
  if(!grabs.size){requiresRelease=false;if(!clock)handle=damp(handle,0,13,dt);pass=damp(pass,0,17,dt)}
  let touch=false,hand
  for(const p of inputs){
   let i=pick(p)
   if(p.start&&i>=0){
    if(id===4||id===9)stepOn(p)
    else{
     grabs.set(p.id,{i,origin:p.hand.clone()});p.pulse(.22,32)
     if(id===8)lastWave.delete(p.id)
    }
   }
   const g=grabs.get(p.id)
   if(g)interact(p,g,dt)
   if(id===7&&(!desktop||p.down)&&(p.hand.distanceTo(heart.position)<.17||g&&(p.ray?.distanceToPoint(heart.position)<.22||p.hand.distanceTo(heart.position)<.27))){touch=true;hand=p}
   if(id===8&&!g){
    if(!desktop&&p.hand.y>height-.34&&p.hand.z<-.08&&attention>.35)wave(p)
    else lastWave.delete(p.id)
   }
  }
  let hint=''
  if(id===3){
   if(clock){
    const old=clock
    clock=Math.min(12,clock+dt)
    gate=smoothstep(clock,0,.85)*(1-smoothstep(clock,11,12))
    handle=gate
    const z=-16.4*(smoothstep(clock,1,5)-smoothstep(clock,5.45,11))
    base.position.y=z
    uniforms.lift.value=z
    progress=clock/12
    if(Math.floor(old*2.5)!==Math.floor(clock*2.5)&&clock<11)sound.rope()
    if(clock>=12&&!done){sound.wood();done=true}
   }
   uniforms.bend.value=handle
   updateProps({lift:base.position.y,gate,loom:0,dip:0,drip:-1,pool:uniforms.pool.value,inCourt:false})
   arm.rotation.x=.15+1.36*handle
   aim.set(.27,.82+.475*cos(arm.rotation.x),-.67+.475*sin(arm.rotation.x))
   grip.position.copy(aim);aim.y+=lever.position.y
   grip.visible=!clock
   hint=done?'护栏已开，抵达悬空聚落':!clock?'握住右侧手柄，向下拉动':clock<5.45?'护栏已合拢，下降至竖井':clock<11?'升降台正在上行':'即将停靠'
  }else if(id===4||id===9){
   walk(dt,t)
   hint=done?(id===4?'已抵达桥对岸':'已到上层，选择前往第三层'):(id===4?'点亮桥板，逐段过桥':'沿金环登阶，跟随楼梯转向')+'　'+step+' / '+(id===4?5:7)
  }else if(id===5){
   cloth(t,dt)
   hint=done?'织物随手起伏，松手让它回落':'抓住布边金环，向两侧或下方拉'
  }else if(id===6){
   const side=cnt%2?1:-1
   const sx=side*.35*(beat?-1:1-2*pass)
   shuttle.position.set(sx,1.21,-.687)
   batten.position.set(0,1.024-.161*(beat?pass:0),-.607)
   uniforms.loom.value=beat?pass:0
   shuttleMark.visible=!beat&&!done;beatMark.visible=beat&&!done
   thread(u=>V(lerp(.49*side,sx,u),1.21,-.689))
   rows.forEach((r,j)=>r.visible=j<cnt)
   aim.copy(beat?batten.position:shuttle.position).add(frame.position)
   progress=(cnt+((beat?1:0)+pass)*.5)/3
   hint=done?'三行花纹织好了':(beat?'向下拉打纬杆':cnt%2?'向左送梭':'向右送梭')+'　'+cnt+' / 3'
  }else if(id===7){
   aim.copy(heart.position)
   if(!done){
    progress=clamp(progress+(touch?dt/1.25:-dt*.65),0,1)
    if(progress>=1){done=true;hand?.pulse(.6,135);sound.string()}
   }
   if(done){clock+=dt;if(clock-dt<.5&&clock>=.5)sound.water()}
   uniforms.bloom.value=progress
   heartMark.visible=!done
   waves.forEach((o,i)=>{let a=(progress+.72*t+i/3)%1;o.scale.setScalar(1+a*2.1);o.material.opacity=progress*(1-a)})
   petals.forEach((o,i)=>{
    o.visible=done
    o.position.set(sin(i*1.52+clock)*(.23+i%6*.13),2.63-(clock*.56+i*.27)%2.68,-.31+.22*cos(i+clock))
    o.rotation.set(clock+i,0,t+i*2)
   })
   hint=done?'树叶轻落，枝头回响':'将手停在树纹上，或按住金环'
  }else{
   aim.copy(helloMark.position)
   const seen=look?.distanceToPoint(V(0,1.52,-1.25))<.54||grabs.size||answer
   attention=damp(attention,seen?1:0,3.5,dt)
   resident.rotation.y=-.48*(1-attention)
   if(answer){answer+=dt;done=answer>1.85}
   const response=answer?smoothstep(answer,0,.31)*(1-smoothstep(answer,1.42,1.97)):0
   greeting.uniforms.hello.value=response*(.29+.40*sin(12*answer))
   greeting.uniforms.look.value=1-attention+.44*response
   wreath.forEach((o,i)=>{o.visible=!!response;o.position.set(.45+.15*sin((i-2)*.6),1.56+.13*cos((i-2)*.6)+.03*sin(t*4+i),-.94)})
   helloMark.visible=!answer
   progress=answer?1:cnt*.5
   hint=done?'居民向你回礼了':answer?'居民正在挥手':'看向居民，抓住金环左右挥手'
  }
  notify(hint,done,progress)
 }
 return {target:i=>activeTarget()[i],frame:frameUpdate,pick,reset,release,grabs,step:()=>{if(id===4||id===9)stepOn()}}
}
