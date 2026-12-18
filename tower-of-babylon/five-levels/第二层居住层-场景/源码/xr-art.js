import * as T from 'three'
const {sin,cos,PI}=Math,V=(...a)=>new T.Vector3(...a)
const clay=0xcc734e,sand=0xf5c999,ink=0x653c34,teal=0x236c69,gold=0xffc157,ivory=0xffefc7
export function buildArt(root,jarGeo,mat,desktop){
 const group=parent=>{let g=new T.Group();parent.add(g);return g}
 function basic(hex){
  const color=new T.Color(hex)
  if(desktop)color.convertLinearToSRGB()
  return new T.MeshBasicMaterial({color,side:T.DoubleSide})
 }
 function add(parent,geo,col,x=0,y=0,z=0){
  const o=new T.Mesh(geo,basic(col));o.position.set(x,y,z);parent.add(o);return o
 }
 const ball=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry()
 function knob(p,c,x,y,z,r,h=r,w=r){const o=add(p,ball,c,x,y,z);o.scale.set(r,h,w);return o}
 function block(p,c,x,y,z,w,h,d){const o=add(p,cube,c,x,y,z);o.scale.set(w,h,d);return o}
 function ring(p,r,t,col){return add(p,new T.TorusGeometry(r,t,8,36),col)}
 function path(parent,segments,radius,c){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(radius,radius,1,7),basic(c),segments)
  parent.add(mesh);mesh.frustumCulled=false
  const m=new T.Matrix4(),up=V(0,1,0),q=new T.Quaternion(),d=V(),pos=V(),sc=V()
  return fn=>{
   let a=fn(0)
   for(let i=1;i<=segments;i++){
    const b=fn(i/segments)
    d.subVectors(b,a);sc.set(1,d.length()+radius*.45,1)
    mesh.setMatrixAt(i-1,m.compose(pos.lerpVectors(a,b,.5),q.setFromUnitVectors(up,d.normalize()),sc))
    a=b
   }
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 const stages=[group(root),group(root),group(root)]
 const [thread,gate,water]=stages
 const cords=[path(thread,45,.0065,0xc64739),path(thread,45,.0036,gold)]
 const knot=group(thread)
 ring(knot,.065,.012,ink)
 ring(knot,.066,.009,gold).position.z=.006
 for(let i=-1;i<2;i++)knob(knot,i?clay:gold,0,.096+.025*i,0,.018)
 for(let i=-3;i<=3;i++)block(knot,i%2?0xe86650:0xc14839,i*.006,-.136,.001,.006,.14-.009*Math.abs(i),.008).rotation.z=i*.039
 function tension(time,t,handle){
  knot.position.copy(handle)
  // Same moving pad and phase as Hand1 and Warp in motion.js.
  const tip=V(-5.49,-3.243,.989).multiplyScalar(.2483).applyAxisAngle(V(0,1,0),.761).add(V(-.85,8.8,42.7))
  tip.add(V(-.46*sin(.785398*time)+.31*t,.44*sin(.785398*time+.5)+.71*t,.19*cos(.785398*time)))
  root.worldToLocal(tip)
  const tail=handle.clone().add(V(0,.116,0))
  cords.forEach((update,j)=>update(u=>{
   const p=tail.clone().lerp(tip,u),f=sin(PI*u)
   p.y+=f*((1-t)*.44*sin(time*2-9*u)+1.4-.8*t)
   p.x+=f*((1-t)*.23*sin(7*u+time)+j*.043)
   return p
  }))
 }
 // Folded panels anchored at the track. The leading edges follow separate hands.
 function drape(side){
  const pin=group(gate)
  ring(pin,.057,.009,gold)
  knob(pin,gold,0,-.074,0,.017)
  for(let i=-2;i<=2;i++)block(pin,ivory,i*.009,-.149,0,.008,.118,.009)
  const nu=48,nv=38,xyz=new T.BufferAttribute(new Float32Array((nu+1)*(nv+1)*3),3)
  const rgb=[],index=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const a=j*(nu+1)+i
   if(j*i)index.push(a-nu-2,a-nu-1,a,a-nu-2,a,a-1)
   const col=i===1||i===3||j===nv-2?gold:i===2||j===nv-3?ink:cos(i*.93)<-.2?0xd46250:0xf78d76
   let c=new T.Color(col)
   if(desktop)c.convertLinearToSRGB()
   rgb.push(c.r,c.g,c.b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',xyz);geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(index)
  const panel=add(gate,geo,0xffffff)
  panel.material.vertexColors=true;panel.frustumCulled=false
  return (t,open,reach)=>{
   const height=reach
   const point=(u,y)=>{
    const f=T.MathUtils.smoothstep(4.39-y,0,3.04)
    const gap=.029+f*(.056+open*(1.07-.18*Math.abs(height-y)))
    return [side*(gap+(1.46-gap)*u),y+.07*open*f*(1-u),-.57+.044*cos(u*44.64)+f*(.018*sin(t*1.9+y*2.3+u*9)+.047*open)]
   }
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=i/nu,y=4.38-4.31*j/nv+.028*cos(44.64*u)
    xyz.setXYZ(j*(nu+1)+i,...point(u,y))
   }
   xyz.needsUpdate=true
   pin.position.set(...point(.089,height));pin.position.z+=.115;return pin.position
  }
 }
 const cloth=[drape(-1),drape(1)]
 const pot=group(water),jar=new T.InstancedMesh(jarGeo,mat,1)
 jar.frustumCulled=false;pot.add(jar)
 jar.setMatrixAt(0,new T.Matrix4().makeScale(.67,.67,.67).setPosition(0,-.215,0))
 const content=add(pot,new T.CylinderGeometry(.061,.061,.01,24),0x53c8c2,0,.202,0)
 const stand=group(water)
 for(const [y,r,h,c] of [[.05,.183,.09,ink],[.28,.115,.41,clay],[.49,.143,.08,teal],[.55,.174,.073,sand],[.60,.178,.03,ink]])
  add(stand,new T.CylinderGeometry(r,r*1.06,h,16),c,0,y,0)
 const sapling=group(water)
 for(const [y,r,h,c] of [[.055,.16,.11,clay],[.13,.176,.049,sand],[.156,.15,.012,ink]])add(sapling,new T.CylinderGeometry(r,r*.85,h,14),c,0,y,0)
 const leaves=group(sapling)
 for(let i=0;i<11;i++){
  const o=knob(leaves,[0x4f8f78,0x84ab7e,0xa9c585][i%3],.085*sin(i*2.4),.23+i*.009,.085*cos(i*2.4),.045,.15,.052)
  o.rotation.order='YXZ';o.rotation.y=i*2.4;o.rotation.x=1.18-i*.095
 }
 const buds=group(sapling)
 buds.position.y=.21
 for(let j=0;j<5;j++){
  const x=.119*sin(j*2.4),z=.119*cos(j*2.4),y=.45+.079*sin(j*1.49)
  block(buds,0x447058,x,.5*y,z,.012,y,.012)
  for(let i=0;i<5;i++){
   const a=i*2*PI/5
   knob(buds,i%2?0xff8c73:0xe86350,x+.038*cos(a),y+.038*sin(a),z,.033,.035,.038)
  }
  knob(buds,0xffc867,x,y,z+.036,.023)
 }
 const flow=group(water),stream=path(flow,12,.012,0x8ef4ed)
 const halo=ring(water,.194,.009,gold);halo.rotation.x=PI/2
 const waves=Array.from({length:3},()=>{let o=ring(water,1,.018,ivory);o.rotation.x=PI/2;return o})
 function vessel(s,t){
  pot.position.copy(s.jar);pot.quaternion.copy(s.rotation)
  stand.position.copy(s.home);stand.position.y=.31
  sapling.position.copy(s.plant)
  content.visible=s.fill>.14
  leaves.scale.setScalar(1+s.growth*.52)
  leaves.rotation.z=.075*sin(3*t)*s.growth
  buds.scale.setScalar(s.growth)
  buds.visible=s.growth>.02
  halo.visible=s.full&&!s.done
  halo.position.copy(s.plant);halo.position.y+=.168;halo.scale.setScalar(1+.052*sin(t*5))
  flow.visible=s.pouring
  if(s.pouring){
   const lip=V(0,.236,0).applyQuaternion(s.rotation).add(s.jar),end=s.plant.clone().add(V(0,.2,0))
   stream(u=>V(0,0,0).lerpVectors(lip,end,u).add(V(.019*sin(20*t+u*8)*u,.4*u*(1-u),0)))
  }
  waves.forEach((o,i)=>{
   const f=s.ripple-i*.18
   o.visible=f>=0&&f<1.1
   if(o.visible){o.position.copy(s.splash);o.position.y=.12;o.scale.setScalar(.046+f*.29)}
  })
 }
 const marks=Array.from({length:2},()=>{
  const o=ring(root,.078,.004,ivory);o.material.depthTest=false;o.material.transparent=true;o.material.opacity=.62;o.renderOrder=5;return o
 })
 return {stages,knot,cloth,tension,vessel,marks,tools:{group,add,block,ring,knob,path}}
}
