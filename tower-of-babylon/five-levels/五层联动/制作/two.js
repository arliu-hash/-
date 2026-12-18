const pullHandle=stationHandle(scene,T,new T.Vector3(16.93,6.72,5.92),-2.26)
let piloting=null,lesson=false
labels.rise='登台 · 前往雕刻长廊'
labels.lift='下行 · 运砖长阶'
labels.dip='提水浇树'
function water(){
 lesson=true;document.body.classList.add('watering')
 vr.station(2)
}
function leaveWater(){
 lesson=false;document.body.classList.remove('watering')
 vr.exit();go(4)
}
const stair=[[10.47,-4.35,3.58]]
for(let i=0;i<=34;i++){
 let a=i*Math.PI/34
 stair.push([13.785-3.31*cos(a),-3.315+3.31*sin(a),3.58+4.8*i/34])
}
stair.push([17.095,-4.42,8.38])
const ring=Array.from({length:72},(_,i)=>[9.45*sin(i*PI/36),-9.45*cos(i*PI/36),3.58])
const road=route.slice(0,13).map(([x,y])=>[x,y,height(x,y)+1.66])
function nearest(list){
 let i=0,d=Infinity
 list.forEach((q,j)=>{const r=hypot(...q.map((v,k)=>v-pos[k]));if(r<d){i=j;d=r}})
 return i
}
function path(){
 let p=[],i=0
 if(pos[2]>3.8||pos[0]>9.9&&pos[1]>-3.4){
  if(B.s.water)return stair.slice(nearest(stair))
  p=stair.slice(0,nearest(stair)+1).reverse();i=13
 }else if(pos[1]<-10.1&&abs(pos[0])<2||pos[1]<-14)p=road.slice(nearest(road))
 else i=nearest(ring)
 if(B.s.water){
  const delta=(13-i+108)%72-36
  for(let j=0;j<=abs(delta);j++)p.push(ring[(i+j*Math.sign(delta)+72)%72])
  p.push(...stair)
 }
 return p
}
function pilot(dt){
 const target=piloting[0],len=hypot(...target.map((x,i)=>x-pos[i]))
 const t=Math.min(1,dt*(pos[2]>3.8?2.95:4.3)/(len||.0001))
 pos=target.map((x,i)=>lerp(pos[i],x,t))
 let q=piloting[Math.min(piloting.length-1,pos[2]>3.8?4:1)]
 if(piloting.length<=1)q=B.s.water?[16.05,-7.5,8]:[0,0,4]
 heading+=angleDiff(heading,atan2(q[0]-pos[0],q[1]-pos[1]))*(1-Math.exp(-dt*6))
 pitch=lerp(pitch,pos[2]>7.8?-.21:pos[2]>3.8?.14:-.065,Math.min(1,dt*5))
 if(t>=1){piloting.shift();if(!piloting.length)piloting=null}
 dirty=true
}
function guideWalk(){
 if(piloting){piloting=null;return}
 stop();finish();keys.clear();free=false;piloting=path();dirty=true
}
addEventListener('keydown',e=>{if(/^(Key[WASD]|Arrow|Escape)/.test(e.code))piloting=null})
canvas.addEventListener('pointerdown',()=>piloting=null)
go(0)
if(B.from===3){pos=[...stair.at(-1)];aim(stair[32]);pitch=-.23}
else if(B.s.water&&!B.from)go(4)
B.bind(()=>{
 if(lesson&&!vr.active){lesson=false;document.body.classList.remove('watering')}
 if(lesson)return {task:B.s.water?'新芽开花了，登上东侧旋梯':$('instruction').textContent,act:B.s.water?'回到庭院':'按住浇水',extra:'放下陶罐',hold:!B.s.water}
 if(vr.active)return {busy:true}
 let k=available()
 return {task:k==='rise'?'升降台已停靠':action?labels[action.kind]:B.s.water?'沿东侧旋梯登上环廊':'穿过粉帘，到池边为树根浇水',
 guide:piloting?'停下':action||k==='rise'||!B.s.water&&k==='dip'?'':B.s.water?'登上环廊':'去水池',
 act:piloting?'':action?'结束动作':k?labels[k]:'',extra:piloting||action?'':k==='lift'?'牵动织线':'十站体验'}
},guideWalk,()=>{if(lesson){if(B.s.water)leaveWater();else B.pour=true}else trigger()},
 ()=>{if(lesson)leaveWater();else if(available()==='lift')begin('pull');else vr.station(0)})
