import * as T from 'three'
// A circular die, painted in three passes. Paths share a 512-unit face.
export const targets=[[164,210],[305,187],[260,327]]
const tau=Math.PI*2
function engraving(canvas,stage,bronze){
 const c=canvas.getContext('2d')
 c.save();c.scale(2,2)
 const ink=bronze?'#552b22':'#72432e',dark=bronze?'#204848':'#b98257',light=bronze?'#ffdc87':'#ffefd0',gold=bronze?'#dc8141':'#e4b280'
 const line=(d,f=null,s=ink,w=3)=>{
  const p=new Path2D(d)
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
 }
 const circle=(x,y,r,f,s=ink,w=3)=>{
  const p=new Path2D();p.arc(x,y,r,0,tau)
  if(f){c.fillStyle=f;c.fill(p)}
  if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
 }
 c.lineJoin='round';c.lineCap='round'
 c.fillStyle=gold;c.fillRect(0,0,512,512)
 circle(256,256,250,gold,light,7);circle(256,256,239,dark)
 circle(256,256,209,gold);circle(256,256,202,bronze?'#34706a':'#edc79d',light,5)
 c.save();c.translate(256,256)
 for(let i=0;i<48;i++){
  c.rotate(tau/48)
  if(i%6===0)line('M0 -237L9 -224L0 -211L-9 -224Z',light,ink,2)
  else line('M-6 -232L6 -232L-4 -215Z',gold,light,1.5)
 }
 c.restore()
 for(let i=0;i<2100;i++){
  c.fillStyle=i%2?'#fff8cf38':'#67260b24'
  c.fillRect((i*137.8)%512,(i*i*3.273)%512,1+i%4,1)
 }
 const pass=(n,fn)=>{c.save();if(n>stage)c.globalAlpha=.18;fn();c.restore()}
 pass(3,()=>{
  // Ground, split hooves and curled tail.
  line('M123 383H389L380 391H132Z M151 404H361',light)
  line('M357 249Q420 208 409 296Q401 323 420 329Q396 334 393 306Q411 235 365 265Z',gold)
  line('M194 281L229 301L223 341L239 369L235 377H198L208 364L197 347Z M327 279L366 286L324 332L310 374H279L294 360L300 323Z',gold)
  line('M180 240Q221 205 285 226L352 225Q394 232 376 287L357 315L371 365L363 378H334L345 363L329 312L333 298Q279 319 225 304L191 325L164 370L160 378H124L143 359L158 316L150 274Z',light)
  line('M153 306L169 312L201 278M175 323L188 326M145 357L166 365M334 301Q323 280 348 264Q371 256 369 273Q363 283 357 269M341 350L366 346M207 360L233 357M296 351L314 354',null,ink,4)
  for(let i=0;i<7;i++)line('M'+(222+i*13)+' 283l7 9l5 -8',null,ink,2.7)
 })
 pass(2,()=>{
  // Long pinions, shorter coverts, and the eight-rayed solar disc.
  for(let i=4;i>=0;i--){
   c.save();c.translate(237,198+i*13);c.rotate(i*.059)
   line('M-20 15Q0 -22 62 -29Q128 -41 160 -78Q151 -12 56 7L10 22Z',light)
   line('M28 -6Q104 -14 142 -53Q112 -17 56 -3Z',gold,ink,1.9)
   c.restore()
  }
  line('M181 251Q187 174 246 189Q271 207 322 186Q292 231 256 233Q221 249 213 276Z',gold)
  for(let j=0;j<2;j++)for(let i=0;i<5-j;i++){
   c.save();c.translate(208+i*16+j*7,211+16*j-i*2)
   line('M0 0Q12 6 20 -5Q10 21 0 0',light,ink,2);c.restore()
  }
  c.save();c.translate(255,123)
  for(let i=0;i<8;i++){c.rotate(tau/8);line('M-6 -17L0 -46L6 -17Z',light,ink,2)}
  circle(0,0,18,gold);circle(0,0,9,light);c.restore()
 })
 pass(1,()=>{
  line('M132 198Q86 182 111 143Q109 172 147 170L184 191Q214 172 197 143Q239 172 201 205L218 248L182 297L143 270Z',gold)
  line('M149 198Q165 179 202 198L197 230L176 291L142 262Z',dark)
  for(let j=0;j<4;j++)for(let i=0;i<3;i++)circle(154+i*14+j*3,212+j*16,6,gold,ink,2)
  line('M111 192L164 190L172 211Q211 181 196 208L167 226L151 246L137 259L101 253L91 235L110 219Z',light)
  line('M100 229L139 236L136 253L102 251L94 241Z',gold)
  line('M114 208Q130 197 145 207Q130 222 114 208Z',light)
  circle(129,208,4,ink);circle(108,238,3,ink)
  line('M103 246L128 249M119 216L109 226M109 192L117 160L163 160L168 195Z',gold)
  line('M115 167H164M113 184H167M121 173L126 180L132 173L138 180L144 173L150 180L156 173')
  line('M112 161Q124 149 137 132L166 161Z',light)
 })
 c.restore()
}
export function createSeal(renderer){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,50)
 cam.position.z=12
 const face=document.createElement('canvas');face.width=face.height=1024
 const tex=new T.CanvasTexture(face);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const root=new T.Group();scene.add(root)
 const coin=new T.Group();root.add(coin)
 function mesh(parent,geo,color,x=0,y=0,z=0){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}))
  parent.add(m);m.position.set(x,y,z);return m
 }
 function disc(parent,r,color,z){return mesh(parent,new T.CircleGeometry(r,80),color,0,0,z)}
 function rim(parent,r,t,color,z){return mesh(parent,new T.RingGeometry(r-t,r,80),color,0,0,z)}
 const side=mesh(coin,new T.CylinderGeometry(1,1,.15,80),0x89492c)
 side.rotation.x=Math.PI/2
 const plate=disc(coin,1,0xffffff,.08);plate.material.map=tex
 const back=disc(coin,1,0x974326,-.08);back.rotation.y=Math.PI
 for(let z of [-.07,.066])mesh(coin,new T.TorusGeometry(1,.016,7,80),0x653320,0,0,z)
 const tool=new T.Group();root.add(tool)
 const barrel=(a,b,h,col,y)=>mesh(tool,new T.CylinderGeometry(a,b,h,8),col,0,y,0)
 barrel(.057,.004,.17,0x302930,.085)
 barrel(.057,.057,.48,0x46516a,.41)
 barrel(.017,.017,.46,0x9baaae,.41).position.z=.05
 for(let i=0;i<6;i++)barrel(.074,.077,.052,i%2?0x844023:0xc47035,.57+i*.049)
 barrel(.091,.091,.074,0x30292c,.895)
 barrel(.089,.089,.031,0xf5b75d,.94)
 tool.rotation.set(.46,0,-.81)
 const chips=Array.from({length:20},(_,i)=>mesh(root,new T.TetrahedronGeometry(.015+.006*(i%4)),i%3?0xffdfae:0xab6945))
 const bowl=new T.Group();root.add(bowl);bowl.scale.y=.35;bowl.position.y=-.57
 disc(bowl,1.15,0x553137,-.35).position.y=-.17
 disc(bowl,1.16,0xdf8b42,-.32)
 disc(bowl,1.065,0x347470,-.29)
 rim(bowl,1.14,.026,0xffdc82,-.26)
 const water=mesh(bowl,new T.CircleGeometry(1.06,80,Math.PI,Math.PI),0x3b9595,0,0,.17)
 water.material.transparent=true;water.material.opacity=.76
 const waves=Array.from({length:3},()=>rim(bowl,1,.021,0xb7f2d4,.21))
 const steam=Array.from({length:13},()=>{let o=disc(root,.1,0xffeac7,.32);o.material.transparent=true;return o})
 let cache='',width,height,r,cx,cy
 function render(g){
  const {id,hits,work,fx,turn}=g
  width=innerWidth;height=innerHeight
  cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;cam.updateProjectionMatrix()
  const bronze=id>=3,quench=id===3,stage=bronze?3:hits
  r=Math.min(width*.362,height*(height<500?.245:.259))
  cx=width/2;cy=height*(height<500?.408:.434)
  root.position.set(0,height/2-cy,0);root.scale.set(r,r,1)
  if(cache!==stage+'-'+bronze){engraving(face,stage,bronze);tex.needsUpdate=true;cache=stage+'-'+bronze}
  coin.rotation.set(id===4?-.09:0,id===4?turn:0,0)
  coin.scale.setScalar(quench?.50:1)
  coin.position.y=quench?.43-.94*Math.min(1,work*1.52):0
  plate.material.color.setRGB(1,quench?.22+.78*work:1,quench?.055+.945*work:1)
  side.material.color.setHex(bronze?0x914431:0xba8051)
  bowl.visible=quench
  for(let [i,w] of waves.entries()){
   w.visible=quench&&work>.36;w.scale.setScalar(.39+.64*((work*4+i/3)%1))
  }
  for(let [i,s] of steam.entries()){
   s.visible=quench&&work>.36
   if(!s.visible)continue
   const t=(work*3.9+i*.17)%1
   s.position.set(.65*Math.sin(i*8)+.1*Math.cos(t*8),-.42+t*1.64,.32);s.scale.setScalar(.38+1.4*t)
   s.material.opacity=.65*(1-t)*Math.min(1,(work-.36)*13)
  }
  tool.visible=id===1&&hits<3
  let [x,y]=targets[Math.min(hits,2)]
  tool.position.set(x/256-1,1-y/256+Math.min(.13,fx*.55),.22)
  if(id===1&&hits<3){
   const el=document.getElementById('cut')
   el.style.left=cx+r*(x/256-1)+'px';el.style.top=cy+r*(1-y/256)*-1+'px'
  }
  for(const [i,m] of chips.entries()){
   m.visible=id===1&&hits>0&&fx<.66
   if(!m.visible)continue
   const [a,b]=targets[hits-1]
   m.position.set(a/256-1+Math.sin(i*3.7)*fx*1.26,1-b/256+fx*(i%8)*.4-fx*fx*6,.35)
   m.rotation.z=i+fx*9
  }
  renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam);renderer.autoClear=true
 }
 return render
}
