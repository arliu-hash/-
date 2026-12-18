// All authored coordinates are east, north, up in metres, as in scene.mjs.
// Merge rigid decorations once per moving part; the ink pass uses the same depth buffer.
import * as T from 'three'
const {sin,cos,PI,max,min,exp,abs,hypot}=Math
const tau=PI*2,V=(...p)=>new T.Vector3(...p),sat=n=>min(1,max(0,n)),smooth=x=>(x=sat(x),x*x*(3-2*x))
const ink=0x453336,iron=0x535e78,gilt=0xf4b957,copper=0xbc6135,red=0xb54e3a,wood=0x84492e,oak=0xaf693f,sand=0xf3c58a,cream=0xffebc7,green=0x458b72,teal=0x308781
const surface=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
 vertexShader:`varying vec3 n,c;void main(){n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 n,c;void main(){
 float k=dot(normalize(n),normalize(vec3(-.5,.8,.45)));
 gl_FragColor=vec4(c*(.80+.22*smoothstep(-.16,.04,k)+.05*smoothstep(.61,.66,k)),1.);}`})
function joint(parent,p=[0,0,0],a=0){
 const g=new T.Group();parent.add(g);g.position.set(...p);g.rotation.z=a;return g
}
function batch(parent,build){
 const pos=[],idx=[],colors=[],norm=[]
 function part(g,c,p,rot,sz){
  const q=rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0])))
  g.applyMatrix4(new T.Matrix4().compose(V(...p),q,V(...(sz||[1,1,1]))))
  const off=pos.length/3
  pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++)colors.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
  if(g.index)for(let j of g.index.array)idx.push(off+j)
  else for(let i=0;i<g.attributes.position.count;i++)idx.push(off+i)
  g.dispose()
 }
 function rod(a,b,r,c,end=r,n=10){
  const d=V(...b).sub(V(...a)),mid=V(...a).addScaledVector(d,.5)
  part(new T.CylinderGeometry(end,r,d.length(),n),c,mid.toArray(),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
 }
 const line=(points,r,c)=>points.slice(1).forEach((p,i)=>rod(points[i],p,r,c))
 const ball=(p,sz,c,rot)=>part(new T.IcosahedronGeometry(1,1),c,p,rot,sz)
 const box=(p,sz,c,rot)=>part(new T.BoxGeometry(...sz),c,p,rot)
 const ring=(p,r,w,c,rot,arc=tau)=>part(new T.TorusGeometry(r,w,7,36,arc),c,p,rot)
 function poly(points,c){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
  const f=[];for(let i=2;i<points.length;i++)f.push(0,i-1,i)
  g.setIndex(f);g.computeVertexNormals();part(g,c,[0,0,0])
 }
 build({rod,line,ball,box,ring,poly})
 const g=new T.BufferGeometry()
 for(const [name,data] of [['position',pos],['normal',norm],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
 g.setIndex(idx);const obj=new T.Mesh(g,surface);parent.add(obj);return obj
}
function swifts(root){
 const swarm=[0,1].map(j=>{
  const body=joint(root),wings=[]
  batch(body,({ball,poly})=>{
   ball([0,0,0],[.245,.085,.074],0x355661)
   ball([.177,0,.023],[.09,.075,.07],0x34515e)
   for(let s of [-1,1])poly([[-.11,0,.03],[-.4,s*.165,0],[-.24,0,-.04]],0x34515e)
  })
  for(let s of [-1,1]){
   const wing=joint(body);wings.push(wing)
   batch(wing,({poly})=>{
    poly([[.11,0,0],[.13,.33*s,.085],[-.33,.94*s,.02],[-.12,.36*s,.03],[-.15,0,0]],0x425f6a)
    poly([[.09,0,-.01],[.10,.35*s,.07],[-.18,.74*s,0],[-.07,.3*s,.01]],0x597581)
   })
  }
  return {body,wings}
 })
 let strikes=0,start=-20
 return (t,hit,watch,replay)=>{
  if(replay){strikes=0;start=-20}
  if(hit&&watch&&strikes++%2===0)start=t
  swarm.forEach(({body,wings},j)=>{
   const u=(t-start-.48*j)/4.9
   body.visible=u>=0&&u<1&&watch
   if(!body.visible)return
   body.position.set(28+u*68,-46-j*8-u*16,1.8+sin(PI*.8*u)*10-2*j+2.9*u)
   body.rotation.set(.3*sin(u*6),-.42*cos(PI*u),-.58)
   const f=1.14*sat(u*9)*sat((1-u)*9)*(1-j*.15);body.scale.setScalar(f)
   wings.forEach((w,i)=>{w.rotation.x=(i?1:-1)*(.22+.84*sin(64*u+j)*(1-smooth((u-.32)/.27)))})
  })
 }
}
// The sling stays anchored to Cargo, only its tied-off end is free to rotate.
function crane(root){
 const a=.918,m=joint(root,[39.48*sin(a),-39.48*cos(a),2.4],a-1.38)
 const block=joint(m,[4.2,0,1.59],-PI/2),end=joint(block,[-.279,-.533,.37])
 batch(block,({box,rod,line,ring})=>{
  for(const s of [-1,1]){
   const x=s*.279
   box([x,-.482,.39],[.236,.038,.179],wood)
   box([x,-.412,.481],[.236,.16,.036],oak)
   box([x,-.504,.391],[.076,.013,.17],ink)
   line([[x,-.52,.438],[x,-.487,.506],[x,-.416,.555]],.026,sand)
   rod([x,-.529,.312],[x,-.529,.452],.022,sand)
   for(let i=0;i<5;i++)for(const j of [-1,1])box([x+.091*j,-.504,.329+i*.03],[.01,.009,.017],sand)
   for(let i=0;i<4;i++)ring([x,-.524,.324+i*.026],.039,.014,i===3&&s<0?red:sand)
   for(let j=0;j<9;j++)line([[x-.015,-.509,.26-j*.076],[x+.016,-.514,.27-j*.076]],.004,oak)
  }
  line([[-.126,-.492,.15],[.019,-.492,.108],[-.066,-.492,-.022],[-.126,-.492,.15]],.009,oak)
  for(let i=0;i<3;i++)rod([.06+i*.031,-.492,.11],[.09+i*.031,-.492,.016],.006,oak)
 })
 batch(end,({rod,line,poly})=>{
  line([[0,0,0],[-.04,-.049,-.051],[-.049,-.07,-.207]],.017,sand)
  for(let j=0;j<5;j++)rod([-.049,-.07,-.199],[-.069+j*.012,-.081,-.28+.009*(j%3)],.005,sand)
  poly([[0,-.01,.018],[.07,-.085,-.014],[.128,-.112,-.15],[.073,-.102,-.107],[.027,-.089,-.064]],0xcc4835)
  poly([[.075,-.106,-.086],[.095,-.115,-.172],[.045,-.102,-.139],[.027,-.089,-.064]],0xe76851)
  line([[.00,-.023,.018],[.062,-.091,-.026],[.092,-.112,-.096]],.004,0xffb778)
 })
 // One fully articulated capstan worker. Replaces the stationary figure.
 const base=joint(root,[30.41,-22.76,2.4],a)
 const waist=joint(base,[0,0,.88])
 const skin=0xbc744d
 batch(base,({ball,rod,ring})=>{
  for(const s of [-1,1])ball([s*.13,-.055+s*.09,.074],[.099,.192,.074],wood)
  rod([0,0,.12],[0,0,.90],.268,teal,.155,16)
  ring([0,0,.163],.265,.014,gilt)
 })
 const head=joint(waist,[0,-.026,.596])
 batch(waist,({rod,ball,ring})=>{
  rod([0,0,-.026],[0,0,.406],.16,teal,.213)
  ball([0,0,.39],[.254,.21,.128],teal)
  rod([0,0,-.016],[0,0,.083],.18,gilt,.163)
  for(let j=0;j<3;j++)ring([.201+j*.018,.015,-.05],.119,.011,sand,[0,PI/2,0])
 })
 batch(head,({ball,rod})=>{
  ball([0,0,0],[.15,.154,.189],skin)
  ball([0,-.07,-.108],[.14,.132,.12],ink)
  for(const s of [-1,1])ball([s*.064,-.137,.026],[.015,.017,.01],ink)
  ball([0,-.166,0],[.037,.05,.04],skin)
  ball([0,0,.108],[.182,.197,.14],gilt)
  rod([0,0,.063],[0,0,.108],.189,red,.186)
  for(const s of [-1,1])ball([s*.058,-.148,.018],[.014,.013,.011],ink)
 })
 const arm=[-1,1].map(s=>{
  const pivot=joint(waist,[.188*s,0,.36])
  batch(pivot,({rod,ball})=>{
   rod([0,0,0],[.106*s,-.167,-.19],.102,teal,.082)
   rod([.106*s,-.167,-.19],[-.061*s,-.427,-.17],.073,skin,.049)
   ball([-.061*s,-.427,-.17],[.068,.069,.083],skin)
  })
  return pivot
 })
 const cord=Array.from({length:3},()=>batch(base,({rod})=>rod([0,0,0],[0,0,1],.02,sand)))
 const anchor=base.worldToLocal(m.localToWorld(V(-.68,-.24,1.65)))
 let prior=0,settle=9,landing=false,lean=0
 return (dt,t,h,manual,locked,S)=>{
  block.position.z=1.59+h*1.52
  if(locked&&!landing){settle=0;S.fibre()}
  if(!manual&&h>.997&&prior<=.997)settle=0
  landing=locked;prior=h
  settle+=dt
  end.rotation.y=.12+.82*sin(9.9*settle)*exp(-2.34*settle)+.09*sin(1.65*t)
  end.rotation.x=-.14-.12*cos(t*1.65)
  const pull=manual?(locked?0:h):.5-.5*cos(2*PI*h)
  lean+=(pull-lean)*min(dt*6,1)
  waist.rotation.x=.095-.33*lean
  head.rotation.z=.26*sin(t*1.1)
  const hands=arm.map((o,i)=>{
   o.rotation.x=-.33-.39*lean*sin(6*t+PI*i)
   return base.worldToLocal(o.localToWorld(V((i?-1:1)*.061,-.427,-.17)))
  })
  const pts=[anchor,...hands,base.worldToLocal(waist.localToWorld(V(.21,0,.035)))]
  cord.forEach((o,i)=>{
   const v=pts[i+1].clone().sub(pts[i]);o.position.copy(pts[i]);o.scale.z=v.length()
   o.quaternion.setFromUnitVectors(V(0,0,1),v.normalize())
  })
 }
}
function door(root){
 const g=joint(root,[-3.89,-31.98,7.36])
 const weight=joint(g)
 batch(g,({box,rod,line,ball})=>{
  box([-.21,.02,.05],[.73,.23,.17],wood)
  rod([0,-.09,0],[0,.21,0],.076,gilt)
  box([-.128,.108,-1.65],[.29,.095,3.2],sand)
  box([-.009,.05,-1.65],[.017,.011,3.18],red)
  for(let i=0;i<12;i++)box([-.062,.05,-.4-i*.243],[i%3?.062:.17,.017,.014],red)
  for(let i=0;i<5;i++){
   box([-1.22-i*.53,-.444,-1.73],[.009,.013,2.42],0xc88562)
   box([-2.43,-.444,-.64-i*.55],[2.62,.017,.009],0xc88562)
   ball([-1.13-i*.53,-.486,-.65],[.031,.022,.031],wood)
  }
  for(let i=0;i<3;i++){
   const pts=Array.from({length:9},(_,k)=>[-2.35-.135*k,-.491,-.95-i*.102+.004*k*k])
   line(pts,.013,i===1?oak:red)
  }
 })
 batch(weight,({rod,ring})=>{
  rod([0,-.065,0],[0,-.065,-2.31],.011,ink)
  rod([0,-.065,-2.31],[0,-.065,-2.48],.068,copper,.144,8)
  rod([0,-.065,-2.48],[0,-.065,-2.81],.144,gilt,.009,8)
  for(let z of [-2.30,-2.34,-2.48])ring([0,-.065,z],z===-2.48?.144:.071,.013,wood)
 })
 let armed=true,v=20,dir=1,prior=-40
 return (dt,x,y,preview,S)=>{
  if(abs(y+32)>5)armed=true
  if(preview||armed&&abs(x)<3&&abs(y+32)<1.25){
   armed=false;dir=y>=prior?1:-1;v=0;S.breeze()
  }
  v+=dt;prior=y
  weight.rotation.y=dir*.076*sin(3.99*v)*exp(-.86*v)
 }
}
function channels(root){
 // The existing radial feed meets the middle circular channel here.
 const a=-PI/16,r=17.19,cell=joint(root,[r*sin(a),-r*cos(a),-5.13],a)
 batch(cell,({box,poly,rod,line})=>{
  for(const s of [-1,1]){
   for(let i=0;i<5;i++){
    const u=s*(1.14+i*.825)
    box([u,-1.13+u*u/36,-.135],[.808,.39,.34],i%2?sand:cream,[0,0,u/18])
    box([u,1.1+u*u/32,-.121],[.805,.376,.31],i%2?cream:sand,[0,0,u/16])
    const y=-.96+u*u/36
    const shard=[[u-.37,y,.037],[u+.22,y,.037],[u+.14+.12*sin(i),y+.23,-.106]]
    poly(shard,0x983e31)
    for(let k of [0,1])poly([shard[k],shard[2],[shard[k][0],y,-.15]],0x863629)
   }
   for(let i=0;i<3;i++)box([s*.77,-1.28-i*.85,-.12],[.4,.832,.35],sand)
   for(let j=0;j<2;j++)rod([s*.57,-2.13+j*.16,.06],[s*.84,-2.13+j*.16,.06],.022,red)
   for(let j=0;j<4;j++)box([s*(1.01+j*.12),1.13,.043],[.037,.18,.015],wood)
   for(let j=0;j<6;j++){
    const x=j*.69+.37,y=.86+x*x/32
    rod([s*x,y,-.05],[s*(x+.72),.85+(x+.72)**2/32,-.047],.113,0xad4330)
   }
  }
  for(let z of [.02,.12]){
   const d=z<.1?.68:.54
   poly([[-d,.93,z],[0,.02,z],[d,.93,z]],z<.1?copper:sand)
   for(let s of [-1,1])poly([[0,.02,z],[s*d,.93,z],[s*d,.93,-.15],[0,.02,-.15]],red)
  }
 })
 const pieces=[0,1,2].map(i=>{
  const o=joint(cell)
  batch(o,({ball})=>{
   ball([0,0,.02],[.187,.123,.057],0x853d34)
   ball([.09,.008,.069],[.116,.081,.022],0xb45c37)
   ball([-.14,.094,.013],[.076,.066,.066],0x933c30)
  });return o
 })
 let phase=0
 return (dt,reset)=>{
  phase=reset?0:(phase+dt)%11.6
  const t=phase-3.25
  pieces[0].visible=t<0;pieces[0].position.set(.046*sin(3*t),t-.1,-.016);pieces[0].rotation.z=.47*sin(t*3)
  for(let i of [1,2]){
   const w=i===1?-1:1,d=t*(i===1?1.35:1.04),o=pieces[i]
   o.visible=t>=0&&d<4.35
   o.position.set(w*(d+.065),d*d/34-.10+w*.14*smooth(d),-.11+.094*(1-smooth((d-.33)/.35)))
   o.rotation.z=w*(t+.36*sin(t*4))
   o.scale.setScalar(.72*(1-smooth(d-3.35)))
  }
 }
}
function rings(root){
 const pins=[]
 for(const j of [1,8]){
  const y=-23.89+(.09+j*1.482)*.976
  const post=joint(root,[1.492,y,2.453])
  batch(post,({box,rod,ball,line})=>{
   box([0,0,.51],[.166,.292,.591],iron)
   for(let z of [.258,.773])box([0,0,z],[.174,.31,.033],gilt)
   box([-.09,0,.635],[.028,.237,.22],0x33354c)
   for(let s of [-1,1])ball([-.112,.078*s,.711],[.014,.018,.018],gilt)
   rod([-.084,0,.64],[-.171,0,.64],.051,copper)
   ball([-.174,0,.64],[.024,.05,.05],gilt)
   for(let i=0;i<3;i++)line(Array.from({length:9},(_,j)=>[-.087,(j-4)*.021,.363+i*.011+.003*(j-4)**2]),.0045,i===0?oak:sand)
  })
  const pin=joint(post,[-.138,0,.63])
  batch(pin,({ring})=>{
   ring([0,0,-.115],.119,.021,copper,[0,PI/2,0])
   ring([-.008,0,-.115],.119,.017,gilt,[0,PI/2,0])
  })
  pins.push([pin,y])
 }
 let last=99
 return (age,x,y,S)=>{
  const u=age-.10
  for(let [pin,z] of pins){
   const d=hypot(x-1.49,y-z)
   pin.rotation.y=u>0?abs(sin(u*PI/.25))*.74*exp(-3.96*u):0
   if(d<5)for(const t of [.35,.60])if(age>=t&&last<t)S.clink((1-d/5)*(t===.35?1:.34))
  }
  last=age
 }
}
function basin(root){
 const b=joint(root,[2.78,26.19,2.415])
 b.scale.set(.65,.65,.85)
 const tip=joint(b,[.12,.035,1.29])
 batch(b,({rod,ball,poly,ring,line})=>{
  ball([-.015,.013,0],[.446,.405,.011],0xb28267)
  for(let j of [-1,1]){
   rod([.423*j,0,.24],[.53*j,0,.238],.034,copper)
   ring([.51*j,0,.174],.069,.014,gilt,[0,PI/2,0])
  }
  rod([0,0,0],[0,0,.068],.317,wood,.346,32)
  rod([0,0,.068],[0,0,.27],.31,copper,.48,40)
  rod([0,0,.27],[0,0,.301],.48,oak,.478,40)
  ring([0,0,.296],.467,.024,gilt)
  rod([0,0,.302],[0,0,.31],.438,teal,.438,40)
  for(let i=0;i<36;i++){
   const a=i*tau/36,pt=(u,r,z)=>[r*cos(a+u),r*sin(a+u),z]
   poly([pt(-.048,.48,.269),pt(.048,.48,.269),pt(0,.436,.213)],i%7?ink:green)
   if(i%9<4)line([pt(-.05,.394,.16),pt(.03,.407,.18),pt(.119,.41,.18)],.012,0x567563)
  }
  const stem=[[-.76,.49,3.18],[-.14,.14,2.61],[-.025,.13,2.23],[-.15,.06,1.91],[.04,.04,1.61],[.12,.035,1.29],[.065,0,1.164],[0,0,1.076]]
  line(stem,.014,green)
  for(let j=1;j<6;j++){
   const [x,y,z]=stem[j],s=j%2?-1:1
   const p=[x+.245*s,y-.04,z-.21]
   poly([stem[j],[x+.16*s,y+.01,z-.009],p,[x+.036*s,y-.062,z-.163]],j%2?0x90af59:green)
   rod(stem[j],p,.006,sand)
  }
  // The wall hook and an independent runner keep the vine attached to the shaft.
  rod([-.76,.49,3.18],[-.97,.49,3.22],.022,green)
  for(let j=0;j<6;j++)ball([-.66+.104*cos(j*2.4),.36,2.926+j*.075],[.13,.085,.16],j%2?green:0x79994f)
  poly([[.12,.035,1.29],[-.015,-.017,1.22],[0,0,1.076],[.117,.015,1.145]],0x89ba64)
  rod([.12,0,1.29],[0,-.01,1.076],.005,sand)
 })
 batch(tip,({poly,line})=>{
  poly([[0,0,0],[.084,-.053,.06],[.21,-.10,.022],[.117,-.08,-.05]],0xd7d874)
  line([[0,-.006,0],[.11,-.074,.01],[.21,-.1,.022]],.005,cream)
 })
 const drop=joint(b)
 batch(drop,({ball,rod})=>{
  ball([0,0,0],[.026,.026,.031],0x98ded2)
  rod([0,0,.011],[0,0,.062],.022,0xade5ce,.002)
  ball([.011,-.021,.011],[.006,.006,.011],cream)
 })
 const mark=batch(b,({line,poly,rod,ring})=>{
  rod([0,0,.312],[0,0,.315],.045,gilt,.045,24)
  ring([0,0,.316],.062,.005,cream)
  for(let s of [-1,1])for(let j=0;j<3;j++){
   const y=.016-j*.045,q=.341-j*.045
   poly([[s*.068,y,.316],[s*.196,y+.012,.316],[s*q,y+.102-j*.023,.316],[s*.218,y-.001,.316],[s*.098,y-.029,.316]],j===0?cream:0xffc05f)
   line([[s*.068,y,.317],[s*.196,y+.012,.317],[s*q,y+.102-j*.023,.317]],.0045,gilt)
  }
 })
 mark.rotation.z=-.63
 const waves=[0,1].map(i=>batch(b,({ring})=>ring([0,0,.319],.395,.006,i?0x75bbae:0xb3edde)))
 let armed=true,t=50,previous=-1,glint=0
 return (dt,x,y,job,done,preview,S)=>{
  const d=hypot(x-2.78,y-26.19)
  if(d>5)armed=true
  if(job===3||job===4){t=50;armed=true}
  else if(preview||job<0&&armed&&d<3){t=0;armed=false}
  previous=t;t+=dt
  glint=done?min(1,glint+dt*2.5):0
  mark.visible=done&&glint>0
  mark.scale.set(glint,glint,1)
  const v=t-3.35
  if(previous<3.35&&v>=0&&d<5)S.drip()
  drop.visible=t>.54&&v<0
  drop.scale.setScalar(smooth((t-.54)/2.22))
  drop.position.z=1.075-.05*drop.scale.x-.708*sat((t-2.97)/.38)**2
  tip.rotation.y=-.64*sin(PI*sat((t-4)/2.25))
  waves.forEach((w,i)=>{const f=(v-i*.23)/1.73;w.visible=f>0&&f<1;w.scale.set(.04+f,.04+f,1);w.position.z=-.025*smooth((f-.78)/.25)})
 }
}
function workshops(root){
 for(const a of [.236,.596,.989]){
  const g=joint(root,[33.58*sin(a),-33.58*cos(a),3.254],a)
  batch(g,({rod,ring,ball,box})=>{
   rod([.933,-.285,0],[.933,-.285,.054],.084,wood,.134,20)
   ring([.933,-.285,.058],.124,.014,sand,[0,0,.27],5.94)
   ball([.933,-.285,.052],[.107,.107,.031],red)
   box([.36,-.417,.007],[.45,.027,.014],sand)
   for(let i=0;i<28;i++){
    const x=.53+.52*abs(sin(i*37)),y=.014-.46*abs(cos(i*8))
    if(x>.75&&y<-.14)continue
    ball([x,y,.018],[.014+i%4*.008,.022,.012+.007*(i%3)],i%3?cream:sand,[.3,.5,i])
   }
  })
 }
 for(const s of [-1,1]){
  for(const [x,y,a] of [[s*4.47,-5.21,s*.59],[s*6.367,26.362,Math.sign(s)*.164]]){
   const g=joint(root,[x,y,3.239],a)
   batch(g,({box,rod})=>{
    for(const k of [1,-1]){
     box([k*.449,-.145,.034],[.12,.35,.057],k===1?0xd66534:0x454f69,[0,0,k*.22])
     if(k===1)rod([.458,-.32,.053],[.533,-.306,.053],.014,0xffb943)
    }
   })
  }
 }
}
export function decorate(scene,S,U){
 const root=joint(scene);root.rotation.x=-PI/2
 const birds=swifts(root),cr=crane(root),gate=door(root),stream=channels(root),ironwork=rings(root),water=basin(root)
 workshops(root)
 let time=0,age=100,preview=-1
 return {
  replay(i){preview=i},
  update(dt,pos,hit,blow,game){
   const [x,y]=pos

   time+=dt;age=hit?0:age+dt
   if(age>.4)U.leftSmith.value+=dt
   if(age>.8)U.rightSmith.value+=dt
   U.carving.value=game.job===1?1:0
   birds(time,blow&&dt>0,y<0&&hypot(x,y)>29,preview===0)
   cr(dt,time,U.carry.value,game.job===0,game.parked,S)
   gate(dt,x,y,preview===2,S)
   stream(dt,preview===3)
   ironwork(age,x,y,S)
   water(dt,x,y,game.job,game.sealed,preview===5,S)
   preview=-1
  }
 }
}
