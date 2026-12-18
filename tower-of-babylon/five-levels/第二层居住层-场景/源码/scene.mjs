// Local coordinate convention: x east, y north, z up. All units in metres.
import * as T from '../../第一层-巨人与运输层-免费版/node_modules/three/build/three.module.js'
import {GLTFLoader} from '../../第一层-巨人与运输层-免费版/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import fs from 'node:fs'
import {glb} from './glb.mjs'
const first='../第一层-巨人与运输层-免费版/',lib='../第二层居住层-三维模型/', read=f=>fs.readFileSync(f)
const {sin,cos,PI,abs,max,min,hypot,floor,atan2}=Math, tau=PI*2,V=(...a)=>new T.Vector3(...a),Z=V(0,0,1)
let seed=24013
const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296),pick=x=>x[floor(x.length*rnd())],seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)),P=(r,a,z)=>[r*sin(a),-r*cos(a),z],at=([x,y,z],a,u,v,h)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z+h],mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
const cream='FFF0D3',stone='FFE2BE',sand='F4C697',salmon='F0A582',pink='EE7762',red='BD5345',linen='FFF6DE',wood='955334',elm='C17C4D',brass='EEAD5A',dark='553534',teal='378C87',sage='81AA86',pale='B5CE8B',leaf='528E78',sea='81CEC8',ink='52393F',rope='DDA164'
const assets={},place=[],stats={},objects={}
let part,zone='Court'
function start(id){assets[id]=part={pos:[],idx:[],norm:[],color:[]}}
function put(id,p=[0,0,0],a=0,s=1,t=s,u=s){place.push([zone,id,...p,a,s,t,u]);stats[id]=(stats[id]||0)+1}
function fixed(id){start(id);put(id)}
function append(g,c,m=new T.Matrix4(),deform=null){
 let pos=g.attributes.position,ns=g.attributes.normal,x=V(),n=V(),C=new T.Color('#'+c),N=new T.Matrix3().getNormalMatrix(m),o=part.pos.length/3
 let col=C.toArray().map(v=>Math.round(255*v))
 for(let i=0;i<pos.count;i++){
  x.fromBufferAttribute(pos,i).applyMatrix4(m);n.fromBufferAttribute(ns,i).applyNormalMatrix(N)
  if(deform)deform(x,n)
  part.pos.push(x.x,x.z,-x.y);part.norm.push(n.x,n.z,-n.y);part.color.push(...col,255)
 }
 if(g.index)for(const j of g.index.array)part.idx.push(j+o)
 else for(let i=0;i<pos.count;i++)part.idx.push(o+i)
}
function box(c,p,w,d,h,a=0){append(new T.BoxGeometry(w,d,h),c,new T.Matrix4().makeRotationZ(a).setPosition(...p))}
function rod(c,p,q,r,s=r,N=8){
 let u=V(...q).sub(V(...p)),h=u.length()
 if(h<.00001)return
 let g=new T.CylinderGeometry(s,r,h,N).rotateX(PI/2)
 append(g,c,new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Z,u.normalize())).setPosition(...mix(p,q,.5)))
}
function blob(c,p,x,y=x,z=x,k=0){append(new T.IcosahedronGeometry(1,k).scale(x,y,z).translate(...p),c)}
function line(c,pts,r){for(let i=1;i<pts.length;i++)rod(c,pts[i-1],pts[i],r,r,6)}
function surface(c,nu,nv,F){
 let coords=[],ix=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  coords.push(...F(i/nu,j/nv));let b=j*(nu+1)+i
  if(i*j)ix.push(b-nu-2,b-nu-1,b,b-nu-2,b,b-1)
 }
 custom(c,coords,ix)
}
function custom(c,pts,ix){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();append(g,c)}
function basin(c,x,y,z,r,h,N=64){rod(c,[x,y,z-h],[x,y,z],r,r,N)}
function ann(c,r,R,z,h,a=0,b=tau,N=72,x=0,y=0){
 const pts=[],ix=[]
 for(let i=0;i<=N;i++){
  const A=a+i*(b-a)/N
  for(const [v,H] of [[r,z-h],[R,z-h],[R,z],[r,z]])pts.push(x+sin(A)*v,y-cos(A)*v,H)
  if(i)for(let j=0;j<4;j++){let u=4*i-4+j,v=4*i-4+(j+1)%4;ix.push(u,v,v+4,u,v+4,u+4)}
 }
 let l=N*4;ix.push(0,2,1,0,3,2,l,l+1,l+2,l,l+2,l+3)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();append(g,c)
}
// Capture ranges before merging the original articulated parts into static GLB meshes.
const motion={}
function tag(id,kind,build){
 const a=part.pos.length/3;build()
 if(kind)(motion[id]??=[]).push([a,part.pos.length/3,kind])
}
const H=1.92,N=26,step=tau/N,R=15.65
for(let i=1;i<=10;i++){
 const id='A'+String(i).padStart(2,'0'),folder=fs.readdirSync(lib).find(n=>n.startsWith(id+'-')),bytes=read(lib+folder+'/'+id+'.glb')
 const model=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')).scene
 model.rotation.x=PI/2;model.updateMatrixWorld(true)
 for(let lite of (i===1||i===2||i===3?[0,1]:[0])){
 start(id+(lite?'L':''))
 model.traverse(o=>{
 if(!o.isMesh)return
 const name=o.name,loc=V().setFromMatrixPosition(o.matrixWorld)
 if(lite&&/Pin|Endgrain|Louver|Pull|Tenon|Doorplank|Lozenge|Archstone/.test(name))return
 if(i===6&&o.parent.name.startsWith('Gate'))return
 if(i===3&&loc.x>2.83&&/Shaft|Abacus|Plinth|Lozenge/.test(name))return
 if(i===3&&/Gallery|Threshold|Cornice/.test(name))return
 if(i===3&&lite&&/Baluster/.test(name))return
 let m=o.matrixWorld.clone()
 let deform=null
 if(i===4){
  if(loc.z<3.65)deform=(p,n)=>{let f=.70+.29*Math.min(1,Math.max(0,(p.z-.8)/1.7));p.x*=f;p.y*=f}
 }
 if(i===3)deform=(p,n)=>{
   const a=(1.65-p.x)*step/3.3,r=R+p.y
   p.set(r*sin(a),-r*cos(a),p.z);n.set(-n.x,-n.y,n.z).applyAxisAngle(Z,a)
 }
 if(i===1&&lite&&name.includes('Panel')){}
 const group=o.parent.name
 const kind=i===6?(/Drum/.test(group)?1:/Lever/.test(group)?2:0):
   i===7&&group.startsWith('Curtain')?3:i===9&&group.startsWith('Beater')?4:
   i===4&&/Crown|Leaf|Twig|Chime|Tassel|Bell|Thread|Bead|Cord/.test(name)?5:0
 tag(id,kind,()=>append(o.geometry,o.material.color.getHexString(),m,deform))
 })
 if(i===1&&lite)box(wood,[-1.05,-3.266,.983],.94,.08,1.79)
}
}
// Lighter, closed forms for distant terraces
start('A01L')
box(stone,[0,-2,1.55],4.8,4,3.1)
for(const s of [-1,1]){
 box(sand,[s*2.275,-2,3.26],.25,4,.42)
 box(dark,[1.31+s*.32,-4.012,1.87],.24,.035,.29)
}
box(cream,[0,-3.94,3.26],4.8,.16,.42)
box('965E48',[-1.02,-4.016,.79],1.94,.05,1.58)
rod('965E48',[-1.02,-4.04,1.58],[-1.02,-3.84,1.58],.97,.97,20)
box(wood,[-1.02,-4.064,.93],.89,.08,1.86)
for(let j=-2;j<=2;j++)box(wood,[j*.96,-4.12,2.77],.20,.24,.16)
start('A02L')
box(wood,[0,-.80,-.092],3,1.6,.184)
for(let s of [-1,1]){
 box(elm,[s*1.439,-.82,.50],.115,1.59,.99)
 rod(wood,[s*1.14,0,-1.2],[s*1.14,-1.37,-.146],.102)
}
for(let i=0;i<15;i++)box(elm,[-1.4+.20*i,-1.55,.5],.163,.087,.98)
box(wood,[0,-1.55,.95],3,.108,.114)
function pot(c,p,r,h){
 const [x,y,z]=p,Q=t=>[x,y,z+t*h]
 for(const [a,b,u,v,k] of [[0,.17,.54,.75,c],[.17,.56,.75,1,c],[.56,.76,1,.86,c],[.76,.92,.86,.55,c],[.92,1,.64,.66,brass]])rod(k,Q(a),Q(b),u*r,v*r,12)
 basin(dark,x,y,z+h+.003,r*.5,.01,12)
}
for(let i=0;i<4;i++){
 start('Garden'+i)
 pot([elm,teal,salmon,sand][i],[0,0,0],.28,.5)
 for(let j=0;j<15;j++){
  let a=j*2.4,r=.145+.222*rnd(),h=.705+.42*rnd()
  const p=P(r,a,h),q=P(r*.6,a,h-.07)
  rod(leaf,[0,0,.47],q,.017,.009)
  rod(pick([pale,sage,leaf]),q,p,.065,.006,6)
  if(j%2===0){
   blob(brass,p,.048,.048,.048,1)
   for(let t=0;t<5;t++)blob(i===1?cream:pink,at(p,t*PI*.4,.064,0,.005),.045,.045,.054)
  }
 }
}
start('Jar');pot('D67D51',[0,0,0],.28,.71);basin(teal,0,0,.36,.283,.053,14)
function garden(p,s=1){put('Garden'+floor(rnd()*4),p,0,s)}
function cloth(id,c){
 start(id)
 const fn=(u,v)=>[(u-.5)*2,-.085-.08*sin(u*PI*9)-v*v*.18-.18*sin(v*PI),-.1-v*(2.5+.36*sin(u*PI)+.075*cos(6*PI*u))]
 surface(c,15,5,fn)
 for(let t of [.83,.865,.963])line(cream,seq(12,i=>{let q=fn(i/11,t);q[1]-=.008;return q}),t===.865?.022:.011)
 for(let j=0;j<13;j++){let p=fn(j/12,1);rod(brass,p,at(p,0,0,0,-.11),.012,.027,4)}
}
cloth('Silk',pink);cloth('Linen',cream);cloth('Teal',teal)
function laundry(p,q,count=6){
 const sag=u=>{let r=mix(p,q,u);r[2]-=.34*sin(u*PI);return r}
 line(wood,seq(17,i=>sag(i/16)),.016)
 for(let i=0;i<count;i++){
  const h=.45+rnd()*.61
  surface(pick([pink,teal,cream,linen,salmon]),8,3,(u,v)=>{let r=sag((i+.07+u*.83)/count);r[2]-=h*v;r[1]+=.07*sin(u*13)+v*v*.17;return r})
 }
}
// Small robed figures, in varied poses
for(let i=0;i<7;i++){
 start('Citizen'+i)
 let c=[cream,pink,teal,stone,'CC7455',sage,cream][i],d=[salmon,linen,brass,teal,sand,linen,cream][i],skin='B97048'
 for(let s of [-1,1]){
  blob(wood,[s*.092,-.038,.064],.081,.149,.062,1)
  let a=[s*.161,0,1.24],b=[s*.259,-.062,.99],e=[s*.093,-.25,.92]
  if(i%3===2&&s===1)e=[.382,-.267,1.35]
  if(i%3===0)e=[s*.219,-.125,.73]
  rod(c,a,b,.089,.103);rod(skin,b,e,.062,.047);blob(skin,e,.054,.05,.077,1)
 }
 rod(c,[0,0,.11],[0,0,.97],.252,.143,13);rod(c,[0,0,.9],[0,0,1.26],.144,.211,14)
 rod(d,[0,0,.91],[0,0,.998],.167,.155,14)
 blob(d,[0,0,1.31],.255,.191,.12,1)
 blob(skin,[0,-.037,1.498],.135,.143,.181,2)
 blob(i===4?dark:d,[0,.003,1.574],.164,.161,.147,2)
 blob(skin,[0,-.169,1.483],.028,.04,.042)
 for(let s of [-1,1])blob(dark,[s*.058,-.169,1.506],.018,.008,.011)
 rod(d,[0,0,.145],[0,0,.166],.254,.25,15)
 for(let j=0;j<12;j++)rod(c,P(.24,j*PI/6,.12),P(.127,j*PI/6,.924),.023,.014)
 if(i===3||i===4)blob(dark,[0,-.086,1.382],.103,.099,.114,1)

 if(i%2===0)rod(d,[0,.112,1.55],[0,.181,1.054],.119,.17)
}
function npc(p,a,s=1){put('Citizen'+floor(rnd()*7),p,a,s)}

zone='Court'
fixed('Mosaic')
basin(stone,0,0,H-.012,20.7,.66,104)
ann(cream,7.16,8.04,H,.02)
for(let r of [7.36,7.94,13.72,14.55])ann(teal,r,r+.053,H+.008,.018)
for(let i=0;i<88;i++){
 const a=i*tau/88
 box(i%2?salmon:teal,P(7.67,a,H+.013),.257,.257,.014,a+PI/4)
 box(cream,P(7.67,a,H+.021),.119,.119,.008,a+PI/4)
 if(i%2===0)box('DBA777',P(11.12,a,H-.004),.021,6.1,.012,a)
}
ann(sand,6.73,7.19,H+.19,.38)
for(let i=0;i<68;i++)ann(i%3?cream:stone,6.65,7.26,H+.31,.125,tau*i/68+.002,tau*(i+1)/68-.002,3)
fixed('Water')
basin('63CDC3',0,0,H+.102,6.734,.12,96)
for(let i=0;i<46;i++){
 let p=P(2.0+4.05*rnd(),i*2.4,H+.112)
 for(let r of [.21,.36,.53])ann(i%2?'B4EFE1':'50B3B2',r,r+.025,p[2],.008,i,i+3.4,20,p[0],p[1])
}
put('A04',[0,0,H+.08],-.37,1.28,1.24,1.21)
fixed('Arcades')
for(let l=0;l<8;l++){
 const z=H+l*4.8
 // the stair turns up into the east gallery
 if(l===1)ann(cream,15.27,20.14,z,.31,1.625,tau+1.300,126)
 else if(l)ann(l%2?stone:cream,15.27,20.14,z,.30,0,tau,130)
 for(let j=0;j<N;j++){
  const a=j*step,w=2*18.63*Math.tan(step/2)
  if(!l&&j===0)continue
  const clearStair=(l===0||l===1)&&(j===5||j===6)
  if(!clearStair)put(l>2?'A03L':'A03',[0,0,z],a)
  const c=pick([salmon,'F8BD9D','F7D2AB','FAC2A5'])
  box(c,P(19.02,a,z+2.4),w+.21,.72,4.80,a)
  box('AC6957',P(18.63,a,z+1.08),1.18,.13,2.16,a)
  for(let s of [-1,1]){
   box(dark,at(P(18.57,a,z+1.76),a,s*1.38,0,0),.54,.076,.80,a)
   box(cream,at(P(18.50,a,z+1.32),a,s*1.38,0,0),.69,.20,.114,a)
  }
  if(clearStair)continue
  if(l<4){
   const point=(u,v,t)=>at(P(18.546,a,z),a,u,v,t)
   rod('AD6B50',point(0,0,2.125),point(0,.08,2.125),.593,.593,18)
   for(let t of [.35,1.76])box(wood,point(0,.042,t),1.19,.045,.084,a)
   for(let s of [-1,1])box(stone,point(s*.663,0,1.04),.14,.12,2.08,a)
   line(stone,seq(14,i=>point(.66*cos(i*PI/13),0,2.08+.66*sin(i*PI/13))),.076)
   for(let i=0;i<4;i++)box(wood,point(-.36+i*.24,.043,1.085),.015,.036,2.17,a)
   box(pick([sand,cream,salmon]),point(0,-.35,2.94),1.89,.96,.10,a)
   rod(brass,point(.32,.077,1),point(.32,.145,1),.058)
  }
  if((l+j)%3===0&&l>=2)put('Garden1',P(15.56,a-.076,z+1.20),a,.71)

  if((j+3*l)%4===1&&l>0)put(pick(['Silk','Silk','Teal','Linen']),P(15.21,a,z+1.19),a+PI,.59+rnd()*.52,1,.81+rnd()*.95)
  if((j+5*l)%4===3)garden(P(15.99,a+.06,z+.04),.8+rnd()*.5)
  if((j+2*l)%7===2)npc(P(16.46,a,z+.02),a+PI,.95)
  if(l===0&&j%2){
    garden(P(14.36,a,z),1.4);put('Jar',P(14.47,a+.055,z),a)
  }
 }
 if(l>1){
  ann(l%2?salmon:'EBB490',15.16,15.41,z-.17,.145)
  ann(cream,15.12,15.43,z-.12,.042)
 }
}
ann(cream,13.9,20,H+38.5,.62)
ann(brass,13.79,14.1,H+38.44,.131)
ann(teal,13.89,14.1,H+38.11,.153)
put('A08',[10.47,-3.315,H],0,.78,.78,1)
put('A08',[13.785,0,H+2.40],-PI/2,.78,.78,1)
box(cream,[17.236,-4.506,H+4.648],2.218,2.382,.302)
ann(stone,17.98,20.14,H+4.8,.31,1.29,1.635,14)
ann(cream,15.26,18.18,H+4.8,.31,1.597,1.647,5)
for(let j of [3,10,14,18,22]){
 const a=j*step
 const pt=(u,v,z)=>at(P(15.12,a,H),a,u,v,z)
 for(let h of [4.41,14.01]){
  surface(j%2?'F39576':'FCA28B',26,9,(u,v)=>pt(5.84*(u-.5),.21+v*1.94,h-.70*v-.50*sin(PI*u)+.095*sin(PI*10*u)))
  for(let t of [-2.92,2.92])rod(wood,pt(t,0,h),pt(t,2.24,h-.77),.056)
  line(brass,seq(27,i=>pt(5.84*(i/26-.5),2.15,h-.70-.50*sin(PI*i/26)+.095*sin(PI*10*i/26))),.034)
 }
}
for(let i=0;i<9;i++){
 const a=i*tau/9+.36
 if(i===1)continue
 const q=P(14.9,a,H+9.68)
 laundry(at(q,a,-2.86,0,.32),at(q,a,2.86,0,.32),7)
}
for(let j of [2,3,9,11,14,17,19,21,23,24]){
 let a=j*step
 if(j%2){
 const p=P(11.87,a,H)
 box(wood,at(p,a,0,0,.824),2.34,1.02,.105,a)
 for(let s of [-1,1]){
  box(elm,at(p,a,0,s*.86,.43),2.25,.35,.096,a)
  for(let k of [-1,1]){
   box(wood,at(p,a,k*.84,s*.86,.203),.103,.103,.408,a)
   box(wood,at(p,a,k*.84,s*.35,.4),.12,.12,.80,a)
  }
  basin(cream,...at(p,a,s*.766,0,.92),.195,.044,18)
 }
 put('Jar',at(p,a,0,0,.88),a,.54)
 for(let i=0;i<7;i++)blob(i%2?pink:brass,at(p,a,rnd()*.4-.7,rnd()*.43-.28,.95),.079)
 }else put('A09',P(13.25,a,H),a+PI)
 npc(P(12.03,a+.132,H),a-PI/2)
 garden(P(12.03,a-.144,H),1.13)
}
for(let j of [2,8,13,17,21]){
 let a=j*step
 npc(P(7.91,a,H),a);npc(P(8.09,a+.12,H),a-PI/2,.82)
 put('A10',P(7.64,a-.088,H),0,.86)
}
for(let a of [-1.6,2.45]){
 let p=P(7.013,a,H)
 box(salmon,at(p,a,0,0,.855),1.29,.55,1.71,a)
 box(cream,at(p,a,0,0,1.73),1.4,.73,.119,a)
 box(teal,at(p,a,0,.285,1),.82,.074,1.17,a)
 box(cream,at(p,a,0,.545,1.12),.36,.62,.235,a)
 line('91E7E0',seq(13,i=>at(p,a,0,.85+.58*i/12,1.104-(i/12)**2)),.085)
}
zone='Threshold'
fixed('Portal')
put('A07',[0,-26.11,H])
for(let s of [-1,1]){
 box(sand,[2.43*s,-22.05,H+2.78],[1.31][0],7.1,5.56)
 for(let j=0;j<4;j++){
  box(cream,[1.72*s,-25+j*1.84,H+2.27],.23,.41,4.54)
  box(teal,[1.72*s,-25+j*1.84,H+3.92],.24,.422,.16)
 }
}
box(cream,[0,-22.05,H+4.99],4.1,7.12,.93)
box(stone,[0,-23.02,H+6.26],5.77,5.12,1.657)
box(cream,[0,-25.48,H+5.97],5.93,.42,.19)

box(stone,[0,-23.7,H-.28],5.08,8.23,.56)
box(pink,[0,-23.68,H+.013],1.97,7.58,.025)
for(let s of [-1,1])for(let t of [.78,.89])box(cream,[s*t,-23.68,H+.031],.036,7.58,.013)
for(let i=0;i<12;i++){
 box(i%2?stone:cream,[0,-31.9+.18+i*.36,(i+1)*.08-.26],4.26,.3601,(i+1)*.16+.52)
 for(let s of [-1,1])box(sand,[s*2.21,-31.9+.18+i*.36,(i+1)*.16-.08],.19,.36,.63)
}
box(sand,[0,-33.98,-.65],10.2,4.185,1.30)
for(let s of [-1,1]){
 box(stone,[3.92*s,-30.12,-7.83],1.28,10.24,13.12)
 for(let j=0;j<4;j++)box(sand,[s*3.92,-35.16,-2.071-j*3.62],1.53,.36,.26)
}

box(cream,[0,-35.84,.285],10.2,.42,.57)
for(let s of [-1,1]){
 box(salmon,[s*3.9,-29.12,.12],3.12,5.56,3.60)
 box(cream,[s*3.9,-29.12,1.86],3.24,5.57,.12)
 put('A01',[s*5.13,-25.01,H],0,1.07)
 put('A01',[s*3.86,-24.31,H+3.85],0,.99)
 put('A02',[s*3.86-.89,-28.3,H+3.93],0,.99)
 for(let k=0;k<3;k++)garden([s*(2.73+k*.83),-31.28,H],.59+rnd()*.25)
 put('A10',[s*1.37,-27.09,H],0,1.23)
}
put('A09',[3.52,-30.76,H],-.42)
npc([2.77,-30.23,H],1.34)
npc([-3.04,-30.42,H],.9)
put('A10',[-2.99,-31,H])
put('Jar',[-2.45,-30.9,H],0,.74)
garden([3.28,-35.1,0],1.14);put('A10',[2.62,-35.08,0])
zone='Village'
fixed('Masonry')
ann('E9A780',19.73,23.26,H+39.42,33.66)
ann('E1A176',19.73,23.26,H+5.76,6.22,.12,tau-.12)
ann('F1B184',19.82,23.26,H-.46,50.2)
for(let z=-46;z<39;z+=4)if(z<0||z>6)ann('F3C295',23.24,23.49,z,.28)
for(let l=-5;l<10;l++){
 const n=30,delta=tau/n
 for(let j=-n/2;j<n/2;j++){
  const a=(j+.5*(abs(l)%2))*delta,front=abs(a)<1.45
  if(abs(a)<.302&&l>=-1&&l<=1)continue
  let r=22.48+rnd()*(l>4?1.1:2.04),h=l*3.60+1.62
  let s=(r*delta+.31)/4.8,d=.94+rnd()*.23
  put(abs(a)<.96&&abs(l)<3?'A01':'A01L',P(r,a,h),a,s,d,1)
  if((l+j*3)%4!==0){
   let pos=at(P(r+4.028*d,a,h),a,-.90,0,.081)
   put(abs(a)<.96&&abs(l)<3?'A02':'A02L',pos,a,.91,.88,.91)
   if(front){
    if(rnd()<.52)npc(at(pos,a,.1,-.63,0),a+.26)
    if(rnd()<.82)garden(at(pos,a,-1,-.48,0),.82)
    if(rnd()<.57)put(pick(['Silk','Linen','Teal']),at(pos,a,.24,-1.39,.95),a,.7,1,.61)
   }
  }
  if(front&&rnd()<.56){
   const p=P(r+4.05*d,a,h+3.05)
   laundry(at(p,a,-2.35,-.45,0),at(p,a,2.32,-.45,0),6)
   for(const s of [-1,1])rod(wood,at(p,a,s*2.35,-.47,0),at(p,a,s*2.35,.6,0),.044)
  }
 }
}
for(let a of [-.71,.92,1.12,-1.26]){
 let r=27.42
 for(let j=0;j<21;j++){
 let b=a+j*.016
 box(stone,P(r,b,j*.171-2.06),.477,1.60,.36,b)
 box(cream,P(r+.71,b,j*.171-1.71),.48,.22,.742,b)
 }
}

fixed('OuterTerraces')
for(let i=0;i<6;i++){
 let x=-2+i*4.99,y=-30+max(0,x)*.33,h=-13.1
 box('F0B787',[x,y+5.3,h],[5.02][0],10.6,22.86)
 for(let j=0;j<3;j++){
  if(i<2)continue
  const z=-1.68+j*3.60, py=y+4.05+j*1.71
  put('A01',[x,py,z],0,1.035,1,1)
  if(i>=2){
   put('A02',[x-.9,py-4.03,z+.08],0,.98)
   if(j%2===0)put('Silk',[x-.84,py-5.615,z+1.08],0,.85,1,.81)
   garden([x-1.8,py-4.58,z+.08],.92)
   npc([x-.65,py-4.61,z+.08],.4)
  }
 }
}
for(let j=0;j<5;j++){
 const z=-18.91+3.6*j
 for(let x of [6.12,11.12,16.12]){
 put('A01L',[x,-25.42+x*.206,z])
 put('A02L',[x-.9,-29.45+x*.206,z+.08])
 if(j%2===1)put('Silk',[x-.9,-31.02+x*.206,z+1.08],0,.88)
 }
}
for(let i=0;i<5;i++){
 const p=[16.2+i*.38,-28.55,6.9+i*.59]
 line(wood,[p,at(p,0,0,7.2,2.77)],.082)
}
zone='Arrival'
fixed('Landing')
put('A06',[24,-33,-.237],-PI/2)
tag('Landing',6,()=>box(wood,[23.99,-33,-.128],3.23,3.16,.065))
for(let j=0;j<40;j++){
 const x=5+j*.25
 const z=u=>-.65*(1-((u-10)/5)**2)-.114
 tag('Landing',7,()=>surface(wood,1,1,(u,v)=>[x+.251*u,-33.69+1.38*v,z(x+.25*u)]))
}
put('A05',[5,-33,0])
box(sand,[18.7,-33,-.47],7.4,5.31,.94)
for(let y of [-35.49,-30.51]){
 box(stone,[18.7,y,.33],7.4,.325,.66)
 box(cream,[18.7,y,.68],7.46,.38,.10)
}
for(let x of [15.15,22.23])for(let s of [-1,1])box(cream,[x,-33+s*1.65,.331],.31,1.42,.662)
for(let x of [16.42,20.51]){
 box(stone,[x,-30.21,-9.4],1.53,9.55,17.09)
 for(let j=0;j<5;j++)box(cream,[x,-34.94,-2-j*3.3],1.79,.32,.34)
}
for(let s of [-1,1])for(let t of [-1,1]){
 const x=24+1.48*s,y=-33+1.48*t
 tag('Landing',8,()=>rod(rope,[x,y,1.16],[x,y,7.26],.055))
 box(elm,[x,y,7.42],.28,.32,.47)
 rod(wood,[x,y-.17,7.05],[x,y+.17,7.05],.309,.309,24)
 rod(brass,[x,y-.21,7.05],[x,y+.21,7.05],.114)
}
for(let x of [22.52,25.48])box(wood,[x,-29.62,7.61],.32,10.85,.34)
for(let x of [16.2,18.53,21.48]){
 garden([x,-31,0],1.1);put('Jar',[x+.44,-31.15,0],.3,.84)
}
put('A10',[20.95,-34.89,0],0,1.04)
for(let i=0;i<11;i++)box(elm,[15.33+i*.657,-33,.003],.013,4.98,.006)
npc([17.61,-31.72,0],-.64)
npc([18.62,-31.57,0],-1.91,.95)
npc([3.79,-34.23,0],1.83,.96)

zone='Weaver'
const enlargement=1.30, gp=[-.85,-42.7,8.8],angle=.761,scale=.191*enlargement
const skinRGB=new T.Color('#799C98').toArray().map(x=>Math.round(255*x))
const beardRGB=new T.Color('#577D80').toArray().map(x=>Math.round(255*x))
for(let id of ['Head','Giant','Lower','Upper']){
 start('Spirit'+id)
 const mesh=JSON.parse(read(first+'tailor.json'))[id]
 for(let [col,v] of Object.entries(mesh)){
 // Group embroidery, jewellery and facial details into their parent colour planes.
 const beard=['422424','603125','311E22'].includes(col)
 const wrap=['EF9536','CB7030','FFCE6A','F8B84F','FDB84F','F2A136','9B4325','FFE1A0','24656A'].includes(col)
 const head=beard?'577D80':wrap?'95B6AB':'799C98'
 const trim=['EF9536','F8B84F','FFE1A0','CB7030','DF8433'].includes(col)
 const k=new T.Color('#'+(id==='Head'?head:trim?'688E8D':'53797D'))
 const firstVertex=part.color.length/4
 const used=[...new Set(v.f.flat())],remap=new Map(used.map((x,i)=>[x,i]));custom(k.getHexString(),used.flatMap(j=>v.p[j]),v.f.flat().map(x=>remap.get(x)))
 if(id==='Head'&&!wrap){
  // Eyebrows and beard share a swatch. Assign the brow and mouth by local position.
  used.forEach((j,i)=>{
   const [x,y,z]=v.p[j]
   const tone=z<70.5&&x>-176&&Math.abs(y+5)<16?beardRGB:
     z>85&&z<103&&x>-175&&Math.abs(y+5)<21?skinRGB:null
   if(tone)for(let k=0;k<3;k++)part.color[(firstVertex+i)*4+k]=tone[k]
  })
 }
 }
 put('Spirit'+id,gp,angle,scale)
}
for(let i of [0,1]){
 let d=JSON.parse(read(first+'hand'+i+'.json'))
 start('Hand'+i);custom('BAD8C3',d.pos,d.idx);put('Hand'+i,gp,angle,scale)
}
fixed('Warp')
// Same local contact vertices as the two hands, transformed about their shared origin.
const contact=(x,y,z)=>at(gp,angle,x*scale,y*scale,z*scale)
const left=contact(-5.49,-.989,-3.243),right=contact(6.281,-1.952,-13.067)
for(let j=0;j<16;j++){
 let a=j%2===0?left:right,b=[5+j*.805,-34.95+sin(.6*j)*.17,8.24+.27*cos(j*.7)]
 tag('Warp',9+j,()=>line(j%3?pink:red,seq(25,i=>{let p=mix(a,b,i/24);p[2]-=(.76+.08*j)*sin(i*PI/24);return p}),.026))
}
for(let j=0;j<4;j++){
 fixed('Canopy'+j)
 const f=(u,v)=>[5+3.22*(j+u)-v*6.35,-34.95+v*(10.4+j*.41),8.24+3.31*v-3.25*sin(v*PI)+.245*cos((j+u)*2*PI)+.055*sin(19*PI*u)]
 surface(j%2?'F88974':'ED7361',27,32,f)
 for(let t of [.03,.055,.958])line(j%2?brass:'FFBE92',seq(36,i=>f(t,i/35)),.029)
 for(let t of [0,1]){
 let p=f(t,0)
 line(wood,[p,[p[0],-29.76,9.21],[p[0],-23.31,10.29]],.036)
 }
}
fixed('Streamer')
for(let k=0;k<6;k++){
 let p=[-7-k*.94,-30.6+k*.76,9.22+k*1.18],q=[-3+k*.67,-24.7,10.08+k*.88]
 tag('Streamer',25+k,()=>line(pink,seq(30,i=>{let v=mix(left,p,i/29);v[2]-=2.3*sin(PI*i/29);return v}),.03))
 surface(k%2?salmon:pink,24,9,(u,v)=>{let a=mix(p,q,u);a[2]-=1.76*sin(PI*u)+v*(1.2+.28*cos(5*u));a[1]+=.19*sin(u*9);return a})
}
zone='Horizon'
fixed('LowCity')
basin('F0CE95',0,0,-70,420,.58,96)
for(let j=0;j<83;j++){
 const a=j*2.4,r=45+rnd()*112,x=cos(a)*r,y=sin(a)*r
 for(let u=0;u<7;u++)for(let v=0;v<4;v++){
 const h=2+rnd()*5
 box(pick([cream,stone,sand,salmon]),[x+(u-3)*2.7,y+v*2.7,-70+h/2],1.88,1.87,h)
 }
 if(j%4===0)for(let k=0;k<6;k++)box(k%2?cream:sand,[x-5,y-6,-69+2.7*k],14-k*2,14-k*2,2.8)
}
for(let j=0;j<60;j++){
 let a=-180+j*6;box('71C2C5',[a,-93+14*sin(a*.055),-69.88],6.1,14,.46)
}
start('Cloud')
for(let j=0;j<13;j++)blob('FFFAE8',[(rnd()-.5)*20,(rnd()-.5)*9,rnd()*2],3+rnd()*4,3+rnd()*4,1.8+rnd()*2.71,1)
for(let i=0;i<235;i++){
 let r=49+Math.pow(rnd(),.72)*205
 put('Cloud',P(r,i*2.4,-24-21*rnd()),rnd()*4,1+2*rnd())
}
for(let name of Object.keys(assets)){
 const m=assets[name]
 if(!stats[name]){console.log('Unused',name);continue}
 if(m.pos.some(x=>!Number.isFinite(x)))throw Error(name)
 m.color=new Uint8Array(m.color)
 m.mat={name:'Sunwash',pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.92},doubleSided:true}
 objects[name]={material:m}
}
console.log(stats)
glb('Babel02.glb',objects,place)
fs.writeFileSync('源码/placements.json',JSON.stringify(place))
fs.writeFileSync('模型统计.json',JSON.stringify(stats,null,2))


fs.writeFileSync('源码/motion.json',JSON.stringify(motion))
