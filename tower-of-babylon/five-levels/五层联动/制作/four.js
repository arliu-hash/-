const rig=level.rig, pos=rig.position
if(B.from===5){pos.set(0,0,-7.65);rig.rotation.y=Math.PI}
let walking=null
function guide(){
 if(walking){walking=null;return}
 if(level.state.exterior){level.portal('garden');return}
 if(level.state.season<.96){level.portal('garden');return}
 const dir=pos.x<0?-1:1
 walking=[]
 if(pos.z> -2.1){
   if(pos.z>3.75)walking.push([3*dir,pos.z])
   walking.push([3*dir,-2.15])
 }
 walking.push([0,Math.min(-4,pos.z-.25)],[0,-9.49])
}
function gardenWalk(ms){
 if(!walking)return
 const [x,z]=walking[0],d=Math.hypot(x-pos.x,z-pos.z)
 const t=Math.min(1,.0029*Math.min(90,ms)/Math.max(.001,d))
 const angle=Math.atan2(pos.x-x,pos.z-z)-rig.rotation.y
 rig.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,ms*.005)
 pos.x+=(x-pos.x)*t;pos.z+=(z-pos.z)*t
 if(t>=1){walking.shift();if(!walking.length)walking=null}
}
addEventListener('pointerdown',()=>walking=null)
addEventListener('keydown',e=>{if(/^(Key[WASD]|Arrow|Escape)/.test(e.code))walking=null})
const stamp=()=>{
 level.portal('garden')
 pos.set(2.04,0,3.24);rig.rotation.y=.64;camera.rotation.x=-.48
 if(!level.seal){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=512
 const ctx=sheet.getContext('2d');ctx.scale(10,10);ctx.translate(1.6,1.6)
 ctx.fillStyle='#ffe09a';ctx.strokeStyle='#ffecb0';ctx.lineWidth=.7
 ctx.fill(new Path2D('M14 18L11 13Q18 17 20 16L23 12L22 20Q28 22 38 12Q36 24 26 25L33 25L30 31L33 35H29L26 29H21L18 35H14L17 28L16 24L12 25L10 22Z'))
 for(let r of [19,20,23]){ctx.beginPath();ctx.arc(24,24,r,0,7);ctx.stroke()}
 const mesh=new T.Mesh(new T.PlaneGeometry(2.44,2.44),new T.MeshBasicMaterial({map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false,side:T.DoubleSide}))
 mesh.rotation.x=-Math.PI/2;mesh.position.set(0,.232,.72)
 level.scene.add(mesh);level.seal=mesh
 }
 level.seal.scale.setScalar(.03)
 let last=performance.now()
 function shimmer(now){let t=Math.min(1,(now-last)/1150);level.seal.scale.setScalar(.03+.97*Math.sin(t*1.57));if(t<1)requestAnimationFrame(shimmer)}
 requestAnimationFrame(shimmer);B.save({stamp:true});B.echo(3)
}
B.bind(()=>{
 let {exterior,season}=level.state,n=B.s.blooms,gate=season>=.96,near=pos.z< -7&&Math.abs(pos.x)<1.6
 return {task:exterior?'穿过石拱，走向池边':n<3?'按住左键向上拉，松手开花　'+n+' / 3':gate?'藤门已开 · 穿过北面的拱门':'花雨将至，抬头看母花',
 guide:walking?'停下':exterior||gate&&near?'':gate?'去藤门':'回池边',
 act:exterior?'进入花园':gate&&near?'升往曝晒广场':B.s.forge===4?'按下铜印':'',
 extra:exterior?'下行 · 锻造厂':'南侧外梯'}
},guide,()=>{if(level.state.exterior)level.portal('garden');else if(pos.z< -7&&Math.abs(pos.x)<1.6&&level.state.season>=.96)B.go(5);else if(B.s.forge===4)stamp()},
 ()=>{walking=null;if(level.state.exterior)B.go(3);else level.portal('stairs')})
