function install(){
 if(B.s.forge===4){
  const tile=document.createElement('canvas');tile.width=tile.height=512
  const artist=tile.getContext('2d');artist.scale(10,10);artist.translate(1.6,1.6)
  artist.beginPath();artist.arc(24,24,23,0,Math.PI*2);artist.fillStyle='#392940';artist.fill()
  artist.strokeStyle='#ffda71';artist.lineWidth=1.25;artist.stroke()
  artist.fillStyle='#ffdb82'
  artist.fill(new Path2D('M14 18L11 13Q18 17 20 16L23 12L22 20Q28 22 38 12Q36 24 26 25L33 25L30 31L33 35H29L26 29H21L18 35H14L17 28L16 24L12 25L10 22Z'))
  const seal=new T.Mesh(new T.PlaneGeometry(.704,.704),new T.MeshBasicMaterial({map:new T.CanvasTexture(tile),transparent:true}))
  seal.position.set(1.09,.818,-14.58);scene.add(seal)
  seal.onBeforeRender=()=>{seal.material.opacity=U.memory.value.z}
 }
 if(B.s.lamps.some(Boolean)){
   state.lights=B.s.lamps.slice();U.memory.value.fromArray(state.lights)
   if(B.s.returned)state.door=1
   if(!B.from)jump(3)
 }
 let target=null
 function guide(){
  if(target!==null){target=null;return}
  if(transition||state.held)return
  if(all()&&B.s.returned){
   if(!inside()){target=29;progress=0}
   else{target=71;progress=cam.position.x>3&&-cam.position.z>11?60:51}
  }else if(!inside()){target=29;progress=cam.position.z<5?20:0}
 }
 B.path=dt=>{
  if(target===null)return false
  const end=target
  animateRoute(Math.min(end-progress,dt*2.15))
  if(progress>=end){target=null;playing=false}
  return true
 }
 addEventListener('keydown',e=>{if(/^(Key[WASD]|Arrow|Escape)/.test(e.code))target=null})
 canvas.addEventListener('pointerdown',()=>target=null)
 B.bind(()=>{
  let exit=-cam.position.z>17.98&&state.door>.95,done=B.s.returned&&all(),n=state.lights.filter(Boolean).length
  const room=inside()
  return {task:transition?'升降台正在停靠':state.held?state.closed?'松开掌心，唤回光亮':n===4?'四灯已明，归还太阳':'移动光球靠近灯芯　'+n+' / 4':exit?'向光里走去':!room?'沿日晷的影子走向翼日拱门':done?'暗门已开，走上旋阶':'从小窗里取下太阳',
   act:target!==null||transition?'':exit?'走进日光':state.held?'归还太阳':room?done?'沿旋阶上行':'借取太阳':cam.position.x>3.85&&cam.position.z>13.4?'返回花园':'走进石室',
   guide:target!==null?'停下':transition||state.held||exit||room?'':'去石室'}
 },guide,()=>{if(exitReady())B.end();else if(state.held)borrow(false);else if(inside()&&!B.s.returned)focusTable();else if(!inside()&&cam.position.x>3.85&&cam.position.z>13.4)B.go(4);else guide()})
 function exitReady(){return -cam.position.z>17.98&&state.door>.95}
}
