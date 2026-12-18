import * as T from 'three'
const {sin,cos,PI}=Math
export function props(scene,mat,jarGeometry){
 const cube=new T.BoxGeometry(),bead=new T.IcosahedronGeometry(1,1)
 const m=new T.Matrix4(),n=new T.Matrix4()
 function mesh(g,num){
  const o=new T.InstancedMesh(g,mat,num)
  o.frustumCulled=false;scene.add(o);return o
 }
 const shaft=mesh(cube,500),doors=mesh(cube,20),shuttle=mesh(cube,5)
 const jar=mesh(jarGeometry,1),drops=mesh(bead,16)
 const wood='965435',oak='BD794A',gold='EBB85F',stone='FFDEB8',red='E77764',sea='327E79'
 let count=0
 function block(x,y,z,w,d,h,c,a=0){
  m.makeRotationY(a).scale(new T.Vector3(w,h,d)).setPosition(x,z,-y)
  shaft.setMatrixAt(count,m);shaft.setColorAt(count++,new T.Color('#'+c))
 }
 block(24,-33,-22,5,6,.32,wood)
 for(let i=0;i<6;i++){
  const z=-21.9+i*3.48
  for(let s of [-1,1]){
   block(24,-33+s*2.75,z+1.74,4.6,.25,3.48,i%2?'EDBA8D':'F3C597')
   block(24,-33+s*2.55,z+.23,4.76,.18,.26,wood)
   for(let t of [-1,1])block(24+t*1.92,-33+s*2.42,z+1.74,.26,.26,3.49,oak)
   const x=24+s*2.29
   block(x,-33,z+.58,.24,5.4,1.16,i<3?'E6A973':'F6C695')
   block(x,-33,z+3.16,.24,5.4,.64,stone)
   for(let t of [-1,1]){
    block(x,-33+t*1.86,z+2,.24,1.72,1.68,i<3?'E6A973':'F6C695')
    block(x-s*.15,-33+t*1.08,z+2,.13,.19,1.68,stone)
    block(x-s*.05,-33+t*.87,z+2,.14,.1,1.68,wood)
   }
   block(x-s*.08,-33,z+1.15,.42,2.55,.14,oak)
   block(x-s*.12,-33,z+2.86,.35,2.68,.15,wood)
   block(x-s*.13,-33,z+.25,.1,5.2,.2,i%2?sea:wood)
   for(let t=-3;t<=3;t++)block(x-s*.2,-33+t*.55,z+.25,.05,.13,.13,gold)
   let y=-33+.62*(i%2?1:-1)
   block(x-s*.17,y,z+2.24,.049,.53,1.16,i%3?red:sea)
   for(let h of [1.72,1.79])block(x-s*.2,y,z+h,.03,.54,.035,stone)
  }
 }
 shaft.count=count
 function item(o,i,c){o.setColorAt(i,new T.Color('#'+c))}
 for(let j=0;j<2;j++)for(let i=0;i<10;i++)item(doors,j*10+i,i<2?wood:i<8?oak:gold)
 ;[wood,red,gold,gold,stone].forEach((c,i)=>item(shuttle,i,c))
 for(let i=0;i<16;i++)item(drops,i,i%3?'B8FFF1':'FEF5DD')
 return function update({lift,gate,loom,dip,pool,drip,inCourt}){
  shaft.visible=lift<-.005
  doors.visible=!inCourt&&gate>.001
  if(doors.visible){
   for(let j=0;j<2;j++){
    let s=j?1:-1
    m.makeRotationY(-s*(1-gate)*PI/2).setPosition(22.56,lift,33-s*1.39)
    for(let i=0;i<10;i++){
     if(i<2)n.makeScale(.1,.12,1.37).setPosition(0,i?1.24:.44,s*.695)
     else if(i<8)n.makeScale(.08,.9,.118).setPosition(0,.84,s*(i-1.5)*.228)
     else n.makeScale(.16,.16,.12).setPosition(0,i===8?.44:1.24,s*.075)
     doors.setMatrixAt(j*10+i,n.premultiply(m))
    }
   }
   doors.instanceMatrix.needsUpdate=true
  }
  shuttle.visible=!inCourt
  if(shuttle.visible){
   m.makeRotationY(-.42).setPosition(3.52,3.09,30.76)
   const x=.366*sin(loom)
   for(let i=0;i<5;i++){
    if(i===0)n.makeScale(.29,.054,.065).setPosition(x,0,.195)
    else if(i===1)n.makeScale(.14,.071,.076).setPosition(x,0,.195)
    else if(i<4)n.makeScale(.027,.067,.078).setPosition(x+(i===2?-.089:.089),0,.195)
    else n.makeScale(.5+x,.012,.014).setPosition((x-.5)/2,0,.191)
    shuttle.setMatrixAt(i,n.premultiply(m))
   }
   shuttle.instanceMatrix.needsUpdate=true
  }
  jar.visible=dip>0&&dip<1;drops.visible=drip>=0&&drip<.92
  if(jar.visible){
   let k=T.MathUtils.smoothstep(dip,0,.31)*(1-T.MathUtils.smoothstep(dip,.62,1))
   let tilt=T.MathUtils.smoothstep(dip,.24,.43)*(1-T.MathUtils.smoothstep(dip,.48,.67))
   let a=Math.atan2(pool.x,pool.y),r=6.98-1.02*k
   m.makeRotationY(a).setPosition(r*sin(a),2.24+.37*sin(PI*k)-.252*k,cos(a)*r)
   m.multiply(n.makeRotationX(-1.61*tilt)).scale(new T.Vector3(.86,.86,.86))
   jar.setMatrixAt(0,m);jar.instanceMatrix.needsUpdate=true
  }
  if(drops.visible){
   for(let i=0;i<16;i++){
    let f=Math.min(1,drip*(1.4+i%4*.28)),r=.13+f*.46,a=i*2.4
    let s=.024*(1-f*f)
    drops.setMatrixAt(i,m.makeScale(s,1.6*s,s).setPosition(pool.x+r*sin(a),2.04+f*(1-f)*(.8+i%3*.4),pool.y+r*cos(a)))
   }
   drops.instanceMatrix.needsUpdate=true
  }
 }
}
